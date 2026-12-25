package com.ai.assistance.vexia.ui.common.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** One row inside an expanded [ToolRunCard]. */
data class ToolRunStep(
    val label: String,
    val detail: String? = null,
    val state: ToolRunState = ToolRunState.Succeeded,
)

/**
 * The card that makes "the agent is doing something" legible.
 *
 * Collapsed it is a single 56 dp row: state dot, tool name, target, duration. Expanded it becomes a
 * numbered step list in monospace. A failure changes the dot, the wording and adds a retry action —
 * but never the card's shape, so a failing run does not reflow the transcript while you are reading it.
 *
 * Spec: docs/design/screens.md, "Screen 1 · Chat" and "Screen 2 · Tool run detail".
 */
@Composable
fun ToolRunCard(
    toolName: String,
    state: ToolRunState,
    target: String? = null,
    durationLabel: String? = null,
    steps: List<ToolRunStep> = emptyList(),
    failureReason: String? = null,
    modifier: Modifier = Modifier,
    onOpenDetail: (() -> Unit)? = null,
    onRetry: (() -> Unit)? = null,
) {
    var expanded by remember { mutableStateOf(false) }
    val expandable = steps.isNotEmpty()
    val description =
        buildString {
            append(state.label)
            append(": ")
            append(toolName)
            target?.let { append(", ").append(it) }
            durationLabel?.let { append(", ").append(it) }
        }

    Column(
        modifier =
            modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(MaterialTheme.colorScheme.surface)
                .border(
                    width = 1.dp,
                    color = MaterialTheme.colorScheme.outline,
                    shape = RoundedCornerShape(14.dp),
                )
                .semantics { contentDescription = description }
    ) {
        Row(
            modifier =
                Modifier.fillMaxWidth()
                    .heightIn(min = 56.dp)
                    .clickable(enabled = expandable || onOpenDetail != null) {
                        if (expandable) expanded = !expanded else onOpenDetail?.invoke()
                    }
                    .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RunStatusDot(state = state, size = 8.dp)
            Spacer(Modifier.width(10.dp))
            Text(
                text = toolName,
                style =
                    MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp,
                    ),
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (target != null) {
                Spacer(Modifier.width(8.dp))
                Text(
                    text = target,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.MiddleEllipsis,
                    modifier = Modifier.weight(1f, fill = false),
                )
            } else {
                Spacer(Modifier.weight(1f))
            }
            if (durationLabel != null) {
                Spacer(Modifier.width(8.dp))
                Text(
                    text = durationLabel,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        if (failureReason != null) {
            Text(
                text = failureReason,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(start = 34.dp, end = 12.dp, bottom = 8.dp),
            )
        }

        AnimatedVisibility(
            visible = expanded && expandable,
            enter = expandVertically(animationSpec = tween(durationMillis = 200)),
            exit = shrinkVertically(animationSpec = tween(durationMillis = 120)),
        ) {
            Column(
                modifier =
                    Modifier.fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                steps.forEachIndexed { index, step ->
                    Row(verticalAlignment = Alignment.Top) {
                        Text(
                            text = "${index + 1}",
                            style =
                                MaterialTheme.typography.labelSmall.copy(
                                    fontFamily = FontFamily.Monospace
                                ),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.width(18.dp),
                        )
                        Text(
                            text = step.label,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f),
                        )
                        step.detail?.let { detail ->
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = detail,
                                style =
                                    MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = FontFamily.Monospace
                                    ),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
                if (onRetry != null && state == ToolRunState.Failed) {
                    Text(
                        text = "Retry",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                        modifier =
                            Modifier.padding(top = 4.dp).clickable { onRetry() }.padding(4.dp),
                    )
                }
            }
        }
    }
}
