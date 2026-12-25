package com.ai.assistance.vexia.ui.features.toolbox.screens.logcat

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import com.ai.assistance.vexia.ui.theme.AgentCancelled
import com.ai.assistance.vexia.ui.theme.AgentQueued
import com.ai.assistance.vexia.ui.theme.InkFaintLight
import com.ai.assistance.vexia.ui.theme.StatusError
import com.ai.assistance.vexia.ui.theme.StatusInfo
import com.ai.assistance.vexia.ui.theme.StatusSuccess
import com.ai.assistance.vexia.ui.theme.StatusWarning

/** One captured log line. */
data class LogRecord(
        val message: String,
        val level: LogLevel,
        val timestamp: Long = System.currentTimeMillis(),
        val tag: String? = null,
        val pid: String? = null,
        val tid: String? = null
)

/** Android log levels, with the token colour each one uses in the viewer. */
enum class LogLevel(val displayName: String, val symbol: String, val color: Color) {
    VERBOSE("Verbose", "V", InkFaintLight),
    DEBUG("Debug", "D", StatusInfo),
    INFO("Info", "I", StatusSuccess),
    WARNING("Warning", "W", StatusWarning),
    ERROR("Error", "E", StatusError),
    FATAL("Fatal", "F", AgentQueued),
    SILENT("Silent", "S", AgentCancelled),
    UNKNOWN("Unknown", "?", InkFaintLight)
}