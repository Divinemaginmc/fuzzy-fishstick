package com.ai.assistance.vexia.api.chat

import android.content.Context
import android.content.Intent
import android.os.Build
import com.ai.assistance.vexia.util.AppLogger
import com.ai.assistance.vexia.util.ChatMarkupRegex
import com.ai.assistance.vexia.util.ChatTrace
import com.ai.assistance.vexia.api.chat.enhance.ConversationMarkupManager
import com.ai.assistance.vexia.api.chat.enhance.ConversationRoundManager
import com.ai.assistance.vexia.api.chat.enhance.ConversationService
import com.ai.assistance.vexia.api.chat.enhance.FileBindingService
import com.ai.assistance.vexia.api.chat.enhance.MultiServiceManager
import com.ai.assistance.vexia.api.chat.enhance.ToolExecutionManager
import com.ai.assistance.vexia.api.chat.enhance.SubtaskExecutionState
import com.ai.assistance.vexia.api.chat.llmprovider.AIService
import com.ai.assistance.vexia.core.chat.logMessageTiming
import com.ai.assistance.vexia.core.chat.messageTimingNow
import com.ai.assistance.vexia.core.chat.hooks.PromptHookContext
import com.ai.assistance.vexia.core.chat.hooks.PromptHookRegistry
import com.ai.assistance.vexia.core.chat.hooks.PromptTurn
import com.ai.assistance.vexia.core.chat.hooks.PromptTurnKind
import com.ai.assistance.vexia.core.chat.hooks.appendUserTurnIfMissing
import com.ai.assistance.vexia.core.chat.hooks.buildActivePromptHookMetadata
import com.ai.assistance.vexia.core.chat.hooks.mergeAdjacentTurns
import com.ai.assistance.vexia.core.chat.hooks.toPromptTurns
import com.ai.assistance.vexia.core.chat.hooks.toRoleContentPairs
import com.ai.assistance.vexia.core.application.ActivityLifecycleManager
import com.ai.assistance.vexia.core.tools.AIToolHandler
import com.ai.assistance.vexia.core.tools.StringResultData
import com.ai.assistance.vexia.core.tools.climode.CliToolModeSupport
import com.ai.assistance.vexia.core.tools.climode.ToolExposureMode
import com.ai.assistance.vexia.core.tools.packTool.PackageManager
import com.ai.assistance.vexia.data.model.FunctionType
import com.ai.assistance.vexia.data.model.InputProcessingState
import com.ai.assistance.vexia.data.model.PromptFunctionType
import com.ai.assistance.vexia.data.model.ToolInvocation
import com.ai.assistance.vexia.data.model.ToolResult
import com.ai.assistance.vexia.data.model.ModelConfigData
import com.ai.assistance.vexia.data.model.ModelParameter
import com.ai.assistance.vexia.data.model.AITool
import com.ai.assistance.vexia.data.model.ConversationSummaryConfig
import com.ai.assistance.vexia.data.preferences.ApiPreferences
import com.ai.assistance.vexia.data.preferences.ExternalHttpApiPreferences
import com.ai.assistance.vexia.data.preferences.WakeWordPreferences
import com.ai.assistance.vexia.util.stream.MutableSharedStream
import com.ai.assistance.vexia.util.stream.Stream
import com.ai.assistance.vexia.util.stream.StreamCollector
import com.ai.assistance.vexia.util.stream.TextStreamEvent
import com.ai.assistance.vexia.util.stream.collectWithRevisionRelay
import com.ai.assistance.vexia.util.stream.withEventChannel
import com.ai.assistance.vexia.util.stream.plugins.StreamXmlPlugin
import com.ai.assistance.vexia.util.stream.splitBy
import com.ai.assistance.vexia.util.stream.stream
import com.ai.assistance.vexia.R
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.cancelChildren
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import com.ai.assistance.vexia.data.repository.CustomEmojiRepository
import com.ai.assistance.vexia.data.preferences.CharacterCardManager
import com.ai.assistance.vexia.data.preferences.CharacterCardToolAccessResolver
import com.ai.assistance.vexia.data.preferences.UserPreferencesManager
import com.ai.assistance.vexia.data.preferences.preferencesManager
import com.ai.assistance.vexia.data.repository.MemoryAutoSaveCandidateRepository
import com.ai.assistance.vexia.core.config.SystemToolPrompts
import com.ai.assistance.vexia.data.model.ToolPrompt
import com.ai.assistance.vexia.data.model.ToolParameterSchema
import com.ai.assistance.vexia.util.ChatUtils
import com.ai.assistance.vexia.util.LocaleUtils

/**
 * Enhanced AI service that provides advanced conversational capabilities by integrating various
 * components like tool execution, conversation management, user preferences, and problem library.
 */
class EnhancedAIService private constructor(private val context: Context) {
    data class TurnTokenSnapshot(
        val inputTokens: Long,
        val outputTokens: Long,
        val cachedInputTokens: Long,
    )

    companion object {
        private const val TAG = "EnhancedAIService"

        @Volatile private var INSTANCE: EnhancedAIService? = null

        private val CHAT_INSTANCES = ConcurrentHashMap<String, EnhancedAIService>()

        private val FOREGROUND_REF_COUNT = AtomicInteger(0)

        /**
         * Get the EnhancedAIService instance
         * @param context the application context
         * @return the EnhancedAIService instance
         */
        fun getInstance(context: Context): EnhancedAIService {
            return INSTANCE
                    ?: synchronized(this) {
                        INSTANCE
                                ?: EnhancedAIService(context.applicationContext).also {
                                    INSTANCE = it
                                }
                    }
        }

        fun getChatInstance(context: Context, chatId: String): EnhancedAIService {
            val appContext = context.applicationContext
            return CHAT_INSTANCES[chatId]
                ?: synchronized(CHAT_INSTANCES) {
                    CHAT_INSTANCES[chatId]
                        ?: EnhancedAIService(appContext).also { CHAT_INSTANCES[chatId] = it }
                }
        }

        fun releaseChatInstance(chatId: String) {
            val instance = CHAT_INSTANCES.remove(chatId) ?: return
            runCatching {
                instance.cancelConversation()
            }.onFailure { e ->
                AppLogger.e(TAG, "Failed to release the chat instance resources: chatId=$chatId", e)
            }
        }

        /**
         * Get the AIService for a function type without instantiating it
         * @param context the application context
         * @param functionType the function type
         * @return the AIService instance
         */
        suspend fun getAIServiceForFunction(
                context: Context,
                functionType: FunctionType
        ): AIService {
            return getInstance(context).multiServiceManager.getServiceForFunction(functionType)
        }

        suspend fun acquireAIServiceForFunction(
            context: Context,
            functionType: FunctionType
        ): MultiServiceManager.ServiceLease =
            getInstance(context).acquireAIServiceForFunction(functionType)

        suspend fun getModelConfigForFunction(
            context: Context,
            functionType: FunctionType
        ): ModelConfigData {
            return getInstance(context).multiServiceManager.getModelConfigForFunction(functionType)
        }

        /**
         * Refresh the AIService for a function type without instantiating it
         * @param context the application context
         * @param functionType the function type
         */
        suspend fun refreshServiceForFunction(context: Context, functionType: FunctionType) {
            val allInstances = buildList {
                add(getInstance(context))
                addAll(CHAT_INSTANCES.values)
            }.distinct()
            allInstances.forEach { it.multiServiceManager.refreshServiceForFunction(functionType) }
        }

        /**
         * Refresh every AIService instance without instantiating them
         * @param context the application context
         */
        suspend fun refreshAllServices(context: Context) {
            val allInstances = buildList {
                add(getInstance(context))
                addAll(CHAT_INSTANCES.values)
            }.distinct()
            allInstances.forEach { it.multiServiceManager.refreshAllServices() }
        }

        /**
         * Current input token count for a function type, without instantiating it
         * @param context the application context
         * @param functionType the function type
         * @return the input token count
         */
        suspend fun getCurrentInputTokenCountForFunction(
                context: Context,
                functionType: FunctionType
        ): Long {
            return getInstance(context)
                    .multiServiceManager
                    .getServiceForFunction(functionType)
                    .inputTokenCount
        }

        /**
         * Current output token count for a function type, without instantiating it
         * @param context the application context
         * @param functionType the function type
         * @return the output token count
         */
        suspend fun getCurrentOutputTokenCountForFunction(
                context: Context,
                functionType: FunctionType
        ): Long {
            return getInstance(context)
                    .multiServiceManager
                    .getServiceForFunction(functionType)
                    .outputTokenCount
        }

        /**
         * Reset the token counters for one function type, or all of them, without instantiating anything
         * @param context the application context
         * @param functionType the function type; null resets every function type
         */
        suspend fun resetTokenCountersForFunction(
                context: Context,
                functionType: FunctionType? = null
        ) {
            val allInstances = buildList {
                add(getInstance(context))
                addAll(CHAT_INSTANCES.values)
            }.distinct()
            allInstances.forEach {
                if (functionType == null) {
                    it.multiServiceManager.resetAllTokenCounters()
                } else {
                    it.multiServiceManager.resetTokenCountersForFunction(functionType)
                }
            }
        }

        fun resetTokenCounters(context: Context) {
            val appContext = context.applicationContext
            val allInstances = buildList {
                add(getInstance(appContext))
                addAll(CHAT_INSTANCES.values)
            }.distinct()

            allInstances.forEach { instance ->
                instance.initScope.launch {
                    runCatching {
                        instance.multiServiceManager.resetAllTokenCounters()
                    }.onFailure { e ->
                        AppLogger.e(TAG, "Failed to reset the token counters", e)
                    }
                }
            }
        }

        /**
         * Handle a file binding operation without instantiating anything
         * @param context the application context
         * @param originalContent the original file content
         * @param aiGeneratedCode the code the AI produced, with its "//existing code" marker
         * @return the merged file content
         */
        suspend fun applyFileBinding(
                context: Context,
                originalContent: String,
                aiGeneratedCode: String,
                onProgress: ((Float, String) -> Unit)? = null
        ): Pair<String, String> {
            // get the EnhancedAIService instance
            val instance = getInstance(context)

            // hand it to FileBindingService
            return instance.fileBindingService.processFileBinding(
                    originalContent,
                    aiGeneratedCode,
                    onProgress
            )
        }

        suspend fun applyFileBindingOperations(
            context: Context,
            originalContent: String,
            operations: List<FileBindingService.StructuredEditOperation>,
            onProgress: ((Float, String) -> Unit)? = null
        ): Pair<String, String> {
            val instance = getInstance(context)
            return instance.fileBindingService.processFileBindingOperations(
                originalContent = originalContent,
                operations = operations,
                onProgress = onProgress
            )
        }

        /**
         * Generate a tool package description without instantiating anything
         * @param context the application context
         * @param pluginName the tool package name
         * @param toolDescriptions the tool descriptions
         * @return the generated tool package description
         */
        suspend fun generatePackageDescription(
            context: Context,
            pluginName: String,
            toolDescriptions: List<String>
        ): String {
            return getInstance(context).generatePackageDescription(pluginName, toolDescriptions)
        }
    }

    interface SendMessageCallbacks {
        fun onNonFatalError(error: String) {}

        fun onTokenLimitExceeded() {}

        fun onToolInvocation(toolName: String) {}

        fun onSubtaskToolResult(recordJson: String) {}

        fun onSubtaskCompleted(outcomeJson: String) {}
    }

    data class SendMessageOptions(
        var message: String = "",
        var maxTokens: Int = 0,
        var tokenUsageThreshold: Double = 0.0,
        var chatId: String? = null,
        var chatHistory: List<PromptTurn> = emptyList(),
        var workspacePath: String? = null,
        var workspaceEnv: String? = null,
        var functionType: FunctionType = FunctionType.CHAT,
        var promptFunctionType: PromptFunctionType = PromptFunctionType.CHAT,
        var enableThinking: Boolean = false,
        var enableMemoryAutoUpdate: Boolean = true,
        var onNonFatalError: suspend (error: String) -> Unit = {},
        var onTokenLimitExceeded: (suspend () -> Unit)? = null,
        var customSystemPromptTemplate: String? = null,
        var isSubTask: Boolean = false,
        var characterName: String? = null,
        var avatarUri: String? = null,
        var roleCardId: String? = null,
        var enableGroupOrchestrationHint: Boolean = false,
        var groupParticipantNamesText: String? = null,
        var proxySenderName: String? = null,
        var callbacks: SendMessageCallbacks? = null,
        var onToolInvocation: (suspend (String) -> Unit)? = null,
        var notifyReplyOverride: Boolean? = null,
        var chatModelConfigIdOverride: String? = null,
        var chatModelIndexOverride: Int? = null,
        var memorySpaceIdOverride: String? = null,
        var stream: Boolean = true,
        var disableWarning: Boolean = false,
        var subtaskMaxToolCalls: Int? = null,
    )

    // MultiServiceManager holds the AIService instance for each function
    private val multiServiceManager = MultiServiceManager(context)

    private val initScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val initMutex = Mutex()
    @Volatile private var isServiceManagerInitialized = false

    // add the ConversationService instance
    private val conversationService = ConversationService(context, CustomEmojiRepository.getInstance(context))

    // add the FileBindingService instance
    private val fileBindingService = FileBindingService(context)

    // Tool handler for executing tools
    private val toolHandler = AIToolHandler.getInstance(context)

    private suspend fun ensureInitialized() {
        if (isServiceManagerInitialized) return
        initMutex.withLock {
            if (isServiceManagerInitialized) return
            withContext(Dispatchers.IO) {
                multiServiceManager.initialize()
            }
            isServiceManagerInitialized = true
        }
    }

    // State flows for UI updates
    private val _inputProcessingState =
            MutableStateFlow<InputProcessingState>(InputProcessingState.Idle)
    val inputProcessingState = _inputProcessingState.asStateFlow()

    /**
     * Set the current input handling state
     * @param newState the new state
     */
    fun setInputProcessingState(newState: com.ai.assistance.vexia.data.model.InputProcessingState) {
        _inputProcessingState.value = newState
    }

    // Per-request token counts
    private val _perRequestTokenCounts = MutableStateFlow<Pair<Long, Long>?>(null)
    val perRequestTokenCounts: StateFlow<Pair<Long, Long>?> = _perRequestTokenCounts.asStateFlow()

    // Stable request window estimate for the next model hop.
    private val _requestWindowEstimate = MutableStateFlow<Long?>(null)
    val requestWindowEstimateFlow: StateFlow<Long?> = _requestWindowEstimate.asStateFlow()

    // Conversation management
    // private val streamBuffer = StringBuilder() // Moved to MessageExecutionContext
    // private val roundManager = ConversationRoundManager() // Moved to MessageExecutionContext
    // private val isConversationActive = AtomicBoolean(false) // Moved to MessageExecutionContext

