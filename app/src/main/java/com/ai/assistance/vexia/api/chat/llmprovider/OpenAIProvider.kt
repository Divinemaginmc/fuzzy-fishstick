package com.ai.assistance.vexia.api.chat.llmprovider

import android.content.Context
import android.net.Uri
import android.os.Environment
import android.util.Base64
import com.ai.assistance.vexia.R
import com.ai.assistance.vexia.core.chat.hooks.PromptTurn
import com.ai.assistance.vexia.core.chat.hooks.PromptTurnKind
import com.ai.assistance.vexia.data.model.ApiProviderType
import com.ai.assistance.vexia.data.model.ModelOption
import com.ai.assistance.vexia.data.model.ModelParameter
import com.ai.assistance.vexia.data.model.ToolPrompt
import com.ai.assistance.vexia.api.chat.llmprovider.EndpointCompleter
import com.ai.assistance.vexia.util.AppLogger
import com.ai.assistance.vexia.util.ChatMarkupRegex
import com.ai.assistance.vexia.util.ChatUtils
import com.ai.assistance.vexia.util.HttpLogSanitizer
import com.ai.assistance.vexia.util.LocaleUtils
import com.ai.assistance.vexia.util.StreamingJsonXmlConverter
import com.ai.assistance.vexia.util.TokenCacheManager
import com.ai.assistance.vexia.util.exceptions.UserCancellationException
import com.ai.assistance.vexia.util.stream.MutableSharedStream
import com.ai.assistance.vexia.util.stream.SharedStream
import com.ai.assistance.vexia.util.stream.Stream
import com.ai.assistance.vexia.util.stream.StreamCollector
import com.ai.assistance.vexia.util.stream.TextStreamEvent
import com.ai.assistance.vexia.util.stream.TextStreamEventType
import com.ai.assistance.vexia.util.stream.withEventChannel
import com.ai.assistance.vexia.util.stream.stream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import com.ai.assistance.vexia.api.chat.llmprovider.MediaLinkParser

/**
 * OpenAI API format implementation; supports the standard OpenAI endpoints and other providers that speak the same format
 *
 * ## The enableToolCall parameter
 *
 * `enableToolCall` turns the native OpenAI Tool Call API format on or off.
 *
 * ### How it works
 *
 * With `enableToolCall = true` this provider converts in both directions:
 *
 * 1. **Before sending**: internal XML tool calls are converted to the OpenAI Tool Call format
 *    - `<tool name="xxx"><param name="yyy">value</param></tool>`
 *    - → `{"tool_calls": [{"function": {"name": "xxx", "arguments": "{\"yyy\": \"value\"}"}}]}`
 *
 * 2. **After receiving**: the Tool Call format returned by the API is converted back to XML
 *    - the `tool_calls` object from the API to XML
 *    - so the layers above keep working against XML
 *
 * ### History handling
 *
 * - **Assistant messages**: XML tool calls to the OpenAI `tool_calls` field
 * - **User messages**: XML `tool_result` to an OpenAI `role: "tool"` message
 * - **tool_call_id tracking**: ids are generated and matched automatically so calls and results line up
 *
 * ### When to use it
 *
 * - models with a native Tool Call API (GPT-4, Claude, Qwen and friends)
 * - when tool calls need more structure
 * - when you want the model to pick tools itself
 *
 * ### Caveats
 *
 * - it defaults to `false` and has to be enabled explicitly
 * - once on, `tools` and `tool_choice` are added to the request body
 * - incremental tool call data in streaming responses is handled too
 *
 * @param enableToolCall whether to convert to the Tool Call API format (default false)
 */
