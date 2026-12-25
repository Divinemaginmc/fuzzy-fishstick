package com.ai.assistance.vexia.ui.common.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.ai.assistance.vexia.ui.theme.AgentCancelled
import com.ai.assistance.vexia.ui.theme.AgentFailed
import com.ai.assistance.vexia.ui.theme.AgentQueued
import com.ai.assistance.vexia.ui.theme.AgentRunning
import com.ai.assistance.vexia.ui.theme.AgentSucceeded

/**
 * The state of one agent run — a tool call, a workflow step, a background job.
 *
 * Colours come from the single ramp in ui/theme/Color.kt so the tool-run card, the workflow canvas
 * and the status bar can never drift apart. See docs/design/tokens.md.
 */
enum class ToolRunState(val label: String) {
    Queued("Queued"),
    Running("Running"),
    Succeeded("Succeeded"),
    Failed("Failed"),
    Cancelled("Cancelled"),
    ;

    val color: Color
        get() = when (this) {
            Queued -> AgentQueued
            Running -> AgentRunning
            Succeeded -> AgentSucceeded
            Failed -> AgentFailed
            Cancelled -> AgentCancelled
        }
}

/**
 * The one implementation of the run-state ramp.
 *
 * Colour never carries the state on its own: succeeded and failed draw a glyph, and every state
 * carries a content description, so the interface stays readable in greyscale and with TalkBack.
 */
@Composable
fun RunStatusDot(
    state: ToolRunState,
    modifier: Modifier = Modifier,
    size: Dp = 10.dp,
) {
    val alpha =
        if (state == ToolRunState.Running) {
            val transition = rememberInfiniteTransition(label = "run-pulse")
            val animated by
                transition.animateFloat(
                    initialValue = 0.4f,
                    targetValue = 1f,
                    animationSpec =
                        infiniteRepeatable(
                            animation = tween(durationMillis = 1000, easing = LinearEasing),
                            repeatMode = RepeatMode.Reverse,
                        ),
                    label = "run-pulse-alpha",
                )
            animated
        } else {
            1f
        }

    Canvas(
        modifier =
            modifier
                .size(size * 2)
                .clearAndSetSemantics { contentDescription = state.label }
    ) {
        val radius = this.size.minDimension / 4f
        val centre = Offset(this.size.width / 2f, this.size.height / 2f)
        val colour = state.color.copy(alpha = if (state == ToolRunState.Running) alpha else 1f)

        when (state) {
            ToolRunState.Queued,
            ToolRunState.Cancelled -> {
                drawCircle(
                    color = state.color.copy(alpha = 0.6f),
                    radius = radius,
                    center = centre,
                    style = Stroke(width = radius * 0.28f),
                )
            }
            ToolRunState.Running,
            ToolRunState.Succeeded,
            ToolRunState.Failed -> {
                drawCircle(color = colour, radius = radius, center = centre)
                when (state) {
                    ToolRunState.Succeeded -> {
                        val tick =
                            Path().apply {
                                moveTo(centre.x - radius * 0.45f, centre.y)
                                lineTo(centre.x - radius * 0.1f, centre.y + radius * 0.35f)
                                lineTo(centre.x + radius * 0.5f, centre.y - radius * 0.35f)
                            }
                        drawPath(
                            path = tick,
                            color = Color.White,
                            style = Stroke(width = radius * 0.3f),
                        )
                    }
                    ToolRunState.Failed -> {
                        drawRect(
                            color = Color.White,
                            topLeft = Offset(centre.x - radius * 0.1f, centre.y - radius * 0.45f),
                            size = Size(radius * 0.2f, radius * 0.55f),
                        )
                        drawCircle(
                            color = Color.White,
                            radius = radius * 0.12f,
                            center = Offset(centre.x, centre.y + radius * 0.4f),
                        )
                    }
                    else -> Unit
                }
            }
        }
    }
}
