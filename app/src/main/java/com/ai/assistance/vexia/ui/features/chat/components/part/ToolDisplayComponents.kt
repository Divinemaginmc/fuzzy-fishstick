package com.ai.assistance.vexia.ui.features.chat.components.part

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.FileOpen
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material.icons.filled.Web
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import com.ai.assistance.vexia.ui.common.components.ToolRunState
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ai.assistance.vexia.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** Compact tool-call row: icon, tool name, one-line parameter preview. */
@Composable
fun CompactToolDisplay(
        toolName: String,
        params: String = "",
        textColor: Color,
        modifier: Modifier = Modifier,
        // The run state drives the leading dot: cyan while the call is still streaming.
        runState: ToolRunState? = null,
        enableDialog: Boolean = true
) {
    val context = LocalContext.current
    val (displayToolName, displayParams) = remember(toolName, params) {
        normalizeToolDisplayForStrictProxy(toolName, params)
    }
    // detail dialog visibility
    var showDetailDialog by remember { mutableStateOf(false) }
    val hasParams = displayParams.isNotBlank()
    val semanticDescription = remember(displayToolName, displayParams.length) {
        buildToolSemanticDescription(
            context = context,
            toolName = displayToolName,
            params = displayParams,
            useByteSummary = false
        )
    }

    // Detail dialog, only when dialogs are enabled
    if (showDetailDialog && hasParams && enableDialog) {
        ContentDetailDialog(
            title = "$displayToolName ${context.getString(R.string.tool_call_parameters)}",
            content = displayParams,
            icon = getToolIcon(displayToolName),
            onDismiss = { showDetailDialog = false }
        )
    }

    val summary = remember(displayParams) { buildParamsHeadPreview(displayParams) }

    CanvasToolSummaryRow(
        toolName = displayToolName,
        summary = summary,
        semanticDescription = semanticDescription,
        leadingIcon = getToolIcon(displayToolName),
        titleColor = MaterialTheme.colorScheme.primary,
        summaryColor = textColor.copy(alpha = 0.7f),
        modifier = modifier,
        runState = runState,
        onClick =
            if (hasParams && enableDialog) {
                { showDetailDialog = true }
            } else {
                null
            },
    )
}

/** Card-style tool display for long payloads, safe to render while streaming. */
@Composable
fun DetailedToolDisplay(
        toolName: String,
        params: String = "",
        textColor: Color,
        modifier: Modifier = Modifier,
        runState: ToolRunState? = null,
        enableDialog: Boolean = true
) {
    val context = LocalContext.current
    val (displayToolName, displayParams) = remember(toolName, params) {
        normalizeToolDisplayForStrictProxy(toolName, params)
    }
    var showDetailDialog by remember { mutableStateOf(false) }
    val hasParams = displayParams.isNotBlank()
    val semanticDescription = remember(displayToolName, displayParams.length) {
        buildToolSemanticDescription(
            context = context,
            toolName = displayToolName,
            params = displayParams,
            useByteSummary = true
        )
    }
    val paramsSizeLabel = remember(displayParams) {
        buildToolParamsSizeLabel(context, displayParams)
    }

    if (showDetailDialog && hasParams && enableDialog) {
        ContentDetailDialog(
            title = "$displayToolName ${context.getString(R.string.tool_call_parameters)}",
            content = displayParams,
            icon = getToolIcon(displayToolName),
            onDismiss = { showDetailDialog = false }
        )
    }

    CanvasToolSummaryRow(
        toolName = displayToolName,
        summary = paramsSizeLabel,
        semanticDescription = semanticDescription,
        leadingIcon = getToolIcon(displayToolName),
        titleColor = MaterialTheme.colorScheme.primary,
        summaryColor = textColor.copy(alpha = 0.7f),
        modifier = modifier,
        runState = runState,
        onClick =
            if (hasParams && enableDialog) {
                { showDetailDialog = true }
            } else {
                null
            },
    )
}