open class OpenAIProvider(
    private val apiEndpoint: String,
    private val apiKeyProvider: ApiKeyProvider,
    val modelName: String,
    private val client: OkHttpClient,
    private val customHeaders: Map<String, String> = emptyMap(),
    private val providerType: ApiProviderType = ApiProviderType.OPENAI,
    protected val supportsVision: Boolean = false, // image input support
    protected val supportsAudio: Boolean = false, // audio input support
    protected val supportsVideo: Boolean = false, // video input support
    protected val supportsFiles: Boolean = false, // file input support
    val enableToolCall: Boolean = false, // enable the Tool Call interface
    private val includeUsageInStream: Boolean = false,
    protected val thinkingConfigurations: String = "",
    protected val thinkingOptionId: String = "",
) : AIService {
    // private val client: OkHttpClient = HttpClientFactory.instance

    protected val JSON = "application/json".toMediaType()

    // the currently active Call, used to cancel streaming
    private var activeCall: Call? = null

    // the currently active Response, used to force-close the stream
    private var activeResponse: Response? = null

    @Volatile
    private var isManuallyCancelled = false

    /**
     * API exception that carries the HTTP status code, used by the retry log and the final error.
     */
    class HttpStatusException(
        message: String,
        override val statusCode: Int,
        cause: Throwable? = null
    ) : IOException(message, cause), HttpStatusCodeException

    // token cache manager
    val tokenCacheManager = TokenCacheManager()

    protected open val useResponsesApi: Boolean = false

    // public token counters
    override val inputTokenCount: Long
        get() = tokenCacheManager.totalInputTokenCount
    override val outputTokenCount: Long
        get() = tokenCacheManager.outputTokenCount
    override val cachedInputTokenCount: Long
        get() = tokenCacheManager.cachedInputTokenCount

    // provider:model identifier
    override val providerModel: String
        get() = "${providerType.name}:$modelName"

    private suspend fun applyUsageToCounters(
        usage: JSONObject?,
        onTokensUpdated: suspend (input: Long, cachedInput: Long, output: Long) -> Unit,
        onUsageReported: (suspend (com.ai.assistance.vexia.data.stats.ProviderUsageSnapshot, attempt: Int) -> Unit)? = null,
        attemptNumber: Int = 1
    ) {
        val parsed = OpenAIResponsesPayloadAdapter.parseUsageCounts(usage) ?: return
        tokenCacheManager.updateActualTokens(parsed.actualInputTokens, parsed.cachedInputTokens)
        tokenCacheManager.setOutputTokens(parsed.outputTokens)
        onTokensUpdated(
            parsed.totalInputTokens,
            parsed.cachedInputTokens,
            tokenCacheManager.outputTokenCount
        )
        onUsageReported?.invoke(
            if (useResponsesApi) {
                com.ai.assistance.vexia.data.stats.ProviderUsageNormalizer.openAiResponses(usage)
            } else {
                com.ai.assistance.vexia.data.stats.ProviderUsageNormalizer.openAiChatCompletions(usage)
            } ?: return,
            attemptNumber
        )
    }

    private fun buildOpenAiErrorDetail(error: JSONObject, fallback: String): String {
        val message = error.optString("message", "").trim().ifEmpty { fallback }
        val type = error.optString("type", "").trim()
        val code = error.opt("code")?.toString()?.trim().orEmpty()

        if (type.isEmpty() && code.isEmpty()) {
            return message
        }

        return buildString {
            append(message)
            append(" [")
            if (type.isNotEmpty()) {
                append("type=").append(type)
            }
            if (type.isNotEmpty() && code.isNotEmpty()) {
                append(", ")
            }
            if (code.isNotEmpty()) {
                append("code=").append(code)
            }
            append("]")
        }
    }

    private fun throwIfOpenAiErrorPayload(context: Context, jsonResponse: JSONObject) {
        val error = jsonResponse.optJSONObject("error") ?: return
        val detail = buildOpenAiErrorDetail(
            error,
            context.getString(R.string.openai_error_no_error_details)
        )
        val exceptionMessage = context.getString(R.string.openai_error_response_failed, detail)

        AppLogger.e("AIService", "[sendMessage] the response carries an error object: $detail")
        throw IOException(exceptionMessage)
    }

    // reset the token counters
    override fun resetTokenCounts() {
        tokenCacheManager.resetTokenCounts()
    }

    protected open fun customizeFinalRequestObject(
        requestObject: JSONObject,
        messagesArray: JSONArray,
        toolsJson: String?
    ) {
    }

    protected open fun convertChatRequestToResponsesRequest(requestObject: JSONObject): JSONObject {
        return OpenAIResponsesPayloadAdapter.toResponsesRequest(requestObject)
    }

    protected open fun createResponsesReasoningMetadataTag(item: JSONObject): String? {
        return OpenAIResponsesPayloadAdapter.createReasoningMetadataTag(item)
    }

    protected open fun createResponsesMessageMetadataTag(
        item: JSONObject,
        bufferedText: String
    ): String? = null

    protected open fun parseResponsesNonStreamingResponse(
        jsonResponse: JSONObject
    ): OpenAIResponsesPayloadAdapter.ParsedResponseOutput {
        return OpenAIResponsesPayloadAdapter.parseNonStreamingResponse(jsonResponse)
    }

    protected open fun applyAuthenticationHeaders(
        builder: Request.Builder,
        currentApiKey: String
    ) {
        if (currentApiKey.isNotEmpty()) {
            builder.addHeader("Authorization", "Bearer $currentApiKey")
        }
    }

     override fun cancelStreaming() {
         isManuallyCancelled = true
         runCatching { activeResponse?.close() }
         activeResponse = null
         activeCall?.let {
             if (!it.isCanceled()) {
                 runCatching { it.cancel() }
             }
         }
         activeCall = null
     }

     override suspend fun getModelsList(context: Context): Result<List<ModelOption>> {
         return ModelListFetcher.getModelsList(
             context = context,
             apiKey = apiKeyProvider.getApiKey(),
             apiEndpoint = apiEndpoint,
             apiProviderType = providerType
         )
     }

      override suspend fun testConnection(context: Context): Result<String> {
         return try {
             val testHistory =
                 listOf(
                     PromptTurn(kind = PromptTurnKind.SYSTEM, content = "You are a helpful assistant."),
                     PromptTurn(kind = PromptTurnKind.USER, content = "Hi")
                 )
             val stream =
                 sendMessage(
                     context,
                     testHistory,
                     emptyList(),
                     false,
                     onTokensUpdated = { _, _, _ -> },
                      onUsageReported = null,
                      onNonFatalError = {},
                      enableRetry = false,
                      recordTokenUsage = false,
                 )

             stream.collect { _ -> }
             Result.success(context.getString(R.string.openai_connection_success))
         } catch (e: kotlinx.coroutines.CancellationException) {
             // cancellation must propagate untouched, never become Result.failure
             throw e
         } catch (e: Exception) {
             AppLogger.e("AIService", "Connection test failed", e)
             Result.failure(IOException(context.getString(R.string.openai_connection_test_failed, e.message ?: ""), e))
         }
     }

    // helper: log large text in chunks
    protected fun logLargeString(tag: String, message: String, prefix: String = "") {
        // cap for one log entry; Android logs allow about 4000 characters
        val maxLogSize = 3000

        // over the cap, print in chunks
        if (message.length > maxLogSize) {
            // work out how many chunks that needs
            val chunkCount = message.length / maxLogSize + 1

            for (i in 0 until chunkCount) {
                val start = i * maxLogSize
                val end = minOf((i + 1) * maxLogSize, message.length)
                val chunkMessage = message.substring(start, end)

                // print each chunk with its index
                AppLogger.d(tag, "$prefix Part ${i + 1}/$chunkCount: $chunkMessage")
            }

        } else {
            // under the cap, print as-is
            AppLogger.d(tag, "$prefix$message")
        }
    }

    protected fun logFinalOutput(tag: String, content: CharSequence, prefix: String = "Final output: ") {
        val finalOutput = content.toString()
        if (finalOutput.isBlank()) {
            AppLogger.d(tag, "${prefix.trimEnd()}[empty]")
            return
        }
        logLargeString(tag, finalOutput, prefix)
    }

     protected fun sanitizeImageDataForLogging(json: JSONObject): JSONObject {
         fun sanitizeObject(obj: JSONObject) {
             fun sanitizeArray(arr: JSONArray) {
                 for (i in 0 until arr.length()) {
                     val value = arr.get(i)
                     when (value) {
                         is JSONObject -> sanitizeObject(value)
                         is JSONArray -> sanitizeArray(value)
                         is String -> {
                             if (value.startsWith("data:") && value.contains(";base64,")) {
                                 arr.put(i, "[image base64 omitted, length=${value.length}]")
                             }
                         }
                     }
                 }
             }

             val keys = obj.keys()
             while (keys.hasNext()) {
                 val key = keys.next()
                 val value = obj.get(key)
                 when (value) {
                     is JSONObject -> sanitizeObject(value)
                     is JSONArray -> sanitizeArray(value)
                     is String -> {
                         if (value.startsWith("data:") && value.contains(";base64,")) {
                             obj.put(key, "[image base64 omitted, length=${value.length}]")
                         } else if (
                             key == "data" &&
                                 value.length > 256 &&
                                 value.all { it.isLetterOrDigit() || it == '+' || it == '/' || it == '=' || it == '\n' || it == '\r' }
                         ) {
                             obj.put(key, "[base64 omitted, length=${value.length}]")
                         }
                     }
                 }
             }
         }

         sanitizeObject(json)
         return json
     }

    private fun getOutputImagesDir(): File {
        val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        return File(downloadsDir, "Vexia/output images")
    }

    private fun fileExtensionForImageMime(mimeType: String): String {
        return when (mimeType.lowercase().substringBefore(';')) {
            "image/png" -> "png"
            "image/jpeg", "image/jpg" -> "jpg"
            "image/webp" -> "webp"
            "image/gif" -> "gif"
            else -> "png"
        }
    }

    private fun outputMimeTypeFromFormat(format: String?): String {
        return when (format?.lowercase()) {
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "webp" -> "image/webp"
            "gif" -> "image/gif"
            else -> "image/png"
        }
    }

    private fun writeOutputImage(bytes: ByteArray, mimeType: String, prefix: String): Uri? {
        return try {
            val dir = getOutputImagesDir()
            if (!dir.exists()) {
                dir.mkdirs()
            }
            val ext = fileExtensionForImageMime(mimeType)
            val fileName = "${prefix}_${System.currentTimeMillis()}.$ext"
            val outFile = File(dir, fileName)
            FileOutputStream(outFile).use { it.write(bytes) }
            Uri.fromFile(outFile)
        } catch (e: Exception) {
            AppLogger.e("AIService", "Failed to save the output image", e)
            null
        }
    }

    private suspend fun downloadBytes(url: String): ByteArray? {
        return try {
            val request = Request.Builder().url(url).get().build()
            val response = withContext(Dispatchers.IO) { client.newCall(request).execute() }
            response.use {
                if (!it.isSuccessful) return null
                val body = it.body ?: return null
                body.bytes()
            }
        } catch (_: Exception) {
            null
        }
    }

    private suspend fun emitImageMarkdown(emitter: StreamEmitter, imageUri: Uri, alt: String) {
        val safeAlt = alt.ifBlank { "image" }
        emitter.emitContent("\n![${safeAlt}](${imageUri})\n")
    }

    private data class ImageBufferState(
        val bytes: ByteArrayOutputStream = ByteArrayOutputStream(),
        var mimeType: String = "image/png"
    )

    private suspend fun flushImageBuffers(state: StreamingState, emitter: StreamEmitter) {
        if (state.imageBuffers.isEmpty()) return
        val pending = state.imageBuffers.toMap()
        state.imageBuffers.clear()
        pending.forEach { (index, bufferState) ->
            val bytes = bufferState.bytes.toByteArray()
            if (bytes.isNotEmpty()) {
                val uri = writeOutputImage(bytes, bufferState.mimeType, "openai_image_$index")
                if (uri != null) {
                    emitImageMarkdown(emitter, uri, "openai_image_$index")
                }
            }
        }
    }

    private suspend fun tryHandleOpenAiImageResponse(
        json: JSONObject,
        emitter: StreamEmitter,
        state: StreamingState?
    ): Boolean {
        val dataArr = json.optJSONArray("data")
        if (dataArr != null && dataArr.length() > 0) {
            for (i in 0 until dataArr.length()) {
                val obj = dataArr.optJSONObject(i) ?: continue
                val b64 = obj.optString("b64_json", "")
                val url = obj.optString("url", "")
                val mimeType = outputMimeTypeFromFormat(obj.optString("output_format", "").ifBlank { null })
                if (b64.isNotEmpty()) {
                    val bytes = try {
                        Base64.decode(b64, Base64.DEFAULT)
                    } catch (_: Exception) {
                        null
                    }
                    if (bytes != null && bytes.isNotEmpty()) {
                        val uri = writeOutputImage(bytes, mimeType, "openai_image_$i")
                        if (uri != null) {
                            emitImageMarkdown(emitter, uri, "openai_image_$i")
                        }
                    }
                } else if (url.isNotEmpty()) {
                    val bytes = downloadBytes(url)
                    if (bytes != null && bytes.isNotEmpty()) {
                        val uri = writeOutputImage(bytes, mimeType, "openai_image_$i")
                        if (uri != null) {
                            emitImageMarkdown(emitter, uri, "openai_image_$i")
                        }
                    }
                }
            }
            return true
        }

        val eventType = json.optString("type", "")
        if (eventType.startsWith("image_generation.")) {
            val b64 = json.optString("b64_json", "")
            val idx = json.optInt("partial_image_index", 0)
            val format = json.optString("output_format", "").ifBlank { null }
            val mimeType = outputMimeTypeFromFormat(format)
            if (state != null && b64.isNotEmpty()) {
                val decoded = try {
                    Base64.decode(b64, Base64.DEFAULT)
                } catch (_: Exception) {
                    null
                }
                if (decoded != null) {
                    val buf = state.imageBuffers.getOrPut(idx) { ImageBufferState() }
                    buf.mimeType = mimeType
                    buf.bytes.write(decoded)
                }
                if (eventType != "image_generation.partial_image") {
                    flushImageBuffers(state, emitter)
                }
            }
            return true
        }

        val outputArr = json.optJSONArray("output")
        if (outputArr != null && outputArr.length() > 0) {
            var handledAny = false
            for (i in 0 until outputArr.length()) {
                val item = outputArr.optJSONObject(i) ?: continue
                val contentArr = item.optJSONArray("content") ?: continue
                for (j in 0 until contentArr.length()) {
                    val part = contentArr.optJSONObject(j) ?: continue
                    val partType = part.optString("type", "")
                    if (partType == "output_text" || partType == "text") {
                        val text = part.optString("text", "")
                        if (text.isNotEmpty()) {
                            emitter.emitContent(text)
                            handledAny = true
                        }
                    }
                    val mimeType = part.optString("mime_type", part.optString("mimeType", "image/png"))
                    val b64 = part.optString("b64_json", part.optString("data", ""))
                    val imageUrlObj = part.optJSONObject("image_url")
                    val url = part.optString("url", imageUrlObj?.optString("url", "") ?: part.optString("image_url", ""))
                    val isImage = partType.contains("image") || mimeType.startsWith("image/")
                    if (isImage) {
                        if (b64.isNotEmpty()) {
                            val bytes = try {
                                Base64.decode(b64, Base64.DEFAULT)
                            } catch (_: Exception) {
                                null
                            }
                            if (bytes != null && bytes.isNotEmpty()) {
                                val uri = writeOutputImage(bytes, mimeType, "openai_image_${i}_$j")
                                if (uri != null) {
                                    emitImageMarkdown(emitter, uri, "openai_image_${i}_$j")
                                    handledAny = true
                                }
                            }
                        } else if (url.isNotEmpty()) {
                            val bytes = downloadBytes(url)
                            if (bytes != null && bytes.isNotEmpty()) {
                                val uri = writeOutputImage(bytes, mimeType, "openai_image_${i}_$j")
                                if (uri != null) {
                                    emitImageMarkdown(emitter, uri, "openai_image_${i}_$j")
                                    handledAny = true
                                }
                            }
                        }
                    }
                }
            }
            return handledAny
        }

        return false
    }

    /**
     * Parse the content the server returns; <think> tags no longer need handling here
     */
    private fun parseResponse(content: String): String {
        return content
    }

    // build the request body
    protected open fun createRequestBody(
        context: Context,
        chatHistory: List<PromptTurn>,
        modelParameters: List<ModelParameter<*>> = emptyList(),
        enableThinking: Boolean = false,
        stream: Boolean = true,
        availableTools: List<ToolPrompt>? = null,
        preserveThinkInHistory: Boolean = false
    ): RequestBody {
        val jsonString =
            createRequestBodyInternal(context, chatHistory, modelParameters, stream, availableTools, preserveThinkInHistory)
        val requestJson = JSONObject(jsonString)
        ThinkingConfigurationApplier.apply(
            context = context,
            requestJson = requestJson,
            providerTypeId = providerType.name,
            modelName = modelName,
            apiEndpoint = apiEndpoint,
            thinkingConfigurations = thinkingConfigurations,
            enableThinking = enableThinking,
            optionId = thinkingOptionId,
        )
        return createJsonRequestBody(requestJson.toString())
    }

    protected fun createJsonRequestBody(jsonString: String): RequestBody {
        return jsonString.toByteArray(Charsets.UTF_8).toRequestBody(JSON)
    }

    /**
     * Internal helper that builds the request body JSON so subclasses can reuse and extend it.
     */
    protected fun createRequestBodyInternal(
        context: Context,
        chatHistory: List<PromptTurn>,
        modelParameters: List<ModelParameter<*>> = emptyList(),
        stream: Boolean = true,
        availableTools: List<ToolPrompt>? = null,
        preserveThinkInHistory: Boolean = false
    ): String {
        val jsonObject = JSONObject()
        jsonObject.put("model", modelName)
        jsonObject.put("stream", stream) // set from the stream flag
        if (stream && includeUsageInStream) {
            jsonObject.put("stream_options", JSONObject().put("include_usage", true))
        }

        // add the enabled model parameters
        for (param in modelParameters) {
            if (param.isEnabled) {
                val mappedApiName =
                    if (useResponsesApi) {
                        OpenAIResponsesPayloadAdapter.mapParameterNameForResponses(param.apiName)
                    } else {
                        param.apiName
                    }
                when (param.valueType) {
                    com.ai.assistance.vexia.data.model.ParameterValueType.INT ->
                        jsonObject.put(mappedApiName, param.currentValue as Int)

                    com.ai.assistance.vexia.data.model.ParameterValueType.FLOAT ->
                        jsonObject.put(mappedApiName, param.currentValue as Float)

                    com.ai.assistance.vexia.data.model.ParameterValueType.STRING ->
                        jsonObject.put(mappedApiName, param.currentValue as String)

                    com.ai.assistance.vexia.data.model.ParameterValueType.BOOLEAN ->
                        jsonObject.put(mappedApiName, param.currentValue as Boolean)

                    com.ai.assistance.vexia.data.model.ParameterValueType.OBJECT -> {
                        val raw = param.currentValue.toString().trim()
                        val parsed: Any? = try {
                            when {
                                raw.startsWith("{") -> JSONObject(raw)
                                raw.startsWith("[") -> JSONArray(raw)
                                else -> null
                            }
                        } catch (e: Exception) {
                            AppLogger.w("AIService", "Failed to parse the OBJECT parameter: ${param.apiName}", e)
                            null
                        }
                        if (parsed != null) {
                            jsonObject.put(mappedApiName, parsed)
                        } else {
                            // on failure pass it as a string so nothing crashes
                            jsonObject.put(mappedApiName, raw)
                        }
                    }
                }
                AppLogger.d("AIService", "Adding parameter ${param.apiName} = ${param.currentValue}")
            }
        }

        // with no tools, enableToolCall counts as false
        val effectiveEnableToolCall =
            enableToolCall && availableTools != null && availableTools.isNotEmpty()

        // when Tool Call is on and a tool list was passed, add the tools definition
        var toolsJson: String? = null
        if (effectiveEnableToolCall) {
            val tools = buildToolDefinitions(availableTools!!)
            if (tools.length() > 0) {
                jsonObject.put("tools", tools)
                jsonObject.put("tool_choice", "auto") // let the model decide whether to use a tool
                toolsJson = tools.toString() // keep the tool definition for token counting
                AppLogger.d("AIService", "Tool Call enabled, added ${tools.length()} tool definitions")
            }
        }

        // build the messages with the new core logic and read the token count
        val (messagesArray, tokenCount) = buildMessagesAndCountTokens(
            context,
            chatHistory,
            effectiveEnableToolCall,
            toolsJson,
            preserveThinkInHistory
        )
        jsonObject.put("messages", messagesArray)

        val finalRequestObject =
            if (useResponsesApi) {
                convertChatRequestToResponsesRequest(jsonObject)
            } else {
                jsonObject
            }

        customizeFinalRequestObject(finalRequestObject, messagesArray, toolsJson)

        // log the request body through the chunked logger, omitting the long tools field
        val logJson = JSONObject(finalRequestObject.toString())
        if (logJson.has("tools")) {
            val toolsArray = logJson.getJSONArray("tools")
            logJson.put("tools", "[${toolsArray.length()} tools omitted for brevity]")
        }
        val sanitizedLogJson = sanitizeImageDataForLogging(logJson)
        logLargeString("AIService", sanitizedLogJson.toString(4), "Request body: ")
        return finalRequestObject.toString()
    }

    protected open fun comparableRoleForTurn(turn: PromptTurn): String {
        return when (turn.kind) {
            PromptTurnKind.SYSTEM -> "system"
            PromptTurnKind.USER -> "user"
            PromptTurnKind.ASSISTANT -> "assistant"
            PromptTurnKind.TOOL_CALL -> "tool_call"
            PromptTurnKind.TOOL_RESULT -> "tool_result"
            PromptTurnKind.SUMMARY -> "summary"
        }
    }

    protected open fun providerRoleForTurn(turn: PromptTurn): String {
        return when (turn.kind) {
            PromptTurnKind.SYSTEM -> "system"
            PromptTurnKind.USER,
            PromptTurnKind.SUMMARY,
            PromptTurnKind.TOOL_RESULT -> "user"
            PromptTurnKind.ASSISTANT,
            PromptTurnKind.TOOL_CALL -> "assistant"
        }
    }

    protected open fun comparableContentForTurn(
        turn: PromptTurn,
        preserveThinkInHistory: Boolean
    ): String {
        return if (!preserveThinkInHistory && turn.kind == PromptTurnKind.ASSISTANT) {
            ChatUtils.removeThinkingContent(turn.content)
        } else {
            turn.content
        }
    }

    protected open fun buildComparableHistory(
        chatHistory: List<PromptTurn>,
        preserveThinkInHistory: Boolean
    ): List<Pair<String, String>> {
        return chatHistory.map { turn ->
            comparableRoleForTurn(turn) to comparableContentForTurn(turn, preserveThinkInHistory)
        }
    }

    protected open fun buildEffectiveHistory(
        chatHistory: List<PromptTurn>
    ): List<PromptTurn> {
        return chatHistory
    }

    protected open fun prepareHistoryForProvider(
        chatHistory: List<PromptTurn>,
        useToolCall: Boolean
    ): List<PromptTurn> {
        return StructuredToolCallBridge.compileHistoryForProvider(
            buildEffectiveHistory(chatHistory),
            useToolCall = useToolCall
        )
    }

    protected open fun generatedToolCallId(ordinal: Int): String {
        return generatedShortToolCallId("tool_call:$ordinal", ordinal)
    }

    protected fun calculateAndStoreInputTokens(
        providerReadyHistory: List<PromptTurn>,
        toolsJson: String? = null,
        preserveThinkInHistory: Boolean = false
    ): Long {
        val comparableHistory = buildComparableHistory(providerReadyHistory, preserveThinkInHistory)
        return tokenCacheManager.calculateInputTokens(comparableHistory, toolsJson)
    }

    protected fun audioFormatFromMime(mimeType: String): String {
        return when (mimeType.lowercase()) {
            "audio/wav", "audio/x-wav" -> "wav"
            "audio/mpeg", "audio/mp3" -> "mp3"
            "audio/ogg" -> "ogg"
            "audio/webm" -> "webm"
            else -> mimeType.substringAfter("/", "wav")
        }
    }

    protected open fun buildInputAudioPayload(link: MediaLink): JSONObject {
        return JSONObject().apply {
            put("data", link.base64Data)
            put("format", audioFormatFromMime(link.mimeType))
        }
    }

    private fun inputContentText(text: String): String {
        return if (useResponsesApi) {
            text
        } else {
            ChatUtils.stripOpenAiResponsesProtocolMarkup(text)
        }
    }

    private fun canCarryUserRichContent(role: String): Boolean {
        return role.equals("user", ignoreCase = true) ||
            role.equals("summary", ignoreCase = true)
    }

    private fun canCarryResponsesToolImages(role: String): Boolean {
        return useResponsesApi && role.equals("tool", ignoreCase = true)
    }

    protected fun appendReadableImageMessageIfNeeded(
        messagesArray: JSONArray,
        sourceContent: String,
        sourceLabel: String
    ) {
        appendReadableImageMessageIfNeeded(messagesArray, listOf(sourceContent), sourceLabel)
    }

    protected fun appendReadableImageMessageIfNeeded(
        messagesArray: JSONArray,
        sourceContents: List<String>,
        sourceLabel: String
    ) {
        if (!supportsVision) return

        val imageLinks = mutableListOf<ImageLink>()
        val seenIds = mutableSetOf<String>()
        sourceContents.forEach { sourceContent ->
            val contentText = inputContentText(sourceContent)
            if (!MediaLinkParser.hasImageLinks(contentText)) return@forEach
            MediaLinkParser.extractImageLinks(contentText).forEach { link ->
                if (seenIds.add(link.id)) {
                    imageLinks.add(link)
                }
            }
        }

        if (imageLinks.isEmpty()) return

        val contentArray = JSONArray().apply {
            put(
                JSONObject().apply {
                    put("type", "text")
                    put(
                        "text",
                        if (imageLinks.size == 1) {
                            "The previous $sourceLabel included this image."
                        } else {
                            "The previous $sourceLabel included these images."
                        }
                    )
                }
            )
        }
        imageLinks.forEach { link ->
            contentArray.put(
                JSONObject().apply {
                    put("type", "image_url")
                    put(
                        "image_url",
                        JSONObject().apply {
                            put("url", "data:${link.mimeType};base64,${link.base64Data}")
                        }
                    )
                }
            )
        }

        messagesArray.put(
            JSONObject().apply {
                put("role", "user")
                put("content", contentArray)
            }
        )
    }

    /**
     * Build the content field, which is either a string or an array
     * @param text the text to process
     * @param role the API message role; user and summary may carry media, and Responses tool output may carry structured images
     * @return a plain string, or a JSONArray holding images and text
     */
    fun buildContentField(context: Context, text: String, role: String = "user"): Any {
        val contentText = inputContentText(text)
        val allowUserRichContent = canCarryUserRichContent(role)
        val allowResponsesToolImages = canCarryResponsesToolImages(role)
        val hasImages = MediaLinkParser.hasImageLinks(contentText)
        val hasMedia = MediaLinkParser.hasMediaLinks(contentText)

        val mediaLinks = if (hasMedia) MediaLinkParser.extractMediaLinks(contentText) else emptyList()
        val imageLinks = if (hasImages) MediaLinkParser.extractImageLinks(contentText) else emptyList()

        val audioLinks = mediaLinks.filter { it.type == "audio" }
        val videoLinks = mediaLinks.filter { it.type == "video" }
        val fileLinks = mediaLinks.filter { it.type == "file" }

        val hasSupportedMedia =
            (supportsAudio && audioLinks.isNotEmpty()) ||
                (supportsVideo && videoLinks.isNotEmpty()) ||
                (supportsFiles && fileLinks.isNotEmpty())

        var textWithoutLinks = contentText
        if (hasMedia) {
            textWithoutLinks = MediaLinkParser.removeMediaLinks(textWithoutLinks)
        }
        if (hasImages) {
            textWithoutLinks = MediaLinkParser.removeImageLinks(textWithoutLinks)
        }
        textWithoutLinks = textWithoutLinks.trim()

        if (audioLinks.isNotEmpty() && !supportsAudio) {
            AppLogger.w("AIService", "Audio link detected but this provider has no audio input, so the audio was removed. Original length: ${contentText.length}, now: ${textWithoutLinks.length}")
        }
        if (videoLinks.isNotEmpty() && !supportsVideo) {
            AppLogger.w("AIService", "Video link detected but this provider has no video input, so the video was removed. Original length: ${contentText.length}, now: ${textWithoutLinks.length}")
        }
        if (imageLinks.isNotEmpty() && !supportsVision) {
            AppLogger.w("AIService", "Image link detected but this provider cannot handle images, so they were removed. Original length: ${contentText.length}, now: ${textWithoutLinks.length}")
        }

        val hasAnySupportedRichContent =
            (allowUserRichContent && hasSupportedMedia) ||
                ((allowUserRichContent || allowResponsesToolImages) &&
                    supportsVision &&
                    imageLinks.isNotEmpty())
        if (!hasAnySupportedRichContent) {
            if (textWithoutLinks.isNotEmpty()) return textWithoutLinks

            return when {
                audioLinks.isNotEmpty() || videoLinks.isNotEmpty() -> context.getString(R.string.openai_audio_video_omitted)
                imageLinks.isNotEmpty() -> context.getString(R.string.openai_image_omitted)
                fileLinks.isNotEmpty() -> context.getString(R.string.openai_file_omitted)
                else -> "[Empty]"
            }
        }

        val contentArray = JSONArray()

        if (allowUserRichContent && supportsAudio) {
            audioLinks.forEach { link ->
                contentArray.put(JSONObject().apply {
                    put("type", "input_audio")
                    put("input_audio", buildInputAudioPayload(link))
                })
            }
        }

        if (allowUserRichContent && supportsVideo) {
            videoLinks.forEach { link ->
                contentArray.put(JSONObject().apply {
                    put("type", "video_url")
                    put(
                        "video_url",
                        JSONObject().apply {
                            put("url", "data:${link.mimeType};base64,${link.base64Data}")
                        }
                    )
                })
            }
        }

        if (allowUserRichContent && supportsFiles) {
            fileLinks.forEach { link ->
                val fileName = requireNotNull(link.fileName?.takeIf { it.isNotBlank() })
                contentArray.put(JSONObject().apply {
                    put("type", "input_file")
                    put("filename", fileName)
                    put("file_data", "data:${link.mimeType};base64,${link.base64Data}")
                })
            }
        }

        if ((allowUserRichContent || allowResponsesToolImages) && supportsVision) {
            imageLinks.forEach { link ->
                contentArray.put(JSONObject().apply {
                    put("type", "image_url")
                    put("image_url", JSONObject().apply {
                        put("url", "data:${link.mimeType};base64,${link.base64Data}")
                    })
                })
            }
        }

        if (textWithoutLinks.isNotEmpty()) {
            contentArray.put(JSONObject().apply {
                put("type", "text")
                put("text", textWithoutLinks)
            })
        }

        return contentArray
    }

    /**
     * Build the message list and count tokens (core logic)
     * @param message the user message
     * @param chatHistory the chat history
     * @param useToolCall whether to convert to the Tool Call format; decided dynamically from tool availability
     * @param toolsJson the tool definitions as JSON, used for token counting
     * @return Pair of the message JSONArray and the input token count
     */
    protected fun buildMessagesAndCountTokens(
        context: Context,
        chatHistory: List<PromptTurn>,
        useToolCall: Boolean = false,
        toolsJson: String? = null,
        preserveThinkInHistory: Boolean = false
    ): Pair<JSONArray, Long> {
        val messagesArray = JSONArray()
        val providerReadyHistory = prepareHistoryForProvider(chatHistory, useToolCall)

        // count tokens through TokenCacheManager, tool definitions included
        val tokenCount =
            calculateAndStoreInputTokens(
                providerReadyHistory,
                toolsJson,
                preserveThinkInHistory
            )
        val effectiveHistory = providerReadyHistory

        var queuedAssistantToolText: String? = null
        var queuedToolCalls = JSONArray()
        val queuedOpenToolCalls = mutableListOf<StructuredToolCallBridge.OpenToolCall>()
        val openToolCalls = mutableListOf<StructuredToolCallBridge.OpenToolCall>()
        var nextToolCallOrdinal = 0

        fun appendQueuedAssistantToolText(text: String) {
            if (text.isBlank()) return
            queuedAssistantToolText =
                if (queuedAssistantToolText.isNullOrBlank()) {
                    text
                } else {
                    queuedAssistantToolText + "\n" + text
                }
        }

        fun queueToolCalls(textContent: String, toolCalls: JSONArray) {
            appendQueuedAssistantToolText(textContent)
            for (i in 0 until toolCalls.length()) {
                val sourceToolCall = toolCalls.optJSONObject(i) ?: continue
                val toolCall = JSONObject(sourceToolCall.toString())
                val callId = generatedToolCallId(nextToolCallOrdinal++)
                toolCall.put("id", callId)
                queuedToolCalls.put(toolCall)
                queuedOpenToolCalls.add(
                    StructuredToolCallBridge.OpenToolCall(
                        callId,
                        StructuredToolCallBridge.toolCallName(toolCall)
                    )
                )
            }
        }

        fun emitQueuedToolCallsIfNeeded() {
            if (queuedToolCalls.length() == 0) return

            val historyMessage = JSONObject()
            historyMessage.put("role", "assistant")
            val effectiveContent = when {
                !queuedAssistantToolText.isNullOrBlank() -> queuedAssistantToolText
                else -> null
            }
            if (effectiveContent != null) {
                historyMessage.put("content", buildContentField(context, effectiveContent, role = "assistant"))
            }
            historyMessage.put("tool_calls", queuedToolCalls)
            messagesArray.put(historyMessage)

            openToolCalls.addAll(queuedOpenToolCalls)
            queuedAssistantToolText = null
            queuedToolCalls = JSONArray()
            queuedOpenToolCalls.clear()
        }

        fun flushOpenToolCallsAsUnmatched(reason: String) {
            emitQueuedToolCallsIfNeeded()
            if (openToolCalls.isEmpty()) return

            AppLogger.w(
                "AIService",
                "Unmatched tool_calls found, handled as unmatched tool results: count=${openToolCalls.size}, reason=$reason"
            )
            for (openToolCall in openToolCalls) {
                messagesArray.put(
                    JSONObject().apply {
                        put("role", "tool")
                        put("tool_call_id", openToolCall.id)
                        put(
                            "content",
                            StructuredToolCallBridge.unmatchedToolResultContent(
                                reason,
                                openToolCall.matchingName
                            )
                        )
                    }
                )
            }
            openToolCalls.clear()
        }

        // add the chat history
        if (effectiveHistory.isNotEmpty()) {
            for (turn in effectiveHistory) {
                val content = comparableContentForTurn(turn, preserveThinkInHistory)
                // with the Tool Call API on, convert the XML tool calls
                if (useToolCall) {
                    when (turn.kind) {
                        PromptTurnKind.SYSTEM -> {
                            flushOpenToolCallsAsUnmatched("system_boundary")
                            messagesArray.put(
                                JSONObject().apply {
                                    put("role", "system")
                                    put("content", buildContentField(context, content, role = "system"))
                                }
                            )
                        }

                        PromptTurnKind.USER,
                        PromptTurnKind.SUMMARY -> {
                            flushOpenToolCallsAsUnmatched("user_boundary")
                            messagesArray.put(
                                JSONObject().apply {
                                    put("role", "user")
                                    put("content", buildContentField(context, content))
                                }
                            )
                        }

                        PromptTurnKind.ASSISTANT -> {
                            val (textContent, parsedToolCalls) = parseXmlToolCalls(content)
                            val toolCalls =
                                if (parsedToolCalls != null) {
                                    wrapPackageToolCallsWithProxy(parsedToolCalls)
                                } else {
                                    null
                                }

                            if (toolCalls != null && toolCalls.length() > 0) {
                                if (openToolCalls.isNotEmpty()) {
                                    flushOpenToolCallsAsUnmatched("assistant_tool_call_before_result")
                                }
                                queueToolCalls(textContent, toolCalls)
                            } else {
                                flushOpenToolCallsAsUnmatched("assistant_boundary")
                                val effectiveContent = if (content.isBlank()) {
                                    AppLogger.d("AIService", "Empty assistant message found, filled with [empty message]")
                                    "[Empty]"
                                } else {
                                    content
                                }
                                messagesArray.put(
                                    JSONObject().apply {
                                        put("role", "assistant")
                                        put("content", buildContentField(context, effectiveContent, role = "assistant"))
                                    }
                                )
                                appendReadableImageMessageIfNeeded(
                                    messagesArray,
                                    effectiveContent,
                                    "assistant message"
                                )
                            }
                        }

                        PromptTurnKind.TOOL_CALL -> {
                            val (textContent, parsedToolCalls) = parseXmlToolCalls(content)
                            val toolCalls =
                                if (parsedToolCalls != null) {
                                    wrapPackageToolCallsWithProxy(parsedToolCalls)
                                } else {
                                    null
                                }

                            if (toolCalls != null && toolCalls.length() > 0) {
                                if (openToolCalls.isNotEmpty()) {
                                    flushOpenToolCallsAsUnmatched("typed_tool_call_before_result")
                                }
                                queueToolCalls(textContent, toolCalls)
                            } else {
                                flushOpenToolCallsAsUnmatched("typed_tool_call_without_payload")
                                val effectiveContent = if (content.isBlank()) "[Empty]" else content
                                messagesArray.put(
                                    JSONObject().apply {
                                        put("role", "assistant")
                                        put("content", buildContentField(context, effectiveContent, role = "assistant"))
                                    }
                                )
                                appendReadableImageMessageIfNeeded(
                                    messagesArray,
                                    effectiveContent,
                                    "assistant tool-call message"
                                )
                            }
                        }

                        PromptTurnKind.TOOL_RESULT -> {
                            emitQueuedToolCallsIfNeeded()
                            val (textContent, toolResults) = parseXmlToolResults(content)
                            val resultsList = toolResults ?: emptyList()

                            if (resultsList.isNotEmpty() && openToolCalls.isNotEmpty()) {
                                val readableImageSources = mutableListOf<String>()
                                val matchedCalls =
                                    StructuredToolCallBridge.consumeMatchingToolCalls(
                                        openToolCalls,
                                        resultsList.map { it.first }
                                    )
                                matchedCalls.forEach { matchedCall ->
                                    val resultContent = resultsList[matchedCall.resultIndex].second
                                    readableImageSources.add(resultContent)
                                    messagesArray.put(
                                        JSONObject().apply {
                                            put("role", "tool")
                                            put("tool_call_id", matchedCall.call.id)
                                            put("content", buildContentField(context, resultContent, role = "tool"))
                                        }
                                    )
                                }

                                if (matchedCalls.size < resultsList.size) {
                                    AppLogger.w(
                                        "AIService",
                                        "Unmatched tool_result found: ${resultsList.size - matchedCalls.size}"
                                    )
                                }

                                flushOpenToolCallsAsUnmatched("tool_result_partial_batch")

                                if (!useResponsesApi) {
                                    appendReadableImageMessageIfNeeded(
                                        messagesArray,
                                        readableImageSources,
                                        "tool result"
                                    )
                                }

                                if (textContent.isNotEmpty()) {
                                    messagesArray.put(
                                        JSONObject().apply {
                                            put("role", "user")
                                            put("content", buildContentField(context, textContent))
                                        }
                                    )
                                }
                            } else {
                                flushOpenToolCallsAsUnmatched("tool_result_without_structured_match")
                                if (textContent.isNotEmpty()) {
                                    messagesArray.put(
                                        JSONObject().apply {
                                            put("role", "user")
                                            put("content", buildContentField(context, textContent))
                                        }
                                    )
                                }
                            }
                        }
                    }
                } else {
                    flushOpenToolCallsAsUnmatched("tool_call_api_disabled")
                    val role = providerRoleForTurn(turn)
                    // with the Tool Call API off, leave everything as it is
                    val historyMessage = JSONObject()
                    historyMessage.put("role", role)

                    // check for empty assistant messages
                    val effectiveContent = if (role == "assistant" && content.isBlank()) {
                        AppLogger.d("AIService", "Empty assistant message found, filled with [empty message]")
                        "[Empty]"
                    } else {
                        content
                    }
                    historyMessage.put("content", buildContentField(context, effectiveContent, role = role))
                    messagesArray.put(historyMessage)
                    if (role == "assistant") {
                        appendReadableImageMessageIfNeeded(
                            messagesArray,
                            effectiveContent,
                            "assistant message"
                        )
                    }
                }
            }
        }

        flushOpenToolCallsAsUnmatched("history_end")

        return Pair(messagesArray, tokenCount)
    }

    override suspend fun calculateInputTokens(
        chatHistory: List<PromptTurn>,
        availableTools: List<ToolPrompt>?
    ): Long {
        // build the tool definitions JSON
        val toolsJson =
            if (enableToolCall && availableTools != null && availableTools.isNotEmpty()) {
                val tools = buildToolDefinitions(availableTools)
                if (tools.length() > 0) tools.toString() else null
            } else {
                null
        }
        // count tokens through TokenCacheManager
        return tokenCacheManager.calculateInputTokens(
            buildComparableHistory(chatHistory, preserveThinkInHistory = false),
            toolsJson,
            updateState = false
        )
    }

    // ==================== Tool Call support ====================

    /**
     * Build the Tool Call JSON Schema from a list of ToolPrompt
     */
    fun buildToolDefinitions(toolPrompts: List<ToolPrompt>): JSONArray {
        val tools = JSONArray()

        for (tool in toolPrompts) {
            tools.put(JSONObject().apply {
                put("type", "function")
                put("function", JSONObject().apply {
                    put("name", tool.name)
                    // combine description and details into the full description
                    val fullDescription = if (tool.details.isNotEmpty()) {
                        "${tool.description}\n${tool.details}"
                    } else {
                        tool.description
                    }
                    put("description", fullDescription)

                    // only structured parameters are used
                    val parametersSchema =
                        buildSchemaFromStructured(tool.parametersStructured ?: emptyList())
                    put("parameters", parametersSchema)
                })
            })
        }

        return tools
    }

    /**
     * Build a JSON Schema from the structured parameters
     */
    private fun buildSchemaFromStructured(params: List<com.ai.assistance.vexia.data.model.ToolParameterSchema>): JSONObject {
        val schema = JSONObject().apply {
            put("type", "object")
        }

        val properties = JSONObject()
        val required = JSONArray()

        for (param in params) {
            properties.put(param.name, JSONObject().apply {
                put("type", param.type)
                put("description", param.description)
                if (param.default != null) {
                    put("default", param.default)
                }
            })

            if (param.required) {
                required.put(param.name)
            }
        }

        schema.put("properties", properties)
        // OpenAI-compatible validators expect `required` to keep its array type even when empty.
        schema.put("required", required)

        return schema
    }

    /**
     * Convert the tool_calls the API returns into XML
     * so the layers above keep their XML parsing untouched
     * @param toolCalls the tool_calls JSON array
     * @param isStreaming whether this is a streaming response, where tool_calls arrive incrementally
     */
    private fun convertToolCallsToXml(toolCalls: JSONArray, _isStreaming: Boolean = false): String {
        val xml = StringBuilder()

        for (i in 0 until toolCalls.length()) {
            val toolCall = toolCalls.getJSONObject(i)
            val function = toolCall.optJSONObject("function") ?: continue

            // while streaming, name and arguments may arrive in different deltas
            val name = function.optString("name", "")
            if (name.isEmpty()) {
                // no name means this is an incremental update, skip it
                continue
            }

            val argumentsJson = function.optString("arguments", "")

            // parse the arguments JSON
            val params = if (argumentsJson.isNotEmpty()) {
                try {
                    JSONObject(argumentsJson)
                } catch (e: Exception) {
                    AppLogger.w("OpenAIProvider", "Failed to parse tool arguments: $argumentsJson", e)
                    JSONObject()
                }
            } else {
                JSONObject()
            }

            // build the XML
            val toolTagName = ChatMarkupRegex.generateRandomToolTagName()
            xml.append("\n<$toolTagName name=\"$name\">")

            // add every parameter
            val keys = params.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                val value = params.get(key)
                // the value must be XML-escaped or the structure breaks
                val escapedValue = escapeXml(value.toString())
                xml.append("\n<param name=\"$key\">$escapedValue</param>")
            }

            xml.append("\n</$toolTagName>\n")
        }

        return xml.toString()
    }

    /**
     * XML escape and unescape helpers
     */
    private object XmlEscaper {
        fun escape(text: String): String {
            return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;")
        }

        fun unescape(text: String): String {
            return text.replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&apos;", "'")
                .replace("&amp;", "&")
        }
    }

    private fun sanitizeToolCallId(raw: String): String {
        val cleaned = raw.filter { it.isLetterOrDigit() }
        if (cleaned.isEmpty()) {
            return "call00000"
        }
        if (cleaned.length == 9) {
            return cleaned
        }
        if (cleaned.length > 9) {
            return cleaned.takeLast(9)
        }

        val filler = stableIdHashPart(raw)
        return (cleaned + filler + "000000000").take(9)
    }

    protected fun generatedShortToolCallId(seed: String, ordinal: Int): String {
        return sanitizeToolCallId("${stableIdHashPart(seed)}_$ordinal")
    }

    private fun stableIdHashPart(raw: String): String {
        val hash = raw.hashCode()
        val positive = if (hash == Int.MIN_VALUE) 0 else kotlin.math.abs(hash)
        var base = positive.toString(36)
        base = base.filter { it.isLetterOrDigit() }.lowercase()
        return if (base.isEmpty()) "0" else base
    }

    // backwards-compatible shorthand
    private fun escapeXml(text: String) = XmlEscaper.escape(text)

    /**
     * Check that a string is neither blank nor the literal "null"
     */
    private fun String.isNotNullOrEmpty() = this.isNotEmpty() && this != "null"

    /**
     * Streaming state for Tool Call output
     */
    private data class ToolCallState(
        val emitted: MutableMap<Int, Boolean> = mutableMapOf(),
        val nameEmitted: MutableMap<Int, Boolean> = mutableMapOf(),
        val parser: MutableMap<Int, StreamingJsonXmlConverter> = mutableMapOf(),
        val closed: MutableMap<Int, Boolean> = mutableMapOf(),
        val fedLength: MutableMap<Int, Int> = mutableMapOf(),
        val tagNames: MutableMap<Int, String> = mutableMapOf()
    ) {
        fun getParser(index: Int) = parser.getOrPut(index) { StreamingJsonXmlConverter() }

        fun getTagName(index: Int) =
            tagNames.getOrPut(index) { ChatMarkupRegex.generateRandomToolTagName() }

        fun clear() {
            emitted.clear()
            nameEmitted.clear()
            parser.clear()
            closed.clear()
            fedLength.clear()
            tagNames.clear()
        }
    }

    /**
     * Helper that emits streaming content
     */
    private inner class StreamEmitter(
        private val receivedContent: StringBuilder,
        private val emit: suspend (String) -> Unit,
        private val eventChannel: com.ai.assistance.vexia.util.stream.MutableSharedStream<TextStreamEvent>,
        private val onTokensUpdated: suspend (Long, Long, Long) -> Unit
    ) {
        private val savepointLengths = mutableMapOf<String, Int>()
        private val savepointRawOffsets = mutableMapOf<String, Int>()

        /**
         * Characters removed from [receivedContent] by earlier rollbacks.
         *
         * [receivedContent] is truncated on rollback, so its length is the retained text of the
         * current attempt, not a position in the chunk sequence consumers receive. Revision events
         * must carry positions in that sequence: a retained length plus this total is the raw offset.
         */
        private var discardedTotal = 0

        suspend fun emitContent(content: String) {
            if (content.isNotNullOrEmpty()) {
                emit(content)
                receivedContent.append(content)
                tokenCacheManager.addOutputTokens(ChatUtils.estimateTokenCount(content))
                onTokensUpdated(
                    tokenCacheManager.totalInputTokenCount,
                    tokenCacheManager.cachedInputTokenCount,
                    tokenCacheManager.outputTokenCount
                )
            }
        }

        suspend fun emitThinkContent(thinkContent: String, tag: String = "think") {
            if (thinkContent.isNotNullOrEmpty()) {
                val wrapped = "<$tag>$thinkContent</$tag>"
                emit(wrapped)
                receivedContent.append(wrapped)
                tokenCacheManager.addOutputTokens(ChatUtils.estimateTokenCount(thinkContent))
                onTokensUpdated(
                    tokenCacheManager.totalInputTokenCount,
                    tokenCacheManager.cachedInputTokenCount,
                    tokenCacheManager.outputTokenCount
                )
            }
        }

        suspend fun emitTag(tag: String) {
            emit(tag)
            receivedContent.append(tag)
        }

        /**
         * Provider protocol metadata must occupy its own line so the XML splitter does not
         * interpret it as ordinary response text when it follows content or tool arguments.
         */
        suspend fun emitMetadataTag(tag: String) {
            emitTag("\n")
            emitTag(tag)
            emitTag("\n")
        }

        suspend fun emitSavepoint(id: String) {
            val rawOffset = receivedContent.length + discardedTotal
            savepointLengths[id] = receivedContent.length
            savepointRawOffsets[id] = rawOffset
            eventChannel.emit(
                TextStreamEvent(
                    eventType = TextStreamEventType.SAVEPOINT,
                    id = id,
                    contentLength = rawOffset
                )
            )
        }

        fun getSavepointLength(id: String): Int? = savepointLengths[id]

        suspend fun emitRollback(id: String): Boolean {
            val retainedLength = savepointLengths[id] ?: return false
            val rawOffset = savepointRawOffsets[id] ?: return false
            val discardedLength = (receivedContent.length - retainedLength).coerceAtLeast(0)
            if (discardedLength > 0) {
                receivedContent.setLength(retainedLength)
                discardedTotal += discardedLength
            }
            // The next attempt of the same savepoint starts after the range just discarded.
            savepointRawOffsets[id] = rawOffset + discardedLength
            eventChannel.emit(
                TextStreamEvent(
                    eventType = TextStreamEventType.ROLLBACK,
                    id = id,
                    contentLength = rawOffset,
                    discardedLength = discardedLength
                )
            )
            return true
        }

        /**
         * Handle StreamingJsonXmlConverter events and turn them into XML output
         */
        suspend fun handleJsonEvents(events: List<StreamingJsonXmlConverter.Event>) {
            for (event in events) {
                when (event) {
                    is StreamingJsonXmlConverter.Event.Tag -> emitTag(event.text)
                    is StreamingJsonXmlConverter.Event.Content -> emitContent(event.text)
                }
            }
        }
    }

    /**
     * Create the accumulator for a Tool Call
     */
    private fun createToolCallAccumulator(index: Int): JSONObject {
        return JSONObject().apply {
            put("index", index)
            put("id", "")
            put("type", "function")
            put("function", JSONObject().apply {
                put("name", "")
                put("arguments", "")
            })
        }
    }

    /**
     * Throw when the request has already been cancelled
     */
    private fun checkCancellation(context: Context, exception: Exception? = null) {
        if (isManuallyCancelled) {
            AppLogger.d("AIService", "The user cancelled the request, stopping retries.")
            throw UserCancellationException(context.getString(R.string.openai_error_request_cancelled), exception)
        }
    }

    private fun resolveRetryErrorText(context: Context, exception: Exception): String {
        return when (exception) {
            is SocketTimeoutException -> context.getString(R.string.openai_error_timeout)
            is UnknownHostException -> context.getString(R.string.openai_error_cannot_resolve_host)
            else -> exception.message?.takeIf { it.isNotBlank() }
                ?: context.getString(R.string.openai_error_network_interrupted)
        }
    }

    /**
     * Shared handling for retryable errors
     */
    private suspend fun handleRetryableError(
        context: Context,
        exception: Exception,
        retryCount: Int,
        maxRetries: Int,
        enableRetry: Boolean,
        onNonFatalError: suspend (String) -> Unit,
        onRetryAccepted: suspend () -> Unit,
        buildRetryMessage: (String, Int) -> String
    ): Int {
        if (exception is UserCancellationException || exception is CancellationException) {
            throw exception
        }
        checkCancellation(context, exception)

        val errorText = resolveRetryErrorText(context, exception)

        if (!enableRetry) {
            throw IOException(errorText, exception)
        }

        val newRetryCount = retryCount + 1
        if (newRetryCount > maxRetries) {
            AppLogger.e("AIService", "[sendMessage] $errorText and the retry limit ($maxRetries) is reached", exception)
            throw IOException(
                context.getString(R.string.openai_error_connection_timeout, maxRetries, errorText),
                exception
            )
        }

        // A terminal failure must retain its streamed text; only a replacement request discards it.
        onRetryAccepted()
        val retryDelayMs = LlmRetryPolicy.nextDelayMs(newRetryCount)
        AppLogger.w("AIService", "[sendMessage] $errorText, retrying attempt $newRetryCount in ${retryDelayMs}ms...", exception)
        if (!shouldSuppressKeyPoolRateLimitNotice(apiKeyProvider, exception, "AIService")) {
            onNonFatalError(buildRetryMessage(errorText, newRetryCount))
        }
        delay(retryDelayMs)

        return newRetryCount
    }

    protected fun wrapPackageToolCallsWithProxy(toolCalls: JSONArray): JSONArray {
        val wrappedToolCalls = JSONArray()
        var wrappedCount = 0

        for (i in 0 until toolCalls.length()) {
            val toolCall = toolCalls.optJSONObject(i) ?: continue
            val function = toolCall.optJSONObject("function")
            if (function == null) {
                wrappedToolCalls.put(toolCall)
                continue
            }

            val toolName = function.optString("name", "")
            if (!toolName.contains(":") || toolName == "package_proxy") {
                wrappedToolCalls.put(toolCall)
                continue
            }

            val rawArguments = function.optString("arguments", "{}")
            val originalArguments = JSONObject(if (rawArguments.isBlank()) "{}" else rawArguments)
            val proxyArguments = JSONObject().apply {
                put("tool_name", toolName)
                put("params", originalArguments)
            }

            val wrappedFunction = JSONObject(function.toString()).apply {
                put("name", "package_proxy")
                put("arguments", proxyArguments.toString())
            }

            val wrappedToolCall = JSONObject(toolCall.toString()).apply {
                put("function", wrappedFunction)
            }
            wrappedToolCalls.put(wrappedToolCall)
            wrappedCount++
        }

        if (wrappedCount > 0) {
            AppLogger.d("AIService", "Wrapped $wrappedCount namespaced tool calls into package_proxy")
        }
        return wrappedToolCalls
    }

    /**
     * Parse XML tool calls and convert them to the OpenAI Tool Call format
     * @return Pair of the text content and the tool_calls array
     */
    open fun parseXmlToolCalls(content: String): Pair<String, JSONArray?> {
        val matches = ChatMarkupRegex.toolCallPattern.findAll(content)

        if (!matches.any()) {
            return Pair(content, null)
        }

        val toolCalls = JSONArray()
        var textContent = content
        var callIndex = 0

        matches.forEach { match ->
            val toolName = match.groupValues[2]
            val toolBody = match.groupValues[3]

            // parse the parameters
            val params = JSONObject()

            ChatMarkupRegex.toolParamPattern.findAll(toolBody).forEach { paramMatch ->
                val paramName = paramMatch.groupValues[1]
                val paramValue = XmlEscaper.unescape(paramMatch.groupValues[2].trim())
                params.put(paramName, paramValue)
            }

            // build the tool_call object
            // derive a deterministic id from the tool name and its arguments
            val toolNamePart = sanitizeToolCallId(toolName)
            val hashPart = stableIdHashPart("${toolName}:${params}")
            val callId = sanitizeToolCallId("call_${toolNamePart}_${hashPart}_$callIndex")
            toolCalls.put(JSONObject().apply {
                put("id", callId)
                put("type", "function")
                put("function", JSONObject().apply {
                    put("name", toolName)
                    put("arguments", params.toString())
                })
            })

            callIndex++

            // strip the tool tags from the text
            textContent = textContent.replace(match.value, "")
        }

        return Pair(textContent.trim(), toolCalls)
    }

    /**
     * Parse XML tool_result blocks into OpenAI tool messages
     * @return List of (tool_name, result_content); the name pairs the result with the call that made it
     */
    fun parseXmlToolResults(content: String): Pair<String, List<Pair<String, String>>?> {
        // match tool_result tags with attributes, e.g. <tool_result name="..." status="...">...</tool_result>
        val matches = ChatMarkupRegex.toolResultAnyPattern.findAll(content)

        if (!matches.any()) {
            return Pair(content, null)
        }

        val results = mutableListOf<Pair<String, String>>()
        var textContent = content

        matches.forEach { match ->
            // take what is inside the <content> tag, when present
            val fullContent = match.groupValues[2].trim()
            val contentMatch = ChatMarkupRegex.contentTag.find(fullContent)
            val resultContent = if (contentMatch != null) {
                contentMatch.groupValues[1].trim()
            } else {
                fullContent
            }

            // keep the name attribute so results pair by name rather than by position
            val openingTag = match.value.substringBefore('>')
            val resultName =
                ChatMarkupRegex.nameAttr.find(openingTag)?.groupValues?.getOrNull(1).orEmpty()
            results.add(Pair(resultName, resultContent))

            // strip the tool_result tags, surrounding whitespace included
            textContent = textContent.replace(match.value, "").trim()
        }

        // trim makes sure no whitespace is left
        return Pair(textContent.trim(), results)
    }

    // create the request
    private suspend fun createRequest(
        requestBody: RequestBody,
        requestTraceId: String,
        stream: Boolean,
        attemptNumber: Int
    ): Request {
        val currentApiKey = apiKeyProvider.getApiKey().trim()
        val endpointUrl = EndpointCompleter.completeEndpoint(apiEndpoint, providerType)
        val traceContext =
            LlmRequestTraceContext(
                requestId = requestTraceId,
                provider = providerType.name,
                model = modelName,
                stream = stream,
                attempt = attemptNumber,
                endpointLabel = endpointUrl.substringBefore('?')
            )
        val builder = Request.Builder()
            .url(endpointUrl)
            .tag(LlmRequestTraceContext::class.java, traceContext)
            .addHeader("Content-Type", "application/json")

        applyAuthenticationHeaders(builder, currentApiKey)

        // add the custom headers
        customHeaders.forEach { (key, value) ->
            builder.addHeader(key, value)
        }

        val request = builder.post(requestBody).build()
        val bodyBytes = runCatching { requestBody.contentLength() }.getOrDefault(-1L)
        AppLogger.d(
            "AIService",
            "[req=$requestTraceId] Request trace summary: provider=${traceContext.provider}, model=${traceContext.model}, stream=$stream, attempt=$attemptNumber, bodyBytes=$bodyBytes, endpoint=${traceContext.endpointLabel}"
        )
        logLargeString("AIService", "Request headers: \n${HttpLogSanitizer.headersForLog(request.headers)}")
        return request
    }

    /**
     * State for streaming response handling
     */
    private data class StreamingState(
        var chunkCount: Int = 0,
        var lastLogTime: Long = System.currentTimeMillis(),
        var isInReasoningMode: Boolean = false,
        var hasEmittedThinkStart: Boolean = false,
        var hasEmittedRegularContent: Boolean = false,
        var reasoningObserved: Boolean = false,
        var isFirstResponse: Boolean = true,
        var streamCompletionConfirmed: Boolean = false,
        val accumulatedToolCalls: MutableMap<Int, JSONObject> = mutableMapOf(),
        val toolCallState: ToolCallState = ToolCallState(),
        var lastProcessedToolIndex: Int? = null,
        val imageBuffers: MutableMap<Int, ImageBufferState> = mutableMapOf(),
        val emittedResponsesReasoningTextKeys: MutableSet<String> = mutableSetOf(),
        val responsesWebSearchItems: MutableMap<Int, JSONObject> = linkedMapOf(),
        val emittedResponsesWebSearchKeys: MutableSet<String> = mutableSetOf(),
        val emittedResponsesOutputItemMetadataKeys: MutableSet<String> = mutableSetOf(),
        val responsesOutputTextBuffers: MutableMap<Int, StringBuilder> = linkedMapOf(),
        val responsesMessageItems: MutableMap<Int, JSONObject> = linkedMapOf(),
        val responsesLiveEmittedOutputIndexes: MutableSet<Int> = mutableSetOf()
    )

    /**
     * Handle a tool switch by closing the previous tool
     */
    private suspend fun handleToolSwitch(
        prevIndex: Int,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        if (state.toolCallState.closed[prevIndex] != true && 
            state.toolCallState.nameEmitted[prevIndex] == true) {
            closeToolCallIfOpen(prevIndex, state, emitter)
            AppLogger.d("AIService", "Tool switch detected, closing the previous tool index=$prevIndex")
        }
    }

    /**
     * Handle one incremental tool call chunk
     */
    private suspend fun processToolCallChunk(
        index: Int,
        deltaCall: JSONObject,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        // get or create the accumulator for this index
        val accumulated = state.accumulatedToolCalls.getOrPut(index) {
            createToolCallAccumulator(index)
        }

        // update id and type
        deltaCall.optString("id", "").let {
            if (it.isNotEmpty()) accumulated.put("id", it)
        }
        deltaCall.optString("type", "").let {
            if (it.isNotEmpty()) accumulated.put("type", it)
        }

        // handle the function field
        val deltaFunction = deltaCall.optJSONObject("function") ?: return
        val accFunction = accumulated.getJSONObject("function")
        
        // handle the tool name
        val name = deltaFunction.optString("name", "")
        if (name.isNotEmpty()) {
            accFunction.put("name", name)
            // emit the opening tag
            if (state.toolCallState.nameEmitted[index] != true) {
                val toolTagName = state.toolCallState.getTagName(index)
                val toolStartTag = if (state.toolCallState.emitted[index] != true) {
                    state.toolCallState.emitted[index] = true
                    "\n<$toolTagName name=\"$name\">"
                } else {
                    ""
                }
                if (toolStartTag.isNotEmpty()) {
                    emitter.emitTag(toolStartTag)
                }
                state.toolCallState.nameEmitted[index] = true

                // when the arguments arrive before the name, feed the accumulated arguments in one go here
                val canonicalArgs = accFunction.optString("arguments", "")
                if (canonicalArgs.isNotEmpty()) {
                    feedParserFromCanonical(index, canonicalArgs, state, emitter)
                }
            }
        }
        
        // handle the arguments
        val args = deltaFunction.optString("arguments", "")
        if (args.isNotEmpty()) {
            val currentArgs = accFunction.optString("arguments", "")
            val mergedArgs = mergeCanonicalArgs(currentArgs, args)
            val changed = mergedArgs != currentArgs
            if (changed) {
                accFunction.put("arguments", mergedArgs)
                if (state.toolCallState.nameEmitted[index] == true) {
                    feedParserFromCanonical(index, mergedArgs, state, emitter)
                }
            }
        }
    }

    /**
     * Merge tool arguments along a single path:
     * - by default `incoming` is appended as a delta;
     * - when `incoming` is a prefix-extended snapshot (it starts with the existing value), it replaces it outright.
     */
    private fun mergeCanonicalArgs(existing: String, incoming: String): String {
        if (incoming.isEmpty()) return existing
        if (existing.isEmpty()) return incoming

        // delta channel: append by default, but switch to the snapshot when a provider sends one.
        return if (incoming.startsWith(existing)) incoming else existing + incoming
    }

    /**
     * Using the canonical arguments and the fedLength cursor, feed the parser only the new part.
     */
    private suspend fun feedParserFromCanonical(
        index: Int,
        canonicalArgs: String,
        state: StreamingState,
        emitter: StreamEmitter
    ): Int {
        val previousFedLength = (state.toolCallState.fedLength[index] ?: 0).coerceAtLeast(0)
        val safeFedLength = previousFedLength.coerceAtMost(canonicalArgs.length)
        if (safeFedLength == canonicalArgs.length) {
            state.toolCallState.fedLength[index] = safeFedLength
            return 0
        }

        val deltaToFeed = canonicalArgs.substring(safeFedLength)
        val events = state.toolCallState.getParser(index).feed(deltaToFeed)
        emitter.handleJsonEvents(events)
        state.toolCallState.fedLength[index] = canonicalArgs.length
        return deltaToFeed.length
    }

    private fun getAccumulatedToolArguments(state: StreamingState, index: Int): String {
        return state.accumulatedToolCalls[index]
            ?.optJSONObject("function")
            ?.optString("arguments", "")
            ?: ""
    }

    /**
     * Handle incremental tool call data
     */
    private suspend fun processToolCallsDelta(
        toolCallsDeltas: JSONArray,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        // in thinking mode, close the think tag before a tool call
        if (state.isInReasoningMode) {
            state.isInReasoningMode = false
            emitter.emitTag("</think>")
            state.hasEmittedThinkStart = false
        }

        for (i in 0 until toolCallsDeltas.length()) {
            val deltaCall = toolCallsDeltas.getJSONObject(i)
            val index = deltaCall.optInt("index", -1)
            if (index < 0) continue

            // detect a tool switch
            if (state.lastProcessedToolIndex != null && state.lastProcessedToolIndex != index) {
                handleToolSwitch(state.lastProcessedToolIndex!!, state, emitter)
            }
            state.lastProcessedToolIndex = index

            // Chat Completions sends tool_calls.arguments as incremental fragments.
            processToolCallChunk(index, deltaCall, state, emitter)
        }
    }

    private suspend fun closeToolCallIfOpen(
        index: Int,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        if (state.toolCallState.closed[index] == true || state.toolCallState.nameEmitted[index] != true) {
            return
        }

        val accumulatedArgsBeforeFlush = getAccumulatedToolArguments(state, index)
        val toolTagName =
            requireNotNull(state.toolCallState.tagNames[index]) {
                "Missing tool XML tag name for streaming tool call index=$index"
            }

        val parser = state.toolCallState.getParser(index)
        val events = parser.flush()
        emitter.handleJsonEvents(events)

        if (parser.hasUnfinishedParam()) {
            val parsedAsJson = runCatching { JSONObject(accumulatedArgsBeforeFlush) }.isSuccess
            if (parsedAsJson) {
                AppLogger.w(
                    "AIService",
                    "The tool argument parser is still open but the accumulated arguments are valid JSON, closing the tag by force, index=$index"
                )
                emitter.emitTag("</param>")
                emitter.emitTag("\n</$toolTagName>")
                state.toolCallState.closed[index] = true
                return
            }

            AppLogger.w(
                "AIService",
                "Unfinished tool arguments found, skipping the automatic </tool>, index=$index, argsLen=${accumulatedArgsBeforeFlush.length}"
            )
            return
        }

        emitter.emitTag("\n</$toolTagName>")
        state.toolCallState.closed[index] = true
    }

    private fun hasOpenToolCalls(state: StreamingState): Boolean {
        return state.toolCallState.nameEmitted.any { (index, emitted) ->
            emitted && state.toolCallState.closed[index] != true
        }
    }

    private suspend fun closeAllOpenToolCalls(
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        if (!hasOpenToolCalls(state)) return

        val sortedIndices = state.accumulatedToolCalls.keys.sorted()
        for (index in sortedIndices) {
            closeToolCallIfOpen(index, state, emitter)
        }
    }

    protected open fun formatResponsesWebSearchDisplayXml(
        context: Context,
        item: JSONObject,
        response: JSONObject? = null
    ): String? = null

    protected open val bufferResponsesOutputTextUntilItemDone: Boolean = false

    protected open fun isResponsesCommentaryMessage(item: JSONObject): Boolean = false

    protected data class ResponsesWebSearchSource(
        val type: String,
        val title: String,
        val url: String,
        val metadata: Map<String, String> = emptyMap()
    )

    private val responsesWebSearchReservedSourceKeys = setOf("type", "title", "url", "uri")
    private val responsesSearchXmlAttributeName = Regex("[A-Za-z_:][A-Za-z0-9_.:-]*")

    protected fun collectResponsesWebSearchSources(
        response: JSONObject?
    ): List<ResponsesWebSearchSource> {
        val output = response?.optJSONArray("output") ?: return emptyList()
        val sources = mutableListOf<ResponsesWebSearchSource>()
        for (outputIndex in 0 until output.length()) {
            val outputItem = output.optJSONObject(outputIndex) ?: continue

            if (outputItem.optString("type", "") == "web_search_call") {
                sources += collectResponsesWebSearchSourceArray(
                    outputItem.optJSONObject("action")?.optJSONArray("sources")
                )
                continue
            }

            if (outputItem.optString("type", "") != "message") {
                continue
            }

            val content = outputItem.optJSONArray("content") ?: continue
            for (contentIndex in 0 until content.length()) {
                val contentPart = content.optJSONObject(contentIndex) ?: continue
                val annotations = contentPart.optJSONArray("annotations") ?: continue
                for (annotationIndex in 0 until annotations.length()) {
                    val annotation = annotations.optJSONObject(annotationIndex) ?: continue
                    responseWebSearchAnnotationSource(annotation)?.let { sources += it }
                }
            }
        }
        return sources
    }

    protected fun collectResponsesWebSearchSourceArray(
        sources: JSONArray?
    ): List<ResponsesWebSearchSource> {
        if (sources == null) {
            return emptyList()
        }
        val result = mutableListOf<ResponsesWebSearchSource>()
        for (index in 0 until sources.length()) {
            val source = sources.optJSONObject(index) ?: continue
            responseWebSearchSourceFromJson(source)?.let { result += it }
        }
        return result
    }

    protected fun collectResponsesWebSearchActionSources(
        action: JSONObject?,
        actionType: String
    ): List<ResponsesWebSearchSource> {
        if (action == null) {
            return emptyList()
        }
        val url = action.optString("url", "").trim()
        if (url.isEmpty()) {
            return emptyList()
        }

        val metadata = linkedMapOf<String, String>()
        listOf("site_name", "siteName", "source", "name", "pattern").forEach { key ->
            val value = action.optString(key, "").trim()
            if (value.isNotEmpty()) {
                metadata[key] = value
            }
        }

        return listOf(
            ResponsesWebSearchSource(
                type = actionType,
                title = action.optString("title", "").trim(),
                url = url,
                metadata = metadata
            )
        )
    }

    protected fun mergeResponsesWebSearchSources(
        primary: List<ResponsesWebSearchSource>,
        additional: List<ResponsesWebSearchSource>
    ): List<ResponsesWebSearchSource> {
        val merged = linkedMapOf<String, ResponsesWebSearchSource>()
        (primary + additional).forEach { source ->
            val existing = merged[source.url]
            if (existing == null) {
                merged[source.url] = source
            } else {
                merged[source.url] = existing.copy(
                    type = existing.type.ifEmpty { source.type },
                    title = existing.title.ifEmpty { source.title },
                    metadata = mergeResponsesWebSearchMetadata(existing, source)
                )
            }
        }
        return merged.values.toList()
    }

    protected fun appendResponsesWebSearchSourceAttributes(
        output: StringBuilder,
        source: ResponsesWebSearchSource
    ) {
        appendResponsesSearchXmlAttribute(output, "type", source.type)
        appendResponsesSearchXmlAttribute(output, "title", source.title)
        appendResponsesSearchXmlAttribute(output, "url", source.url)
        source.metadata.forEach { (name, value) ->
            appendResponsesSearchXmlAttribute(output, name, value)
        }
    }

    protected fun collectResponsesWebSearchQueries(
        action: JSONObject?,
        actionType: String
    ): List<String> {
        if (action == null || actionType != "search") {
            return emptyList()
        }

        val queries = linkedSetOf<String>()
        fun addQuery(value: String) {
            val query = value.trim()
            if (query.isNotEmpty() && !query.startsWith("ws_call_id=", ignoreCase = true)) {
                queries.add(query)
            }
        }

        addQuery(action.optString("query", ""))
        val queryArray = action.optJSONArray("queries")
        if (queryArray != null) {
            for (index in 0 until queryArray.length()) {
                addQuery(queryArray.optString(index, ""))
            }
        }

        return queries.toList()
    }

    private fun responseWebSearchAnnotationSource(annotation: JSONObject): ResponsesWebSearchSource? {
        val type = annotation.optString("type", "").trim()
        if (type != "url_citation") {
            return null
        }
        return responseWebSearchSourceFromJson(annotation)
    }

    private fun responseWebSearchSourceFromJson(source: JSONObject): ResponsesWebSearchSource? {
        val urlField = source.optString("url", "").trim()
        val uriField = source.optString("uri", "").trim()
        val url = if (urlField.isNotEmpty()) urlField else uriField
        if (url.isEmpty()) {
            return null
        }

        return ResponsesWebSearchSource(
            type = source.optString("type", "").trim(),
            title = source.optString("title", "").trim(),
            url = url,
            metadata = extractResponsesWebSearchMetadata(source)
        )
    }

    private fun extractResponsesWebSearchMetadata(source: JSONObject): Map<String, String> {
        val metadata = linkedMapOf<String, String>()
        val keys = source.keys()
        while (keys.hasNext()) {
            val rawKey = keys.next()
            val key = rawKey.trim()
            if (
                key.isEmpty() ||
                    responsesWebSearchReservedSourceKeys.contains(key.lowercase()) ||
                    !responsesSearchXmlAttributeName.matches(key)
            ) {
                continue
            }

            val value =
                when (val rawValue = source.opt(rawKey)) {
                    is String -> rawValue.trim()
                    is Number -> rawValue.toString()
                    is Boolean -> rawValue.toString()
                    else -> ""
                }
            if (value.isNotEmpty()) {
                metadata[key] = value
            }
        }
        return metadata
    }

    private fun mergeResponsesWebSearchMetadata(
        existing: ResponsesWebSearchSource,
        source: ResponsesWebSearchSource
    ): Map<String, String> {
        if (existing.metadata.isEmpty() && source.metadata.isEmpty()) {
            return emptyMap()
        }
        val metadata = linkedMapOf<String, String>()
        source.metadata.forEach { (key, value) ->
            if (value.isNotEmpty()) {
                metadata[key] = value
            }
        }
        existing.metadata.forEach { (key, value) ->
            if (value.isNotEmpty()) {
                metadata[key] = value
            }
        }
        return metadata
    }

    private fun appendResponsesSearchXmlAttribute(
        output: StringBuilder,
        name: String,
        value: String
    ) {
        if (value.isEmpty() || !responsesSearchXmlAttributeName.matches(name)) {
            return
        }
        output.append(" ")
        output.append(name)
        output.append("=\"")
        output.append(escapeResponsesSearchXmlAttribute(value))
        output.append("\"")
    }

    private fun escapeResponsesSearchXmlAttribute(text: String): String {
        return text
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
            .replace("'", "&apos;")
    }

    private fun responsesWebSearchDisplayKey(item: JSONObject, outputIndex: Int): String {
        val itemId = item.optString("id", "").trim()
        if (itemId.isNotEmpty()) {
            return itemId
        }
        if (outputIndex >= 0) {
            return "output_$outputIndex"
        }
        return "item_${item.toString().hashCode()}"
    }

    private suspend fun emitResponsesWebSearchDisplay(
        context: Context,
        item: JSONObject,
        outputIndex: Int,
        state: StreamingState,
        emitter: StreamEmitter,
        responseObj: JSONObject? = null
    ) {
        if (item.optString("type", "") != "web_search_call") {
            return
        }
        val displayXml = formatResponsesWebSearchDisplayXml(context, item, responseObj)?.trim()
        if (displayXml.isNullOrEmpty()) {
            return
        }
        val displayKey = responsesWebSearchDisplayKey(item, outputIndex)
        if (!state.emittedResponsesWebSearchKeys.add(displayKey)) {
            return
        }
        closeReasoningModeIfOpen(state, emitter)
        emitter.emitTag("\n")
        emitter.emitTag(displayXml)
        emitter.emitTag("\n\n")
    }

    private suspend fun emitResponsesOutputItemMetadata(
        item: JSONObject,
        outputIndex: Int,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        val metadataTag = OpenAIResponsesPayloadAdapter.createOutputItemMetadataTag(item) ?: return
        val metadataKey = responsesWebSearchDisplayKey(item, outputIndex)
        if (!state.emittedResponsesOutputItemMetadataKeys.add(metadataKey)) {
            return
        }
        closeReasoningModeIfOpen(state, emitter)
        emitter.emitMetadataTag(metadataTag)
    }

    private suspend fun emitResponsesOutputItemMetadataFromResponse(
        responseObj: JSONObject?,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        val searchItems = collectResponsesWebSearchItems(responseObj, state)
        searchItems.forEach { (outputIndex, item) ->
            emitResponsesOutputItemMetadata(item, outputIndex, state, emitter)
        }
    }

    private suspend fun emitResponsesWebSearchDisplayFromResponse(
        context: Context,
        responseObj: JSONObject?,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        val searchItems = collectResponsesWebSearchItems(responseObj, state)
        val displayItem =
            buildResponsesWebSearchDisplayItem(responseObj, searchItems)
                ?: if (collectResponsesWebSearchSources(responseObj).isNotEmpty()) {
                    JSONObject()
                        .put("type", "web_search_call")
                        .put("id", responsesWebSearchSyntheticDisplayKey(responseObj))
                } else {
                    null
                }

        if (displayItem != null) {
            emitResponsesWebSearchDisplay(context, displayItem, -1, state, emitter, responseObj)
        }
    }

    private fun buildResponsesWebSearchDisplayItem(
        responseObj: JSONObject?,
        searchItems: List<Pair<Int, JSONObject>>
    ): JSONObject? {
        if (searchItems.isEmpty()) {
            return null
        }
        if (searchItems.size == 1) {
            return searchItems.first().second
        }

        val action = JSONObject().put("type", "search")
        val queries = JSONArray()
        val sources = JSONArray()
        val querySet = linkedSetOf<String>()
        val statusSet = linkedSetOf<String>()
        val itemIds = mutableListOf<String>()

        searchItems.forEach { (_, item) ->
            val itemId = item.optString("id", "").trim()
            if (itemId.isNotEmpty()) {
                itemIds += itemId
            }
            val status = item.optString("status", "").trim()
            if (status.isNotEmpty()) {
                statusSet += status
            }

            val itemAction = item.optJSONObject("action")
            val itemActionType = itemAction?.optString("type", "")?.trim().orEmpty()
            collectResponsesWebSearchQueries(itemAction, itemActionType).forEach { query ->
                if (querySet.add(query)) {
                    queries.put(query)
                }
            }
            appendResponsesWebSearchActionSourceJson(sources, itemAction, itemActionType)
            appendResponsesWebSearchSourceJsonArray(sources, itemAction?.optJSONArray("sources"))
        }

        if (queries.length() > 0) {
            action.put("queries", queries)
        }
        if (sources.length() > 0) {
            action.put("sources", sources)
        }

        return JSONObject()
            .put("type", "web_search_call")
            .put("id", responsesWebSearchAggregateDisplayKey(responseObj, itemIds, searchItems.size))
            .put("status", statusSet.joinToString(","))
            .put("action", action)
    }

    private fun collectResponsesWebSearchItems(
        responseObj: JSONObject?,
        state: StreamingState
    ): List<Pair<Int, JSONObject>> {
        val items = mutableListOf<Pair<Int, JSONObject>>()
        val seenKeys = mutableSetOf<String>()

        fun addItem(outputIndex: Int, item: JSONObject) {
            if (item.optString("type", "") != "web_search_call") {
                return
            }
            val displayKey = responsesWebSearchDisplayKey(item, outputIndex)
            if (seenKeys.add(displayKey)) {
                items += outputIndex to item
            }
        }

        val output = responseObj?.optJSONArray("output")
        if (output != null) {
            for (index in 0 until output.length()) {
                val item = output.optJSONObject(index) ?: continue
                addItem(index, item)
            }
        }

        state.responsesWebSearchItems.forEach { (outputIndex, item) ->
            addItem(outputIndex, item)
        }

        return items
    }

    private fun appendResponsesWebSearchActionSourceJson(
        sources: JSONArray,
        action: JSONObject?,
        actionType: String
    ) {
        if (action == null) {
            return
        }
        val url = action.optString("url", "").trim()
        if (url.isEmpty()) {
            return
        }

        val source = JSONObject()
            .put("type", actionType)
            .put("url", url)
        listOf("title", "site_name", "siteName", "source", "name", "pattern").forEach { key ->
            val value = action.optString(key, "").trim()
            if (value.isNotEmpty()) {
                source.put(key, value)
            }
        }
        sources.put(source)
    }

    private fun appendResponsesWebSearchSourceJsonArray(
        output: JSONArray,
        sources: JSONArray?
    ) {
        if (sources == null) {
            return
        }
        for (index in 0 until sources.length()) {
            val source = sources.optJSONObject(index) ?: continue
            output.put(JSONObject(source.toString()))
        }
    }

    private fun responsesWebSearchSyntheticDisplayKey(responseObj: JSONObject?): String {
        val responseId = responseObj?.optString("id", "")?.trim().orEmpty()
        if (responseId.isNotEmpty()) {
            return "response_${responseId}_web_search_sources"
        }
        return "response_web_search_sources_${responseObj?.toString()?.hashCode() ?: 0}"
    }

    private fun responsesWebSearchAggregateDisplayKey(
        responseObj: JSONObject?,
        itemIds: List<String>,
        itemCount: Int
    ): String {
        val responseId = responseObj?.optString("id", "")?.trim().orEmpty()
        if (itemIds.isNotEmpty()) {
            return "web_search_${itemIds.joinToString("_")}"
        }
        if (responseId.isNotEmpty()) {
            return "response_${responseId}_web_search"
        }
        return "web_search_items_$itemCount"
    }

    private suspend fun processResponsesStreamingEvent(
        context: Context,
        jsonResponse: JSONObject,
        state: StreamingState,
        emitter: StreamEmitter,
        onTokensUpdated: suspend (input: Long, cachedInput: Long, output: Long) -> Unit,
        onUsageReported: (suspend (com.ai.assistance.vexia.data.stats.ProviderUsageSnapshot, attempt: Int) -> Unit)? = null,
        attemptNumber: Int = 1
    ) {
        val eventType = jsonResponse.optString("type", "")

        if (eventType.startsWith("response.image_generation_call.")) {
            val normalized = JSONObject(jsonResponse.toString())
            normalized.put(
                "type",
                eventType.removePrefix("response.").replace("image_generation_call.", "image_generation.")
            )
            if (tryHandleOpenAiImageResponse(normalized, emitter, state)) {
                return
            }
        }

        when (eventType) {
            "response.output_text.delta" -> {
                val delta = jsonResponse.optString("delta", "")
                if (delta.isNotEmpty()) {
                    val outputIndex = jsonResponse.optInt("output_index", -1)
                    if (bufferResponsesOutputTextUntilItemDone && outputIndex >= 0) {
                        // Keep a buffer for commentary metadata. Visible final text is emitted
                        // live once output_item.added has shown this item is not commentary.
                        state.responsesOutputTextBuffers.getOrPut(outputIndex) { StringBuilder() }
                            .append(delta)
                        emitLiveResponsesOutputText(outputIndex, delta, state, emitter)
                    } else {
                        processResponsesRegularContentDelta(delta, state, emitter)
                    }
                }
            }

            "response.reasoning_text.delta", "response.reasoning_summary_text.delta" -> {
                state.reasoningObserved = true
                val delta = jsonResponse.optString("delta", "")
                if (delta.isNotEmpty()) {
                    responsesReasoningTextKey(jsonResponse)?.let { key ->
                        state.emittedResponsesReasoningTextKeys.add(key)
                    }
                    processContentDelta(delta, "", state, emitter)
                }
            }

            "response.reasoning_text.done", "response.reasoning_summary_text.done" -> {
                state.reasoningObserved = true
                val text = jsonResponse.optString("text", "")
                val key = responsesReasoningTextKey(jsonResponse)
                if (text.isNotEmpty() &&
                    (key == null || state.emittedResponsesReasoningTextKeys.add(key))
                ) {
                    processContentDelta(text, "", state, emitter)
                }
            }

            "response.reasoning_summary_part.done" -> {
                state.reasoningObserved = true
            }

            "response.output_item.added", "response.output_item.done" -> {
                val outputIndex = jsonResponse.optInt("output_index", -1)
                val item = jsonResponse.optJSONObject("item")
                if (item == null) {
                    return
                }

                if (item.optString("type", "") == "web_search_call") {
                    if (outputIndex >= 0) {
                        state.responsesWebSearchItems[outputIndex] = JSONObject(item.toString())
                    }
                    if (eventType == "response.output_item.done") {
                        emitResponsesOutputItemMetadata(item, outputIndex, state, emitter)
                    }
                    return
                }

                if (item.optString("type", "") == "message") {
                    if (eventType == "response.output_item.added") {
                        // Responses output items come in the order reasoning -> web search -> message.
                        // the message boundary only moves finished search sources ahead of the body.
                        emitResponsesWebSearchDisplayFromResponse(context, null, state, emitter)
                        if (bufferResponsesOutputTextUntilItemDone && outputIndex >= 0) {
                            state.responsesMessageItems[outputIndex] = JSONObject(item.toString())
                            val pendingText =
                                state.responsesOutputTextBuffers[outputIndex]?.toString().orEmpty()
                            if (pendingText.isNotEmpty() &&
                                outputIndex !in state.responsesLiveEmittedOutputIndexes
                            ) {
                                emitLiveResponsesOutputText(
                                    outputIndex,
                                    pendingText,
                                    state,
                                    emitter
                                )
                            }
                        }
                    } else if (eventType == "response.output_item.done") {
                        val bufferedText =
                            if (outputIndex >= 0) {
                                state.responsesOutputTextBuffers[outputIndex]?.toString().orEmpty()
                            } else {
                                ""
                            }
                        if (bufferResponsesOutputTextUntilItemDone) {
                            if (outputIndex in state.responsesLiveEmittedOutputIndexes) {
                                state.responsesOutputTextBuffers.remove(outputIndex)
                            } else {
                                emitBufferedResponsesMessageItemContent(
                                    item,
                                    outputIndex,
                                    state,
                                    emitter
                                )
                            }
                        }
                        // Some Responses providers attach opaque continuation state to a completed
                        // message item. The provider-specific hook owns both the encoding and replay.
                        createResponsesMessageMetadataTag(item, bufferedText)?.let { metadataTag ->
                            emitter.emitMetadataTag(metadataTag)
                        }
                    }
                    return
                }

                if (outputIndex < 0) {
                    return
                }

                if (item.optString("type", "") == "reasoning") {
                    state.reasoningObserved = true
                    if (eventType == "response.output_item.done") {
                        // the reasoning item boundary ends the thinking; body deltas already stream as they arrive.
                        emitResponsesReasoningItemContent(
                            item,
                            outputIndex,
                            state,
                            emitter
                        )
                        closeReasoningModeIfOpen(state, emitter)
                        createResponsesReasoningMetadataTag(item)?.let { metadataTag ->
                            emitter.emitMetadataTag(metadataTag)
                        }
                    }
                    return
                }

                if (!enableToolCall || item.optString("type", "") != "function_call") {
                    return
                }

                closeReasoningModeIfOpen(state, emitter)

                val functionObj = JSONObject().apply {
                    val name = item.optString("name", "")
                    if (name.isNotEmpty()) {
                        put("name", name)
                    }
                }

                val deltaCall = JSONObject().apply {
                    put("index", outputIndex)
                    val callId = item.optString("call_id", item.optString("id", ""))
                    if (callId.isNotEmpty()) {
                        put("id", callId)
                    }
                    put("type", "function")
                    put("function", functionObj)
                }

                // output_item events only refresh the tool metadata (name and id).
                // arguments accumulate only through response.function_call_arguments.delta, so snapshots and deltas never mix and break the JSON.
                processToolCallChunk(outputIndex, deltaCall, state, emitter)
                state.lastProcessedToolIndex = outputIndex
                // some providers send output_item.done before function_call_arguments.delta.
                // so the tool call is not closed at output_item.done; it is closed by
                // response.function_call_arguments.done and response.completed instead.
            }

            "response.function_call_arguments.delta" -> {
                if (!enableToolCall) return
                val outputIndex = jsonResponse.optInt("output_index", -1)
                if (outputIndex < 0) return

                closeReasoningModeIfOpen(state, emitter)

                val deltaCall = JSONObject().apply {
                    put("index", outputIndex)
                    put("type", "function")
                    put(
                        "function",
                        JSONObject().apply {
                            val name = jsonResponse.optString("name", "")
                            if (name.isNotEmpty()) {
                                put("name", name)
                            }
                            val delta = jsonResponse.optString("delta", "")
                            if (delta.isNotEmpty()) {
                                put("arguments", delta)
                            }
                        }
                    )
                }

                processToolCallChunk(outputIndex, deltaCall, state, emitter)
                state.lastProcessedToolIndex = outputIndex
            }

            "response.function_call_arguments.done" -> {
                if (!enableToolCall) return
                val outputIndex = jsonResponse.optInt("output_index", -1)
                if (outputIndex >= 0) {
                    closeToolCallIfOpen(outputIndex, state, emitter)
                    state.lastProcessedToolIndex = outputIndex
                }
            }

            "response.completed", "response.incomplete" -> {
                val responseObj = jsonResponse.optJSONObject("response")
                val usage = responseObj?.optJSONObject("usage")
                val reasoningTokens =
                    usage
                        ?.optJSONObject("output_tokens_details")
                        ?.optLong("reasoning_tokens", 0L)
                        ?: 0L
                if (reasoningTokens > 0) {
                    state.reasoningObserved = true
                }

                closeReasoningModeIfOpen(state, emitter)

                emitResponsesOutputItemMetadataFromResponse(responseObj, state, emitter)
                emitResponsesWebSearchDisplayFromResponse(context, responseObj, state, emitter)
                closeAllOpenToolCalls(state, emitter)
                applyUsageToCounters(usage, onTokensUpdated, onUsageReported, attemptNumber)
                state.streamCompletionConfirmed = true
            }

            "response.failed", "response.error" -> {
                val error = jsonResponse.optJSONObject("error")
                val responseObj = jsonResponse.optJSONObject("response")
                val errorMessage =
                    error?.optString("message", "")
                        ?.takeIf { it.isNotBlank() }
                        ?: responseObj?.optJSONObject("error")
                            ?.optString("message", "")
                            ?.takeIf { it.isNotBlank() }
                        ?: responseObj?.optString("status", "")
                            ?.takeIf { it.isNotBlank() }
                            ?.let { "Responses stream failed with status: $it" }
                        ?: "Responses stream returned $eventType"

                AppLogger.w("AIService", "Responses streaming event error: $errorMessage")
                throw IOException(context.getString(R.string.openai_error_response_failed, errorMessage))
            }
        }
    }

    /**
     * Handle the finish reason
     */
    private suspend fun handleFinishReason(
        finishReason: String,
        state: StreamingState,
        emitter: StreamEmitter,
        onTokensUpdated: suspend (input: Long, cachedInput: Long, output: Long) -> Unit
    ) {
        val normalizedFinishReason = finishReason.trim()
        if (normalizedFinishReason.isEmpty() ||
            normalizedFinishReason.equals("null", ignoreCase = true) ||
            normalizedFinishReason.equals("none", ignoreCase = true)
        ) {
            return
        }
        state.streamCompletionConfirmed = true

        if (hasOpenToolCalls(state)) {
            closeAllOpenToolCalls(state, emitter)
            AppLogger.d("AIService", "Tool Call stream wrapping up, finish_reason=$normalizedFinishReason")

            onTokensUpdated(
                tokenCacheManager.totalInputTokenCount,
                tokenCacheManager.cachedInputTokenCount,
                tokenCacheManager.outputTokenCount
            )

            // clear the accumulators
            state.accumulatedToolCalls.clear()
            state.lastProcessedToolIndex = null
        }
    }

    /**
     * Handle content deltas, both reasoning and regular
     */
    private suspend fun processContentDelta(
        reasoningContent: String,
        regularContent: String,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        val hasReasoning = reasoningContent.isNotNullOrEmpty()
        val hasRegular = regularContent.isNotNullOrEmpty()

        // handle reasoning content
        if (hasReasoning && !state.hasEmittedRegularContent) {
            if (!state.isInReasoningMode) {
                state.isInReasoningMode = true
                if (!state.hasEmittedThinkStart) {
                    emitter.emitTag("<think>")
                    state.hasEmittedThinkStart = true
                }
            }
            emitter.emitContent(reasoningContent)
        }
        // handle regular content
        if (hasRegular) {
            // leaving thinking mode for regular content closes the think tag
            if (state.isInReasoningMode) {
                state.isInReasoningMode = false
                emitter.emitTag("</think>")
                state.hasEmittedThinkStart = false
            }

            // hard cut: once the body starts streaming, later reasoning is dropped
            state.hasEmittedRegularContent = true

            // the first real content chunk ends the first-response flag
            if (state.isFirstResponse) {
                state.isFirstResponse = false
                AppLogger.d("AIService", "[sendMessage] first real content chunk received")
            }

            emitter.emitContent(regularContent)
        }
    }

    private suspend fun closeReasoningModeIfOpen(
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        if (!state.isInReasoningMode) {
            return
        }
        state.isInReasoningMode = false
        emitter.emitTag("</think>")
        state.hasEmittedThinkStart = false
    }

    private fun responsesReasoningTextKey(event: JSONObject): String? {
        val itemId = event.optString("item_id", "").trim()
        val outputIndex = event.optInt("output_index", -1)
        val contentIndex = event.optInt("content_index", -1)
        if (itemId.isNotEmpty()) {
            return "${itemId}_${contentIndex}"
        }
        if (outputIndex >= 0) {
            return "output_${outputIndex}_${contentIndex}"
        }
        return null
    }

    private suspend fun emitResponsesReasoningItemContent(
        item: JSONObject,
        outputIndex: Int,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        val content = item.optJSONArray("content") ?: return
        val itemId = item.optString("id", "").trim()
        for (contentIndex in 0 until content.length()) {
            val part = content.optJSONObject(contentIndex) ?: continue
            if (part.optString("type", "") != "reasoning_text") {
                continue
            }
            val text = part.optString("text", "")
            if (text.isEmpty()) {
                continue
            }
            val key =
                if (itemId.isNotEmpty()) {
                    "${itemId}_${contentIndex}"
                } else if (outputIndex >= 0) {
                    "output_${outputIndex}_${contentIndex}"
                } else {
                    null
                }
            if (key == null || state.emittedResponsesReasoningTextKeys.add(key)) {
                processContentDelta(text, "", state, emitter)
            }
        }
    }

    private suspend fun processResponsesRegularContentDelta(
        regularContent: String,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        if (regularContent.isEmpty()) {
            return
        }
        // output_text.delta is the body channel for Responses; hand it up as it arrives,
        // never waiting for output_item.done or response.completed, which would delay the body.
        processContentDelta("", regularContent, state, emitter)
    }

    private suspend fun emitLiveResponsesOutputText(
        outputIndex: Int,
        text: String,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        if (text.isEmpty() || outputIndex < 0) {
            return
        }
        val item = state.responsesMessageItems[outputIndex] ?: return
        if (isResponsesCommentaryMessage(item)) {
            return
        }
        processResponsesRegularContentDelta(text, state, emitter)
        state.responsesLiveEmittedOutputIndexes.add(outputIndex)
    }

    private suspend fun emitBufferedResponsesMessageItemContent(
        item: JSONObject,
        outputIndex: Int,
        state: StreamingState,
        emitter: StreamEmitter
    ) {
        val bufferedText =
            if (outputIndex >= 0) {
                state.responsesOutputTextBuffers.remove(outputIndex)?.toString().orEmpty()
            } else {
                ""
            }
        if (bufferedText.isEmpty()) {
            return
        }

        if (isResponsesCommentaryMessage(item)) {
            // DeepSeek commentary is persisted as hidden metadata on output_item.done.
            // Emitting it as think would show a second thinking block next to the reasoning item.
            state.reasoningObserved = true
        } else {
            processResponsesRegularContentDelta(bufferedText, state, emitter)
        }
    }

    /**
     * Handle a single response chunk
     */
    private suspend fun processResponseChunk(
        jsonResponse: JSONObject,
        state: StreamingState,
        emitter: StreamEmitter,
        onTokensUpdated: suspend (input: Long, cachedInput: Long, output: Long) -> Unit,
        onUsageReported: (suspend (com.ai.assistance.vexia.data.stats.ProviderUsageSnapshot, attempt: Int) -> Unit)? = null,
        attemptNumber: Int = 1
    ) {
        val usage = jsonResponse.optJSONObject("usage")
        val choices = jsonResponse.optJSONArray("choices")
        if (choices == null || choices.length() == 0) {
            applyUsageToCounters(usage, onTokensUpdated, onUsageReported, attemptNumber)
            return
        }

        val choice = choices.getJSONObject(0)

        // handle the delta shape (streaming)
        val delta = choice.optJSONObject("delta")
        if (delta != null) {
            val finishReason =
                if (choice.has("finish_reason") && !choice.isNull("finish_reason")) {
                    choice.optString("finish_reason", "").trim()
                } else {
                    ""
                }

            // handle the tool call
            val toolCallsDeltas = delta.optJSONArray("tool_calls")
            if (toolCallsDeltas != null && toolCallsDeltas.length() > 0 && enableToolCall) {
                processToolCallsDelta(toolCallsDeltas, state, emitter)
            }

            // handle the finish reason
            if (finishReason.isNotEmpty()) {
                handleFinishReason(finishReason, state, emitter, onTokensUpdated)
            }

            // handle the content
            val reasoningContent = delta.optString("reasoning_content", "").ifBlank {
                delta.optString("reasoning", "")
            }
            val regularContent = delta.optString("content", "")
            processContentDelta(reasoningContent, regularContent, state, emitter)
        }
        // handle the message shape (non-streaming)
        else {
            val message = choice.optJSONObject("message")
            if (message != null) {
                val reasoningContent = message.optString("reasoning_content", "").ifBlank {
                    message.optString("reasoning", "")
                }
                val regularContent = message.optString("content", "")

                // handle the reasoning content first, when present
                if (reasoningContent.isNotNullOrEmpty() && !state.hasEmittedRegularContent) {
                    emitter.emitThinkContent(reasoningContent)
                }
                // then the regular content
                if (regularContent.isNotNullOrEmpty()) {
                    state.hasEmittedRegularContent = true
                    emitter.emitContent(regularContent)
                }
            }
        }

        applyUsageToCounters(usage, onTokensUpdated, onUsageReported, attemptNumber)
    }

    /**
     * Handle an OpenAI streaming response
     */
    private suspend fun processStreamingResponse(
        reader: java.io.BufferedReader,
        emitter: StreamEmitter,
        onTokensUpdated: suspend (input: Long, cachedInput: Long, output: Long) -> Unit,
        context: Context,
        onUsageReported: (suspend (com.ai.assistance.vexia.data.stats.ProviderUsageSnapshot, attempt: Int) -> Unit)? = null,
        attemptNumber: Int = 1
    ) {
        val state = StreamingState()

        try {
            // read the stream in a while loop
            while (true) {
                val line = reader.readLine() ?: break

                if (!line.startsWith("data:")) {
                    continue
                }
                
                val data = line.substring(5).trim()
                if (data == "[DONE]") {
                    flushImageBuffers(state, emitter)
                    closeAllOpenToolCalls(state, emitter)
                    if (state.isInReasoningMode) {
                        state.isInReasoningMode = false
                        emitter.emitTag("</think>")
                        state.hasEmittedThinkStart = false
                    }
                    state.streamCompletionConfirmed = true
                    AppLogger.d("AIService", "[sendMessage] end-of-stream marker [DONE] received")
                    break
                }

                state.chunkCount++
                // log every 10 chunks or 500ms
                val currentTime = System.currentTimeMillis()
                if (state.chunkCount % 10 == 0 || currentTime - state.lastLogTime > 500) {
                    state.lastLogTime = currentTime
                }

                try {
                    val jsonResponse = JSONObject(data)
                    throwIfOpenAiErrorPayload(context, jsonResponse)

                    if (useResponsesApi) {
                        processResponsesStreamingEvent(context, jsonResponse, state, emitter, onTokensUpdated, onUsageReported, attemptNumber)
                        continue
                    }

                    if (!jsonResponse.has("choices")) {
                        val handled = tryHandleOpenAiImageResponse(jsonResponse, emitter, state)
                        if (handled) {
                            continue
                        }
                    }
                    processResponseChunk(jsonResponse, state, emitter, onTokensUpdated, onUsageReported, attemptNumber)
                } catch (e: CancellationException) {
                    throw e
                } catch (e: IOException) {
                    throw e
                } catch (e: Exception) {
                    AppLogger.w("AIService", "[sendMessage] JSON parse error: ${e.message}")
                    logLargeString("AIService", data, "[Send message] Original data when JSON parsing failed: ")
                }
            }
            
            if (!state.streamCompletionConfirmed) {
                throw IOException(context.getString(R.string.openai_error_network_interrupted))
            }

            closeAllOpenToolCalls(state, emitter)

            AppLogger.d(
                "AIService",
                "[sendMessage] stream finished, chunks: ${state.chunkCount}, output tokens: ${tokenCacheManager.outputTokenCount}"
            )
        } catch (e: kotlinx.coroutines.CancellationException) {
            // the coroutine was cancelled by the outer scope, exit quietly
            AppLogger.d("AIService", "[sendMessage] coroutine cancelled")
            throw e
        } catch (e: IOException) {
            // IO errors here can be a cancellation via response.close() or a dropped connection
            if (isManuallyCancelled) {
                AppLogger.d("AIService", "[sendMessage] streaming cancelled by the user")
                throw UserCancellationException(context.getString(R.string.openai_error_request_cancelled), e)
            } else {
                // connection dropped, get ready to retry
                AppLogger.e("AIService", "[sendMessage] IO error while reading the stream, preparing a retry", e)
                throw e
            }
        } finally {
            runCatching { flushImageBuffers(state, emitter) }
            // make sure the reader gets closed
            try {
                reader.close()
            } catch (ignored: Exception) {
            }
        }
    }

    override suspend fun sendMessage(
        context: Context,
        chatHistory: List<PromptTurn>,
        modelParameters: List<ModelParameter<*>>,
        enableThinking: Boolean,
        stream: Boolean,
        availableTools: List<ToolPrompt>?,
        preserveThinkInHistory: Boolean,
        onTokensUpdated: suspend (input: Long, cachedInput: Long, output: Long) -> Unit,
        onUsageReported: (suspend (com.ai.assistance.vexia.data.stats.ProviderUsageSnapshot, attempt: Int) -> Unit)?,
        onNonFatalError: suspend (error: String) -> Unit,
        enableRetry: Boolean,
        recordTokenUsage: Boolean,
        onUsageFinalized: (suspend (attempt: Int?) -> Unit)?,
    ): Stream<String> {
        val eventChannel = MutableSharedStream<TextStreamEvent>(replay = Int.MAX_VALUE)
        val responseStream = stream {
            isManuallyCancelled = false
            // reset the output counter; input tokens are tracked by TokenCacheManager
            tokenCacheManager.addOutputTokens(-tokenCacheManager.outputTokenCount)
            onTokensUpdated(
                tokenCacheManager.totalInputTokenCount,
                tokenCacheManager.cachedInputTokenCount,
                tokenCacheManager.outputTokenCount
            )

            AppLogger.d(
                "AIService",
                "[sendMessage] handling the request, history size: ${chatHistory.size}, last message length: ${chatHistory.lastOrNull()?.content?.length ?: 0}"
            )

            val maxRetries = LlmRetryPolicy.MAX_RETRY_ATTEMPTS
            var retryCount = 0
            var lastException: Exception? = null

            // holds what this attempt has received; a retry rolls it all back to the request start
            val receivedContent = StringBuilder()
            val emitter = StreamEmitter(receivedContent, ::emit, eventChannel, onTokensUpdated)
            val requestSavepointId = "attempt_${UUID.randomUUID().toString().replace("-", "")}"
            emitter.emitSavepoint(requestSavepointId)

            while (retryCount <= maxRetries) {
                // check for cancellation at the top of each loop
                checkCancellation(context)

                try {
                    if (retryCount > 0) {
                        AppLogger.d(
                            "AIService",
                            "[retry] re-requesting after an atomic rollback; content withdrawn this round: ${receivedContent.length}"
                        )
                    }

                    val currentHistory = chatHistory

                AppLogger.d(
                    "AIService",
                    "[sendMessage] building the request body, model parameters: ${modelParameters.size}, enabled: ${modelParameters.count { it.isEnabled }}"
                )
                // hand the raw history to createRequestBody and let each provider decide what to do with it (Deepseek, for one, keeps <think> tags)
                val requestBody = createRequestBody(
                    context,
                    currentHistory,
                    modelParameters,
                    enableThinking,
                    stream,
                    availableTools,
                    preserveThinkInHistory
                )
                onTokensUpdated(
                    tokenCacheManager.totalInputTokenCount,
                    tokenCacheManager.cachedInputTokenCount,
                    tokenCacheManager.outputTokenCount
                )
                val attemptNumber = retryCount + 1
                val requestTraceId = "llm_${attemptNumber}_${UUID.randomUUID().toString().substring(0, 8)}"
                val request = createRequest(requestBody, requestTraceId, stream, attemptNumber)
                AppLogger.d(
                    "AIService",
                    "[req=$requestTraceId] [sendMessage] request body ready, model: $modelName, endpoint: $apiEndpoint"
                )

                AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] connecting to the AI service...")

                // create the Call and keep it in activeCall so it can be cancelled
                val call = client.newCall(request)
                activeCall = call

                AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] opening the connection to the server...")

                // make sure the network call and body read happen on the IO dispatcher
                AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] switched to the IO dispatcher for the request")
                withContext(Dispatchers.IO) {
                    val executeStartNs = System.nanoTime()
                    AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] inside call.execute(), waiting for the response headers")
                    val response = call.execute()
                    val executeElapsedMs = (System.nanoTime() - executeStartNs) / 1_000_000
                    AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] call.execute() returned in ${executeElapsedMs}ms")

                    // keep the response so a cancellation can force it closed
                    activeResponse = response

                    try {
                        if (!response.isSuccessful) {
                            val errorBody =
                                response.body?.string()
                                    ?: context.getString(R.string.openai_error_no_error_details)
                            AppLogger.e(
                                "AIService",
                                "[sendMessage] API request failed, status: ${response.code}, error: $errorBody"
                            )
                            // keep the status code with the error, then fall into the shared retry loop.
                            if (response.code in 400..499) {
                                throw HttpStatusException(
                                    context.getString(R.string.openai_error_api_request_failed_with_status, response.code, errorBody),
                                    statusCode = response.code
                                )
                            }
                            throw IOException(context.getString(R.string.openai_error_api_request_failed_with_status, response.code, errorBody))
                        }

                        AppLogger.d(
                            "AIService",
                            "[req=$requestTraceId] [sendMessage] connected (status ${response.code}), handling the response..."
                        )
                        val responseBody = response.body ?: throw IOException(context.getString(R.string.openai_error_response_empty))

                        // handle the response according to the stream flag
                        if (stream) {
                            AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] reading the streaming response")
                            val reader = responseBody.charStream().buffered()
                            processStreamingResponse(
                                reader,
                                emitter,
                                onTokensUpdated,
                                context,
                                onUsageReported,
                                attemptNumber
                            )
                        } else {
                            AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] reading the non-streaming response")
                            val responseText = responseBody.string()
                            AppLogger.d("AIService", "[req=$requestTraceId] full response received, length: ${responseText.length}")

                            var hasEmittedRegularContent = false

                            try {
                                val jsonResponse = JSONObject(responseText)
                                throwIfOpenAiErrorPayload(context, jsonResponse)
                                val handledImages = tryHandleOpenAiImageResponse(jsonResponse, emitter, null)

                                if (useResponsesApi) {
                                    val parsed = parseResponsesNonStreamingResponse(jsonResponse)
                                    val responseDisplayState = StreamingState()

                                    parsed.reasoningChunks.forEach { reasoningChunk ->
                                        if (reasoningChunk.isNotEmpty()) {
                                            emitter.emitThinkContent(reasoningChunk)
                                        }
                                    }
                                    parsed.reasoningMetadataTags.forEach { metadataTag ->
                                        emitter.emitMetadataTag(metadataTag)
                                    }
                                    parsed.outputItemMetadataTags.forEach { metadataTag ->
                                        emitter.emitMetadataTag(metadataTag)
                                    }
                                    emitResponsesWebSearchDisplayFromResponse(
                                        context,
                                        jsonResponse,
                                        responseDisplayState,
                                        emitter
                                    )

                                    if (!handledImages) {
                                        parsed.textChunks.forEach { textChunk ->
                                            if (textChunk.isNotEmpty()) {
                                                hasEmittedRegularContent = true
                                                emitter.emitContent(textChunk)
                                            }
                                        }
                                    }

                                    if (parsed.toolCalls.length() > 0 && enableToolCall) {
                                        val xmlToolCalls = convertToolCallsToXml(parsed.toolCalls)
                                        if (xmlToolCalls.isNotEmpty()) {
                                            emitter.emitContent(xmlToolCalls)
                                            AppLogger.d(
                                                "AIService",
                                                "Tool Call to XML (Responses, non-streaming): $xmlToolCalls"
                                            )
                                        }
                                    }
                                } else if (!handledImages) {
                                    val choices = jsonResponse.getJSONArray("choices")

                                    if (choices.length() > 0) {
                                        val choice = choices.getJSONObject(0)
                                        val messageObj = choice.optJSONObject("message")

                                        if (messageObj != null) {
                                            // check for tool_calls (Tool Call API)
                                            val toolCalls = messageObj.optJSONArray("tool_calls")
                                            if (toolCalls != null && toolCalls.length() > 0 && enableToolCall) {
                                                val xmlToolCalls = convertToolCallsToXml(toolCalls)
                                                if (xmlToolCalls.isNotEmpty()) {
                                                    emitter.emitContent(xmlToolCalls)
                                                    AppLogger.d(
                                                        "AIService",
                                                        "Tool Call to XML (non-streaming): $xmlToolCalls"
                                                    )
                                                }
                                            }

                                            val reasoningContent =
                                                messageObj.optString("reasoning_content", "")
                                            val regularContent = messageObj.optString("content", "")

                                            // handle the reasoning content, when present
                                            if (reasoningContent.isNotNullOrEmpty() && !hasEmittedRegularContent) {
                                                emitter.emitThinkContent(reasoningContent)
                                            }

                                            // handle regular content
                                            if (regularContent.isNotNullOrEmpty()) {
                                                hasEmittedRegularContent = true
                                                emitter.emitContent(regularContent)
                                            }
                                        }
                                    }
                                }

                                applyUsageToCounters(jsonResponse.optJSONObject("usage"), onTokensUpdated, onUsageReported, attemptNumber)

                                AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] non-streaming response handled")
                            } catch (e: CancellationException) {
                                throw e
                            } catch (e: IOException) {
                                throw e
                            } catch (e: Exception) {
                                AppLogger.e("AIService", "[sendMessage] failed to parse the non-streaming response", e)
                                throw IOException(context.getString(R.string.openai_error_parse_response_failed, e.message ?: ""), e)
                            }
                        }
                    } finally {
                        response.close()
                        AppLogger.d("AIService", "[req=$requestTraceId] [sendMessage] closing the response connection")
                    }
                }

                // clear the active references
                activeCall = null
                activeResponse = null
                AppLogger.d("AIService", "[sendMessage] response handled, active references cleared")
                logFinalOutput("AIService", receivedContent, "Final output summary: ")

                // done, return the result
                checkCancellation(context)
                onUsageFinalized?.invoke(attemptNumber)
                AppLogger.d(
                    "AIService",
                    "[sendMessage] request finished, input tokens: ${tokenCacheManager.totalInputTokenCount}(cached:${tokenCacheManager.cachedInputTokenCount}), output tokens: ${tokenCacheManager.outputTokenCount}"
                )
                return@stream
            } catch (e: Exception) {
                lastException = e
                retryCount = handleRetryableError(
                    context = context,
                    exception = e,
                    retryCount = retryCount,
                    maxRetries = maxRetries,
                    enableRetry = enableRetry,
                    onNonFatalError = onNonFatalError,
                    onRetryAccepted = { emitter.emitRollback(requestSavepointId) },
                    buildRetryMessage = { errorText, retryNumber ->
                        "【${context.getString(R.string.openai_retry_with_count, errorText, retryNumber)}】"
                    },
                )
            }
            }

            // every retry failed
            lastException?.let { ex ->
                AppLogger.e(
                    "AIService",
                    "[sendMessage] retries exhausted, check the network connection; max attempts: $maxRetries",
                    ex
                )
            } ?: AppLogger.e(
                "AIService",
                "[sendMessage] retries exhausted, check the network connection; max attempts: $maxRetries"
            )
            throw IOException(
                context.getString(
                    R.string.openai_error_connection_timeout,
                    maxRetries,
                    lastException?.message ?: context.getString(R.string.openai_error_network_interrupted)
                ),
                lastException
            )
        }
        return responseStream.withEventChannel(eventChannel)
    }
}