    // Api Preferences for settings
    private val apiPreferences = ApiPreferences.getInstance(context)
    private val characterCardToolAccessResolver = CharacterCardToolAccessResolver.getInstance(context)

    // Execution context for a single sendMessage call to achieve concurrency
    private data class ModelExecutionSnapshot(
        val lease: MultiServiceManager.ServiceLease
    ) {
        val service: AIService
            get() = lease.service
        val config: ModelConfigData
            get() = lease.modelConfig
        val modelParameters: List<ModelParameter<*>>
            get() = lease.modelParameters
    }

    private data class MessageExecutionContext(
        val executionId: Int,
        val streamBuffer: StringBuilder = StringBuilder(),
        val roundManager: ConversationRoundManager = ConversationRoundManager(),
        val isConversationActive: AtomicBoolean = AtomicBoolean(true),
        val conversationHistory: MutableList<PromptTurn>,
        val eventChannel: MutableSharedStream<TextStreamEvent>,
        val subtaskExecution: SubtaskExecutionState? = null,
        var modelExecutionSnapshot: ModelExecutionSnapshot? = null,
        /**
         * Characters of this execution's response already emitted to the consumer.
         *
         * Providers number revision events from the start of their own round only, while one
         * execution publishes every tool round into a single response stream. Relaying an event
         * must therefore add the length of everything emitted before the round started, otherwise a
         * later round's rollback would address the beginning of the whole response.
         */
        var emittedLength: Int = 0
    )

    private val activeExecutionContexts = ConcurrentHashMap<Int, MessageExecutionContext>()
    private val nextExecutionContextId = AtomicInteger(0)

    private fun registerExecutionContext(context: MessageExecutionContext) {
        activeExecutionContexts[context.executionId] = context
    }

    private fun unregisterExecutionContext(context: MessageExecutionContext) {
        activeExecutionContexts.remove(context.executionId, context)
    }

    private fun invalidateExecutionContext(context: MessageExecutionContext, reason: String) {
        if (context.isConversationActive.compareAndSet(true, false)) {
            context.subtaskExecution?.stop(SubtaskExecutionState.Reason.CANCELLED, reason)
            AppLogger.d(TAG, "Execution context is stale: id=${context.executionId}, reason=$reason")
        }
    }

    private fun invalidateAllExecutionContexts(reason: String) {
        activeExecutionContexts.values.forEach { context ->
            invalidateExecutionContext(context, reason)
        }
    }

    private fun isExecutionContextActive(context: MessageExecutionContext): Boolean {
        return context.isConversationActive.get() &&
            activeExecutionContexts[context.executionId] === context
    }

    private suspend fun getModelExecutionSnapshot(
        context: MessageExecutionContext,
        functionType: FunctionType,
        chatModelConfigIdOverride: String?,
        chatModelIndexOverride: Int?
    ): ModelExecutionSnapshot {
        context.modelExecutionSnapshot?.let { return it }
        ensureInitialized()
        val overrideConfigId = chatModelConfigIdOverride?.takeIf { it.isNotBlank() }
        val lease =
            if (functionType == FunctionType.CHAT && overrideConfigId != null) {
                multiServiceManager.acquireServiceForConfig(
                    configId = overrideConfigId,
                    modelIndex = (chatModelIndexOverride ?: 0).coerceAtLeast(0)
                )
            } else {
                multiServiceManager.acquireServiceForFunction(functionType)
            }
        val snapshot = ModelExecutionSnapshot(lease)
        context.modelExecutionSnapshot = snapshot
        return snapshot
    }

    private suspend fun releaseModelExecutionSnapshot(context: MessageExecutionContext) {
        val snapshot = context.modelExecutionSnapshot ?: return
        context.modelExecutionSnapshot = null
        snapshot.lease.close()
    }

    private suspend fun startAssistantResponseRound(context: MessageExecutionContext) {
        context.roundManager.startNewRound()
        context.streamBuffer.clear()
    }

    // Coroutine management
    private val toolProcessingScope = CoroutineScope(Dispatchers.IO)
    private val toolExecutionJobs = ConcurrentHashMap<String, Job>()
    // private val conversationHistory = mutableListOf<Pair<String, String>>() // Moved to MessageExecutionContext
    // private val conversationMutex = Mutex() // Moved to MessageExecutionContext

    private var accumulatedInputTokenCount = 0L
    private var accumulatedOutputTokenCount = 0L
    private var accumulatedCachedInputTokenCount = 0L
    private var currentRequestInputTokenCount = 0L
    private var currentRequestOutputTokenCount = 0L
    private var currentRequestCachedInputTokenCount = 0L

    // Callbacks
    private var currentResponseCallback: ((content: String, thinking: String?) -> Unit)? = null
    private var currentCompleteCallback: (() -> Unit)? = null

    // Package manager for handling tool packages
    private val packageManager = PackageManager.getInstance(context, toolHandler)

    // remembers the last reply for the notification
    private var lastReplyContent: String? = null

    init {
        com.ai.assistance.vexia.api.chat.library.MemoryLibrary.initialize(context)
        initScope.launch {
            runCatching {
                ensureInitialized()
            }.onFailure { e ->
                AppLogger.e(TAG, "Failed to initialise MultiServiceManager", e)
            }
        }
        initScope.launch {
            runCatching {
                toolHandler.registerDefaultTools()
            }.onFailure { e ->
                AppLogger.e(TAG, "Failed to register the default tools", e)
            }
        }
    }

    /**
     * Get the AIService for a function type
     * @param functionType the function type
     * @return the AIService instance
     */
    suspend fun getAIServiceForFunction(functionType: FunctionType): AIService {
        ensureInitialized()
        return getAIServiceForFunction(
            functionType = functionType,
            chatModelConfigIdOverride = null,
            chatModelIndexOverride = null
        )
    }

    suspend fun acquireAIServiceForFunction(
        functionType: FunctionType,
        chatModelConfigIdOverride: String? = null,
        chatModelIndexOverride: Int? = null
    ): MultiServiceManager.ServiceLease {
        ensureInitialized()
        val overrideConfigId = chatModelConfigIdOverride?.takeIf { it.isNotBlank() }
        return if (functionType == FunctionType.CHAT && overrideConfigId != null) {
            multiServiceManager.acquireServiceForConfig(
                overrideConfigId, (chatModelIndexOverride ?: 0).coerceAtLeast(0)
            )
        } else {
            multiServiceManager.acquireServiceForFunction(functionType)
        }
    }

    suspend fun getAIServiceForFunction(
        functionType: FunctionType,
        chatModelConfigIdOverride: String?,
        chatModelIndexOverride: Int?
    ): AIService {
        ensureInitialized()
        val overrideConfigId = chatModelConfigIdOverride?.takeIf { it.isNotBlank() }
        return if (functionType == FunctionType.CHAT && overrideConfigId != null) {
            multiServiceManager.getServiceForConfig(
                configId = overrideConfigId,
                modelIndex = (chatModelIndexOverride ?: 0).coerceAtLeast(0)
            )
        } else {
            multiServiceManager.getServiceForFunction(functionType)
        }
    }

    /**
     * Provider and model for a function type
     * @param functionType the function type
     * @return Pair<provider, modelName>, e.g. Pair("DEEPSEEK", "deepseek-chat")
     */
    suspend fun getProviderAndModelForFunction(functionType: FunctionType): Pair<String, String> {
        return getProviderAndModelForFunction(
            functionType = functionType,
            chatModelConfigIdOverride = null,
            chatModelIndexOverride = null
        )
    }

    suspend fun getProviderAndModelForFunction(
        functionType: FunctionType,
        chatModelConfigIdOverride: String?,
        chatModelIndexOverride: Int?
    ): Pair<String, String> {
        val service = getAIServiceForFunction(
            functionType = functionType,
            chatModelConfigIdOverride = chatModelConfigIdOverride,
            chatModelIndexOverride = chatModelIndexOverride
        )
        val providerModel = service.providerModel
        // providerModel is "PROVIDER:modelName", split on the first colon
        val colonIndex = providerModel.indexOf(":")
        return if (colonIndex > 0) {
            val provider = providerModel.substring(0, colonIndex)
            val modelName = providerModel.substring(colonIndex + 1)
            Pair(provider, modelName)
        } else {
            // with no colon the whole string is the provider and modelName stays empty
            Pair(providerModel, "")
        }
    }

    suspend fun getDisplayProviderAndModelForFunction(
        functionType: FunctionType,
        chatModelConfigIdOverride: String?,
        chatModelIndexOverride: Int?
    ): Pair<String, String> {
        val (provider, modelName) = getProviderAndModelForFunction(
            functionType = functionType,
            chatModelConfigIdOverride = chatModelConfigIdOverride,
            chatModelIndexOverride = chatModelIndexOverride
        )
        val config = getModelConfigForFunction(
            functionType = functionType,
            chatModelConfigIdOverride = chatModelConfigIdOverride,
            chatModelIndexOverride = chatModelIndexOverride
        )
        return Pair("$provider/${config.name}", modelName)
    }

    suspend fun getModelConfigForFunction(
        functionType: FunctionType,
        chatModelConfigIdOverride: String? = null,
        chatModelIndexOverride: Int? = null
    ): ModelConfigData {
        ensureInitialized()
        val overrideConfigId = chatModelConfigIdOverride?.takeIf { it.isNotBlank() }
        return if (functionType == FunctionType.CHAT && overrideConfigId != null) {
            multiServiceManager.getModelConfigForConfig(overrideConfigId)
        } else {
            multiServiceManager.getModelConfigForFunction(functionType)
        }
    }

    /**
     * Refresh the AIService for a function type; called when its configuration changes
     * @param functionType the function type
     */
    suspend fun refreshServiceForFunction(functionType: FunctionType) {
        ensureInitialized()
        multiServiceManager.refreshServiceForFunction(functionType)
    }

    /** Refresh every AIService instance; called when the global configuration changes */
    suspend fun refreshAllServices() {
        ensureInitialized()
        multiServiceManager.refreshAllServices()
    }

    private suspend fun getModelParametersForFunction(
        functionType: FunctionType,
        chatModelConfigIdOverride: String? = null,
        chatModelIndexOverride: Int? = null
    ): List<com.ai.assistance.vexia.data.model.ModelParameter<*>> {
        ensureInitialized()
        val overrideConfigId = chatModelConfigIdOverride?.takeIf { it.isNotBlank() }
        return if (functionType == FunctionType.CHAT && overrideConfigId != null) {
            multiServiceManager.getModelParametersForConfig(overrideConfigId)
        } else {
            multiServiceManager.getModelParametersForFunction(functionType)
        }
    }

    suspend fun callFunctionModel(
        functionType: FunctionType,
        turns: List<PromptTurn>,
        enableThinking: Boolean = false,
        recordTokenUsage: Boolean = true
    ): String {
        ensureInitialized()
        return acquireAIServiceForFunction(functionType).use { lease ->
            val serviceForFunction = lease.service
            val modelParameters = lease.modelParameters
            val output = StringBuilder()

            serviceForFunction
                .sendMessage(
                    context = context,
                    chatHistory = turns,
                    modelParameters = modelParameters,
                    enableThinking = enableThinking,
                    stream = false,
                    availableTools = emptyList(),
                    preserveThinkInHistory = true,
                    recordTokenUsage = recordTokenUsage
                )
                .collect { chunk ->
                    output.append(chunk)
                }

            output.toString()
        }
    }

    private fun publishRequestWindowEstimate(windowSize: Long) {
        _requestWindowEstimate.value = windowSize
    }

    private suspend fun estimatePreparedRequestWindow(
        serviceForFunction: AIService,
        preparedHistory: List<PromptTurn>,
        availableTools: List<ToolPrompt>?,
        publishEstimate: Boolean
    ): Long {
        val windowSize =
            serviceForFunction.calculateInputTokens(
                chatHistory = preparedHistory,
                availableTools = availableTools
            )
        if (publishEstimate) {
            publishRequestWindowEstimate(windowSize)
        }
        return windowSize
    }

    private fun applyPromptFinalizeHooks(
        initialContext: PromptHookContext,
        dispatchHooks: (PromptHookContext) -> PromptHookContext = PromptHookRegistry::dispatchPromptFinalizeHooks
    ): PromptHookContext {
        return dispatchHooks(initialContext)
    }

    private fun bypassPromptHooks(context: PromptHookContext): PromptHookContext = context

    private suspend fun buildPromptFinalizeMetadata(
        chatId: String?,
        roleCardId: String?,
        workspacePath: String?,
        workspaceEnv: String?,
        enableThinking: Boolean,
        stream: Boolean,
        isSubTask: Boolean
    ): Map<String, Any?> {
        return mapOf(
            "workspacePath" to workspacePath,
            "workspaceEnv" to workspaceEnv,
            "enableThinking" to enableThinking,
            "stream" to stream,
            "isSubTask" to isSubTask
        ) + buildActivePromptHookMetadata(context, chatId, roleCardId)
    }

    private fun applyFinalizedCurrentUserTurn(
        preparedHistory: List<PromptTurn>,
        originalCurrentMessage: String,
        finalizedCurrentMessage: String
    ): List<PromptTurn> {
        if (finalizedCurrentMessage.isBlank()) {
            return preparedHistory
        }

        val lastTurn = preparedHistory.lastOrNull()
        return when {
            lastTurn?.kind == PromptTurnKind.USER &&
                lastTurn.content == finalizedCurrentMessage -> {
                preparedHistory
            }
            lastTurn?.kind == PromptTurnKind.USER &&
                lastTurn.content == originalCurrentMessage -> {
                preparedHistory.dropLast(1) + lastTurn.copy(content = finalizedCurrentMessage)
            }
            else -> {
                preparedHistory.appendUserTurnIfMissing(finalizedCurrentMessage)
            }
        }
    }