/** Code content with a fixed line-number gutter. */
@Composable
internal fun CodeContentWithLineNumbers(
    lines: List<String>,
    textColor: Color,
    listState: LazyListState,
    modifier: Modifier = Modifier
) {
    LazyColumn(modifier = modifier, state = listState) {
        itemsIndexed(items = lines, key = { index, _ -> index }) { index, line ->
            Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                // Line numbers use a fixed width so code stays aligned
                Box(
                        modifier = Modifier.width(40.dp).padding(end = 8.dp),
                        contentAlignment = Alignment.CenterEnd
                ) {
                    Text(
                            text = "${index + 1}",
                            style =
                                    MaterialTheme.typography.bodySmall.copy(
                                            fontFamily = FontFamily.Monospace,
                                            fontSize = 10.sp
                                    ),
                            color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f)
                    )
                }

                // Code column: wraps instead of scrolling horizontally
                Box(modifier = Modifier.weight(1f)) {
                    // Highlighting very long lines is expensive, so keep a length threshold
                    val lineLengthLimit = 300
                    val isXmlTagLine = remember(line) {
                        val t = line.trimStart()
                        if (!t.startsWith("<") || !t.contains(">")) {
                            false
                        } else {
                            val second = t.getOrNull(1)
                            val idx = if (second == '/') 2 else 1
                            t.getOrNull(idx)?.isLetter() == true
                        }
                    }

                    if (isXmlTagLine && line.length < lineLengthLimit) {
                        // Highlight XML tag lines only; <param> payloads must not be rendered as XML
                        FormattedXmlText(
                                text = line,
                                textColor = textColor.copy(alpha = 0.8f),
                                modifier = Modifier.padding(vertical = 2.dp)
                        )
                    } else {
                        // Plain text, or XML too long to highlight
                        Text(
                                text = line,
                                style =
                                        MaterialTheme.typography.bodySmall.copy(
                                                fontFamily = FontFamily.Monospace,
                                                fontSize = 11.sp
                                        ),
                                color = textColor.copy(alpha = 0.8f),
                                softWrap = true
                        )
                    }
                }
            }
        }
    }
}

/** XML-highlighted text; the parse runs off the main thread. */
@Composable
internal fun FormattedXmlText(text: String, textColor: Color, modifier: Modifier = Modifier) {
    // Hold the highlighted text in state
    var formattedText by remember(text) { mutableStateOf<AnnotatedString?>(null) }
    
    // Compute the highlighting off the main thread
    LaunchedEffect(text) {
        val result = withContext(Dispatchers.Default) {
            buildAnnotatedString {
                val displayText = text.trimEnd()
                val leadingWhitespace = displayText.takeWhile { it == ' ' || it == '\t' }
                val contentText = displayText.drop(leadingWhitespace.length)

                // Keep the original indentation
                if (leadingWhitespace.isNotEmpty()) {
                    append(leadingWhitespace)
                }

                // Minimal XML highlighting
                when {
                    // XML tag
                    contentText.startsWith("<") && contentText.contains(">") -> {
                        var inTag = false
                        var inAttr = false

                        for (i in contentText.indices) {
                            val char = contentText[i]
                            when {
                                char == '<' -> {
                                    inTag = true
                                    withStyle(SpanStyle(color = Color(0xFF9C27B0))) { // tag punctuation
                                        append(char)
                                    }
                                }
                                char == '>' -> {
                                    inTag = false
                                    withStyle(SpanStyle(color = Color(0xFF9C27B0))) { // tag punctuation
                                        append(char)
                                    }
                                }
                                char == '=' -> {
                                    inAttr = true
                                    withStyle(SpanStyle(color = Color(0xFF757575))) { // grey
                                        append(char)
                                    }
                                }
                                char == '"' -> {
                                    if (inAttr) {
                                        withStyle(SpanStyle(color = Color(0xFF4CAF50))) { // attribute
                                            append(char)
                                        }
                                    } else {
                                        append(char)
                                    }
                                    inAttr = !inAttr
                                }
                                inTag && char.isLetterOrDigit() -> {
                                    withStyle(SpanStyle(color = Color(0xFF2196F3))) { // name
                                        append(char)
                                    }
                                }
                                inAttr -> {
                                    withStyle(SpanStyle(color = Color(0xFF4CAF50))) { // attribute
                                        append(char)
                                    }
                                }
                                else -> {
                                    append(char)
                                }
                            }
                        }
                    }
                    // plain text
                    else -> {
                        append(contentText)
                    }
                }
            }
        }
        formattedText = result
    }

    // Show the plain text until highlighting finishes
    Text(
            text = formattedText ?: AnnotatedString(text.trimEnd()),
            style =
                    MaterialTheme.typography.bodySmall.copy(
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp,
                            color = textColor
                    ),
            softWrap = true,
            modifier = modifier
    )
}

