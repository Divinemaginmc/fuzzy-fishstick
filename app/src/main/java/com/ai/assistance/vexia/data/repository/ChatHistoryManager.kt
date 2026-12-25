package com.ai.assistance.vexia.data.repository

import android.content.Context
import android.net.Uri
import com.ai.assistance.vexia.util.AppLogger
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ai.assistance.vexia.R
import com.ai.assistance.vexia.data.backup.VexiaBackupDirs
import com.ai.assistance.vexia.data.db.AppDatabase
import com.ai.assistance.vexia.data.model.ChatEntity
import com.ai.assistance.vexia.data.model.ChatHistory
import com.ai.assistance.vexia.data.model.ChatMessage
import com.ai.assistance.vexia.data.model.ChatMessageLocatorPreview
import com.ai.assistance.vexia.data.model.CharacterCardChatStats
import com.ai.assistance.vexia.data.model.CharacterGroupChatStats
import com.ai.assistance.vexia.data.model.MessageEntity
import com.ai.assistance.vexia.data.model.MessageVariantEntity
import com.ai.assistance.vexia.data.model.VexiaArchivedChat
import com.ai.assistance.vexia.data.model.VexiaArchivedMessage
import com.ai.assistance.vexia.data.model.VexiaArchivedMessageVariant
import com.ai.assistance.vexia.data.model.VexiaChatArchive
import com.ai.assistance.vexia.data.model.WorkspaceRenameResult
import com.ai.assistance.vexia.util.LocaleUtils
import com.ai.assistance.vexia.data.converter.*
import com.ai.assistance.vexia.data.exporter.*
import com.google.gson.GsonBuilder
import com.google.gson.internal.Streams
import com.google.gson.stream.JsonReader
import com.google.gson.stream.JsonToken
import com.google.gson.reflect.TypeToken
import java.io.File
import java.io.IOException
import java.text.SimpleDateFormat
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.Date
import java.util.Locale
import java.io.BufferedWriter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.yield
import kotlinx.serialization.encodeToString
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.json.Json
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.io.FileOutputStream
import java.io.OutputStreamWriter
import java.nio.charset.StandardCharsets
import java.io.InputStream
import java.io.InputStreamReader
import java.util.concurrent.ConcurrentHashMap
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

// this DataStore only holds the current chat id
private val Context.currentChatIdDataStore by preferencesDataStore(name = "current_chat_id")

data class ChatExportProgress(
    val isLongText: Boolean,
    val progress: Float,
    val processedCharacters: Long,
    val totalCharacters: Long,
)

data class ChatExportResult(
    val filePath: String,
    val chatCount: Int,
)

data class AddedMessageVariant(
    val selectedVariantIndex: Int,
    val message: ChatMessage,
)

class ChatHistoryManager private constructor(private val context: Context) {
    companion object {
        private const val TAG = "ChatHistoryManager"
        private const val LOCATOR_PREVIEW_CHAR_COUNT = 48
        private const val TEXT_EXPORT_STREAMING_THRESHOLD_CHARACTER_COUNT = 4_000_000L
        private const val TEXT_EXPORT_WRITER_BUFFER_SIZE = 64 * 1024
        private const val TEXT_EXPORT_PROGRESS_UPDATE_CHARACTER_COUNT = 256 * 1024L

        @Volatile
        private var INSTANCE: ChatHistoryManager? = null

        fun getInstance(context: Context): ChatHistoryManager {
            return INSTANCE
                ?: synchronized(this) {
                    val instance = ChatHistoryManager(context.applicationContext)
                    INSTANCE = instance
                    instance
                }
        }
    }

    // backed by the Room database
    private val database = AppDatabase.getDatabase(context)
    private val chatDao = database.chatDao()
    private val messageDao = database.messageDao()
    private val messageVariantDao = database.messageVariantDao()
    private val chatContentDao = database.chatContentDao()
    private val vexiaArchiveJson =
        Json {
            prettyPrint = true
            encodeDefaults = true
            ignoreUnknownKeys = true
            isLenient = true
        }

    private data class ImportCounters(
        var newCount: Int = 0,
        var updatedCount: Int = 0,
        var skippedCount: Int = 0,
    )

    private sealed interface StreamImportedChat {
        data class Archive(val chat: VexiaArchivedChat) : StreamImportedChat

        data class Legacy(val history: ChatHistory) : StreamImportedChat
    }

    private fun hydrateMessages(
        messageEntities: List<MessageEntity>,
        variants: List<MessageVariantEntity>,
    ): List<ChatMessage> {
        val variantsByTimestamp = variants.groupBy { it.messageTimestamp }
        return messageEntities.map { messageEntity ->
            val baseMessage = messageEntity.toChatMessage()
            val messageVariants = variantsByTimestamp[messageEntity.timestamp].orEmpty()
            val variantCount = messageVariants.size + 1
            if (messageEntity.selectedVariantIndex == 0) {
                baseMessage.copy(
                    selectedVariantIndex = 0,
                    variantCount = variantCount,
                )
            } else {
                val selectedVariant =
                    messageVariants.first { it.variantIndex == messageEntity.selectedVariantIndex }
                selectedVariant.applyTo(baseMessage, variantCount)
            }
        }
    }

    private suspend fun hydrateMessages(
        chatId: String,
        messageEntities: List<MessageEntity>,
    ): List<ChatMessage> {
        if (messageEntities.isEmpty()) {
            return emptyList()
        }
        val visibleTimestamps = messageEntities.map { it.timestamp }
        val variants = chatContentDao.getVariantsForMessages(chatId, visibleTimestamps)
        return hydrateMessages(messageEntities, variants)
    }

    private suspend fun loadDisplayHistory(chatHistory: ChatHistory): ChatHistory {
        val messages = loadChatMessages(chatHistory.id)
        return chatHistory.copy(messages = messages)
    }

    private suspend fun loadDisplayHistories(chatHistories: List<ChatHistory>): List<ChatHistory> {
        val completeHistories = mutableListOf<ChatHistory>()
        for (chatHistory in chatHistories) {
            completeHistories.add(loadDisplayHistory(chatHistory))
        }
        return completeHistories
    }

    private suspend fun buildVexiaArchivedChat(chatHistory: ChatHistory): VexiaArchivedChat {
        val messageEntities = chatContentDao.getMessagesForChat(chatHistory.id)
        val variantsByTimestamp =
            chatContentDao.getVariantsForChat(chatHistory.id).groupBy { it.messageTimestamp }
        val archivedMessages =
            messageEntities.map { messageEntity ->
                val messageVariants = variantsByTimestamp[messageEntity.timestamp].orEmpty()
                VexiaArchivedMessage(
                    baseMessage =
                        messageEntity.toChatMessage().copy(
                            variantCount = messageVariants.size + 1,
                        ),
                    variants = messageVariants.map(VexiaArchivedMessageVariant::fromEntity),
                )
            }
        return VexiaArchivedChat.fromChatHistory(chatHistory, archivedMessages)
    }

    private suspend fun exportVexiaArchiveJsonStream(
        file: File,
        chatHistories: List<ChatHistory>,
    ) {
        AppLogger.d(TAG, "Starting the streaming export, ${chatHistories.size} chats, target=${file.absolutePath}")
        BufferedWriter(
            OutputStreamWriter(FileOutputStream(file), StandardCharsets.UTF_8),
        ).use { writer ->
            writer.append("{\n")
            writer.append("  \"archiveType\": ")
            writer.append(vexiaArchiveJson.encodeToString(VexiaChatArchive.ARCHIVE_TYPE))
            writer.append(",\n")
            writer.append("  \"formatVersion\": ${VexiaChatArchive.CURRENT_FORMAT_VERSION},\n")
            writer.append("  \"exportedAt\": ${System.currentTimeMillis()},\n")
            writer.append("  \"chats\": [")

            chatHistories.forEachIndexed { index, chatHistory ->
                val archivedChat = buildVexiaArchivedChat(chatHistory)
                if (index == 0) {
                    writer.append('\n')
                } else {
                    writer.append(",\n")
                }
                writer.append(vexiaArchiveJson.encodeToString(archivedChat))
                writer.flush()
                if ((index + 1) % 20 == 0 || index == chatHistories.lastIndex) {
                    AppLogger.d(
                        TAG,
                        "Streaming export progress: ${index + 1}/${chatHistories.size}, chatId=${archivedChat.id}, messages=${archivedChat.messages.size}",
                    )
                }
            }

            if (chatHistories.isNotEmpty()) {
                writer.append('\n')
            }
            writer.append("  ]\n")
            writer.append("}\n")
        }
        AppLogger.d(TAG, "Streaming export finished, ${chatHistories.size} chats, target=${file.absolutePath}")
    }

    private suspend fun exportVexiaArchiveCsvStream(
        file: File,
        chatHistories: List<ChatHistory>,
    ) {
        AppLogger.d(TAG, "Starting the CSV export, ${chatHistories.size} chats, target=${file.absolutePath}")
        BufferedWriter(
            OutputStreamWriter(FileOutputStream(file), StandardCharsets.UTF_8),
        ).use { writer ->
            ChatHistoryCsv.writeHeader(writer)
            chatHistories.forEachIndexed { index, chatHistory ->
                val archivedChat = buildVexiaArchivedChat(chatHistory)
                ChatHistoryCsv.writeChat(writer, archivedChat)
                archivedChat.messages.forEachIndexed { messageIndex, archivedMessage ->
                    ChatHistoryCsv.writeMessage(
                        writer = writer,
                        chatId = archivedChat.id,
                        orderIndex = messageIndex,
                        message = archivedMessage.baseMessage,
                    )
                    archivedMessage.variants.forEach { variant ->
                        ChatHistoryCsv.writeVariant(
                            writer = writer,
                            chatId = archivedChat.id,
                            messageTimestamp = archivedMessage.baseMessage.timestamp,
                            variant = variant,
                        )
                    }
                }
                writer.flush()
                if ((index + 1) % 20 == 0 || index == chatHistories.lastIndex) {
                    AppLogger.d(
                        TAG,
                        "CSV export progress: ${index + 1}/${chatHistories.size}, chatId=${archivedChat.id}, messages=${archivedChat.messages.size}",
                    )
                }
            }
        }
        AppLogger.d(TAG, "CSV export finished, ${chatHistories.size} chats, target=${file.absolutePath}")
    }

    private fun <T> decodeStreamElement(
        reader: JsonReader,
        decode: (String) -> T,
    ): T {
        val element = Streams.parse(reader)
        return decode(element.toString())
    }