    suspend fun estimateRequestWindowFromMemory(
        message: String,
        chatHistory: List<PromptTurn>,
        chatId: String? = null,
        workspacePath: String? = null,
        workspaceEnv: String? = null,
        functionType: FunctionType = FunctionType.CHAT,
        promptFunctionType: PromptFunctionType = PromptFunctionType.CHAT,
        enableThinking: Boolean = false,
        customSystemPromptTemplate: String? = null,
        roleCardId: String? = null,
        enableGroupOrchestrationHint: Boolean = false,
        groupParticipantNamesText: String? = null,
        proxySenderName: String? = null,
        isSubTask: Boolean = false,
        chatModelConfigIdOverride: String? = null,
        chatModelIndexOverride: Int? = null,
        memorySpaceIdOverride: String? = null,
        stream: Boolean = true,
        publishEstimate: Boolean = true
    ): Long {
        val modelConfig =
            getModelConfigForFunction(
                functionType = functionType,
                chatModelConfigIdOverride = chatModelConfigIdOverride,
                chatModelIndexOverride = chatModelIndexOverride
            )
        val preparedHistory =
            prepareConversationHistory(
                chatHistory = chatHistory,
                processedInput = message,
                chatId = chatId,
                workspacePath = workspacePath,
                workspaceEnv = workspaceEnv,
                promptFunctionType = promptFunctionType,
                customSystemPromptTemplate = customSystemPromptTemplate,
                roleCardId = roleCardId,
                enableGroupOrchestrationHint = enableGroupOrchestrationHint,
                groupParticipantNamesText = groupParticipantNamesText,
                proxySenderName = proxySenderName,
                isSubTask = isSubTask,
                functionType = functionType,
                modelConfig = modelConfig,
                memorySpaceIdOverride = memorySpaceIdOverride,
                dispatchHistoryHooks = PromptHookRegistry::dispatchPromptEstimateHistoryHooks,
                dispatchSystemPromptComposeHooks = ::bypassPromptHooks,
                dispatchToolPromptComposeHooks = ::bypassPromptHooks
            )

        return acquireAIServiceForFunction(
                functionType = functionType,
                chatModelConfigIdOverride = chatModelConfigIdOverride,
                chatModelIndexOverride = chatModelIndexOverride
            ).use { lease ->
            val modelParameters = lease.modelParameters
            val serviceForFunction = lease.service
            val availableTools =
                getAvailableToolsForFunction(
                    functionType = functionType,
                    chatId = chatId,
                    promptFunctionType = promptFunctionType,
                    roleCardId = roleCardId,
                    modelConfig = modelConfig
                )

            var finalProcessedInput = message
            var finalPreparedHistory = preparedHistory
            val beforeFinalizeContext =
                applyPromptFinalizeHooks(
                    PromptHookContext(
                        stage = "before_finalize_prompt",
                        chatId = chatId,
                        functionType = functionType.name,
                        promptFunctionType = promptFunctionType.name,
                        rawInput = message,
                        processedInput = finalProcessedInput,
                        preparedHistory = finalPreparedHistory,
                        modelParameters = serializePromptHookModelParameters(modelParameters),
                        availableTools = serializePromptHookToolPrompts(availableTools),
                        metadata = buildPromptFinalizeMetadata(
                            chatId = chatId,
                            roleCardId = roleCardId,
                            workspacePath = workspacePath,
                            workspaceEnv = workspaceEnv,
                            enableThinking = enableThinking,
                            stream = stream,
                            isSubTask = isSubTask
                        )
                    ),
                    dispatchHooks = PromptHookRegistry::dispatchPromptEstimateFinalizeHooks
                )
            finalProcessedInput = beforeFinalizeContext.processedInput ?: finalProcessedInput
            finalPreparedHistory = beforeFinalizeContext.preparedHistory
            val beforeSendContext =
                applyPromptFinalizeHooks(
                    beforeFinalizeContext.copy(
                        stage = "before_send_to_model",
                        processedInput = finalProcessedInput,
                        preparedHistory = finalPreparedHistory
                    ),
                    dispatchHooks = PromptHookRegistry::dispatchPromptEstimateFinalizeHooks
                )
            finalProcessedInput = beforeSendContext.processedInput ?: finalProcessedInput
            finalPreparedHistory = beforeSendContext.preparedHistory
            if (!ChatUtils.isGeminiProviderModel(serviceForFunction.providerModel)) {
                finalProcessedInput = ChatUtils.stripGeminiThoughtSignatureMeta(finalProcessedInput)
                finalPreparedHistory = ChatUtils.stripGeminiThoughtSignatureMetaTurns(finalPreparedHistory)
            }

            val requestHistory =
                applyFinalizedCurrentUserTurn(
                    preparedHistory = finalPreparedHistory,
                    originalCurrentMessage = message,
                    finalizedCurrentMessage = finalProcessedInput
                ).mergeAdjacentTurns { previous, current ->
                    previous.kind == PromptTurnKind.USER &&
                        current.kind == PromptTurnKind.USER &&
                        previous.toolName == current.toolName
                }

            estimatePreparedRequestWindow(
                serviceForFunction = serviceForFunction,
                preparedHistory = requestHistory,
                availableTools = availableTools,
                publishEstimate = publishEstimate
            )
        }
    }

    /** Send a message to the AI service */
    suspend fun sendMessage(
        options: SendMessageOptions
    ): Stream<String> {
        val message = options.message
        val chatId = options.chatId
        val chatHistory = options.chatHistory
        val workspacePath = options.workspacePath
        val workspaceEnv = options.workspaceEnv
        val functionType = options.functionType
        val promptFunctionType = options.promptFunctionType
        val enableThinking = options.enableThinking
        val enableMemoryAutoUpdate = options.enableMemoryAutoUpdate
        val maxTokens = options.maxTokens
        val tokenUsageThreshold = options.tokenUsageThreshold
        val customSystemPromptTemplate = options.customSystemPromptTemplate
        val isSubTask = options.isSubTask
        val subtaskMaxToolCalls = options.subtaskMaxToolCalls
        if (subtaskMaxToolCalls != null) {
            require(isSubTask) { "subtaskMaxToolCalls is only supported for a subtask" }
            require(subtaskMaxToolCalls in 1..64) { "subtaskMaxToolCalls must be from 1 through 64" }
        }
        val characterName = options.characterName
        val avatarUri = options.avatarUri
        val roleCardId = options.roleCardId
        val enableGroupOrchestrationHint = options.enableGroupOrchestrationHint
        val groupParticipantNamesText = options.groupParticipantNamesText
        val proxySenderName = options.proxySenderName
        val callbacks = options.callbacks
        val notifyReplyOverride = options.notifyReplyOverride
        val chatModelConfigIdOverride = options.chatModelConfigIdOverride
        val chatModelIndexOverride = options.chatModelIndexOverride
        val memorySpaceIdOverride = options.memorySpaceIdOverride
        val stream = options.stream
        val disableWarning = options.disableWarning
        val onNonFatalError: suspend (error: String) -> Unit = { error ->
            options.onNonFatalError(error)
            callbacks?.onNonFatalError(error)
        }
        val onTokenLimitExceeded: (suspend () -> Unit)? =
            if (options.onTokenLimitExceeded != null || callbacks != null) {
                suspend {
                    options.onTokenLimitExceeded?.invoke()
                    callbacks?.onTokenLimitExceeded()
                }
            } else {
                null
            }
        val onToolInvocation: (suspend (String) -> Unit)? =
            if (options.onToolInvocation != null || callbacks != null) {
                { toolName ->
                    options.onToolInvocation?.invoke(toolName)
                    callbacks?.onToolInvocation(toolName)
                }
            } else {
                null
            }

        AppLogger.d(TAG, "sendMessage started: functionType=$functionType, promptFunctionType=$promptFunctionType")
        accumulatedInputTokenCount = 0L
        accumulatedOutputTokenCount = 0L
        accumulatedCachedInputTokenCount = 0L
        currentRequestInputTokenCount = 0L
        currentRequestOutputTokenCount = 0L
        currentRequestCachedInputTokenCount = 0L

        val eventChannel = MutableSharedStream<TextStreamEvent>(replay = Int.MAX_VALUE)
        val wrappedStream = stream {
            val execContext =
                MessageExecutionContext(
                    executionId = nextExecutionContextId.incrementAndGet(),
                    conversationHistory = chatHistory.toMutableList(),
                    eventChannel = eventChannel,
                    subtaskExecution = subtaskMaxToolCalls?.let { maximum ->
                        SubtaskExecutionState(maximum) { recordJson ->
                            callbacks?.onSubtaskToolResult(recordJson)
                        }
                    },
                )
            registerExecutionContext(execContext)
            // One execution publishes every tool round into a single response stream, while each
            // provider numbers its revision events from the start of its own round. Counting every
            // emitted character lets the relay translate a round-local offset into an offset of the
            // whole response.
            val outerCollector = this
            val countingCollector =
                object : StreamCollector<String> {
                    override suspend fun emit(value: String) {
                        execContext.emittedLength += value.length
                        outerCollector.emit(value)
                    }
                }
            var hadFatalError = false
            var providerStreamCollectionStarted = false
            try {
                // keep every step on the IO dispatcher
                withContext(Dispatchers.IO) {
                    // only start the service on the first turn of a chat, and mark the foreground notification as running
                    if (!isSubTask) {
                        startAiService(characterName, avatarUri)
                    }

                    // Update state to show we're processing
                    if (!isSubTask) {
                    withContext(Dispatchers.Main) {
                        _inputProcessingState.value = InputProcessingState.Processing(context.getString(R.string.enhanced_processing_message))
                        }
                    }

                    val startTime = messageTimingNow()
                    val modelSnapshot =
                        getModelExecutionSnapshot(
                            execContext,
                            functionType,
                            chatModelConfigIdOverride,
                            chatModelIndexOverride
                        )

                    // Prepare conversation history with system prompt
                    val preparedHistory =
                            prepareConversationHistory(
                                    execContext.conversationHistory, // always use the internal history
                                    message,
                                    chatId,
                                    workspacePath,
                                    workspaceEnv,
                                    promptFunctionType,
                                    customSystemPromptTemplate,
                                    roleCardId,
                                    enableGroupOrchestrationHint,
                                    groupParticipantNamesText,
                                    proxySenderName,
                                    isSubTask,
                                    functionType,
                                    modelSnapshot.config,
                                    memorySpaceIdOverride
                            )
                    val tAfterPrepareHistory = messageTimingNow()
                    AppLogger.d(TAG, "sendMessage local timing: prepareConversationHistory=${tAfterPrepareHistory - startTime}ms")

                    // important: the prepared history, system prompt included, then updates the internal conversationHistory state
                    execContext.conversationHistory.clear()
                    execContext.conversationHistory.addAll(preparedHistory)

                    // Update UI state to connecting
                    if (!isSubTask) {
                    withContext(Dispatchers.Main) {
                        _inputProcessingState.value = InputProcessingState.Connecting(context.getString(R.string.enhanced_connecting_service))
                        }
                    }

                    // Get all model parameters from preferences (with enabled state)
                    val modelParameters = modelSnapshot.modelParameters
                    val tAfterModelParams = messageTimingNow()
                    AppLogger.d(TAG, "sendMessage local timing: getModelParametersForFunction=${tAfterModelParams - tAfterPrepareHistory}ms")

                    // get the AIService for this function type
                    val serviceForFunction = modelSnapshot.service
                    val tAfterGetService = messageTimingNow()
                    AppLogger.d(TAG, "sendMessage local timing: getAIServiceForFunction=${tAfterGetService - tAfterModelParams}ms")

                    // clear the per-request token counters
                    _perRequestTokenCounts.value = null
                    currentRequestInputTokenCount = 0L
                    currentRequestOutputTokenCount = 0L
                    currentRequestCachedInputTokenCount = 0L

                    // get the tool list when Tool Call is on
                    val availableTools = getAvailableToolsForFunction(
                        functionType = functionType,
                        chatId = chatId,
                        promptFunctionType = promptFunctionType,
                        roleCardId = roleCardId,
                        modelConfig = modelSnapshot.config
                    )
                    val tAfterGetTools = messageTimingNow()
                    AppLogger.d(TAG, "sendMessage local timing: getAvailableToolsForFunction=${tAfterGetTools - tAfterGetService}ms")

                    var finalProcessedInput = message
                    var finalPreparedHistory = preparedHistory
                    val beforeFinalizeContext =
                        applyPromptFinalizeHooks(
                            PromptHookContext(
                                stage = "before_finalize_prompt",
                                chatId = chatId,
                                functionType = functionType.name,
                                promptFunctionType = promptFunctionType.name,
                                rawInput = message,
                                processedInput = finalProcessedInput,
                                preparedHistory = finalPreparedHistory,
                                modelParameters = serializePromptHookModelParameters(modelParameters),
                                availableTools = serializePromptHookToolPrompts(availableTools),
                                metadata = buildPromptFinalizeMetadata(
                                    chatId = chatId,
                                    roleCardId = roleCardId,
                                    workspacePath = workspacePath,
                                    workspaceEnv = workspaceEnv,
                                    enableThinking = enableThinking,
                                    stream = stream,
                                    isSubTask = isSubTask
                                )
                            )
                        )
                    finalProcessedInput = beforeFinalizeContext.processedInput ?: finalProcessedInput
                    finalPreparedHistory = beforeFinalizeContext.preparedHistory
                    val beforeSendContext =
                        applyPromptFinalizeHooks(
                            beforeFinalizeContext.copy(
                                stage = "before_send_to_model",
                                processedInput = finalProcessedInput,
                                preparedHistory = finalPreparedHistory
                            )
                        )
                    finalProcessedInput = beforeSendContext.processedInput ?: finalProcessedInput
                    finalPreparedHistory = beforeSendContext.preparedHistory
                    if (!ChatUtils.isGeminiProviderModel(serviceForFunction.providerModel)) {
                        finalProcessedInput = ChatUtils.stripGeminiThoughtSignatureMeta(finalProcessedInput)
                        finalPreparedHistory = ChatUtils.stripGeminiThoughtSignatureMetaTurns(finalPreparedHistory)
                    }
                    val requestHistory =
                        applyFinalizedCurrentUserTurn(
                            preparedHistory = finalPreparedHistory,
                            originalCurrentMessage = message,
                            finalizedCurrentMessage = finalProcessedInput
                        ).mergeAdjacentTurns { previous, current ->
                            previous.kind == PromptTurnKind.USER &&
                                current.kind == PromptTurnKind.USER &&
                                previous.toolName == current.toolName
                        }
                    execContext.conversationHistory.clear()
                    execContext.conversationHistory.addAll(requestHistory)
                    AppLogger.d(
                        TAG,
                        "sendMessage requestHistory turns=${requestHistory.size} original=${ChatTrace.describe(message)} finalized=${ChatTrace.describe(finalProcessedInput)} lastUser=${ChatTrace.describe(requestHistory.lastOrNull { it.kind == PromptTurnKind.USER }?.content.orEmpty())}"
                    )
                    estimatePreparedRequestWindow(
                        serviceForFunction = serviceForFunction,
                        preparedHistory = requestHistory,
                        availableTools = availableTools,
                        publishEstimate = true
                    )

                    // use the new Stream API
                    AppLogger.d(TAG, "sendMessage pre-request timing: ${tAfterGetTools - startTime}ms, streaming: $stream")
                    val requestStartTime = messageTimingNow()
                    val roundStartLength = execContext.emittedLength
                    val responseStream =
                            serviceForFunction.sendMessage(
                                    context = this@EnhancedAIService.context,
                                    chatHistory = requestHistory,
                                    modelParameters = modelParameters,
                                    enableThinking = enableThinking,
                                    stream = stream,
                                    availableTools = availableTools,
                                    onTokensUpdated = { input, cachedInput, output ->
                                        currentRequestInputTokenCount = input.coerceAtLeast(0)
                                        currentRequestOutputTokenCount = output.coerceAtLeast(0)
                                        currentRequestCachedInputTokenCount = cachedInput.coerceAtLeast(0)
                                        _perRequestTokenCounts.value = Pair(input, output)
                                    },
                                     onNonFatalError = onNonFatalError,
                            )
                    // first response received, update the state
                    var isFirstChunk = true

                    // start a new turn to manage the content
                    startAssistantResponseRound(execContext)

                    // collect from the raw stream and handle it
                    var chunkCount = 0
                    var totalChars = 0
                    var lastLogTime = messageTimingNow()

                    providerStreamCollectionStarted = true
                    responseStream.collectWithRevisionRelay(
                        eventChannel = execContext.eventChannel,
                        roundStartLength = roundStartLength,
                        onRollback = { snapshot ->
                            execContext.roundManager.updateContent(snapshot)
                        },
                        onCompletion = { finalRoundContent ->
                            execContext.streamBuffer.setLength(0)
                            execContext.streamBuffer.append(finalRoundContent)
                            execContext.roundManager.updateContent(finalRoundContent)
                        },
                    ) { content ->
                        // first chunk received, update the state
                        if (isFirstChunk) {
                            if (!isSubTask) {
                                withContext(Dispatchers.Main) {
                                    _inputProcessingState.value =
                                            InputProcessingState.Receiving(context.getString(R.string.enhanced_receiving_response))
                                }
                            }
                            isFirstChunk = false
                            logMessageTiming(
                                stage = "enhanced.sendMessage.firstResponseChunk",
                                startTimeMs = requestStartTime,
                                details = "functionType=$functionType, stream=$stream"
                            )
                        }

                        // running totals
                        chunkCount++
                        totalChars += content.length

                        // periodic logging
                        val currentTime = messageTimingNow()
                        if (currentTime - lastLogTime > 5000) { // log every 5 seconds
                            AppLogger.d(TAG, "Received $chunkCount chunks, $totalChars characters in total")
                            lastLogTime = currentTime
                        }

                        // The helper owns revision-applied accumulation; raw chunks are only
                        // forwarded here so discarded text cannot re-enter the round buffers.
                        countingCollector.emit(content)
                    }
                    providerStreamCollectionStarted = false

                    // Update accumulated token counts and persist them
                    val inputTokens = serviceForFunction.inputTokenCount
                    val cachedInputTokens = serviceForFunction.cachedInputTokenCount
                    val outputTokens = serviceForFunction.outputTokenCount
                    accumulatedInputTokenCount += inputTokens
                    accumulatedOutputTokenCount += outputTokens
                    accumulatedCachedInputTokenCount =
                        accumulatedCachedInputTokenCount + cachedInputTokens
                    currentRequestInputTokenCount = 0L
                    currentRequestOutputTokenCount = 0L
                    currentRequestCachedInputTokenCount = 0L

                    AppLogger.d(
                            TAG,
                            "Token count updated for $functionType. Input: $inputTokens, Output: $outputTokens, CachedInput: $cachedInputTokens. Turn Accumulated: $accumulatedInputTokenCount, $accumulatedOutputTokenCount, $accumulatedCachedInputTokenCount"
                    )
                    logMessageTiming(
                        stage = "enhanced.sendMessage.streamComplete",
                        startTimeMs = requestStartTime,
                        details = "functionType=$functionType, totalChars=$totalChars, stream=$stream"
                    )
                }
            } catch (e: CancellationException) {
                execContext.subtaskExecution?.stop(SubtaskExecutionState.Reason.CANCELLED, e.message)
                invalidateExecutionContext(execContext, "sendMessage.collect.cancelled")
                AppLogger.d(TAG, "sendMessage stream cancelled")
                throw e
            } catch (e: Exception) {
                if (execContext.subtaskExecution != null) {
                    hadFatalError = true
                    execContext.subtaskExecution.stop(SubtaskExecutionState.Reason.EXECUTION_ERROR, e.message)
                    AppLogger.e(TAG, "Subtask model execution failed", e)
                    throw e
                }
                // a Socket closed after a user cancellation is expected and must not be treated as an error
                val isSocketClosed = e.message?.contains("Socket closed", ignoreCase = true) == true
                if (isSocketClosed) {
                    if (isExecutionContextActive(execContext)) {
                        AppLogger.d(TAG, "Stream was cancelled by the user (Socket closed).")
                    } else {
                        AppLogger.d(TAG, "Stream closed after execution context was invalidated.")
                    }
                } else {
                    hadFatalError = true
                    // Handle any exceptions
                    AppLogger.e(TAG, "Error while sending the message: ${e.message}", e)
                    if (!providerStreamCollectionStarted) {
                        withContext(Dispatchers.Main) {
                            _inputProcessingState.value =
                                    InputProcessingState.Error(message = context.getString(R.string.enhanced_error_with_message, e.message ?: ""))
                        }
                    }
                }

                // on an unrecoverable error the service stops too, unless the user cancelled
                if (!isSocketClosed) {
                    if (!isSubTask) stopAiService()
                    if (!providerStreamCollectionStarted) {
                        throw e
                    }
                }
            } finally {
                try {
                    // runs once stream handling finishes; a cancelled turn must not continue into the completion logic.
                    if (!hadFatalError && isExecutionContextActive(execContext)) {
                        val collector = countingCollector
                        withContext(Dispatchers.IO) {
                            processStreamCompletion(
                                execContext,
                                functionType,
                                promptFunctionType,
                                collector,
                                enableThinking,
                                enableMemoryAutoUpdate,
                                onNonFatalError,
                                onTokenLimitExceeded,
                                maxTokens,
                                tokenUsageThreshold,
                                isSubTask,
                                characterName,
                                avatarUri,
                                roleCardId,
                                chatId,
                                onToolInvocation,
                                notifyReplyOverride,
                                chatModelConfigIdOverride,
                                chatModelIndexOverride,
                                memorySpaceIdOverride,
                                stream,
                                enableGroupOrchestrationHint,
                                disableWarning
                            )
                        }
                    } else if (!hadFatalError) {
                        AppLogger.d(
                            TAG,
                            "Skipping the stream completion: the execution context is stale, id=${execContext.executionId}"
                        )
                    }
                } catch (e: CancellationException) {
                    execContext.subtaskExecution?.stop(SubtaskExecutionState.Reason.CANCELLED, e.message)
                    throw e
                } catch (e: Exception) {
                    execContext.subtaskExecution?.stop(SubtaskExecutionState.Reason.EXECUTION_ERROR, e.message)
                    throw e
                } finally {
                    unregisterExecutionContext(execContext)
                    try {
                        execContext.subtaskExecution?.let { state ->
                            if (!state.isStopped()) {
                                state.stop(
                                    SubtaskExecutionState.Reason.EXECUTION_ERROR,
                                    "Subtask execution ended without a terminal outcome",
                                )
                            }
                            state.takeOutcomeJson()?.let { callbacks?.onSubtaskCompleted(it) }
                        }
                    } finally {
                        withContext(NonCancellable) {
                            releaseModelExecutionSnapshot(execContext)
                        }
                    }
                }
            }
        }
        return wrappedStream.withEventChannel(eventChannel)
    }