private fun unescapeXmlForDisplay(input: String): String {
    var result = input

    if (result.startsWith("<![CDATA[") && result.endsWith("]]>") ) {
        result = result.substring(9, result.length - 3)
    }

    if (result.endsWith("]]>") ) {
        result = result.substring(0, result.length - 3)
    }

    if (result.startsWith("<![CDATA[") ) {
        result = result.substring(9)
    }

    return result.replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&amp;", "&")
        .replace("&quot;", "\"")
        .replace("&apos;", "'")
}

private fun normalizeIndentForDisplay(line: String): String {
    if (line.isEmpty()) return line

    var i = 0
    var levels = 0
    var spaces = 0
    while (i < line.length) {
        when (val ch = line[i]) {
            '\t' -> {
                if (spaces > 0) {
                    levels++
                    spaces = 0
                }
                levels++
                i++
            }
            ' ' -> {
                spaces++
                if (spaces == 4) {
                    levels++
                    spaces = 0
                }
                i++
            }
            else -> break
        }
    }

    if (spaces > 0) {
        levels++
    }

    if (levels == 0) return line
    return " ".repeat(levels) + line.substring(i)
}

private fun normalizeToolDisplayForStrictProxy(toolName: String, params: String): Pair<String, String> {
    if (toolName != "package_proxy" && toolName != "proxy") {
        return toolName to params
    }

    val toolNameRegex = "<param\\s+name=\"tool_name\">([\\s\\S]*?)<\\/param>".toRegex()
    val paramsRegex = "<param\\s+name=\"params\">([\\s\\S]*?)<\\/param>".toRegex()

    val rawTargetToolName = toolNameRegex.find(params)?.groupValues?.getOrNull(1)?.trim().orEmpty()
    val rawProxiedParams = paramsRegex.find(params)?.groupValues?.getOrNull(1)?.trim().orEmpty()

    val displayToolName = normalizeEscapedTextForDisplay(rawTargetToolName).ifBlank { toolName }
    val displayParams = if (rawProxiedParams.isNotBlank()) {
        parseProxyJsonParamsToXml(normalizeEscapedTextForDisplay(rawProxiedParams)) ?: params
    } else {
        params
    }

    return displayToolName to displayParams
}

private fun normalizeEscapedTextForDisplay(input: String): String {
    val unescaped = unescapeXmlForDisplay(input).replace("\\\"", "\"")
    val trimmed = unescaped.trim()

    return if (
        (trimmed.startsWith("\"{") && trimmed.endsWith("}\"")) ||
        (trimmed.startsWith("\"[") && trimmed.endsWith("]\""))
    ) {
        trimmed.substring(1, trimmed.length - 1).replace("\\\"", "\"")
    } else {
        unescaped
    }
}

private fun parseProxyJsonParamsToXml(input: String): String? {
    val trimmed = input.trim()
    if (trimmed.isEmpty()) {
        return ""
    }

    return try {
        when {
            trimmed.startsWith("{") && trimmed.endsWith("}") -> {
                val obj = JSONObject(trimmed)
                val lines = mutableListOf<String>()
                val keys = obj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    val valueText = jsonValueToParamText(obj.opt(key))
                    lines.add("<param name=\"${escapeXmlAttribute(key)}\">${escapeXmlText(valueText)}</param>")
                }
                lines.joinToString("\n")
            }
            trimmed.startsWith("[") && trimmed.endsWith("]") -> {
                val array = JSONArray(trimmed)
                val lines = mutableListOf<String>()
                for (index in 0 until array.length()) {
                    val valueText = jsonValueToParamText(array.opt(index))
                    lines.add("<param name=\"$index\">${escapeXmlText(valueText)}</param>")
                }
                lines.joinToString("\n")
            }
            else -> null
        }
    } catch (_: Exception) {
        null
    }
}