    private suspend fun consumeImportedChat(
        imported: StreamImportedChat,
        existingIds: MutableSet<String>,
        counters: ImportCounters,
        importedIndex: Int,
    ) {
        when (imported) {
            is StreamImportedChat.Archive -> {
                val archivedChat = imported.chat
                if (archivedChat.messages.isEmpty()) {
                    counters.skippedCount++
                    AppLogger.w(TAG, "Streaming import skipped an empty archived chat: index=$importedIndex, chatId=${archivedChat.id}")
                    return
                }

                val existed = existingIds.contains(archivedChat.id)
                if (existed) {
                    counters.updatedCount++
                } else {
                    counters.newCount++
                    existingIds.add(archivedChat.id)
                }

                saveArchivedChat(archivedChat)

                if (importedIndex % 20 == 0) {
                    AppLogger.d(
                        TAG,
                        "Streaming import progress: index=$importedIndex, archive chatId=${archivedChat.id}, messages=${archivedChat.messages.size}, new=${counters.newCount}, updated=${counters.updatedCount}, skipped=${counters.skippedCount}",
                    )
                }
            }

            is StreamImportedChat.Legacy -> {
                val chatHistory = imported.history
                if (chatHistory.messages.isEmpty()) {
                    counters.skippedCount++
                    AppLogger.w(TAG, "Streaming import skipped an empty chat: index=$importedIndex, chatId=${chatHistory.id}")
                    return
                }

                val existed = existingIds.contains(chatHistory.id)
                if (existed) {
                    counters.updatedCount++
                } else {
                    counters.newCount++
                    existingIds.add(chatHistory.id)
                }

                saveChatHistory(chatHistory)

                if (importedIndex % 20 == 0) {
                    AppLogger.d(
                        TAG,
                        "Streaming import progress: index=$importedIndex, legacy chatId=${chatHistory.id}, messages=${chatHistory.messages.size}, new=${counters.newCount}, updated=${counters.updatedCount}, skipped=${counters.skippedCount}",
                    )
                }
            }
        }
    }

    private suspend fun importVexiaChatHistoriesStream(
        inputStream: InputStream,
        existingIds: MutableSet<String>,
    ): ChatImportResult {
        val counters = ImportCounters()
        var importedIndex = 0

        JsonReader(InputStreamReader(inputStream, StandardCharsets.UTF_8)).use { reader ->
            reader.isLenient = true
            when (reader.peek()) {
                JsonToken.END_DOCUMENT -> {
                    throw Exception(context.getString(R.string.chat_history_imported_file_empty))
                }

                JsonToken.BEGIN_OBJECT -> {
                    AppLogger.d(TAG, "Vexia archive object detected, starting the streaming import")
                    reader.beginObject()
                    while (reader.hasNext()) {
                        when (reader.nextName()) {
                            "chats" -> {
                                reader.beginArray()
                                while (reader.hasNext()) {
                                    importedIndex++
                                    val archivedChat =
                                        decodeStreamElement(reader) {
                                            vexiaArchiveJson.decodeFromString<VexiaArchivedChat>(it)
                                        }
                                    consumeImportedChat(
                                        StreamImportedChat.Archive(archivedChat),
                                        existingIds,
                                        counters,
                                        importedIndex,
                                    )
                                }
                                reader.endArray()
                            }

                            else -> reader.skipValue()
                        }
                    }
                    reader.endObject()
                }

                JsonToken.BEGIN_ARRAY -> {
                    AppLogger.d(TAG, "Legacy chat array detected, starting the streaming import")
                    reader.beginArray()
                    while (reader.hasNext()) {
                        importedIndex++
                        val chatHistory =
                            decodeStreamElement(reader) {
                                vexiaArchiveJson.decodeFromString<ChatHistory>(it)
                            }
                        consumeImportedChat(
                            StreamImportedChat.Legacy(chatHistory),
                            existingIds,
                            counters,
                            importedIndex,
                        )
                    }
                    reader.endArray()
                }

                else -> {
                    throw Exception(context.getString(R.string.chat_history_parse_backup_failed, "unexpected json token"))
                }
            }
        }

        AppLogger.d(
            TAG,
            "Streaming import finished: total=$importedIndex, new=${counters.newCount}, updated=${counters.updatedCount}, skipped=${counters.skippedCount}",
        )
        return ChatImportResult(counters.newCount, counters.updatedCount, counters.skippedCount)
    }

    init {
        // make sure the database is initialised
        AppLogger.d(TAG, "ChatHistoryManager starting, preloading the database")
        // kick off database initialisation on its own coroutine scope
        CoroutineScope(Dispatchers.IO).launch {
            try {
                // start with a simple query
                val chats = chatDao.getAllChats().first()
                AppLogger.d(TAG, "Database preloaded, ${chats.size} chats present")
            } catch (e: Exception) {
                AppLogger.e(TAG, "Database preload failed", e)
            }
        }
    }

    // mutex that serialises the writes
    private val globalMutex = Mutex()
    private val chatMutexes = ConcurrentHashMap<String, Mutex>()

    private fun chatMutex(chatId: String): Mutex {
        return chatMutexes.getOrPut(chatId) { Mutex() }
    }

    // DataStore keys
    private object PreferencesKeys {
        val CURRENT_CHAT_ID = stringPreferencesKey("current_chat_id")
    }

    // helper: turn a ChatEntity into a ChatHistory
    private fun ChatEntity.toChatHistory(): ChatHistory {
        val createdAt = Instant.ofEpochMilli(this.createdAt)
            .atZone(ZoneId.systemDefault())
            .toLocalDateTime()

        val updatedAt = Instant.ofEpochMilli(this.updatedAt)
            .atZone(ZoneId.systemDefault())
            .toLocalDateTime()

        return ChatHistory(
            id = this.id,
            title = this.title,
            messages = emptyList(), // messages stay unloaded to keep the sidebar fast
            createdAt = createdAt,
            updatedAt = updatedAt,
            inputTokens = this.inputTokens,
            outputTokens = this.outputTokens,
            currentWindowSize = this.currentWindowSize,
            group = this.group, // map the group field
            displayOrder = this.displayOrder,
            workspace = this.workspace, // map the workspace field
            workspaceEnv = this.workspaceEnv, // map the workspaceEnv field
            parentChatId = this.parentChatId, // map the parentChatId field
            characterCardName = this.characterCardName, // map the characterCardName field
            characterGroupId = this.characterGroupId, // map the characterGroupId field
            locked = this.locked,
            pinned = this.pinned
        )
    }

    // every chat history, mapped to the ChatHistory the UI layer takes
    private val _chatHistoriesFlow: Flow<List<ChatHistory>> =
        // stay on the raw Flow so database changes refresh automatically
        chatDao.getAllChats().map { chatEntities ->
            // AppLogger.d(TAG, "loading the chat list, ${chatEntities.size} chats")

            // withContext moves the work to the IO dispatcher
            kotlinx.coroutines.withContext(Dispatchers.IO) {
                chatEntities.map { it.toChatHistory() }
            }
        }

    // expose it as a StateFlow
    val chatHistoriesFlow =
        _chatHistoriesFlow.stateIn(
            CoroutineScope(Dispatchers.IO + SupervisorJob()),
            SharingStarted.Lazily,
            emptyList()
        )

    /** Reads persisted metadata for a specific chat without subscribing to the UI cache. */
    suspend fun getChatHistorySnapshot(chatId: String): ChatHistory? =
        withContext(Dispatchers.IO) {
            chatDao.getChatById(chatId)?.toChatHistory()
        }

    suspend fun getTotalChatCount(): Int {
        return withContext(Dispatchers.IO) { chatDao.getTotalChatCount() }
    }

    suspend fun getTotalMessageCount(): Int {
        return withContext(Dispatchers.IO) { messageDao.getTotalMessageCount() }
    }

    suspend fun getMessageCountsByChatId(): Map<String, Int> {
        return withContext(Dispatchers.IO) {
            try {
                messageDao.getMessageCountsByChatId().associate { it.chatId to it.count }
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to get message counts by chatId", e)
                emptyMap()
            }
        }
    }

    // per-character-card chat counts
    val characterCardStatsFlow: Flow<List<CharacterCardChatStats>> =
        chatDao.getCharacterCardChatStats()
    val characterGroupStatsFlow: Flow<List<CharacterGroupChatStats>> =
        chatDao.getCharacterGroupChatStats()

    /**
     * Filter the chat history by character card
     * @param characterCardName the character card name
     * @param isDefault whether this is the default card
     * @return the filtered chat history Flow
     */
    fun getChatHistoriesByCharacterCard(
        characterCardName: String,
        isDefault: Boolean
    ): Flow<List<ChatHistory>> {
        val sourceFlow = if (isDefault) {
            // default card: chats with this card name plus every chat whose characterCardName is null
            chatDao.getChatsByCharacterCardOrNull(characterCardName)
        } else {
            // other cards: only the chats with this card name
            chatDao.getChatsByCharacterCard(characterCardName)
        }

        return sourceFlow.map { chatEntities ->
            kotlinx.coroutines.withContext(Dispatchers.IO) {
                chatEntities.map { it.toChatHistory() }
            }
        }
    }

    // the current chat id
    private val _currentChatIdFlow: Flow<String?> =
        context.currentChatIdDataStore.data
            .catch { exception ->
                if (exception is IOException) {
                    emit(emptyPreferences())
                } else {
                    throw exception
                }
            }
            .map { preferences -> preferences[PreferencesKeys.CURRENT_CHAT_ID] }

    // expose it as a StateFlow
    val currentChatIdFlow =
        _currentChatIdFlow.stateIn(
            CoroutineScope(Dispatchers.IO + SupervisorJob()),
            SharingStarted.Lazily,
            null
        )

    private fun validateArchivedMessageVariants(
        message: ChatMessage,
        variants: List<VexiaArchivedMessageVariant>,
    ) {
        if (variants.isEmpty()) {
            return
        }

        require(message.sender == "ai") {
            "Only AI messages can contain archived variants"
        }
        require(message.selectedVariantIndex >= 0) {
            "Selected variant index must not be negative for message ${message.timestamp}"
        }

        val variantIndices = variants.map { it.variantIndex }
        require(variantIndices.all { it > 0 }) {
            "Variant indices must be positive for message ${message.timestamp}"
        }
        require(variantIndices.distinct().size == variantIndices.size) {
            "Duplicate variant indices found for message ${message.timestamp}"
        }
        require(
            message.selectedVariantIndex == 0 ||
                variantIndices.contains(message.selectedVariantIndex),
        ) {
            "Selected variant ${message.selectedVariantIndex} is missing for message ${message.timestamp}"
        }
    }

    private suspend fun saveChatHistoryInternal(
        history: ChatHistory,
        variantsByTimestamp: Map<Long, List<VexiaArchivedMessageVariant>> = emptyMap(),
    ) {
        chatMutex(history.id).withLock {
            try {
                // build the chat entity
                val chatEntity = ChatEntity.fromChatHistory(history)

                // save the chat entity
                chatDao.insertChat(chatEntity)

                // drop the chat existing messages first
                messageDao.deleteAllMessagesForChat(chatEntity.id)
                messageVariantDao.deleteAllVariantsForChat(chatEntity.id)

                // insert every message in one batch
                val messageEntities =
                    history.messages.mapIndexed { index, message ->
                        val archivedVariants =
                            variantsByTimestamp[message.timestamp]
                                .orEmpty()
                                .sortedBy { it.variantIndex }
                        if (archivedVariants.isNotEmpty()) {
                            validateArchivedMessageVariants(message, archivedVariants)
                        }
                        MessageEntity.fromChatMessage(
                            chatEntity.id,
                            if (archivedVariants.isEmpty()) {
                                message.copy(selectedVariantIndex = 0, variantCount = 1)
                            } else {
                                message.copy(variantCount = archivedVariants.size + 1)
                            },
                            index,
                        )
                    }
                messageDao.insertMessages(messageEntities)

                val variantEntities =
                    history.messages.flatMap { message ->
                        variantsByTimestamp[message.timestamp]
                            .orEmpty()
                            .sortedBy { it.variantIndex }
                            .map { variant ->
                                variant.toEntity(
                                    chatId = chatEntity.id,
                                    messageTimestamp = message.timestamp,
                                )
                            }
                    }
                if (variantEntities.isNotEmpty()) {
                    messageVariantDao.insertVariants(variantEntities)
                }
            } catch (e: Exception) {
                throw e
            }
        }
    }