    /**
     * Detect tool calls with a streaming XML parser, which is more reliable than regexes alone
     * @param content the content to scan for tool calls
     * @return the content after detection, with any format problems repaired
     */
    private suspend fun enhanceToolDetection(content: String): String {
        try {
            // see whether the content might hold a tool call
            if (!ChatMarkupRegex.containsToolTag(content)) {
                return content
            }

            // wrap the text in a stream, using stream() rather than asCharStream()
            val charStream = content.stream()

            // split the stream with the XML plugin
            val plugins = listOf(StreamXmlPlugin())

            // keep the enhanced content
            val enhancedContent = StringBuilder()

            // track whether a tool tag turned up
            var foundToolTag = false

            // handle the split events
            charStream.splitBy(plugins).collect { group ->
                when (val tag = group.tag) {
                    // an XML tag
                    is StreamXmlPlugin -> {
                        val xmlContent = StringBuilder()
                        group.stream.collect { char -> xmlContent.append(char) }

                        val xml = xmlContent.toString()
                        // is it a tool tag?
                        val tagName = ChatMarkupRegex.extractOpeningTagName(xml)
                        if (ChatMarkupRegex.isToolTagName(tagName) && tagName != null && isToolXmlBlock(xml, tagName)) {
                            foundToolTag = true
                            // normalise the format so the tool call regex expects it
                            val normalizedXml = normalizeToolXml(xml)
                            enhancedContent.append(normalizedXml)
                            AppLogger.d(TAG, "Tool call XML detected and normalised by the streaming pass")
                        } else {
                            // keep every other XML tag
                            enhancedContent.append(xml)
                        }
                    }
                    // plain text
                    null -> {
                        val textContent = StringBuilder()
                        group.stream.collect { char -> textContent.append(char) }
                        enhancedContent.append(textContent.toString())
                    }
                    // the required else branch
                    else -> {
                        val textContent = StringBuilder()
                        group.stream.collect { char -> textContent.append(char) }
                        enhancedContent.append(textContent.toString())
                        AppLogger.w(TAG, "Unknown tag type: ${tag::class.java.simpleName}")
                    }
                }
            }

            // return the enhanced content when a tool tag was found, the original otherwise
            return if (foundToolTag) {
                AppLogger.d(TAG, "Enhanced XML tool detection finished")
                enhancedContent.toString()
            } else {
                content
            }
        } catch (e: Exception) {
            // on a streaming failure keep the original content and log the error
            AppLogger.e(TAG, "Enhanced tool detection failed: ${e.message}", e)
            return content
        }
    }

    /**
     * Normalise tool XML to what the regexes expect
     * @param xml the raw XML text
     * @return the normalised XML
     */
    private fun normalizeToolXml(xml: String): String {
        var result = xml.trim()
        val toolTagName = ChatMarkupRegex.extractOpeningTagName(result)

        // make sure the tool name format is right
        if (ChatMarkupRegex.isToolTagName(toolTagName) && toolTagName != null) {
            result = result.replace(
                Regex("<${Regex.escape(toolTagName)}\\s+name\\s*=", RegexOption.IGNORE_CASE),
                "<$toolTagName name="
            )
        }

        // make sure the parameter format is right
        result = result.replace(Regex("<param\\s+name\\s*="), "<param name=")

        return result
    }

    private fun isToolXmlBlock(xml: String, tagName: String): Boolean {
        val trimmed = xml.trim()
        if (trimmed.endsWith("/>")) {
            return true
        }
        return trimmed.contains("</$tagName>")
    }

    private data class TruncatedToolRoundRecovery(
        val repairedContent: String,
        val appendedSuffix: String,
        val invalidatedToolNames: List<String>
    )

    private fun detectAndRepairTruncatedToolRound(content: String): TruncatedToolRoundRecovery? {
        if (!content.contains("<tool", ignoreCase = true)) {
            return null
        }

        val completeToolBlocks = ChatMarkupRegex.toolCallPattern.findAll(content).toList()
        val openToolPattern =
            Regex(
                "<(${ChatMarkupRegex.TOOL_TAG_NAME_REGEX_SOURCE})\\b[^>]*",
                setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL)
            )

        val candidate = openToolPattern.findAll(content).lastOrNull { match ->
            completeToolBlocks.none { block ->
                match.range.first >= block.range.first && match.range.last <= block.range.last
            }
        } ?: return null

        val fragment = content.substring(candidate.range.first)
        if (!Regex("\\bname\\s*=\\s*\"", RegexOption.IGNORE_CASE).containsMatchIn(fragment)) {
            return null
        }

        val tagName =
            (ChatMarkupRegex.extractOpeningTagName(fragment) ?: candidate.groupValues.getOrNull(1))
                ?.takeIf { ChatMarkupRegex.isToolTagName(it) }
                ?: ChatMarkupRegex.generateRandomToolTagName()

        if (Regex("</${Regex.escape(tagName)}\\s*>", RegexOption.IGNORE_CASE).containsMatchIn(fragment)) {
            return null
        }

        val appendedSuffix = buildTruncatedToolRepairSuffix(fragment, tagName)
        if (appendedSuffix.isEmpty()) {
            return null
        }
        val repairedContent = content + appendedSuffix
        val invalidatedToolNames =
            buildList {
                ChatMarkupRegex.toolCallPattern.findAll(content)
                    .mapNotNull { match ->
                        match.groupValues.getOrNull(2)?.trim()?.takeIf { it.isNotEmpty() }
                    }
                    .forEach { add(it) }
                extractXmlAttributeValue(fragment, "name")
                    ?.trim()
                    ?.takeIf { it.isNotEmpty() }
                    ?.let { add(it) }
            }
                .distinct()
                .toList()