private fun jsonValueToParamText(value: Any?): String {
    return when (value) {
        null, JSONObject.NULL -> "null"
        is String -> value
        else -> value.toString()
    }
}

private fun escapeXmlAttribute(input: String): String {
    return input
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
        .replace("'", "&apos;")
}

private fun escapeXmlText(input: String): String {
    return input
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
}

private fun buildToolSemanticDescription(
    context: android.content.Context,
    toolName: String,
    params: String,
    useByteSummary: Boolean
): String {
    val toolLabel = context.getString(R.string.tool_call)
    if (params.isBlank()) {
        return "$toolLabel: $toolName"
    }
    val paramsLabel = context.getString(R.string.tool_call_parameters)
    val summary =
        if (useByteSummary) {
            buildToolParamsSizeLabel(context, params)
        } else {
            buildParamsHeadPreview(params)
        }
    return "$toolLabel: $toolName, $paramsLabel: $summary"
}

private fun buildToolParamsSizeLabel(context: android.content.Context, params: String): String {
    return context.getString(R.string.tool_call_param_bytes, calculateToolParamsBytes(params))
}

private fun calculateToolParamsBytes(params: String): Int {
    if (params.isBlank()) return 0

    val targetTexts = extractParamPayloadsForSize(params)
    return targetTexts.sumOf { it.toByteArray(Charsets.UTF_8).size }
}

private fun extractParamPayloadsForSize(params: String): List<String> {
    val tagRegex = "</?param\\b[^>]*>".toRegex()
    val payloads = mutableListOf<String>()
    var insideParam = false
    var valueStart = -1

    for (match in tagRegex.findAll(params)) {
        val tagText = match.value
        if (tagText.startsWith("</")) {
            if (insideParam) {
                val rawValue = params.substring(valueStart, match.range.first)
                payloads += normalizeEscapedTextForDisplay(rawValue)
                insideParam = false
                valueStart = -1
            }
            continue
        }

        if (!insideParam) {
            insideParam = true
            valueStart = match.range.last + 1
        }
    }

    if (insideParam && valueStart in 0..params.length) {
        payloads += normalizeEscapedTextForDisplay(params.substring(valueStart))
    }

    return if (payloads.isNotEmpty()) {
        payloads
    } else {
        listOf(normalizeEscapedTextForDisplay(params))
    }
}

private fun buildParamsHeadPreview(params: String, maxChars: Int = 120): String {
    val firstParamRegex = "<param.*?>([^<]*)<\\/param>".toRegex()
    val matched = firstParamRegex.find(params)?.groupValues?.get(1)?.trim()
    val cleaned = (matched?.takeIf { it.isNotEmpty() } ?: params)
        .replace("\n", " ")
        .trim()
    return if (cleaned.length <= maxChars) cleaned else cleaned.take(maxChars) + "..."
}



/** Pick an icon from the tool name. */
private fun getToolIcon(toolName: String): ImageVector {
    return when {
        // file tools
        toolName.contains("file") || toolName.contains("read") || toolName.contains("write") ->
                Icons.Default.FileOpen

        // search tools
        toolName.contains("search") || toolName.contains("find") || toolName.contains("query") ->
                Icons.Default.Search

        // shell tools
        toolName.contains("terminal") ||
                toolName.contains("exec") ||
                toolName.contains("command") ||
                toolName.contains("shell") -> Icons.Default.Terminal

        // code tools
        toolName.contains("code") || toolName.contains("ffmpeg") -> Icons.Default.Code

        // network tools
        toolName.contains("http") || toolName.contains("web") || toolName.contains("visit") ->
                Icons.Default.Web

        // fallback
        else -> Icons.AutoMirrored.Filled.ArrowForward
    }
}