    // save the chat history
    suspend fun saveChatHistory(history: ChatHistory) {
        saveChatHistoryInternal(history)
    }

    private suspend fun saveArchivedChat(history: VexiaArchivedChat) {
        val variantsByTimestamp =
            history.messages.associate { archivedMessage ->
                archivedMessage.baseMessage.timestamp to archivedMessage.variants
            }
        saveChatHistoryInternal(history.toChatHistory(), variantsByTimestamp)
    }

    /** Update the chat lock state */
    suspend fun updateChatLocked(chatId: String, locked: Boolean) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatLocked(chatId, locked)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat locked state for chat $chatId", e)
                throw e
            }
        }
    }

    /** Update the chat pinned state */
    suspend fun updateChatPinned(chatId: String, pinned: Boolean) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatPinned(chatId, pinned)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat pinned state for chat $chatId", e)
                throw e
            }
        }
    }

    private suspend fun persistMessageLocked(chatId: String, messageToPersist: ChatMessage): ChatMessage {
        val nextOrderIndex = (messageDao.getMaxOrderIndex(chatId) ?: -1) + 1
        val messageEntity =
            MessageEntity.fromChatMessage(
                chatId = chatId,
                message = messageToPersist,
                orderIndex = nextOrderIndex,
            )
        messageDao.insertMessage(messageEntity)

        chatDao.getChatById(chatId)?.let { chat ->
            chatDao.updateChatMetadata(
                chatId = chatId,
                title = chat.title,
                timestamp = System.currentTimeMillis(),
                inputTokens = chat.inputTokens,
                outputTokens = chat.outputTokens,
                currentWindowSize = chat.currentWindowSize
            )
        }

        return messageToPersist
    }

    private suspend fun resolveAnchoredMessageLocked(
        chatId: String,
        message: ChatMessage,
        beforeTimestamp: Long?,
        afterTimestamp: Long?,
    ): ChatMessage? {
        if (beforeTimestamp == null && afterTimestamp == null) {
            val hasAnyMessages = messageDao.existsAnyMessage(chatId)
            return if (hasAnyMessages) {
                AppLogger.w(TAG, "No insertion anchor, refusing to insert into a non-empty chat: chatId=$chatId")
                null
            } else {
                message
            }
        }

        val beforeMessage =
            when {
                beforeTimestamp != null -> chatContentDao.getMessageByTimestamp(chatId, beforeTimestamp)
                afterTimestamp != null ->
                    chatContentDao
                        .getMessagesForChatBeforeTimestampExclusiveDesc(
                            chatId,
                            afterTimestamp,
                            1,
                        ).firstOrNull()

                else -> null
            }
        val afterMessage =
            when {
                beforeTimestamp != null && afterTimestamp == null ->
                    chatContentDao
                        .getMessagesForChatAfterTimestampExclusiveAsc(
                            chatId,
                            beforeTimestamp,
                            1,
                        ).firstOrNull()
                afterTimestamp != null -> chatContentDao.getMessageByTimestamp(chatId, afterTimestamp)
                else -> null
            }

        if (beforeTimestamp != null && beforeMessage == null) {
            AppLogger.w(
                TAG,
                "Insert failed, the before anchor is missing: chatId=$chatId, beforeTimestamp=$beforeTimestamp",
            )
            return null
        }
        if (afterTimestamp != null && afterMessage == null) {
            AppLogger.w(
                TAG,
                "Insert failed, the after anchor is missing: chatId=$chatId, afterTimestamp=$afterTimestamp",
            )
            return null
        }

        val actualBeforeTimestamp = beforeMessage?.timestamp
        val actualAfterTimestamp = afterMessage?.timestamp

        if (
            actualBeforeTimestamp != null &&
            actualAfterTimestamp != null &&
            actualBeforeTimestamp >= actualAfterTimestamp
        ) {
            AppLogger.w(
                TAG,
                "Insert failed, the anchors are in the wrong order: chatId=$chatId, before=$actualBeforeTimestamp, after=$actualAfterTimestamp",
            )
            return null
        }

        return when {
            actualBeforeTimestamp != null && actualAfterTimestamp != null -> {
                if (actualAfterTimestamp - actualBeforeTimestamp <= 1L) {
                    AppLogger.w(
                        TAG,
                        "Insert failed, the anchors are too close together: chatId=$chatId, before=$actualBeforeTimestamp, after=$actualAfterTimestamp",
                    )
                    null
                } else {
                    message.copy(
                        timestamp =
                            actualBeforeTimestamp +
                                (actualAfterTimestamp - actualBeforeTimestamp) / 2L,
                    )
                }
            }

            actualBeforeTimestamp != null -> {
                message.copy(timestamp = actualBeforeTimestamp + 1L)
            }

            actualAfterTimestamp != null -> {
                message.copy(timestamp = actualAfterTimestamp - 1L)
            }

            else -> message
        }
    }

    suspend fun addSummaryMessageBetweenSliceNeighbors(
        chatId: String,
        message: ChatMessage,
        beforeTimestamp: Long?,
        afterTimestamp: Long?,
    ): ChatMessage? {
        chatMutex(chatId).withLock {
            try {
                val beforeMessage =
                    when {
                        beforeTimestamp != null -> chatContentDao.getMessageByTimestamp(chatId, beforeTimestamp)
                        afterTimestamp != null ->
                            chatContentDao
                                .getMessagesForChatBeforeTimestampExclusiveDesc(
                                    chatId,
                                    afterTimestamp,
                                    1,
                                ).firstOrNull()
                        else -> null
                    }
                val afterMessage =
                    when {
                        beforeTimestamp != null && afterTimestamp == null ->
                            chatContentDao
                                .getMessagesForChatAfterTimestampExclusiveAsc(
                                    chatId,
                                    beforeTimestamp,
                                    1,
                                ).firstOrNull()
                        afterTimestamp != null -> chatContentDao.getMessageByTimestamp(chatId, afterTimestamp)
                        else -> null
                    }

                if (beforeMessage?.sender == "summary" || afterMessage?.sender == "summary") {
                    AppLogger.w(
                        TAG,
                        "The neighbours are already summaries, insert cancelled: chatId=$chatId, before=${beforeMessage?.timestamp}, after=${afterMessage?.timestamp}",
                    )
                    return null
                }

                val messageToPersist =
                    resolveAnchoredMessageLocked(
                        chatId = chatId,
                        message = message,
                        beforeTimestamp = beforeTimestamp,
                        afterTimestamp = afterTimestamp,
                    ) ?: return null
                return persistMessageLocked(chatId, messageToPersist)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to add summary message between slice neighbors for chat $chatId", e)
                throw e
            }
        }
    }

    // add one message and return what was persisted
    suspend fun addMessage(chatId: String, message: ChatMessage): ChatMessage {
        chatMutex(chatId).withLock {
            try {
                return persistMessageLocked(chatId, message)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to add message for chat $chatId", e)
                throw e
            }
        }
    }

    /**
     * Bulk update chat order and grouping
     * @param updatedHistories the ChatHistory entries carrying the updates
     */
    suspend fun updateChatOrderAndGroup(updatedHistories: List<ChatHistory>) {
        globalMutex.withLock {
            try {
                val timestamp = System.currentTimeMillis()
                val entitiesToUpdate = updatedHistories.map { history ->
                    // Find the original entity to keep other fields intact
                    val originalEntity = chatDao.getChatById(history.id)
                    originalEntity?.copy(
                        displayOrder = history.displayOrder,
                        group = history.group,
                        updatedAt = timestamp
                    ) ?: ChatEntity.fromChatHistory(history.copy(updatedAt = LocalDateTime.now()))
                }
                chatDao.updateChats(entitiesToUpdate)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat order and group", e)
                throw e
            }
        }
    }

    /**
     * Rename a group
     * @param oldName the current group name
     * @param newName the new group name
     * @param characterCardName the card name; null updates every group with that name
     */
    suspend fun updateGroupName(oldName: String, newName: String, characterCardName: String?) {
        globalMutex.withLock {
            try {
                if (characterCardName != null) {
                    // only the groups under this card, in one SQL statement
                    chatDao.updateGroupNameForCharacter(oldName, newName, characterCardName)
                } else {
                    // every group with that name
                    chatDao.updateGroupName(oldName, newName)
                }
            } catch (e: Exception) {
                AppLogger.e(
                    TAG,
                    "Failed to rename group from $oldName to $newName (character: $characterCardName)",
                    e
                )
                throw e
            }
        }
    }

    /**
     * Delete a group
     * @param groupName the group to delete
     * @param deleteChats whether the chats in the group go too
     * @param characterCardName the card name; null deletes every group with that name
     */
    suspend fun deleteGroup(groupName: String, deleteChats: Boolean, characterCardName: String?) {
        globalMutex.withLock {
            try {
                if (characterCardName != null) {
                    // only the groups under this card, in one SQL statement
                    if (deleteChats) {
                        chatDao.deleteChatsInGroupForCharacter(groupName, characterCardName)
                        // locked chats are kept, only their group is cleared
                        chatDao.removeGroupFromLockedChatsForCharacter(groupName, characterCardName)
                    } else {
                        chatDao.removeGroupFromChatsForCharacter(groupName, characterCardName)
                    }
                } else {
                    // delete every group with that name
                    if (deleteChats) {
                        chatDao.deleteChatsInGroup(groupName)
                        // locked chats are kept, only their group is cleared
                        chatDao.removeGroupFromLockedChats(groupName)
                    } else {
                        chatDao.removeGroupFromChats(groupName)
                    }
                }
            } catch (e: Exception) {
                AppLogger.e(
                    TAG,
                    "Failed to delete group $groupName (deleteChats: $deleteChats, character: $characterCardName)",
                    e
                )
                throw e
            }
        }
    }

    /**
     * Delete a single message.
     * @param chatId the chat id
     * @param timestamp the message timestamp
     */
    suspend fun deleteMessage(chatId: String, timestamp: Long) {
        chatMutex(chatId).withLock {
            try {
                AppLogger.d(TAG, "Deleting the message from the database. ChatId: $chatId, Timestamp: $timestamp")
                messageVariantDao.deleteVariantsForMessage(chatId, timestamp)
                messageDao.deleteMessageByTimestamp(chatId, timestamp)
                AppLogger.d(TAG, "Message deleted from the database.")

                // Update chat metadata
                chatDao.getChatById(chatId)?.let { chat ->
                    chatDao.updateChatMetadata(
                        chatId = chatId,
                        title = chat.title,
                        timestamp = System.currentTimeMillis(),
                        inputTokens = chat.inputTokens,
                        outputTokens = chat.outputTokens,
                        currentWindowSize = chat.currentWindowSize
                    )
                }
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to delete message with timestamp $timestamp for chat $chatId", e)
                throw e
            }
        }
    }

    suspend fun deleteMessageVariant(
        chatId: String,
        messageTimestamp: Long,
        variantIndex: Int,
    ) {
        chatMutex(chatId).withLock {
            try {
                val baseMessage =
                    chatContentDao.getMessageByTimestamp(chatId, messageTimestamp)
                        ?: throw IllegalArgumentException(
                            "Message $messageTimestamp does not exist in chat $chatId",
                        )
                if (baseMessage.sender != "ai") {
                    throw IllegalArgumentException("Only AI messages can delete variants")
                }

                val variants =
                    chatContentDao.getVariantsForMessage(chatId, messageTimestamp)
                        .sortedBy { it.variantIndex }
                if (variants.isEmpty()) {
                    throw IllegalStateException("Message $messageTimestamp has no deletable variants")
                }

                if (variantIndex == 0) {
                    val replacementVariant =
                        variants.firstOrNull()
                            ?: throw IllegalStateException(
                                "Message $messageTimestamp has no replacement variant",
                            )
                    val promotedBaseMessage =
                        baseMessage.copy(
                            content = replacementVariant.content,
                            roleName = replacementVariant.roleName.ifBlank { baseMessage.roleName },
                            selectedVariantIndex = 0,
                            provider = replacementVariant.provider,
                            modelName = replacementVariant.modelName,
                            inputTokens = replacementVariant.inputTokens,
                            outputTokens = replacementVariant.outputTokens,
                            cachedInputTokens = replacementVariant.cachedInputTokens,
                            sentAt = replacementVariant.sentAt,
                            outputDurationMs = replacementVariant.outputDurationMs,
                            waitDurationMs = replacementVariant.waitDurationMs,
                            completedAt = replacementVariant.completedAt,
                        )
                    messageDao.updateMessage(promotedBaseMessage)
                    messageVariantDao.deleteVariant(
                        chatId = chatId,
                        messageTimestamp = messageTimestamp,
                        variantIndex = replacementVariant.variantIndex,
                    )
                    variants
                        .asSequence()
                        .filter { it.variantIndex > replacementVariant.variantIndex }
                        .forEach { variant ->
                            messageVariantDao.updateVariant(
                                variant.copy(variantIndex = variant.variantIndex - 1),
                            )
                        }
                } else {
                    val targetVariant =
                        variants.firstOrNull { it.variantIndex == variantIndex }
                            ?: throw IllegalArgumentException(
                                "Variant $variantIndex does not exist for message $messageTimestamp",
                            )
                    messageVariantDao.deleteVariant(
                        chatId = chatId,
                        messageTimestamp = messageTimestamp,
                        variantIndex = targetVariant.variantIndex,
                    )
                    variants
                        .asSequence()
                        .filter { it.variantIndex > targetVariant.variantIndex }
                        .forEach { variant ->
                            messageVariantDao.updateVariant(
                                variant.copy(variantIndex = variant.variantIndex - 1),
                            )
                        }
                    val newSelectedVariantIndex =
                        when {
                            variants.any { it.variantIndex > targetVariant.variantIndex } -> targetVariant.variantIndex
                            else -> (targetVariant.variantIndex - 1).coerceAtLeast(0)
                        }
                    messageDao.updateSelectedVariantIndex(
                        chatId = chatId,
                        timestamp = messageTimestamp,
                        selectedVariantIndex = newSelectedVariantIndex,
                    )
                }

                chatDao.getChatById(chatId)?.let { chat ->
                    chatDao.updateChatMetadata(
                        chatId = chatId,
                        title = chat.title,
                        timestamp = System.currentTimeMillis(),
                        inputTokens = chat.inputTokens,
                        outputTokens = chat.outputTokens,
                        currentWindowSize = chat.currentWindowSize,
                    )
                }
            } catch (e: Exception) {
                AppLogger.e(
                    TAG,
                    "Failed to delete variant $variantIndex for message $messageTimestamp in chat $chatId",
                    e,
                )
                throw e
            }
        }
    }

    // update an existing message
    suspend fun updateMessage(chatId: String, message: ChatMessage) {
        chatMutex(chatId).withLock {
            try {
                // find the matching entity
                val existingMessage = chatContentDao.getMessageByTimestamp(chatId, message.timestamp)

                if (existingMessage != null) {
                    if (message.selectedVariantIndex > 0) {
                        val existingVariant =
                            chatContentDao.getVariantForMessage(
                                chatId,
                                message.timestamp,
                                message.selectedVariantIndex,
                            ) ?: throw IllegalStateException(
                                "Missing variant ${message.selectedVariantIndex} for message ${message.timestamp}",
                            )
                        messageVariantDao.updateVariant(
                            MessageVariantEntity.fromChatMessage(
                                chatId = chatId,
                                messageTimestamp = message.timestamp,
                                variantIndex = message.selectedVariantIndex,
                                message = message,
                                variantId = existingVariant.variantId,
                            )
                        )
                        messageDao.updateSelectedVariantIndex(
                            chatId,
                            message.timestamp,
                            message.selectedVariantIndex,
                        )
                        chatDao.getChatById(chatId)?.let { chat ->
                            chatDao.updateChatMetadata(
                                chatId = chatId,
                                title = chat.title,
                                timestamp = System.currentTimeMillis(),
                                inputTokens = chat.inputTokens,
                                outputTokens = chat.outputTokens,
                                currentWindowSize = chat.currentWindowSize
                            )
                        }
                        return@withLock
                    }

                    val shouldUpdateChatMetadata =
                        message.contentStream == null ||
                            (existingMessage.content.isEmpty() && message.content.isNotEmpty())
                    val updatedMessageEntity =
                        MessageEntity.fromChatMessage(
                            chatId = chatId,
                            message = message,
                            orderIndex = existingMessage.orderIndex,
                            messageId = existingMessage.messageId
                        )
                    messageDao.updateMessage(updatedMessageEntity)

                    if (shouldUpdateChatMetadata) {
                        // bump the chat metadata timestamp
                        val chat = chatDao.getChatById(chatId)
                        if (chat != null) {
                            chatDao.updateChatMetadata(
                                chatId = chatId,
                                title = chat.title,
                                timestamp = System.currentTimeMillis(),
                                inputTokens = chat.inputTokens,
                                outputTokens = chat.outputTokens,
                                currentWindowSize = chat.currentWindowSize
                            )
                        }
                    }
                } else {
                    // with no existing message, insert one (never call addMessage recursively while holding this mutex)
                    val nextOrderIndex = (messageDao.getMaxOrderIndex(chatId) ?: -1) + 1
                    val messageEntity = MessageEntity.fromChatMessage(
                        chatId = chatId,
                        message = message,
                        orderIndex = nextOrderIndex,
                    )
                    messageDao.insertMessage(messageEntity)

                    // update the chat metadata
                    val chat = chatDao.getChatById(chatId)
                    if (chat != null) {
                        chatDao.updateChatMetadata(
                            chatId = chatId,
                            title = chat.title,
                            timestamp = System.currentTimeMillis(),
                            inputTokens = chat.inputTokens,
                            outputTokens = chat.outputTokens,
                            currentWindowSize = chat.currentWindowSize
                        )
                    }
                }
            } catch (e: Exception) {
                throw e
            }
        }
    }

    suspend fun setMessageFavorite(chatId: String, timestamp: Long, isFavorite: Boolean) {
        chatMutex(chatId).withLock {
            try {
                val existingMessage =
                    chatContentDao.getMessageByTimestamp(chatId, timestamp) ?: return@withLock
                if (existingMessage.isFavorite == isFavorite) {
                    return@withLock
                }
                messageDao.updateMessageFavorite(chatId, timestamp, isFavorite)
            } catch (e: Exception) {
                AppLogger.e(
                    TAG,
                    "Failed to update favorite state for message $timestamp in chat $chatId",
                    e,
                )
                throw e
            }
        }
    }

    suspend fun addMessageVariant(
        chatId: String,
        messageTimestamp: Long,
        message: ChatMessage,
    ): AddedMessageVariant {
        return chatMutex(chatId).withLock {
            val baseMessage =
                chatContentDao.getMessageByTimestamp(chatId, messageTimestamp)
                    ?: throw IllegalArgumentException("Message $messageTimestamp does not exist in chat $chatId")
            if (baseMessage.sender != "ai") {
                throw IllegalArgumentException("Only AI messages can have regenerated variants")
            }
            val nextVariantIndex =
                chatContentDao.getVariantsForMessage(chatId, messageTimestamp).size + 1
            val variant =
                MessageVariantEntity.fromChatMessage(
                    chatId = chatId,
                    messageTimestamp = messageTimestamp,
                    variantIndex = nextVariantIndex,
                    message = message.copy(selectedVariantIndex = nextVariantIndex, variantCount = nextVariantIndex),
                )
            messageVariantDao.insertVariant(variant)
            val persistedMessage = variant.applyTo(baseMessage.toChatMessage(), nextVariantIndex)
            messageDao.updateSelectedVariantIndex(chatId, messageTimestamp, nextVariantIndex)
            chatDao.getChatById(chatId)?.let { chat ->
                chatDao.updateChatMetadata(
                    chatId = chatId,
                    title = chat.title,
                    timestamp = System.currentTimeMillis(),
                    inputTokens = chat.inputTokens,
                    outputTokens = chat.outputTokens,
                    currentWindowSize = chat.currentWindowSize
                )
            }
            AddedMessageVariant(
                selectedVariantIndex = nextVariantIndex,
                message = persistedMessage,
            )
        }
    }

    suspend fun selectMessageVariant(
        chatId: String,
        messageTimestamp: Long,
        selectedVariantIndex: Int,
    ) {
        chatMutex(chatId).withLock {
            chatContentDao.getMessageByTimestamp(chatId, messageTimestamp)
                ?: throw IllegalArgumentException("Message $messageTimestamp does not exist in chat $chatId")
            if (selectedVariantIndex > 0) {
                chatContentDao.getVariantForMessage(chatId, messageTimestamp, selectedVariantIndex)
                    ?: throw IllegalArgumentException(
                        "Variant $selectedVariantIndex does not exist for message $messageTimestamp",
                    )
            }
            messageDao.updateSelectedVariantIndex(chatId, messageTimestamp, selectedVariantIndex)
        }
    }

    /**
     * Delete every message after the given timestamp. Requires the matching @Query in MessageDao.
     *
     * Example:
     * ```
     * @Query("DELETE FROM messages WHERE chatId = :chatId AND timestamp >= :timestamp")
     * suspend fun deleteMessagesFrom(chatId: String, timestamp: Long)
     * ```
     */
    suspend fun deleteMessagesFrom(chatId: String, timestamp: Long) {
        chatMutex(chatId).withLock {
            try {
                AppLogger.d(TAG, "Deleting messages from the database. ChatId: $chatId, Timestamp >=: $timestamp")
                messageVariantDao.deleteVariantsFrom(chatId, timestamp)
                messageDao.deleteMessagesFrom(chatId, timestamp)
                AppLogger.d(TAG, "Later messages deleted from the database.")
                // bump the chat metadata timestamp
                chatDao.getChatById(chatId)?.let { chat ->
                    chatDao.updateChatMetadata(
                        chatId = chatId,
                        title = chat.title,
                        timestamp = System.currentTimeMillis(),
                        inputTokens = chat.inputTokens,
                        outputTokens = chat.outputTokens,
                        currentWindowSize = chat.currentWindowSize
                    )
                }
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to delete the messages from $timestamp on for chat $chatId", e)
                throw e
            }
        }
    }

    /**
     * Clear every message in a chat while keeping the chat itself.
     *
     * This requires the matching @Query in MessageDao.
     * ```
     * @Query("DELETE FROM messages WHERE chatId = :chatId")
     * suspend fun deleteAllMessagesForChat(chatId: String)
     * ```
     */
    suspend fun clearChatMessages(chatId: String) {
        chatMutex(chatId).withLock {
            try {
                messageVariantDao.deleteAllVariantsForChat(chatId)
                messageDao.deleteAllMessagesForChat(chatId)
                // update the chat metadata
                chatDao.getChatById(chatId)?.let { chat ->
                    chatDao.updateChatMetadata(
                        chatId = chatId,
                        title = chat.title,
                        timestamp = System.currentTimeMillis(),
                        inputTokens = 0,
                        outputTokens = 0,
                        currentWindowSize = 0
                    )
                }
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to clear the messages of chat $chatId", e)
                throw e
            }
        }
    }

    // update the chat title
    suspend fun updateChatTitle(chatId: String, title: String) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatTitle(chatId, title)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat title for chat $chatId", e)
                throw e
            }
        }
    }

    // update the bound character card
    suspend fun updateChatCharacterCardName(chatId: String, characterCardName: String?) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatCharacterCardName(chatId, characterCardName)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat character card for chat $chatId", e)
                throw e
            }
        }
    }

    // update the chat token counters
    suspend fun updateChatTokenCounts(
        chatId: String,
        inputTokens: Long,
        outputTokens: Long,
        currentWindowSize: Long
    ) {
        chatMutex(chatId).withLock {
            try {
                val chat = chatDao.getChatById(chatId)
                if (chat != null) {
                    chatDao.updateChatMetadata(
                        chatId = chatId,
                        title = chat.title,
                        timestamp = System.currentTimeMillis(),
                        inputTokens = inputTokens,
                        outputTokens = outputTokens,
                        currentWindowSize = currentWindowSize
                    )
                }
            } catch (e: Exception) {
                throw e
            }
        }
    }

    // set the current chat id
    suspend fun setCurrentChatId(chatId: String) {
        context.currentChatIdDataStore.edit { preferences ->
            preferences[PreferencesKeys.CURRENT_CHAT_ID] = chatId
        }
    }

    // clear the current chat id
    suspend fun clearCurrentChatId() {
        context.currentChatIdDataStore.edit { preferences ->
            preferences.remove(PreferencesKeys.CURRENT_CHAT_ID)
        }
    }

    // does the chat exist?
    suspend fun chatExists(chatId: String): Boolean {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                chatDao.getChatById(chatId) != null
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to check chat existence for chat $chatId", e)
                false
            }
        }
    }

    suspend fun canDeleteChatHistory(chatId: String): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val chat = chatDao.getChatById(chatId)
                chat != null && chat.locked != true
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to check whether chat $chatId can be deleted", e)
                false
            }
        }
    }

    // delete a chat history
    suspend fun deleteChatHistory(chatId: String): Boolean {
        chatMutex(chatId).withLock {
            try {
                val chat = chatDao.getChatById(chatId)
                if (chat?.locked == true) {
                    AppLogger.w(TAG, "Chat $chatId is locked; skip deletion")
                    return false
                }
                if (chat == null) {
                    return false
                }
                // delete the chat entity, cascading to its messages
                chatDao.deleteChat(chatId)

                // if this was the current chat, clear the current id
                val currentChatId = currentChatIdFlow.first()
                if (currentChatId == chatId) {
                    context.currentChatIdDataStore.edit { preferences ->
                        preferences.remove(PreferencesKeys.CURRENT_CHAT_ID)
                    }
                }
                return true
            } catch (e: Exception) {
                throw e
            }
        }
    }

    // create a new chat
    suspend fun createNewChat(
        group: String? = null,
        inheritGroupFromChatId: String? = null,
        characterCardName: String? = null,
        characterGroupId: String? = null,
        setAsCurrentChat: Boolean = true
    ): ChatHistory {
        val dateTime = LocalDateTime.now()
        val formattedTime =
            "${dateTime.hour}:${
                dateTime.minute.toString().padStart(2, '0')
            }:${dateTime.second.toString().padStart(2, '0')}"

        val localizedContext = LocaleUtils.getLocalizedContext(context)

        // settle the new chat group
        val finalGroup = when {
            // an explicit group wins
            group != null -> group
            // when inheriting, take the group from the given chat
            inheritGroupFromChatId != null -> {
                chatDao.getChatById(inheritGroupFromChatId)?.group
            }
            // otherwise leave it ungrouped
            else -> null
        }

        val newHistory =
            ChatHistory(
                title = "${localizedContext.getString(R.string.new_conversation)} $formattedTime",
                messages = listOf<ChatMessage>(),
                inputTokens = 0,
                outputTokens = 0,
                group = finalGroup,
                characterCardName = characterCardName, // as passed in; null means no binding
                characterGroupId = characterGroupId // optional character group id
            )

        // save the new chat
        val chatEntity = ChatEntity.fromChatHistory(newHistory)
        chatDao.insertChat(chatEntity)

        // make it the current chat
        if (setAsCurrentChat) {
            setCurrentChatId(newHistory.id)
        }

        return newHistory
    }

    /** Update the chat workspace */
    suspend fun updateChatWorkspace(chatId: String, workspace: String?, workspaceEnv: String?) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatWorkspace(chatId, workspace, workspaceEnv)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat workspace for chat $chatId", e)
                throw e
            }
        }
    }

    suspend fun renameManagedWorkspace(
        chatId: String,
        newWorkspaceName: String
    ): WorkspaceRenameResult {
        chatMutex(chatId).withLock {
            val trimmedName = newWorkspaceName.trim()
            if (trimmedName.isEmpty()) {
                throw IllegalArgumentException(context.getString(R.string.workspace_rename_name_empty))
            }
            if (
                trimmedName == "." ||
                trimmedName == ".." ||
                trimmedName.contains('/') ||
                trimmedName.contains('\\')
            ) {
                throw IllegalArgumentException(context.getString(R.string.workspace_rename_name_invalid))
            }

            val chat = chatDao.getChatById(chatId)
                ?: throw IllegalStateException(context.getString(R.string.workspace_rename_chat_missing))
            val workspacePath = chat.workspace
                ?: throw IllegalStateException(context.getString(R.string.chat_not_bound_to_workspace))
            if (!chat.workspaceEnv.isNullOrBlank()) {
                throw IllegalStateException(
                    context.getString(R.string.workspace_rename_only_managed_supported)
                )
            }

            val workspaceRoot = File(context.filesDir, "workspace").apply { mkdirs() }.canonicalFile
            val sourceDir = File(workspacePath).canonicalFile
            if (!sourceDir.exists() || !sourceDir.isDirectory) {
                throw IllegalStateException(context.getString(R.string.workspace_directory_invalid))
            }
            if (sourceDir.parentFile?.canonicalFile != workspaceRoot) {
                throw IllegalStateException(
                    context.getString(R.string.workspace_rename_only_managed_supported)
                )
            }

            val targetDir = File(workspaceRoot, trimmedName).canonicalFile
            if (targetDir.parentFile?.canonicalFile != workspaceRoot) {
                throw IllegalArgumentException(context.getString(R.string.workspace_rename_name_invalid))
            }
            if (targetDir != sourceDir && targetDir.exists()) {
                throw IllegalArgumentException(context.getString(R.string.workspace_rename_name_exists))
            }

            if (targetDir != sourceDir && !sourceDir.renameTo(targetDir)) {
                throw IOException(context.getString(R.string.workspace_rename_failed))
            }

            chatDao.updateChatTitleAndWorkspace(
                chatId = chatId,
                title = trimmedName,
                workspace = targetDir.absolutePath,
                workspaceEnv = chat.workspaceEnv
            )

            return WorkspaceRenameResult(
                workspacePath = targetDir.absolutePath,
                workspaceEnv = chat.workspaceEnv,
                workspaceName = trimmedName
            )
        }
    }

    // update the chat group
    suspend fun updateChatGroup(chatId: String, group: String?) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatGroup(chatId, group)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat group for chat $chatId", e)
                throw e
            }
        }
    }

    suspend fun getChatTitle(chatId: String): String? {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                chatDao.getChatById(chatId)?.title
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to get chat title for chat $chatId", e)
                null
            }
        }
    }

    // load the chat messages directly
    suspend fun loadChatMessages(chatId: String): List<ChatMessage> {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                // AppLogger.d(TAG, "loading the messages of chat $chatId straight from the database")
                val messageEntities = chatContentDao.getMessagesForChat(chatId)
                // AppLogger.d(TAG, "chat $chatId loaded ${messages.size} messages")
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the chat messages", e)
                emptyList()
            }
        }
    }

    suspend fun loadChatMessages(
        chatId: String,
        order: String? = null,
        limit: Int? = null
    ): List<ChatMessage> {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                val normalizedOrder = order?.trim()?.lowercase()
                val effectiveLimit = limit?.coerceAtLeast(1)

                val messageEntities = when (normalizedOrder) {
                    "desc" -> {
                        if (effectiveLimit != null) {
                            chatContentDao.getMessagesForChatDesc(chatId, effectiveLimit)
                        } else {
                            chatContentDao.getMessagesForChat(chatId).asReversed()
                        }
                    }

                    else -> {
                        if (effectiveLimit != null) {
                            chatContentDao.getMessagesForChatAsc(chatId, effectiveLimit)
                        } else {
                            chatContentDao.getMessagesForChat(chatId)
                        }
                    }
                }

                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the chat messages", e)
                emptyList()
            }
        }
    }

    suspend fun loadChatMessagesRange(
        chatId: String,
        order: String? = null,
        start: Int,
        end: Int,
    ): List<ChatMessage> {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                val normalizedOrder = order?.trim()?.lowercase()
                val limit = end - start + 1

                val messageEntities = when (normalizedOrder) {
                    "desc" -> chatContentDao.getMessagesForChatDescRange(chatId, start, limit)
                    else -> chatContentDao.getMessagesForChatAscRange(chatId, start, limit)
                }

                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the chat message range", e)
                emptyList()
            }
        }
    }

    /** Chats whose content matches a keyword */
    suspend fun searchChatIdsByContent(query: String): Set<String> {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                if (query.isBlank()) {
                    return@withContext emptySet()
                }
                val escapedQuery =
                    query
                        .trim()
                        .replace("\\", "\\\\")
                        .replace("%", "\\%")
                        .replace("_", "\\_")

                val chatIds = messageDao.searchChatIdsByContent(escapedQuery)
                chatIds.toSet()
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to search the chat content: $query", e)
                emptySet()
            }
        }
    }

    /**
     * Create a chat branch
     * @param parentChatId the parent chat id
     * @param upToMessageTimestamp copy messages up to and including this timestamp
     * @return the new branch chat
     */
    suspend fun createBranch(
        parentChatId: String,
        upToMessageTimestamp: Long? = null
    ): ChatHistory {
        return globalMutex.withLock {
            try {
                // load the parent chat
                val parentChat = chatDao.getChatById(parentChatId)
                    ?: throw IllegalArgumentException(context.getString(R.string.chat_history_parent_not_exist, parentChatId))

                val branchEntity =
                    ChatEntity(
                        title = parentChat.title,
                        inputTokens = parentChat.inputTokens,
                        outputTokens = parentChat.outputTokens,
                        currentWindowSize = parentChat.currentWindowSize,
                        group = parentChat.group,
                        workspace = parentChat.workspace,
                        workspaceEnv = parentChat.workspaceEnv,
                        parentChatId = parentChatId,
                        characterCardName = parentChat.characterCardName,
                        characterGroupId = parentChat.characterGroupId,
                        locked = false,
                        pinned = false,
                    )

                chatDao.insertChat(branchEntity)

                val copiedMessageCount =
                    messageDao.countMessagesForChatUpToTimestamp(parentChatId, upToMessageTimestamp)
                if (copiedMessageCount > 0) {
                    messageDao.copyMessagesToChat(
                        sourceChatId = parentChatId,
                        targetChatId = branchEntity.id,
                        upToTimestampInclusive = upToMessageTimestamp,
                    )
                    messageVariantDao.copyVariantsToChat(
                        sourceChatId = parentChatId,
                        targetChatId = branchEntity.id,
                        upToTimestampInclusive = upToMessageTimestamp,
                    )
                }

                val branchHistory = branchEntity.toChatHistory(emptyList())

                // make it the current chat
                setCurrentChatId(branchHistory.id)

                AppLogger.d(
                    TAG,
                    "Branch chat created: ${branchHistory.id}, parent: $parentChatId, messages: $copiedMessageCount"
                )
                branchHistory
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to create the branch chat", e)
                throw e
            }
        }
    }

    /**
     * Every branch of a chat
     * @param parentChatId the parent chat id
     * @return the list of branch chats
     */
    suspend fun getBranches(parentChatId: String): List<ChatHistory> {
        return kotlinx.coroutines.withContext(Dispatchers.IO) {
            try {
                val branchEntities = chatDao.getBranchesByParentId(parentChatId)
                branchEntities.map { entity ->
                    val createdAt = Instant.ofEpochMilli(entity.createdAt)
                        .atZone(ZoneId.systemDefault())
                        .toLocalDateTime()
                    val updatedAt = Instant.ofEpochMilli(entity.updatedAt)
                        .atZone(ZoneId.systemDefault())
                        .toLocalDateTime()

                    ChatHistory(
                        id = entity.id,
                        title = entity.title,
                        messages = emptyList(), // messages stay unloaded for speed
                        createdAt = createdAt,
                        updatedAt = updatedAt,
                        inputTokens = entity.inputTokens,
                        outputTokens = entity.outputTokens,
                        currentWindowSize = entity.currentWindowSize,
                        group = entity.group,
                        displayOrder = entity.displayOrder,
                        workspace = entity.workspace,
                        parentChatId = entity.parentChatId,
                        characterCardName = entity.characterCardName,
                        characterGroupId = entity.characterGroupId,
                        locked = entity.locked,
                        pinned = entity.pinned
                    )
                }
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to get the branch chats: $parentChatId", e)
                emptyList()
            }
        }
    }

    /**
     * Every branch of a chat as a Flow
     * @param parentChatId the parent chat id
     * @return the branch chats Flow
     */
    fun getBranchesFlow(parentChatId: String): Flow<List<ChatHistory>> {
        return chatDao.getBranchesByParentIdFlow(parentChatId).map { branchEntities ->
            branchEntities.map { entity ->
                val createdAt = Instant.ofEpochMilli(entity.createdAt)
                    .atZone(ZoneId.systemDefault())
                    .toLocalDateTime()
                val updatedAt = Instant.ofEpochMilli(entity.updatedAt)
                    .atZone(ZoneId.systemDefault())
                    .toLocalDateTime()

                ChatHistory(
                    id = entity.id,
                    title = entity.title,
                    messages = emptyList(), // messages stay unloaded for speed
                    createdAt = createdAt,
                    updatedAt = updatedAt,
                    inputTokens = entity.inputTokens,
                    outputTokens = entity.outputTokens,
                    currentWindowSize = entity.currentWindowSize,
                    group = entity.group,
                    displayOrder = entity.displayOrder,
                    workspace = entity.workspace,
                    parentChatId = entity.parentChatId,
                    characterCardName = entity.characterCardName,
                    characterGroupId = entity.characterGroupId,
                    locked = entity.locked,
                    pinned = entity.pinned
                )
            }
        }
    }

    /**
     * Export the selected chats into the Download/Vexia directory.
     * @param selectedChatIds the chat ids to export; must not be empty
     * @param format the export format
     * @param onProgress progress callback for long exports
     * @return the export result, null on failure
     */
    suspend fun exportChatHistoriesToDownloads(
        selectedChatIds: Set<String>,
        format: ExportFormat,
        onProgress: ((ChatExportProgress) -> Unit)?,
    ): ChatExportResult? =
        withContext(Dispatchers.IO) {
            var pendingExportFile: File? = null
            try {
                require(selectedChatIds.isNotEmpty()) { "At least one chat must be selected for export." }
                val chatHistoriesBasic = chatHistoriesFlow.first().filter { it.id in selectedChatIds }
                if (chatHistoriesBasic.isEmpty()) {
                    AppLogger.w(TAG, "The selected chats no longer exist, export cancelled")
                    return@withContext null
                }
                val exportedChatIds = chatHistoriesBasic.map { it.id }.toSet()
                val isTextExportFormat = format == ExportFormat.HTML || format == ExportFormat.TXT
                val textCharacterCountsByChat = if (isTextExportFormat) {
                    chatContentDao.getSelectedContentCharacterCountsByChat().filter {
                        it.chatId in exportedChatIds
                    }
                } else {
                    emptyList()
                }
                val totalTextCharacters = textCharacterCountsByChat.sumOf { it.contentCharacterCount }
                val useStreamingTextExport =
                    isTextExportFormat &&
                        totalTextCharacters >= TEXT_EXPORT_STREAMING_THRESHOLD_CHARACTER_COUNT
                val totalMessageCount = if (useStreamingTextExport) {
                    messageDao.getMessageCountsByChatId()
                        .filter { it.chatId in exportedChatIds }
                        .sumOf { it.count }
                } else {
                    0
                }

                if (useStreamingTextExport) {
                    onProgress?.invoke(
                        ChatExportProgress(
                            isLongText = true,
                            progress = 0f,
                            processedCharacters = 0L,
                            totalCharacters = totalTextCharacters,
                        )
                    )
                }

                val exportDir = VexiaBackupDirs.chatDir()

                val dateFormat = SimpleDateFormat("yyyy-MM-dd_HH-mm-ss", Locale.getDefault())
                val timestamp = dateFormat.format(Date())

                val exportFile = when (format) {
                    ExportFormat.MARKDOWN -> {
                        val completeHistories = loadDisplayHistories(chatHistoriesBasic)
                        val zipFile = File(exportDir, "chat_backup_$timestamp.zip")
                        pendingExportFile = zipFile
                        val usedNames = HashSet<String>()
                        ZipOutputStream(BufferedOutputStream(FileOutputStream(zipFile))).use { zos ->
                            for (history in completeHistories) {
                                val content = MarkdownExporter.exportSingle(context, history)
                                // replace characters that are illegal in a file name
                                var safeTitle = history.title.replace(Regex("[\\\\/:*?\"<>|]"), "_")
                                // keep the file name short enough
                                if (safeTitle.length > 50) {
                                    safeTitle = safeTitle.substring(0, 50)
                                }
                                safeTitle = safeTitle.trim()
                                
                                // make the file name unique
                                var baseName = "$safeTitle.md"
                                var counter = 1
                                while (usedNames.contains(baseName)) {
                                    baseName = "$safeTitle ($counter).md"
                                    counter++
                                }
                                usedNames.add(baseName)

                                zos.putNextEntry(ZipEntry(baseName))
                                zos.write(content.toByteArray())
                                zos.closeEntry()
                            }
                        }
                        zipFile
                    }

                    ExportFormat.JSON -> {
                        val file = File(exportDir, "chat_backup_$timestamp.json")
                        pendingExportFile = file
                        exportVexiaArchiveJsonStream(file, chatHistoriesBasic)
                        file
                    }

                    ExportFormat.HTML -> {
                        val file = File(exportDir, "chat_backup_$timestamp.html")
                        pendingExportFile = file
                        if (useStreamingTextExport) {
                            exportLongTextHistories(
                                file = file,
                                format = format,
                                chatHistories = chatHistoriesBasic,
                                totalMessageCount = totalMessageCount,
                                totalTextCharacters = totalTextCharacters,
                                onProgress = onProgress,
                            )
                        } else {
                            val completeHistories = loadDisplayHistories(chatHistoriesBasic)
                            file.writeText(HtmlExporter.exportMultiple(context, completeHistories))
                        }
                        file
                    }

                    ExportFormat.TXT -> {
                        val file = File(exportDir, "chat_backup_$timestamp.txt")
                        pendingExportFile = file
                        if (useStreamingTextExport) {
                            exportLongTextHistories(
                                file = file,
                                format = format,
                                chatHistories = chatHistoriesBasic,
                                totalMessageCount = totalMessageCount,
                                totalTextCharacters = totalTextCharacters,
                                onProgress = onProgress,
                            )
                        } else {
                            val completeHistories = loadDisplayHistories(chatHistoriesBasic)
                            file.writeText(TextExporter.exportMultiple(context, completeHistories))
                        }
                        file
                    }

                    ExportFormat.CSV -> {
                        val file = File(exportDir, "chat_backup_$timestamp.csv")
                        pendingExportFile = file
                        exportVexiaArchiveCsvStream(file, chatHistoriesBasic)
                        file
                    }
                }

                pendingExportFile = null
                ChatExportResult(
                    filePath = exportFile.absolutePath,
                    chatCount = chatHistoriesBasic.size,
                )
            } catch (e: Exception) {
                pendingExportFile?.let { incompleteFile ->
                    if (incompleteFile.exists() && !incompleteFile.delete()) {
                        AppLogger.w(TAG, "Could not delete the incomplete export file: ${incompleteFile.absolutePath}")
                    }
                }
                AppLogger.e(TAG, "Failed to export the chat history", e)
                null
            }
        }

    private suspend fun exportLongTextHistories(
        file: File,
        format: ExportFormat,
        chatHistories: List<ChatHistory>,
        totalMessageCount: Int,
        totalTextCharacters: Long,
        onProgress: ((ChatExportProgress) -> Unit)?,
    ) {
        check(format == ExportFormat.HTML || format == ExportFormat.TXT)

        var processedCharacters = 0L
        var lastReportedCharacters = 0L

        fun reportProgress(force: Boolean = false) {
            val clampedProcessedCharacters = processedCharacters.coerceAtMost(totalTextCharacters)
            val shouldReport =
                force ||
                    clampedProcessedCharacters - lastReportedCharacters >=
                        TEXT_EXPORT_PROGRESS_UPDATE_CHARACTER_COUNT
            if (!shouldReport) {
                return
            }

            lastReportedCharacters = clampedProcessedCharacters
            val progress = if (totalTextCharacters == 0L) {
                1f
            } else {
                clampedProcessedCharacters.toFloat() / totalTextCharacters.toFloat()
            }
            onProgress?.invoke(
                ChatExportProgress(
                    isLongText = true,
                    progress = progress.coerceIn(0f, 1f),
                    processedCharacters = clampedProcessedCharacters,
                    totalCharacters = totalTextCharacters,
                )
            )
        }

        BufferedWriter(
            OutputStreamWriter(FileOutputStream(file), StandardCharsets.UTF_8),
            TEXT_EXPORT_WRITER_BUFFER_SIZE,
        ).use { writer ->
            when (format) {
                ExportFormat.HTML ->
                    HtmlExporter.writeMultipleHeader(
                        context = context,
                        chatHistories = chatHistories,
                        totalMessageCount = totalMessageCount,
                        writer = writer,
                    )

                ExportFormat.TXT ->
                    TextExporter.writeMultipleHeader(
                        context = context,
                        chatHistories = chatHistories,
                        totalMessageCount = totalMessageCount,
                        writer = writer,
                    )

                ExportFormat.JSON, ExportFormat.MARKDOWN, ExportFormat.CSV -> check(false)
            }

            chatHistories.forEachIndexed { index, chatHistoryBasic ->
                when (format) {
                    ExportFormat.HTML -> HtmlExporter.writeConversationSeparator(writer, index)
                    ExportFormat.TXT -> TextExporter.writeConversationSeparator(writer, index)
                    ExportFormat.JSON, ExportFormat.MARKDOWN, ExportFormat.CSV -> check(false)
                }

                val completeHistory = loadDisplayHistory(chatHistoryBasic)
                val onContentCharactersWritten: (Long) -> Unit = { characterCount ->
                    processedCharacters += characterCount
                    reportProgress()
                }
                when (format) {
                    ExportFormat.HTML ->
                        HtmlExporter.writeConversationToWriter(
                            context = context,
                            writer = writer,
                            chatHistory = completeHistory,
                            onContentCharactersWritten = onContentCharactersWritten,
                        )

                    ExportFormat.TXT ->
                        TextExporter.writeSingleToWriter(
                            context = context,
                            chatHistory = completeHistory,
                            writer = writer,
                            onContentCharactersWritten = onContentCharactersWritten,
                        )

                    ExportFormat.JSON, ExportFormat.MARKDOWN, ExportFormat.CSV -> check(false)
                }
                writer.flush()
                reportProgress(force = true)
                yield()
            }

            when (format) {
                ExportFormat.HTML -> HtmlExporter.writeMultipleFooter(context, writer)
                ExportFormat.TXT -> TextExporter.writeMultipleFooter(context, writer)
                ExportFormat.JSON, ExportFormat.MARKDOWN, ExportFormat.CSV -> check(false)
            }
        }

        processedCharacters = totalTextCharacters
        reportProgress(force = true)
    }

    /**
     * Import a chat history from a URI in the given format
     * @param uri the backup file URI
     * @param format the chosen format
     * @return the import counters
     */
    suspend fun importChatHistoriesFromUri(uri: Uri, format: ChatFormat): ChatImportResult =
        withContext(Dispatchers.IO) {
            try {
                val chatHistories = mutableListOf<ChatHistory>()
                var isZipProcessed = false

                // a Markdown import may actually be a Zip
                if (format == ChatFormat.MARKDOWN) {
                    try {
                        context.contentResolver.openInputStream(uri)?.use { fis ->
                            // try reading it as a Zip
                            // note: ZipInputStream consumes the stream, so a non-Zip needs a fresh openInputStream
                            ZipInputStream(fis).use { zipStream ->
                                var entry = zipStream.nextEntry
                                if (entry != null) {
                                    // it really is a Zip
                                    do {
                                        if (!entry.isDirectory && entry.name.lowercase().endsWith(".md")) {
                                            val buffer = ByteArrayOutputStream()
                                            val data = ByteArray(4096)
                                            var count: Int
                                            while (zipStream.read(data).also { count = it } != -1) {
                                                buffer.write(data, 0, count)
                                            }
                                            val content = buffer.toString("UTF-8")
                                            if (content.isNotBlank()) {
                                                chatHistories.addAll(convertToVexiaFormat(content, ChatFormat.MARKDOWN))
                                            }
                                        }
                                        zipStream.closeEntry()
                                        entry = zipStream.nextEntry
                                    } while (entry != null)
                                    isZipProcessed = true
                                }
                            }
                        }
                    } catch (e: Exception) {
                        AppLogger.w(TAG, "Zip parsing failed, reading it as a plain file instead: ${e.message}")
                    }
                }

                if (!isZipProcessed) {
                    AppLogger.d(TAG, "Importing with the requested format: $format")
                    if (format == ChatFormat.VEXIA) {
                        val existingIds = chatHistoriesFlow.first().map { it.id }.toMutableSet()
                        val inputStream =
                            context.contentResolver.openInputStream(uri)
                                ?: return@withContext ChatImportResult(0, 0, 0)
                        inputStream.use { stream ->
                            AppLogger.d(TAG, "Starting the Vexia JSON streaming import: uri=$uri")
                            return@withContext importVexiaChatHistoriesStream(stream, existingIds)
                        }
                    } else {
                        val inputStream = context.contentResolver.openInputStream(uri)
                            ?: return@withContext ChatImportResult(0, 0, 0)
                        val content = inputStream.bufferedReader().use { it.readText() }

                        if (content.isBlank()) {
                            throw Exception(context.getString(R.string.chat_history_imported_file_empty))
                        }

                        // map it to a list of ChatHistory
                        chatHistories.addAll(convertToVexiaFormat(content, format))
                    }
                }

                if (chatHistories.isEmpty()) {
                    return@withContext ChatImportResult(0, 0, 0)
                }

                // save the imported chats
                val existingIds = chatHistoriesFlow.first().map { it.id }.toMutableSet()

                var newCount = 0
                var updatedCount = 0
                var skippedCount = 0

                for (chatHistory in chatHistories) {
                    if (chatHistory.messages.isEmpty()) {
                        skippedCount++
                        continue
                    }

                    if (existingIds.contains(chatHistory.id)) {
                        updatedCount++
                    } else {
                        newCount++
                        existingIds.add(chatHistory.id)
                    }

                    saveChatHistory(chatHistory)
                }

                AppLogger.d(TAG, "Import finished: new=$newCount, updated=$updatedCount, skipped=$skippedCount")
                ChatImportResult(newCount, updatedCount, skippedCount)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to import the chat history", e)
                throw e
            }
        }

    private fun parseLegacyVexiaChatHistories(content: String): List<ChatHistory> {
        try {
            return vexiaArchiveJson.decodeFromString<List<ChatHistory>>(content)
        } catch (e: Exception) {
            val gson =
                GsonBuilder()
                    .setDateFormat("yyyy-MM-dd'T'HH:mm:ss")
                    .create()
            val type = object : TypeToken<List<ChatHistory>>() {}.type
            return gson.fromJson<List<ChatHistory>>(content, type)
        }
    }

    private fun convertToVexiaFormat(content: String, format: ChatFormat): List<ChatHistory> {
        return try {
            when (format) {
                ChatFormat.VEXIA -> {
                    parseLegacyVexiaChatHistories(content)
                }
                
                ChatFormat.CHATGPT -> {
                    AppLogger.d(TAG, "Using the ChatGPT converter")
                    ChatGPTConverter().convert(content)
                }
                
                ChatFormat.CHATBOX -> {
                    AppLogger.d(TAG, "Using the ChatBox converter")
                    ChatBoxConverter(context).convert(content)
                }
                
                ChatFormat.MARKDOWN -> {
                    AppLogger.d(TAG, "Using the Markdown converter")
                    MarkdownConverter(context).convert(content)
                }
                
                ChatFormat.GENERIC_JSON -> {
                    AppLogger.d(TAG, "Using the generic JSON converter")
                    GenericJsonConverter().convert(content)
                }
                
                ChatFormat.CLAUDE -> {
                    // Claude format is not supported yet, fall back to the generic JSON path
                    AppLogger.d(TAG, "Claude format falling back to the generic JSON converter")
                    GenericJsonConverter().convert(content)
                }
                
                else -> {
                    throw ConversionException(context.getString(R.string.chat_history_unsupported_format, format))
                }
            }
        } catch (e: ConversionException) {
            throw Exception(context.getString(R.string.chat_history_convert_format_failed, e.message ?: ""), e)
        } catch (e: Exception) {
            throw Exception(context.getString(R.string.chat_history_parse_backup_failed, e.message ?: ""), e)
        }
    }

    /**
     * Unbind the chats whose character card was deleted (characterCardName becomes null)
     * @param characterCardName the deleted card name
     */
    suspend fun clearCharacterCardBinding(characterCardName: String) {
        try {
            withContext(Dispatchers.IO) {
                chatDao.clearCharacterCardBinding(characterCardName)
                AppLogger.d(TAG, "Chats bound to character card '$characterCardName' were unbound")
            }
        } catch (e: Exception) {
            AppLogger.e(TAG, "Failed to clear the character card bindings: $characterCardName", e)
        }
    }

    /**
     * Move a card (or the unbound chats) onto a new card
     * @return how many chats changed
     */
    suspend fun reassignChatsToCharacterCard(
            sourceCharacterCardName: String?,
            targetCharacterCardName: String
    ): Int {
        return withContext(Dispatchers.IO) {
            try {
                val updated = if (sourceCharacterCardName == null) {
                    chatDao.assignCharacterCardToUnbound(targetCharacterCardName)
                } else {
                    chatDao.renameCharacterCardBinding(sourceCharacterCardName, targetCharacterCardName)
                }
                AppLogger.d(
                        TAG,
                        "Character card chats reassigned: ${sourceCharacterCardName ?: "unbound"} -> $targetCharacterCardName, $updated rows updated"
                )
                updated
            } catch (e: Exception) {
                AppLogger.e(
                        TAG,
                        "Failed to rename the character card bindings: ${sourceCharacterCardName ?: "unbound"} -> $targetCharacterCardName",
                        e
                )
                throw e
            }
        }
    }

    suspend fun getLatestSummaryTimestamp(chatId: String): Long? {
        return withContext(Dispatchers.IO) {
            try {
                messageDao.getLatestSummaryTimestamp(chatId)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to get the latest summary timestamp", e)
                null
            }
        }
    }

    suspend fun loadMessagesAfterLatestSummaryInRange(
        chatId: String,
        beforeTimestampExclusive: Long? = null,
        upToTimestampInclusive: Long? = null,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val latestSummaryTimestamp =
                    when {
                        beforeTimestampExclusive != null ->
                            messageDao.getLatestSummaryTimestampBefore(
                                chatId,
                                beforeTimestampExclusive,
                            )
                        upToTimestampInclusive != null ->
                            messageDao.getLatestSummaryTimestampUpTo(
                                chatId,
                                upToTimestampInclusive,
                            )
                        else -> messageDao.getLatestSummaryTimestamp(chatId)
                    }
                val messageEntities =
                    chatContentDao.getMessagesForChatInRangeAsc(
                        chatId = chatId,
                        afterTimestampExclusive = latestSummaryTimestamp,
                        beforeTimestampExclusive = beforeTimestampExclusive,
                        upToTimestampInclusive = upToTimestampInclusive,
                    )
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the chat messages for the summary window", e)
                emptyList()
            }
        }
    }

    suspend fun hasUserMessage(chatId: String): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                messageDao.existsUserMessage(chatId)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to check whether the chat has user messages", e)
                false
            }
        }
    }

    suspend fun loadRuntimeChatMessages(chatId: String): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val latestSummaryTimestamp = messageDao.getLatestSummaryTimestamp(chatId)
                val messageEntities =
                    if (latestSummaryTimestamp != null) {
                        chatContentDao.getMessagesForChatFromTimestampAsc(chatId, latestSummaryTimestamp)
                    } else {
                        chatContentDao.getMessagesForChat(chatId)
                    }
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the runtime chat messages", e)
                emptyList()
            }
        }
    }

    suspend fun loadRuntimeChatMessagesUpTo(
        chatId: String,
        upToTimestampInclusive: Long
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            val latestSummaryTimestamp =
                messageDao.getLatestSummaryTimestampUpTo(chatId, upToTimestampInclusive)
            val messageEntities =
                if (latestSummaryTimestamp != null) {
                    chatContentDao.getMessagesForChatWindowAsc(
                        chatId = chatId,
                        startTimestampInclusive = latestSummaryTimestamp,
                        endTimestampInclusive = upToTimestampInclusive
                    )
                } else {
                    chatContentDao.getMessagesForChatInRangeAsc(
                        chatId = chatId,
                        afterTimestampExclusive = null,
                        beforeTimestampExclusive = null,
                        upToTimestampInclusive = upToTimestampInclusive
                    )
                }
            hydrateMessages(chatId, messageEntities)
        }
    }

    suspend fun loadChatMessageLocatorPreviews(
        chatId: String,
        query: String = "",
    ): List<ChatMessageLocatorPreview> {
        return withContext(Dispatchers.IO) {
            try {
                val normalizedQuery = query.trim()
                if (normalizedQuery.isBlank()) {
                    messageDao.getLocatorPreviewsForChat(chatId, LOCATOR_PREVIEW_CHAR_COUNT)
                } else {
                    messageDao.searchLocatorPreviewsForChat(
                        chatId = chatId,
                        query = normalizedQuery,
                        previewCharCount = LOCATOR_PREVIEW_CHAR_COUNT,
                    )
                }
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the lightweight chat locator preview", e)
                emptyList()
            }
        }
    }

    suspend fun loadChatMessagesFromTimestamp(
        chatId: String,
        startTimestampInclusive: Long,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val messageEntities =
                    chatContentDao.getMessagesForChatFromTimestampAsc(chatId, startTimestampInclusive)
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the chat messages from a start time", e)
                emptyList()
            }
        }
    }

    suspend fun loadChatMessagesWindow(
        chatId: String,
        startTimestampInclusive: Long,
        endTimestampInclusive: Long,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val messageEntities =
                    chatContentDao.getMessagesForChatWindowAsc(
                        chatId = chatId,
                        startTimestampInclusive = startTimestampInclusive,
                        endTimestampInclusive = endTimestampInclusive,
                    )
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the chat messages in a time window", e)
                emptyList()
            }
        }
    }

    suspend fun loadChatMessagesAscAfter(
        chatId: String,
        afterTimestampExclusive: Long,
        limit: Int,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val messageEntities =
                    chatContentDao.getMessagesForChatAfterTimestampExclusiveAsc(
                        chatId,
                        afterTimestampExclusive,
                        limit,
                    )
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to page the chat messages after a start time", e)
                emptyList()
            }
        }
    }

    suspend fun loadOlderChatMessages(
        chatId: String,
        beforeTimestampExclusive: Long,
        limit: Int,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val messageEntities =
                    chatContentDao
                        .getMessagesForChatBeforeTimestampExclusiveDesc(
                            chatId,
                            beforeTimestampExclusive,
                            limit,
                        ).asReversed()
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to load the earlier chat messages", e)
                emptyList()
            }
        }
    }

    suspend fun hasMessagesBefore(
        chatId: String,
        beforeTimestampExclusive: Long,
    ): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                messageDao.existsMessagesBeforeTimestamp(chatId, beforeTimestampExclusive)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to check for earlier chat messages", e)
                false
            }
        }
    }

    suspend fun hasMessagesAfter(
        chatId: String,
        afterTimestampExclusive: Long,
    ): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                messageDao.existsMessagesAfterTimestamp(chatId, afterTimestampExclusive)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to check for newer chat messages", e)
                false
            }
        }
    }

    suspend fun loadChatMessagesDesc(
        chatId: String,
        limit: Int,
        beforeTimestampExclusive: Long? = null,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val messageEntities =
                    if (beforeTimestampExclusive != null) {
                        chatContentDao.getMessagesForChatBeforeTimestampExclusiveDesc(
                            chatId,
                            beforeTimestampExclusive,
                            limit,
                        )
                    } else {
                        chatContentDao.getMessagesForChatDesc(chatId, limit)
                    }
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to page the chat messages in reverse", e)
                emptyList()
            }
        }
    }

    suspend fun loadChatMessagesDescUpTo(
        chatId: String,
        maxTimestampInclusive: Long,
        limit: Int,
    ): List<ChatMessage> {
        return withContext(Dispatchers.IO) {
            try {
                val messageEntities =
                    chatContentDao.getMessagesForChatBeforeTimestampDesc(
                        chatId,
                        maxTimestampInclusive,
                        limit,
                    )
                hydrateMessages(chatId, messageEntities)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to page the chat messages in reverse from an end time", e)
                emptyList()
            }
        }
    }

    /**
     * Move the chats of a character group onto a new group
     * @return how many chats changed
     */
    suspend fun reassignChatsToCharacterGroup(
        sourceCharacterGroupId: String?,
        targetCharacterGroupId: String
    ): Int {
        return withContext(Dispatchers.IO) {
            try {
                val updated = if (sourceCharacterGroupId == null) {
                    chatDao.assignCharacterGroupToUnbound(targetCharacterGroupId)
                } else {
                    chatDao.renameCharacterGroupBinding(sourceCharacterGroupId, targetCharacterGroupId)
                }
                AppLogger.d(
                    TAG,
                    "Character group chats reassigned: ${sourceCharacterGroupId ?: "unbound"} -> $targetCharacterGroupId, $updated rows updated"
                )
                updated
            } catch (e: Exception) {
                AppLogger.e(
                    TAG,
                    "Failed to rename the character group bindings: ${sourceCharacterGroupId ?: "unbound"} -> $targetCharacterGroupId",
                    e
                )
                throw e
            }
        }
    }

    // update the bound character group
    suspend fun updateChatCharacterGroupId(chatId: String, characterGroupId: String?) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatCharacterGroupId(chatId, characterGroupId)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat character group for chat $chatId", e)
                throw e
            }
        }
    }

    // update the bound card and group together
    suspend fun updateChatCharacterBinding(
        chatId: String,
        characterCardName: String?,
        characterGroupId: String?
    ) {
        chatMutex(chatId).withLock {
            try {
                chatDao.updateChatCharacterBinding(chatId, characterCardName, characterGroupId)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to update chat character binding for chat $chatId", e)
                throw e
            }
        }
    }

    /**
     * Unbind the chats whose character group was deleted (characterGroupId becomes null)
     * @return how many chats changed
     */
    suspend fun clearCharacterGroupBinding(characterGroupId: String): Int {
        return withContext(Dispatchers.IO) {
            try {
                val updated = chatDao.clearCharacterGroupBinding(characterGroupId)
                AppLogger.d(TAG, "Chats bound to character group '$characterGroupId' were unbound: $updated")
                updated
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to clear the character group bindings: $characterGroupId", e)
                throw e
            }
        }
    }

    /**
     * Bulk delete the unlocked chats bound to a missing card, or to none
     * @return how many chats were deleted
     */
    suspend fun deleteChatsByCharacterCardBinding(sourceCharacterCardName: String?): Int {
        return withContext(Dispatchers.IO) {
            try {
                val currentChatId = currentChatIdFlow.first()
                val currentChat = currentChatId?.let { chatDao.getChatById(it) }

                val deletedCount = if (sourceCharacterCardName == null) {
                    chatDao.deleteUnlockedUnboundChats()
                } else {
                    chatDao.deleteUnlockedChatsByCharacterCardName(sourceCharacterCardName)
                }

                val currentChatShouldBeCleared =
                    currentChat != null &&
                        !currentChat.locked &&
                        (
                            if (sourceCharacterCardName == null) {
                                currentChat.characterCardName == null && currentChat.characterGroupId == null
                            } else {
                                currentChat.characterCardName == sourceCharacterCardName
                            }
                        )

                if (currentChatShouldBeCleared) {
                    context.currentChatIdDataStore.edit { preferences ->
                        preferences.remove(PreferencesKeys.CURRENT_CHAT_ID)
                    }
                }

                AppLogger.d(
                    TAG,
                    "Deleted the leftovers of a missing card: ${sourceCharacterCardName ?: "unbound"}, $deletedCount removed"
                )
                deletedCount
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to delete the leftovers of a missing card: ${sourceCharacterCardName ?: "unbound"}", e)
                throw e
            }
        }
    }

    /**
     * Bulk update the character card binding of specific chats
     * @return how many chats changed
     */
    suspend fun assignCharacterCardToChats(
        chatIds: List<String>,
        targetCharacterCardName: String?
    ): Int {
        if (chatIds.isEmpty()) {
            return 0
        }
        return withContext(Dispatchers.IO) {
            try {
                chatDao.updateCharacterCardForChats(chatIds, targetCharacterCardName)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to bulk update the chat character cards: $targetCharacterCardName, chatIds=$chatIds", e)
                throw e
            }
        }
    }

    /**
     * Bulk update the character group binding of specific chats
     * @return how many chats changed
     */
    suspend fun assignCharacterGroupToChats(
        chatIds: List<String>,
        targetCharacterGroupId: String?
    ): Int {
        if (chatIds.isEmpty()) {
            return 0
        }
        return withContext(Dispatchers.IO) {
            try {
                chatDao.updateCharacterGroupForChats(chatIds, targetCharacterGroupId)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to bulk update the chat character groups: $targetCharacterGroupId, chatIds=$chatIds", e)
                throw e
            }
        }
    }

    /**
     * Bulk remove the character group binding from specific chats
     * @return how many chats changed
     */
    suspend fun clearCharacterGroupBindingForChats(
        chatIds: List<String>
    ): Int {
        if (chatIds.isEmpty()) {
            return 0
        }
        return withContext(Dispatchers.IO) {
            try {
                chatDao.clearCharacterGroupForChats(chatIds)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to bulk clear the chat character groups: chatIds=$chatIds", e)
                throw e
            }
        }
    }

    /**
     * Bulk update the group of specific chats
     * @return how many chats changed
     */
    suspend fun assignGroupToChats(
        chatIds: List<String>,
        groupName: String?
    ): Int {
        if (chatIds.isEmpty()) {
            return 0
        }
        return withContext(Dispatchers.IO) {
            try {
                chatDao.updateGroupForChats(chatIds, groupName)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to bulk update the chat groups: $groupName, chatIds=$chatIds", e)
                throw e
            }
        }
    }

    /**
     * Bulk rename the character card bound to chats
     * @return how many chats changed
     */
    suspend fun renameCharacterCardInChats(oldName: String, newName: String): Int {
        return withContext(Dispatchers.IO) {
            try {
                chatDao.renameCharacterCardBinding(oldName, newName)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to bulk rename the bound character card: $oldName -> $newName", e)
                throw e
            }
        }
    }

    /**
     * Bulk rename the character name inside messages
     * @return how many messages changed
     */
    suspend fun renameRoleNameInMessages(oldName: String, newName: String): Int {
        return withContext(Dispatchers.IO) {
            try {
                messageDao.renameRoleName(oldName, newName)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to bulk rename the character name in messages: $oldName -> $newName", e)
                throw e
            }
        }
    }
}

data class ChatImportResult(
    val new: Int,
    val updated: Int,
    val skipped: Int
) {
    val total: Int
        get() = new + updated
}