        return TruncatedToolRoundRecovery(
            repairedContent = repairedContent,
            appendedSuffix = appendedSuffix,
            invalidatedToolNames = invalidatedToolNames
        )
    }

    private fun buildTruncatedToolRepairSuffix(fragment: String, fallbackTagName: String): String {
        val toolTagName =
            fallbackTagName.takeIf { ChatMarkupRegex.isToolTagName(it) }
                ?: ChatMarkupRegex.generateRandomToolTagName()

        val openingTagEnd = fragment.indexOf('>')
        if (openingTagEnd < 0) {
            return completePartialOpenTag(fragment, toolTagName, defaultNameValue = "truncated_tool_call") +
                "</$toolTagName>"
        }

        val body = fragment.substring(openingTagEnd + 1)
        val completeTagPattern =
            Regex("</?([A-Za-z][A-Za-z0-9_]*)\\b[^>]*>", RegexOption.IGNORE_CASE)
        var openParamCount = 0

        completeTagPattern.findAll(body).forEach { match ->
            val tagText = match.value
            val tagName = match.groupValues[1]
            val isClosing = tagText.startsWith("</")

            when {
                tagName.equals("param", ignoreCase = true) -> {
                    if (isClosing) {
                        if (openParamCount > 0) {
                            openParamCount--
                        }
                    } else if (!tagText.endsWith("/>")) {
                        openParamCount++
                    }
                }

                tagName.equals(toolTagName, ignoreCase = true) && isClosing -> {
                    return ""
                }
            }
        }

        val suffix = StringBuilder()
        val trailingPartialTag = extractTrailingPartialTag(fragment)
        var toolClosedBySuffix = false

        if (trailingPartialTag != null) {
            when {
                isPartialClosingTagFor(trailingPartialTag, "param") -> {
                    suffix.append(completePartialClosingTag(trailingPartialTag, "param"))
                    if (openParamCount > 0) {
                        openParamCount--
                    }
                }

                isPartialOpeningTagFor(trailingPartialTag, "param") -> {
                    val completedTagNameSuffix = completePartialTagName(trailingPartialTag, "param")
                    suffix.append(
                        completePartialOpenTag(
                            trailingPartialTag + completedTagNameSuffix,
                            "param",
                            defaultNameValue = "_truncated_fragment"
                        )
                    )
                    suffix.insert(0, completedTagNameSuffix)
                    openParamCount++
                }

                isPartialClosingTagFor(trailingPartialTag, toolTagName) -> {
                    suffix.append(completePartialClosingTag(trailingPartialTag, toolTagName))
                    toolClosedBySuffix = true
                }

                isPartialOpeningTagFor(trailingPartialTag, toolTagName) -> {
                    val completedTagNameSuffix =
                        completePartialTagName(trailingPartialTag, toolTagName)
                    suffix.append(
                        completePartialOpenTag(
                            trailingPartialTag + completedTagNameSuffix,
                            toolTagName,
                            defaultNameValue = "truncated_tool_call"
                        )
                    )
                    suffix.insert(0, completedTagNameSuffix)
                }

                trailingPartialTag == "<" -> {
                    suffix.append("!-- truncated -->")
                }
            }
        }

        repeat(openParamCount) {
            suffix.append("</param>")
        }
        if (!toolClosedBySuffix) {
            suffix.append("</$toolTagName>")
        }
        return suffix.toString()
    }

    private fun extractXmlAttributeValue(source: String, attributeName: String): String? {
        val pattern =
            Regex(
                "\\b${Regex.escape(attributeName)}\\s*=\\s*\"([^\"]*)\"",
                RegexOption.IGNORE_CASE
            )
        return pattern.find(source)?.groupValues?.getOrNull(1)
    }

    private fun extractTrailingPartialTag(fragment: String): String? {
        val lastOpen = fragment.lastIndexOf('<')
        val lastClose = fragment.lastIndexOf('>')
        if (lastOpen <= lastClose) {
            return null
        }
        return fragment.substring(lastOpen)
    }

    private fun completePartialOpenTag(
        partialTag: String,
        tagName: String,
        defaultNameValue: String
    ): String {
        val suffix = StringBuilder()
        val normalizedPartial = partialTag.lowercase()
        val normalizedTagName = tagName.lowercase()
        val tagPrefix = "<$normalizedTagName"
        val attrValueOpenPattern = Regex("\\bname\\s*=\\s*\"[^\"]*$", RegexOption.IGNORE_CASE)
        val attrEqPattern = Regex("\\bname\\s*=\\s*$", RegexOption.IGNORE_CASE)
        val defaultAttrPattern =
            Regex("^<${Regex.escape(tagName)}\\s*$", RegexOption.IGNORE_CASE)
        val partialNamePatterns =
            listOf(
                Regex("\\bn$", RegexOption.IGNORE_CASE) to "ame=\"\"",
                Regex("\\bna$", RegexOption.IGNORE_CASE) to "me=\"\"",
                Regex("\\bnam$", RegexOption.IGNORE_CASE) to "e=\"\"",
                Regex("\\bname$", RegexOption.IGNORE_CASE) to "=\"\""
            )
        val partialNameCompletion =
            partialNamePatterns.firstOrNull { it.first.containsMatchIn(partialTag) }?.second

        when {
            attrValueOpenPattern.containsMatchIn(partialTag) -> suffix.append("\"")
            attrEqPattern.containsMatchIn(partialTag) -> suffix.append("\"\"")
            partialNameCompletion != null -> suffix.append(partialNameCompletion)
            normalizedPartial == tagPrefix || defaultAttrPattern.matches(partialTag) -> {
                suffix.append(" name=\"")
                suffix.append(defaultNameValue)
                suffix.append("\"")
            }
        }

        if (((partialTag.length + suffix.length) > 0) &&
            ((partialTag + suffix.toString()).count { it == '"' } % 2 != 0)
        ) {
            suffix.append("\"")
        }
        if (!(partialTag + suffix.toString()).endsWith(">")) {
            suffix.append(">")
        }
        return suffix.toString()
    }

    private fun isPartialOpeningTagFor(partialTag: String, tagName: String): Boolean {
        if (!partialTag.startsWith("<") || partialTag.startsWith("</")) {
            return false
        }
        val currentName = Regex("^<([A-Za-z_]*)", RegexOption.IGNORE_CASE)
            .find(partialTag)
            ?.groupValues
            ?.getOrNull(1)
            ?.lowercase()
            ?: return false
        if (currentName.isEmpty()) {
            return false
        }
        return tagName.lowercase().startsWith(currentName)
    }

    private fun isPartialClosingTagFor(partialTag: String, tagName: String): Boolean {
        if (!partialTag.startsWith("</")) {
            return false
        }
        val currentName = Regex("^</([A-Za-z_]*)", RegexOption.IGNORE_CASE)
            .find(partialTag)
            ?.groupValues
            ?.getOrNull(1)
            ?.lowercase()
            ?: return false
        if (currentName.isEmpty()) {
            return false
        }
        return tagName.lowercase().startsWith(currentName)
    }

    private fun completePartialTagName(partialTag: String, tagName: String): String {
        val currentName = Regex("^</?([A-Za-z_]*)", RegexOption.IGNORE_CASE)
            .find(partialTag)
            ?.groupValues
            ?.getOrNull(1)
            ?.lowercase()
            .orEmpty()
        return tagName.substring(currentName.length.coerceAtMost(tagName.length))
    }

    private fun completePartialClosingTag(partialTag: String, tagName: String): String {
        return buildString {
            append(completePartialTagName(partialTag, tagName))
            append(">")
        }
    }

    /** Called after the stream is handled, using the enhanced tool detection */
    private suspend fun processStreamCompletion(
            context: MessageExecutionContext,
            functionType: FunctionType = FunctionType.CHAT,
            promptFunctionType: PromptFunctionType = PromptFunctionType.CHAT,
            collector: StreamCollector<String>,
            enableThinking: Boolean = false,
            enableMemoryAutoUpdate: Boolean = true,
            onNonFatalError: suspend (error: String) -> Unit,
            onTokenLimitExceeded: (suspend () -> Unit)? = null,
            maxTokens: Int,
            tokenUsageThreshold: Double,
            isSubTask: Boolean,
            characterName: String? = null,
            avatarUri: String? = null,
            roleCardId: String? = null,
            chatId: String? = null,
            onToolInvocation: (suspend (String) -> Unit)? = null,
            notifyReplyOverride: Boolean? = null,
            chatModelConfigIdOverride: String? = null,
            chatModelIndexOverride: Int? = null,
            memorySpaceIdOverride: String? = null,
            stream: Boolean = true,
            enableGroupOrchestrationHint: Boolean = false,
            disableWarning: Boolean = false
    ) {
        try {
            val startTime = messageTimingNow()
            // If conversation is no longer active, return immediately
            if (!context.isConversationActive.get()) {
                return
            }

            // Get response content
            val content = context.streamBuffer.toString().trim()

            if (context.subtaskExecution != null &&
                SubtaskExecutionState.isFinalDeclarationCandidate(content)
            ) {
                // A final declaration can quote literal tool XML. Its JSON belongs to the subtask
                // protocol parser and must never be scanned or repaired as executable tool markup.
                finalizeAssistantResponse(
                    context = context,
                    content = content,
                    enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                    onNonFatalError = onNonFatalError,
                    isSubTask = isSubTask,
                    chatId = chatId,
                    notifyReplyOverride = notifyReplyOverride,
                    memorySpaceIdOverride = memorySpaceIdOverride,
                )
                return
            }

            // If content is empty, it means an error likely occurred or the model returned nothing.
            // We must still finalize the conversation to reset the state correctly.
            if (content.isEmpty()) {
                AppLogger.d(TAG, "Stream content is empty. Finalizing conversation state.")
                finalizeAssistantResponse(
                    context = context,
                    content = content,
                    enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                    onNonFatalError = onNonFatalError,
                    isSubTask = isSubTask,
                    chatId = chatId,
                    notifyReplyOverride = notifyReplyOverride,
                    memorySpaceIdOverride = memorySpaceIdOverride
                )
                return
            }

            // If content is empty, finish immediately
            if (content.isEmpty()) {
                return
            }

            // guard against thinking-only output: when the body is empty after removing the thinking, emit a warning and hand it back to the AI
            val contentWithoutThinking = ChatUtils.removeThinkingContent(content)
            if (contentWithoutThinking.isEmpty()) {
                if (disableWarning) {
                    AppLogger.w(TAG, "Thinking-only output detected, disableWarning=true, ending the turn without injecting a warning")
                    finalizeAssistantResponse(
                        context = context,
                        content = context.roundManager.getDisplayContent(),
                        enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                        onNonFatalError = onNonFatalError,
                        isSubTask = isSubTask,
                        chatId = chatId,
                        characterName = characterName,
                        avatarUri = avatarUri,
                        notifyReplyOverride = notifyReplyOverride,
                        memorySpaceIdOverride = memorySpaceIdOverride
                    )
                    return
                }
                val pureThinkingWarning =
                        ConversationMarkupManager.createWarningStatus(
                                this@EnhancedAIService.context.getString(
                                        R.string.enhanced_pure_thinking_only_warning
                                )
                        )
                val pureThinkingWarningDisplayContent = "\n$pureThinkingWarning"
                context.roundManager.appendContent(pureThinkingWarningDisplayContent)
                collector.emit(pureThinkingWarningDisplayContent)
                try {
                    context.conversationHistory.add(
                        PromptTurn(kind = PromptTurnKind.TOOL_RESULT, content = pureThinkingWarning)
                    )
                } catch (e: Exception) {
                    AppLogger.e(TAG, "Failed to add the thinking-only warning to the history", e)
                    return
                }
                AppLogger.w(TAG, "Thinking-only output detected (empty body after removeThinking); the warning was handed back so the AI continues")
                handleToolInvocation(
                        toolInvocations = emptyList(),
                        context = context,
                        functionType = functionType,
                        promptFunctionType = promptFunctionType,
                        collector = collector,
                        enableThinking = enableThinking,
                        enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                        onNonFatalError = onNonFatalError,
                        onTokenLimitExceeded = onTokenLimitExceeded,
                        maxTokens = maxTokens,
                        tokenUsageThreshold = tokenUsageThreshold,
                        isSubTask = isSubTask,
                        characterName = characterName,
                        avatarUri = avatarUri,
                        roleCardId = roleCardId,
                        chatId = chatId,
                        onToolInvocation = onToolInvocation,
                        notifyReplyOverride = notifyReplyOverride,
                        chatModelConfigIdOverride = chatModelConfigIdOverride,
                        chatModelIndexOverride = chatModelIndexOverride,
                        memorySpaceIdOverride = memorySpaceIdOverride,
                        stream = stream,
                        enableGroupOrchestrationHint = enableGroupOrchestrationHint,
                        toolResultOverrideMessage = pureThinkingWarning,
                        disableWarning = disableWarning
                )
                return
            }

            // run the content through the enhanced tool detection
            val enhancedContent = enhanceToolDetection(content)
            val truncatedToolRecovery = detectAndRepairTruncatedToolRound(content)
            val finalContent = truncatedToolRecovery?.repairedContent ?: enhancedContent

            // truncation repair only appends the missing suffix and never withdraws what was already sent
            if (truncatedToolRecovery != null) {
                val appendedSuffix = truncatedToolRecovery.appendedSuffix
                if (appendedSuffix.isNotEmpty()) {
                    context.streamBuffer.append(appendedSuffix)
                    context.roundManager.updateContent(context.streamBuffer.toString())
                    collector.emit(appendedSuffix)
                }
            } else if (finalContent != content) {
                context.streamBuffer.setLength(0)
                context.streamBuffer.append(finalContent)
                context.roundManager.updateContent(finalContent)
            }

            // pull the tool call info out up front to avoid parsing twice
            val extractedToolInvocations =
                    if (truncatedToolRecovery == null) {
                        ToolExecutionManager.extractToolInvocations(finalContent)
                    } else {
                        emptyList()
                    }

            // Check again if conversation is active
            if (!context.isConversationActive.get()) {
                return
            }

            // Add current assistant message to conversation history
            try {
                context.conversationHistory.add(
                    PromptTurn(
                        kind = PromptTurnKind.ASSISTANT,
                        content = context.roundManager.getCurrentRoundContent()
                    )
                )
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to add the assistant message to the history", e)
                return
            }

            // Check again if conversation is active
            if (!context.isConversationActive.get()) {
                return
            }

            if (truncatedToolRecovery != null) {
                if (disableWarning) {
                    AppLogger.w(
                        TAG,
                        "Unclosed tool call detected, disableWarning=true, ending the turn without a warning. invalidated=${truncatedToolRecovery.invalidatedToolNames}"
                    )
                    finalizeAssistantResponse(
                        context = context,
                        content = context.roundManager.getDisplayContent(),
                        enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                        onNonFatalError = onNonFatalError,
                        isSubTask = isSubTask,
                        chatId = chatId,
                        characterName = characterName,
                        avatarUri = avatarUri,
                        notifyReplyOverride = notifyReplyOverride,
                        memorySpaceIdOverride = memorySpaceIdOverride
                    )
                    return
                }
                val warningStatus =
                        ConversationMarkupManager.createWarningStatus(
                                this@EnhancedAIService.context.getString(
                                        R.string.enhanced_truncated_tool_call_warning
                                )
                        )
                val warningDisplayContent = "\n$warningStatus"
                context.roundManager.appendContent(warningDisplayContent)
                collector.emit(warningDisplayContent)
                AppLogger.w(
                        TAG,
                        "Unclosed tool call detected; every tool in this turn is void. invalidated=${truncatedToolRecovery.invalidatedToolNames}"
                )
                handleToolInvocation(
                        toolInvocations = emptyList(),
                        context = context,
                        functionType = functionType,
                        promptFunctionType = promptFunctionType,
                        collector = collector,
                        enableThinking = enableThinking,
                        enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                        onNonFatalError = onNonFatalError,
                        onTokenLimitExceeded = onTokenLimitExceeded,
                        maxTokens = maxTokens,
                        tokenUsageThreshold = tokenUsageThreshold,
                        isSubTask = isSubTask,
                        characterName = characterName,
                        avatarUri = avatarUri,
                        roleCardId = roleCardId,
                        chatId = chatId,
                        onToolInvocation = onToolInvocation,
                        notifyReplyOverride = notifyReplyOverride,
                        chatModelConfigIdOverride = chatModelConfigIdOverride,
                        chatModelIndexOverride = chatModelIndexOverride,
                        memorySpaceIdOverride = memorySpaceIdOverride,
                        stream = stream,
                        enableGroupOrchestrationHint = enableGroupOrchestrationHint,
                        toolResultOverrideMessage = warningStatus,
                        disableWarning = disableWarning
                )
                return
            }

            // Main flow: Detect and process tool invocations
            if (extractedToolInvocations.isNotEmpty()) {
                logMessageTiming(
                    stage = "enhanced.processStreamCompletion.detectToolInvocations",
                    startTimeMs = startTime,
                    details = "count=${extractedToolInvocations.size}"
                )
                handleToolInvocation(
                        extractedToolInvocations,
                        context,
                        functionType,
                        promptFunctionType,
                        collector,
                        enableThinking,
                        enableMemoryAutoUpdate,
                        onNonFatalError,
                        onTokenLimitExceeded,
                        maxTokens,
                        tokenUsageThreshold,
                        isSubTask,
                        characterName,
                        avatarUri,
                        roleCardId,
                        chatId,
                        onToolInvocation,
                        notifyReplyOverride,
                        chatModelConfigIdOverride,
                        chatModelIndexOverride,
                        memorySpaceIdOverride,
                        stream = stream,
                        enableGroupOrchestrationHint = enableGroupOrchestrationHint,
                        disableWarning = disableWarning
                )
                return
            }

            finalizeAssistantResponse(
                context = context,
                content = context.roundManager.getDisplayContent(),
                enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                onNonFatalError = onNonFatalError,
                isSubTask = isSubTask,
                chatId = chatId,
                characterName = characterName,
                avatarUri = avatarUri,
                notifyReplyOverride = notifyReplyOverride,
                memorySpaceIdOverride = memorySpaceIdOverride
            )
            logMessageTiming(
                stage = "enhanced.processStreamCompletion.complete",
                startTimeMs = startTime
            )
        } catch (e: Exception) {
            // Catch any exceptions in the processing flow
            AppLogger.e(TAG, "Error while handling stream completion", e)
            context.subtaskExecution?.let { state ->
                val reason = if (e is CancellationException) {
                    SubtaskExecutionState.Reason.CANCELLED
                } else {
                    SubtaskExecutionState.Reason.EXECUTION_ERROR
                }
                state.stop(reason, e.message)
                throw e
            }
            withContext(Dispatchers.Main) {
                _inputProcessingState.value = InputProcessingState.Idle
            }
        }
    }

    /** Finalize an assistant response without relying on status-tag control flow. */
    private suspend fun finalizeAssistantResponse(
        context: MessageExecutionContext,
        content: String,
        enableMemoryAutoUpdate: Boolean,
        onNonFatalError: suspend (error: String) -> Unit,
        isSubTask: Boolean,
        chatId: String? = null,
        characterName: String? = null,
        avatarUri: String? = null,
        notifyReplyOverride: Boolean? = null,
        memorySpaceIdOverride: String? = null
    ) {
        // Only the current revision-applied model round is the subtask's final answer. Display
        // content also contains earlier tool rounds and must not be exported as its summary.
        context.subtaskExecution?.stop(
            SubtaskExecutionState.Reason.MODEL_FINISHED,
            finalText = context.streamBuffer.toString().trim(),
        )
        // Mark conversation as complete
        context.isConversationActive.set(false)

        // clear the content pool
        // roundManager.clearContent()

        // keep the last reply for the notification
        lastReplyContent = context.roundManager.getDisplayContent()

        // Ensure input processing state is updated to completed
        if (!isSubTask) {
            withContext(Dispatchers.Main) {
                _inputProcessingState.value = InputProcessingState.Completed
            }
        }

        if (enableMemoryAutoUpdate && !isSubTask && content.isNotBlank()) {
            runCatching {
                val currentChatId = chatId?.takeIf { it.isNotBlank() }
                val profileId =
                    memorySpaceIdOverride?.takeIf { it.isNotBlank() }
                        ?: preferencesManager.activeMemorySpaceIdFlow.first()
                if (currentChatId.isNullOrBlank()) {
                    AppLogger.w(TAG, "Skipping the long-term memory save: chatId is empty")
                } else {
                    MemoryAutoSaveCandidateRepository(this@EnhancedAIService.context, profileId)
                        .enqueue(
                            chatId = currentChatId,
                            triggerMessageTimestamp = System.currentTimeMillis()
                        )
                }
            }.onFailure { e ->
                AppLogger.e(TAG, "Failed to queue the long-term memory candidates", e)
                onNonFatalError(
                    this@EnhancedAIService.context.getString(
                        R.string.chat_auto_update_memory_failed,
                        e.message ?: ""
                    )
                )
            }
        }

        if (!isSubTask) {
            notifyReplyCompleted(chatId, characterName, avatarUri, notifyReplyOverride)
            stopAiService(characterName, avatarUri)
        }
    }

    /** Handle tool invocation processing - simplified version without callbacks */
    private suspend fun handleToolInvocation(
        toolInvocations: List<ToolInvocation>,
        context: MessageExecutionContext,
        functionType: FunctionType = FunctionType.CHAT,
        promptFunctionType: PromptFunctionType = PromptFunctionType.CHAT,
        collector: StreamCollector<String>,
        enableThinking: Boolean = false,
        enableMemoryAutoUpdate: Boolean = true,
        onNonFatalError: suspend (error: String) -> Unit,
        onTokenLimitExceeded: (suspend () -> Unit)? = null,
        maxTokens: Int,
        tokenUsageThreshold: Double,
        isSubTask: Boolean,
        characterName: String? = null,
        avatarUri: String? = null,
        roleCardId: String? = null,
        chatId: String? = null,
        onToolInvocation: (suspend (String) -> Unit)? = null,
        notifyReplyOverride: Boolean? = null,
        chatModelConfigIdOverride: String? = null,
        chatModelIndexOverride: Int? = null,
        memorySpaceIdOverride: String? = null,
        stream: Boolean = true,
        enableGroupOrchestrationHint: Boolean = false,
        toolResultOverrideMessage: String? = null,
        disableWarning: Boolean = false
    ) {
        val startTime = messageTimingNow()

        if (context.subtaskExecution?.isStopped() == true) {
            context.isConversationActive.set(false)
            return
        }

        toolInvocations.forEach { invocation ->
            onToolInvocation?.invoke(invocation.tool.name)
        }

        if (!isSubTask && toolInvocations.isNotEmpty()) {
            withContext(Dispatchers.Main) {
                val toolNames = toolInvocations.joinToString(", ") { resolveToolDisplayName(it.tool) }
                _inputProcessingState.value = InputProcessingState.ExecutingTool(toolNames)
            }
        }

        val processTools: suspend () -> Unit = processTools@{
            val modelSnapshot = getModelExecutionSnapshot(
                context,
                functionType,
                chatModelConfigIdOverride,
                chatModelIndexOverride
            )
            val config = modelSnapshot.config
            val toolBatch = ToolExecutionManager.executeInvocations(
                invocations = toolInvocations,
                context = this@EnhancedAIService.context,
                toolHandler = toolHandler,
                packageManager = packageManager,
                collector = collector,
                toolExposureMode = ToolExposureMode.resolve(config.apiProviderType),
                callerName = characterName,
                callerChatId = chatId,
                callerCardId = roleCardId,
                subtaskExecution = context.subtaskExecution,
            )

            if (context.subtaskExecution?.isStopped() == true) {
                context.isConversationActive.set(false)
                return@processTools
            }

            if (toolBatch.results.isNotEmpty()) {
                AppLogger.d(TAG, "Every tool result is in, moving to final processing.")
                processToolResults(
                    toolBatch.results, context, functionType, promptFunctionType, collector, enableThinking,
                    enableMemoryAutoUpdate, onNonFatalError, onTokenLimitExceeded, maxTokens, tokenUsageThreshold, isSubTask,
                    characterName, avatarUri, roleCardId, chatId, onToolInvocation, notifyReplyOverride,
                    chatModelConfigIdOverride, chatModelIndexOverride, memorySpaceIdOverride, stream, enableGroupOrchestrationHint,
                    toolResultMessageOverride = toolBatch.message,
                    disableWarning = disableWarning
                )
            } else if (!toolResultOverrideMessage.isNullOrEmpty()) {
                AppLogger.d(TAG, "No tool route matched; continuing the AI request with the override message.")
                processToolResults(
                    results = emptyList(),
                    context = context,
                    functionType = functionType,
                    promptFunctionType = promptFunctionType,
                    collector = collector,
                    enableThinking = enableThinking,
                    enableMemoryAutoUpdate = enableMemoryAutoUpdate,
                    onNonFatalError = onNonFatalError,
                    onTokenLimitExceeded = onTokenLimitExceeded,
                    maxTokens = maxTokens,
                    tokenUsageThreshold = tokenUsageThreshold,
                    isSubTask = isSubTask,
                    characterName = characterName,
                    avatarUri = avatarUri,
                    roleCardId = roleCardId,
                    chatId = chatId,
                    onToolInvocation = onToolInvocation,
                    notifyReplyOverride = notifyReplyOverride,
                    chatModelConfigIdOverride = chatModelConfigIdOverride,
                    chatModelIndexOverride = chatModelIndexOverride,
                    memorySpaceIdOverride = memorySpaceIdOverride,
                    stream = stream,
                    enableGroupOrchestrationHint = enableGroupOrchestrationHint,
                    toolResultMessageOverride = toolResultOverrideMessage,
                    disableWarning = disableWarning
                )
            }

            logMessageTiming(
                stage = "enhanced.handleToolInvocation.complete",
                startTimeMs = startTime,
                details = "toolCount=${toolInvocations.size}"
            )
        }

        suspend fun awaitToolJob(scope: CoroutineScope) {
            val processToolJob = scope.launch { processTools() }
            val invocationId = java.util.UUID.randomUUID().toString()
            toolExecutionJobs[invocationId] = processToolJob
            try {
                processToolJob.join()
            } finally {
                toolExecutionJobs.remove(invocationId)
            }
        }
        if (context.subtaskExecution != null) {
            // The normal UI uses a SupervisorJob. A delegated run must instead own its tool job,
            // otherwise join() hides a failed child job and cancellation can outlive the run.
            coroutineScope { awaitToolJob(this) }
        } else {
            awaitToolJob(toolProcessingScope)
        }
    }

    /** Process tool execution result - simplified version without callbacks */
    private suspend fun processToolResults(
            results: List<ToolResult>,
            context: MessageExecutionContext,
            functionType: FunctionType = FunctionType.CHAT,
            promptFunctionType: PromptFunctionType = PromptFunctionType.CHAT,
            collector: StreamCollector<String>,
            enableThinking: Boolean = false,
            enableMemoryAutoUpdate: Boolean = true,
            onNonFatalError: suspend (error: String) -> Unit,
            onTokenLimitExceeded: (suspend () -> Unit)? = null,
            maxTokens: Int,
            tokenUsageThreshold: Double,
            isSubTask: Boolean,
            characterName: String? = null,
            avatarUri: String? = null,
            roleCardId: String? = null,
            chatId: String? = null,
            onToolInvocation: (suspend (String) -> Unit)? = null,
            notifyReplyOverride: Boolean? = null,
            chatModelConfigIdOverride: String? = null,
            chatModelIndexOverride: Int? = null,
            memorySpaceIdOverride: String? = null,
            stream: Boolean = true,
            enableGroupOrchestrationHint: Boolean = false,
            toolResultMessageOverride: String? = null,
            disableWarning: Boolean = false
    ) {
        val startTime = messageTimingNow()
        if (context.subtaskExecution?.isStopped() == true) {
            context.isConversationActive.set(false)
            return
        }
        val toolNames = results.joinToString(", ") { it.toolName }
        val toolResultMessage =
            toolResultMessageOverride ?: ConversationMarkupManager.buildToolResultMessage(results)

        if (toolResultMessage.isBlank()) {
            AppLogger.w(TAG, "The tool result message is empty, skipping the follow-up AI request")
            return
        }

        val displayToolNames = if (toolNames.isNotBlank()) toolNames else "warning"
        if (results.isNotEmpty()) {
            AppLogger.d(TAG, "Handling the tool results: $toolNames, all succeeded: ${results.all { it.success }}")
        } else {
            AppLogger.d(TAG, "Handling the zero-tool override message, length: ${toolResultMessage.length}")
        }

        // Add transition state
        if (!isSubTask) {
        withContext(Dispatchers.Main) {
            _inputProcessingState.value = InputProcessingState.ProcessingToolResult(displayToolNames)
            }
        }

        // Check if conversation is still active
        if (!context.isConversationActive.get()) {
            return
        }

        // Add tool result to conversation history
        context.conversationHistory.add(
            PromptTurn(
                kind = PromptTurnKind.TOOL_RESULT,
                content = toolResultMessage,
                toolName = toolNames.ifBlank { null }
            )
        )

        val normalizedChatHistory =
            conversationService.normalizeConversationHistoryForModel(context.conversationHistory)
        context.conversationHistory.clear()
        context.conversationHistory.addAll(normalizedChatHistory)

        // Get current conversation history is now just the normalized context history
        val currentChatHistory = context.conversationHistory

        // executeInvocations already emitted the final XML in call order; reuse that same text and never emit it twice.
        // formatting or emitting the parts separately would leave the saved history with different tool results than the live request.

        // Start new round - ensure tool execution response will be shown in a new message
        startAssistantResponseRound(context)
        // Events of this round are numbered from its own start, while the enclosing response stream
        // already contains every previous round. Translate before relaying them upward.
        val roundStartLength = context.emittedLength

        // Clearly show we're preparing to send tool result to AI
        if (!isSubTask) {
        withContext(Dispatchers.Main) {
            _inputProcessingState.value = InputProcessingState.ProcessingToolResult(displayToolNames)
            }
        }

        // Add short delay to make state change more visible
        delay(300)

        // Get all model parameters from preferences (with enabled state)
        val modelSnapshot = getModelExecutionSnapshot(
            context,
            functionType,
            chatModelConfigIdOverride,
            chatModelIndexOverride
        )
        val modelParameters = modelSnapshot.modelParameters

        // get the AIService for this function type
        val serviceForFunction = modelSnapshot.service

        // get the tool list early when Tool Call is on, so token counting can use it
        val availableTools = getAvailableToolsForFunction(
            functionType = functionType,
            chatId = chatId,
            promptFunctionType = promptFunctionType,
            roleCardId = roleCardId,
            modelConfig = modelSnapshot.config
        )

        val currentTokens = estimatePreparedRequestWindow(
            serviceForFunction = serviceForFunction,
            preparedHistory = currentChatHistory,
            availableTools = availableTools,
            publishEstimate = true
        )

        // After a tool call, check if token usage exceeds the threshold
        if (maxTokens > 0) {
            val usageRatio = currentTokens.toDouble() / maxTokens.toDouble()

            if (usageRatio >= tokenUsageThreshold) {
                AppLogger.w(TAG, "Token usage ($usageRatio) exceeds threshold ($tokenUsageThreshold) after tool call. Triggering summary.")
                context.subtaskExecution?.stop(
                    SubtaskExecutionState.Reason.TOKEN_LIMIT,
                    "Subtask context token threshold reached",
                )
                onTokenLimitExceeded?.invoke()
                context.isConversationActive.set(false)
                if (!isSubTask) {
                    stopAiService(characterName, avatarUri)
                }
                // important: return right after triggering a summary, since the callback takes over from there
                return
            }
        }

        // clear the per-request token counters
        _perRequestTokenCounts.value = null
        currentRequestInputTokenCount = 0L
        currentRequestOutputTokenCount = 0L
        currentRequestCachedInputTokenCount = 0L

        // handle the tool results through the new Stream API
        withContext(Dispatchers.IO) {
            try {
                // send the message and get the response stream
                val aiStartTime = messageTimingNow()
                val responseStream =
                        serviceForFunction.sendMessage(
                                context = this@EnhancedAIService.context,
                                chatHistory = currentChatHistory,
                                modelParameters = modelParameters,
                                enableThinking = enableThinking,
                                stream = stream,
                                availableTools = availableTools,
                                onTokensUpdated = { input, cachedInput, output ->
                                    currentRequestInputTokenCount = input.coerceAtLeast(0)
                                    currentRequestOutputTokenCount = output.coerceAtLeast(0)
                                    currentRequestCachedInputTokenCount = cachedInput.coerceAtLeast(0)
                                    _perRequestTokenCounts.value = Pair(input, output)
                                },
                                 onNonFatalError = onNonFatalError,
                        )

                // mark the state as receiving
                if (!isSubTask) {
                withContext(Dispatchers.Main) {
                    _inputProcessingState.value =
                            InputProcessingState.Receiving(this@EnhancedAIService.context.getString(R.string.enhanced_receiving_tool_result))
                    }
                }

                // handle the stream
                var chunkCount = 0
                var totalChars = 0
                var lastLogTime = messageTimingNow()
                var isFirstChunk = true
                responseStream.collectWithRevisionRelay(
                    eventChannel = context.eventChannel,
                    roundStartLength = roundStartLength,
                    onRollback = { snapshot ->
                        context.roundManager.updateContent(snapshot)
                    },
                    onCompletion = { finalRoundContent ->
                        context.streamBuffer.setLength(0)
                        context.streamBuffer.append(finalRoundContent)
                        context.roundManager.updateContent(finalRoundContent)
                    },
                ) { content ->
                    if (isFirstChunk) {
                        isFirstChunk = false
                        logMessageTiming(
                            stage = "enhanced.processToolResults.firstResponseChunk",
                            startTimeMs = aiStartTime,
                            details = "toolNames=$displayToolNames, stream=$stream"
                        )
                    }

                    // The helper assigns revision-applied round content at completion; raw
                    // chunks are only forwarded here.

                    // running totals
                    chunkCount++
                    totalChars += content.length

                    // periodic logging
                    val currentTime = messageTimingNow()
                    if (currentTime - lastLogTime > 5000) { // log every 5 seconds
                        lastLogTime = currentTime
                    }

                    // emit through the collector so the UI receives the content
                    collector.emit(content)
                }

                // Update accumulated token counts and persist them
                val inputTokens = serviceForFunction.inputTokenCount
                val cachedInputTokens = serviceForFunction.cachedInputTokenCount
                val outputTokens = serviceForFunction.outputTokenCount
                accumulatedInputTokenCount += inputTokens
                accumulatedOutputTokenCount += outputTokens
                accumulatedCachedInputTokenCount =
                    accumulatedCachedInputTokenCount + cachedInputTokens
                currentRequestInputTokenCount = 0L
                currentRequestOutputTokenCount = 0L
                currentRequestCachedInputTokenCount = 0L

                AppLogger.d(
                        TAG,
                        "Token count updated after tool result for $functionType. Input: $inputTokens, Output: $outputTokens, CachedInput: $cachedInputTokens. Turn Accumulated: $accumulatedInputTokenCount, $accumulatedOutputTokenCount, $accumulatedCachedInputTokenCount"
                )

                logMessageTiming(
                    stage = "enhanced.processToolResults.aiResponseComplete",
                    startTimeMs = aiStartTime,
                    details = "toolNames=$displayToolNames, totalChars=$totalChars"
                )

                // stream done, run the completion logic
                processStreamCompletion(
                    context,
                    functionType,
                    promptFunctionType,
                    collector,
                    enableThinking,
                    enableMemoryAutoUpdate,
                    onNonFatalError,
                    onTokenLimitExceeded,
                    maxTokens,
                    tokenUsageThreshold,
                    isSubTask,
                    characterName,
                    avatarUri,
                    roleCardId,
                    chatId,
                    onToolInvocation,
                    notifyReplyOverride,
                    chatModelConfigIdOverride,
                    chatModelIndexOverride,
                    memorySpaceIdOverride,
                    stream,
                    enableGroupOrchestrationHint,
                    disableWarning
                )
            } catch (e: CancellationException) {
                context.subtaskExecution?.stop(SubtaskExecutionState.Reason.CANCELLED, e.message)
                AppLogger.d(TAG, "Handling the tool results was cancelled")
                throw e
            } catch (e: Exception) {
                AppLogger.e(TAG, "Error while handling the tool results", e)
                context.subtaskExecution?.let { state ->
                    state.stop(SubtaskExecutionState.Reason.EXECUTION_ERROR, e.message)
                    throw e
                }
                withContext(Dispatchers.Main) {
                    _inputProcessingState.value =
                            InputProcessingState.Error(this@EnhancedAIService.context.getString(R.string.enhanced_process_tool_result_failed, e.message ?: ""))
                }
            } finally {
                logMessageTiming(
                    stage = "enhanced.processToolResults.complete",
                    startTimeMs = startTime,
                    details = "toolNames=$displayToolNames, resultCount=${results.size}"
                )
            }
        }
    }
    /**
     * Get the current input token count from the last API call
     * @return The number of input tokens used in the most recent request
     */
    fun getCurrentInputTokenCount(): Long {
        return accumulatedInputTokenCount
    }

    /**
     * Get the current output token count from the last API call
     * @return The number of output tokens generated in the most recent response
     */
    fun getCurrentOutputTokenCount(): Long {
        return accumulatedOutputTokenCount
    }

    /**
     * Get the current cached input token count accumulated across the current turn
     * @return The number of cached input tokens used in the current turn
     */
    fun getCurrentCachedInputTokenCount(): Long {
        return accumulatedCachedInputTokenCount
    }

    fun captureCurrentTurnTokenSnapshot(): TurnTokenSnapshot {
        return TurnTokenSnapshot(
            inputTokens = accumulatedInputTokenCount + currentRequestInputTokenCount,
            outputTokens = accumulatedOutputTokenCount + currentRequestOutputTokenCount,
            cachedInputTokens =
                accumulatedCachedInputTokenCount + currentRequestCachedInputTokenCount
        )
    }

    fun setCurrentTurnTokenCounts(
        inputTokens: Long,
        outputTokens: Long,
        cachedInputTokens: Long = 0L
    ) {
        accumulatedInputTokenCount = inputTokens.coerceAtLeast(0L)
        accumulatedOutputTokenCount = outputTokens.coerceAtLeast(0L)
        accumulatedCachedInputTokenCount = cachedInputTokens.coerceAtLeast(0L)
        currentRequestInputTokenCount = 0L
        currentRequestOutputTokenCount = 0L
        currentRequestCachedInputTokenCount = 0L
        _perRequestTokenCounts.value =
            Pair(accumulatedInputTokenCount, accumulatedOutputTokenCount)
        AppLogger.d(
            TAG,
            "Current turn token counts overridden. Input: $accumulatedInputTokenCount, Output: $accumulatedOutputTokenCount, CachedInput: $accumulatedCachedInputTokenCount"
        )
    }

    /** Reset token counters to zero Use this when starting a new conversation */
    fun resetTokenCounters() {
        Companion.resetTokenCounters(context)
    }

    /**
     * Reset the token counters for one function type, or all of them
     * @param functionType the function type; null resets every function type
     */
    suspend fun resetTokenCountersForFunction(functionType: FunctionType? = null) {
        Companion.resetTokenCountersForFunction(context, functionType)
    }

    /**
     * Generate a conversation summary
     * @param messages the messages to summarise
     * @return the generated summary text
     */
    suspend fun generateSummary(
        messages: List<Pair<String, String>>,
        recordTokenUsage: Boolean = true,
    ): String {
        return generateSummary(messages, null, recordTokenUsage = recordTokenUsage)
    }

    /**
     * Generate a conversation summary that also carries the previous summary
     * @param messages the messages to summarise
     * @param previousSummary the previous summary, may be null
     * @return the generated summary text
     */
    suspend fun generateSummary(
            messages: List<Pair<String, String>>,
            previousSummary: String?,
            summaryConfig: ConversationSummaryConfig = ConversationSummaryConfig(),
            recordTokenUsage: Boolean = true,
    ): String {
        return generateSummaryFromPromptTurns(
            messages.toPromptTurns(),
            previousSummary,
            summaryConfig,
            recordTokenUsage,
        )
    }

    suspend fun generateSummaryFromPromptTurns(
            messages: List<PromptTurn>,
            previousSummary: String?,
            summaryConfig: ConversationSummaryConfig = ConversationSummaryConfig(),
            recordTokenUsage: Boolean = true,
    ): String {
        // call into ConversationService
        return conversationService.generateSummaryFromPromptTurns(
            messages,
            previousSummary,
            multiServiceManager,
            summaryConfig,
            recordTokenUsage,
        )
    }

    suspend fun generateConversationTitle(
        userText: String,
        attachmentFileNames: List<String> = emptyList(),
        recordTokenUsage: Boolean = true,
    ): String {
        return conversationService.generateConversationTitle(
            userText = userText,
            attachmentFileNames = attachmentFileNames,
            multiServiceManager = multiServiceManager,
            recordTokenUsage = recordTokenUsage,
        )
    }

    /**
     * Current input token count for a function type
     * @param functionType the function type
     * @return the input token count
     */
    suspend fun getCurrentInputTokenCountForFunction(functionType: FunctionType): Long {
        return Companion.getCurrentInputTokenCountForFunction(context, functionType)
    }

    /**
     * Current output token count for a function type
     * @param functionType the function type
     * @return the output token count
     */
    suspend fun getCurrentOutputTokenCountForFunction(functionType: FunctionType): Long {
        return Companion.getCurrentOutputTokenCountForFunction(context, functionType)
    }

    private fun resolveToolDisplayName(tool: AITool): String {
        if (tool.name != "package_proxy" && tool.name != "proxy") {
            return tool.name
        }
        val targetToolName = tool.parameters
            .firstOrNull { it.name == "tool_name" }
            ?.value
            ?.trim()
            .orEmpty()
        return if (targetToolName.isNotBlank()) targetToolName else tool.name
    }

    /** Prepare the conversation history with system prompt */
    private suspend fun prepareConversationHistory(
            chatHistory: List<PromptTurn>,
            processedInput: String,
            chatId: String?,
            workspacePath: String?,
            workspaceEnv: String?,
            promptFunctionType: PromptFunctionType,
            customSystemPromptTemplate: String? = null,
            roleCardId: String?,
            enableGroupOrchestrationHint: Boolean,
            groupParticipantNamesText: String? = null,
            proxySenderName: String? = null,
            isSubTask: Boolean = false,
            functionType: FunctionType = FunctionType.CHAT,
            modelConfig: ModelConfigData,
            memorySpaceIdOverride: String? = null,
            dispatchHistoryHooks: (PromptHookContext) -> PromptHookContext =
                PromptHookRegistry::dispatchPromptHistoryHooks,
            dispatchSystemPromptComposeHooks: (PromptHookContext) -> PromptHookContext =
                PromptHookRegistry::dispatchSystemPromptComposeHooks,
            dispatchToolPromptComposeHooks: (PromptHookContext) -> PromptHookContext =
                PromptHookRegistry::dispatchToolPromptComposeHooks
    ): List<PromptTurn> {
        // Check if backend image recognition service is configured (for intent-based vision)
        // For subtasks, always disable backend image recognition (only support OCR)
        val hasImageRecognition = if (isSubTask) false else multiServiceManager.hasImageRecognitionConfigured()
        val hasAudioRecognition = if (isSubTask) false else multiServiceManager.hasAudioRecognitionConfigured()
        val hasVideoRecognition = if (isSubTask) false else multiServiceManager.hasVideoRecognitionConfigured()

        // model config for the current function (usually chat) to see whether it has built-in vision
        val config = modelConfig
        val useToolCallApi = config.enableToolCall
        val chatModelHasDirectImage = config.enableDirectImageProcessing
        val chatModelHasDirectAudio = config.enableDirectAudioProcessing
        val chatModelHasDirectVideo = config.enableDirectVideoProcessing
        val toolExposureMode = ToolExposureMode.resolve(config.apiProviderType)

        return conversationService.prepareConversationHistory(
                chatHistory,
                processedInput,
                chatId,
                workspacePath,
                workspaceEnv,
                packageManager,
                promptFunctionType,
                customSystemPromptTemplate,
                roleCardId,
                enableGroupOrchestrationHint,
                groupParticipantNamesText,
                proxySenderName,
                hasImageRecognition,
                hasAudioRecognition,
                hasVideoRecognition,
                chatModelHasDirectAudio,
                chatModelHasDirectVideo,
                useToolCallApi,
                chatModelHasDirectImage,
                toolExposureMode,
                memorySpaceIdOverride,
                dispatchHistoryHooks,
                dispatchSystemPromptComposeHooks,
                dispatchToolPromptComposeHooks
        )
    }

    private fun serializePromptHookModelParameters(
        modelParameters: List<com.ai.assistance.vexia.data.model.ModelParameter<*>>
    ): List<Map<String, Any?>> {
        return modelParameters.map { parameter ->
            mapOf(
                "id" to parameter.id,
                "name" to parameter.name,
                "apiName" to parameter.apiName,
                "description" to parameter.description,
                "defaultValue" to parameter.defaultValue,
                "currentValue" to parameter.currentValue,
                "isEnabled" to parameter.isEnabled,
                "valueType" to parameter.valueType.name,
                "minValue" to parameter.minValue,
                "maxValue" to parameter.maxValue,
                "category" to parameter.category.name,
                "isCustom" to parameter.isCustom
            )
        }
    }

    private fun serializePromptHookToolPrompts(
        toolPrompts: List<ToolPrompt>?
    ): List<Map<String, Any?>> {
        return toolPrompts.orEmpty().map { tool ->
            mapOf(
                "categoryName" to "",
                "name" to tool.name,
                "description" to tool.description,
                "parameters" to tool.parameters,
                "details" to tool.details,
                "notes" to tool.notes,
                "parametersStructured" to
                    tool.parametersStructured.orEmpty().map { parameter ->
                        mapOf(
                            "name" to parameter.name,
                            "type" to parameter.type,
                            "description" to parameter.description,
                            "required" to parameter.required,
                            "default" to parameter.default
                        )
                    }
            )
        }
    }

    private fun deserializePromptHookToolPrompts(
        toolItems: List<Map<String, Any?>>
    ): List<ToolPrompt> {
        return toolItems.mapNotNull { item ->
            val name = item["name"] as? String ?: return@mapNotNull null
            val description = item["description"] as? String ?: return@mapNotNull null
            val parametersStructured = deserializePromptHookToolParameters(item["parametersStructured"])
            ToolPrompt(
                name = name,
                description = description,
                parameters = item["parameters"] as? String ?: "",
                parametersStructured = parametersStructured.ifEmpty { null },
                details = item["details"] as? String ?: "",
                notes = item["notes"] as? String ?: ""
            )
        }
    }

    private fun deserializePromptHookToolParameters(
        value: Any?
    ): List<ToolParameterSchema> {
        val items = value as? List<*> ?: return emptyList()
        return items.mapNotNull { item ->
            val parameter = item as? Map<*, *> ?: return@mapNotNull null
            val name = parameter["name"] as? String ?: return@mapNotNull null
            val description = parameter["description"] as? String ?: return@mapNotNull null
            ToolParameterSchema(
                name = name,
                type = parameter["type"] as? String ?: "string",
                description = description,
                required = parameter["required"] as? Boolean ?: true,
                default = (parameter["default"] as? String) ?: parameter["default"]?.toString()
            )
        }
    }

    private fun applyToolPromptComposeHooksToAvailableTools(
        availableTools: List<ToolPrompt>,
        chatId: String?,
        functionType: FunctionType,
        promptFunctionType: PromptFunctionType?,
    ): List<ToolPrompt> {
        val hookContext =
            PromptHookRegistry.dispatchToolPromptComposeHooks(
                PromptHookContext(
                    stage = "filter_tool_call_tools",
                    chatId = chatId,
                    functionType = functionType.name,
                    promptFunctionType = promptFunctionType?.name,
                    availableTools = serializePromptHookToolPrompts(availableTools)
                )
            )
        return deserializePromptHookToolPrompts(hookContext.availableTools)
    }

    /** Cancel the current conversation */
    fun cancelConversation() {
        invalidateAllExecutionContexts("cancelConversation")

        // Set conversation inactive
        // isConversationActive.set(false) // This is now per-context, can't set a global one

        // Cancel all underlying AIService streaming instances
        initScope.launch {
            runCatching {
                multiServiceManager.cancelAllStreaming()
            }.onFailure { e ->
                AppLogger.e(TAG, "Failed to cancel the AIService stream", e)
            }
        }

        // Cancel all tool executions
        cancelAllToolExecutions()

        // Clean up current conversation content
        // roundManager.clearContent() // This is now per-context, can't clear a global one
        AppLogger.d(TAG, "Conversation canceled")

        // Reset input processing state
        _inputProcessingState.value = InputProcessingState.Idle

        // Reset per-request token counts
        _perRequestTokenCounts.value = null
        accumulatedInputTokenCount = 0L
        accumulatedOutputTokenCount = 0L
        accumulatedCachedInputTokenCount = 0L
        currentRequestInputTokenCount = 0L
        currentRequestOutputTokenCount = 0L
        currentRequestCachedInputTokenCount = 0L

        // Clear callback references
        currentResponseCallback = null
        currentCompleteCallback = null

        // stop the AI service and let the screen sleep again
        stopAiService()

        AppLogger.d(TAG, "Conversation cancellation complete")
    }

    /** Cancel all tool executions */
    private fun cancelAllToolExecutions() {
        // Subtask tool jobs are children of the request, not of the UI's supervisor scope.
        toolExecutionJobs.values.forEach { it.cancel() }
        toolProcessingScope.coroutineContext.cancelChildren()
    }

    /**
     * Tools available to the Tool Call API
     * Returns the list when the model config enables Tool Call, null otherwise
     */
    private suspend fun getAvailableToolsForFunction(
        functionType: FunctionType,
        chatId: String? = null,
        promptFunctionType: PromptFunctionType? = null,
        roleCardId: String? = null,
        modelConfig: ModelConfigData
    ): List<ToolPrompt>? {
        return try {
            AppLogger.d(
                TAG,
                "Building the Tool Call tool list: functionType=${functionType.name}, promptFunctionType=${promptFunctionType?.name}, chatId=${chatId ?: "null"}"
            )
            // read the global tool switch first
            val enableTools = apiPreferences.enableToolsFlow.first()
            val toolPromptVisibility = runCatching {
                apiPreferences.toolPromptVisibilityFlow.first()
            }.getOrElse { emptyMap() }
            val roleCardToolAccess = characterCardToolAccessResolver.resolve(
                roleCardId = roleCardId,
                packageManager = packageManager,
                globalToolVisibility = toolPromptVisibility
            )

            if (!enableTools) {
                AppLogger.d(TAG, "Tools are disabled globally, so this call offers none")
                return null
            }

            // model config for this function type
            val config = modelConfig

            // is Tool Call enabled?
            if (!config.enableToolCall) {
                return null
            }

            val toolExposureMode = ToolExposureMode.resolve(config.apiProviderType)

            // every tool category

            // whether the backend vision service (IMAGE_RECOGNITION) is available, for intent-based vision models
            val hasBackendImageRecognition = multiServiceManager.hasImageRecognitionConfigured()

            val hasBackendAudioRecognition = multiServiceManager.hasAudioRecognitionConfigured()
            val hasBackendVideoRecognition = multiServiceManager.hasVideoRecognitionConfigured()

            val safBookmarkNames = runCatching {
                apiPreferences.safBookmarksFlow.first().map { it.name }
            }.getOrElse { emptyList() }

            // whether the current model (usually chat) can read images directly
            val chatModelHasDirectImage = config.enableDirectImageProcessing

            val chatModelHasDirectAudio = config.enableDirectAudioProcessing
            val chatModelHasDirectVideo = config.enableDirectVideoProcessing

            val selectedTools = if (toolExposureMode == ToolExposureMode.CLI) {
                CliToolModeSupport.buildCliPublicToolPrompts().toMutableList()
            } else {
                val categories = SystemToolPrompts.getAIAllCategories(
                        hasBackendImageRecognition = hasBackendImageRecognition,
                        chatModelHasDirectImage = chatModelHasDirectImage,
                        hasBackendAudioRecognition = hasBackendAudioRecognition,
                        hasBackendVideoRecognition = hasBackendVideoRecognition,
                        chatModelHasDirectAudio = chatModelHasDirectAudio,
                        chatModelHasDirectVideo = chatModelHasDirectVideo,
                        safBookmarkNames = safBookmarkNames
                    )

                categories.flatMap { it.tools }.toMutableList().apply {
                    retainAll { tool ->
                        roleCardToolAccess.isBuiltinToolAllowed(tool.name)
                    }
                }
            }

            if (toolExposureMode == ToolExposureMode.CLI) {
                AppLogger.d(
                    TAG,
                    "CLI Tool Mode enabled, offering ${selectedTools.size} tools (provider=${config.apiProviderType})"
                )
            } else if (config.enableToolCall) {
                selectedTools.add(
                    ToolPrompt(
                        name = "package_proxy",
                        description = "Proxy tool for package tools activated by use_package.",
                        parametersStructured = listOf(
                            ToolParameterSchema(
                                name = "tool_name",
                                type = "string",
                                description = "Target tool name from an activated package (for example: packageName:toolName)",
                                required = true
                            ),
                            ToolParameterSchema(
                                name = "params",
                                type = "object",
                                description = "JSON object of parameters to forward to the target tool",
                                required = true
                            )
                        )
                    )
                )
            }

            val hookedTools = applyToolPromptComposeHooksToAvailableTools(
                availableTools = selectedTools,
                chatId = chatId,
                functionType = functionType,
                promptFunctionType = promptFunctionType,
            )

            if (hookedTools.isEmpty()) {
                AppLogger.d(TAG, "No Tool Call tools were selected given the current switches")
                return null
            }

            AppLogger.d(
                TAG,
                "Tool Call enabled, offering ${hookedTools.size} tools (base=${selectedTools.size}, enableTools=$enableTools, visibleToolOverrides=${toolPromptVisibility.size}, roleCardCustomTools=${roleCardToolAccess.customEnabled})"
            )
            hookedTools
        } catch (e: Exception) {
            AppLogger.e(TAG, "Failed to get the tool list", e)
            null
        }
    }

    // --- Service Lifecycle Management ---

    /** Start or update the foreground service to the running state so the app stays alive */
    private fun startAiService(characterName: String? = null, avatarUri: String? = null) {
        val refCount = FOREGROUND_REF_COUNT.incrementAndGet()
        val appInForeground = ActivityLifecycleManager.getCurrentActivity() != null
        val alwaysListeningEnabled = runCatching {
            runBlocking { WakeWordPreferences(context).alwaysListeningEnabledFlow.first() }
        }.getOrDefault(false)
        val externalHttpEnabled = runCatching {
            runBlocking { ExternalHttpApiPreferences.getInstance(context).enabledFlow.first() }
        }.getOrDefault(false)
        if (!appInForeground &&
            !AIForegroundService.isRunning.get() &&
            !alwaysListeningEnabled &&
            !externalHttpEnabled
        ) {
            AppLogger.d(TAG, "The app is not in the foreground, skipping AIForegroundService")
            return
        }
        try {
            val updateIntent = Intent(context, AIForegroundService::class.java).apply {
                putExtra(AIForegroundService.EXTRA_STATE, AIForegroundService.STATE_RUNNING)
                if (characterName != null) {
                    putExtra(AIForegroundService.EXTRA_CHARACTER_NAME, characterName)
                }
                if (avatarUri != null) {
                    putExtra(AIForegroundService.EXTRA_AVATAR_URI, avatarUri)
                }
            }
            context.startService(updateIntent)
        } catch (e: Exception) {
            AppLogger.e(TAG, "Failed to move the AI foreground service to the running state: ${e.message}", e)
        }

        if (refCount == 1) {
            ActivityLifecycleManager.checkAndApplyKeepScreenOn(true)
        }
    }

    private fun notifyReplyCompleted(
        chatId: String?,
        characterName: String? = null,
        avatarUri: String? = null,
        notifyReplyOverride: Boolean? = null
    ) {
        AIForegroundService.notifyReplyCompleted(
            context = context,
            chatId = chatId,
            characterName = characterName,
            rawReplyContent = lastReplyContent,
            avatarUri = avatarUri,
            notifyReplyOverride = notifyReplyOverride
        )
    }

    /** Move the foreground service to the idle state without actually stopping it */
    private fun stopAiService(characterName: String? = null, avatarUri: String? = null) {
        val remaining = run {
            var remainingValue = -1
            while (true) {
                val current = FOREGROUND_REF_COUNT.get()
                if (current <= 0) {
                    remainingValue = -1
                    break
                }
                val next = current - 1
                if (FOREGROUND_REF_COUNT.compareAndSet(current, next)) {
                    remainingValue = next
                    break
                }
            }
            remainingValue
        }
        if (remaining < 0) return
        if (remaining > 0) return
         if (AIForegroundService.isRunning.get()) {
             AppLogger.d(TAG, "Updating the AI foreground service to idle...")

            try {
                val stopIntent = Intent(context, AIForegroundService::class.java).apply {
                    putExtra(AIForegroundService.EXTRA_CHARACTER_NAME, characterName)
                    putExtra(AIForegroundService.EXTRA_AVATAR_URI, avatarUri)
                    putExtra(AIForegroundService.EXTRA_STATE, AIForegroundService.STATE_IDLE)
                }

                AppLogger.d(TAG, "Passing the idle state - character: $characterName, avatar: $avatarUri")

                // send the update only; the foreground service keeps running
                context.startService(stopIntent)
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to move the AI foreground service to idle: ${e.message}", e)
            }
        } else {
            AppLogger.d(TAG, "The AI foreground service is not running, nothing to update.")
        }

        // let the manager restore the keep-screen-on setting
        ActivityLifecycleManager.checkAndApplyKeepScreenOn(false)
    }

    /**
     * Handle a file binding operation (instance method)
     * @param originalContent the original file content
     * @param aiGeneratedCode the code the AI produced, with its "//existing code" marker
     * @return the merged file content
     */
    suspend fun applyFileBinding(
            originalContent: String,
            aiGeneratedCode: String
    ): Pair<String, String> {
        return fileBindingService.processFileBinding(
                originalContent,
                aiGeneratedCode
        )
    }

    /**
     * Translate text
     * @param text the text to translate
     * @return the translated text
     */
    suspend fun translateText(text: String, recordTokenUsage: Boolean = true): String {
        return conversationService.translateText(text, multiServiceManager, recordTokenUsage)
    }

    /**
     * Generate a tool package description
     * @param pluginName the tool package name
     * @param toolDescriptions the tool descriptions
     * @return the generated tool package description
     */
    suspend fun generatePackageDescription(
        pluginName: String,
        toolDescriptions: List<String>
    ): String {
        return conversationService.generatePackageDescription(pluginName, toolDescriptions, multiServiceManager)
    }

    /**
     * Manually saves the current conversation to the problem library.
     * @param conversationHistory The history of the conversation to save.
     * @param lastContent The content of the last message in the conversation.
     */
    fun saveConversationToMemoryAsync(
        conversationHistory: List<Pair<String, String>>,
        lastContent: String,
        memorySpaceIdOverride: String? = null,
        onSuccess: (suspend () -> Unit)? = null,
        onError: (suspend (Exception) -> Unit)? = null
    ) {
        AppLogger.d(TAG, "Triggering a manual memory update...")
        toolProcessingScope.launch {
            try {
                acquireAIServiceForFunction(FunctionType.MEMORY).use { lease ->
                    // This coroutine owns the lease until the actual memory operation finishes.
                    com.ai.assistance.vexia.api.chat.library.MemoryLibrary.saveMemoryNow(
                        context = context,
                        toolHandler = toolHandler,
                        conversationHistory = conversationHistory,
                        content = lastContent,
                        aiService = lease.service,
                        profileIdOverride = memorySpaceIdOverride
                    )
                }
                AppLogger.d(TAG, "Manual memory update succeeded")
                onSuccess?.invoke()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                AppLogger.e(TAG, "Failed to initialise the manual memory update", e)
                onError?.invoke(e)
            }
        }
    }

    /**
     * Analyse an image with the vision model
     * @param imagePath the image path
     * @param userIntent what the user wants to know, e.g. "what is in this image" or "what formula is in this picture"
     * @return the analysis
     */
    suspend fun analyzeImageWithIntent(imagePath: String, userIntent: String?): String {
        return conversationService.analyzeImageWithIntent(imagePath, userIntent, multiServiceManager)
    }

    suspend fun analyzeAudioWithIntent(audioPath: String, userIntent: String?): String {
        return conversationService.analyzeAudioWithIntent(audioPath, userIntent, multiServiceManager)
    }

    suspend fun analyzeVideoWithIntent(videoPath: String, userIntent: String?): String {
        return conversationService.analyzeVideoWithIntent(videoPath, userIntent, multiServiceManager)
    }
}
