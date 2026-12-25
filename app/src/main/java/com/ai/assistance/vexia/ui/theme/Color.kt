package com.ai.assistance.vexia.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

/**
 * Vexia design tokens — see docs/design/tokens.md.
 *
 * The brand is indigo; cyan is reserved for live activity (a tool that is running right now, a
 * streaming response). Amber, green and red are status only. Nothing here is decoration: if a colour
 * carries meaning in the interface, it is defined once, in this file.
 */

// --- Brand -------------------------------------------------------------------------------------

val BrandIndigo600 = Color(0xFF4F46E5)
val BrandIndigo500 = Color(0xFF6366F1)
val BrandIndigo300 = Color(0xFFA5B4FC)
val BrandIndigo800 = Color(0xFF312E81)
val BrandIndigo950 = Color(0xFF1E1B4B)
val BrandViolet500 = Color(0xFF8B5CF6)
val BrandViolet300 = Color(0xFFC4B5FD)

/** Live activity: running tools, streaming tokens, progress. Never used for selection. */
val AccentCyan = Color(0xFF22D3EE)

// --- Surfaces ----------------------------------------------------------------------------------

val SurfaceLight = Color(0xFFFFFFFF)
val BackgroundLight = Color(0xFFFAFAFB)
val SurfaceVariantLight = Color(0xFFF1F5F9)
val OutlineLight = Color(0xFFE2E8F0)
val InkLight = Color(0xFF0F172A)
val InkMutedLight = Color(0xFF475569)
val InkFaintLight = Color(0xFF94A3B8)

val SurfaceDark = Color(0xFF12151C)
val BackgroundDark = Color(0xFF0B0D12)
val SurfaceVariantDark = Color(0xFF1B1F28)
val OutlineDark = Color(0xFF232838)
val InkDark = Color(0xFFE6EAF2)
val InkMutedDark = Color(0xFFA7B0C0)
val InkFaintDark = Color(0xFF6B7688)

// --- Status ------------------------------------------------------------------------------------

val StatusSuccess = Color(0xFF10B981)
val StatusWarning = Color(0xFFF59E0B)
val StatusError = Color(0xFFEF4444)
val StatusInfo = Color(0xFF3B82F6)

// --- Agent run states --------------------------------------------------------------------------
// One ramp, shared by the tool-run card, the workflow canvas and the status bar. Every state also
// pairs with an icon or a label so the interface survives greyscale.

val AgentQueued = BrandViolet500
val AgentRunning = AccentCyan
val AgentSucceeded = StatusSuccess
val AgentFailed = StatusError
val AgentCancelled = Color(0xFF64748B)

// --- Schemes -----------------------------------------------------------------------------------

val VexiaLightColorScheme = lightColorScheme(
    primary = BrandIndigo600,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE0E7FF),
    onPrimaryContainer = BrandIndigo950,
    inversePrimary = BrandIndigo300,
    secondary = BrandIndigo500,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFE0E7FF),
    onSecondaryContainer = BrandIndigo950,
    tertiary = BrandViolet500,
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFEDE9FE),
    onTertiaryContainer = Color(0xFF2E1065),
    background = BackgroundLight,
    onBackground = InkLight,
    surface = SurfaceLight,
    onSurface = InkLight,
    surfaceVariant = SurfaceVariantLight,
    onSurfaceVariant = InkMutedLight,
    surfaceTint = BrandIndigo600,
    inverseSurface = Color(0xFF1E293B),
    inverseOnSurface = Color(0xFFF8FAFC),
    error = StatusError,
    onError = Color.White,
    errorContainer = Color(0xFFFEE2E2),
    onErrorContainer = Color(0xFF7F1D1D),
    outline = OutlineLight,
    outlineVariant = OutlineLight,
    scrim = Color.Black,
)

val VexiaDarkColorScheme = darkColorScheme(
    primary = BrandIndigo300,
    onPrimary = BrandIndigo950,
    primaryContainer = BrandIndigo800,
    onPrimaryContainer = Color(0xFFE0E7FF),
    inversePrimary = BrandIndigo600,
    secondary = Color(0xFF818CF8),
    onSecondary = BrandIndigo950,
    secondaryContainer = BrandIndigo800,
    onSecondaryContainer = Color(0xFFE0E7FF),
    tertiary = BrandViolet300,
    onTertiary = Color(0xFF2E1065),
    tertiaryContainer = Color(0xFF4C1D95),
    onTertiaryContainer = Color(0xFFEDE9FE),
    background = BackgroundDark,
    onBackground = InkDark,
    surface = SurfaceDark,
    onSurface = InkDark,
    surfaceVariant = SurfaceVariantDark,
    onSurfaceVariant = InkMutedDark,
    surfaceTint = BrandIndigo300,
    inverseSurface = InkDark,
    inverseOnSurface = SurfaceDark,
    error = Color(0xFFF87171),
    onError = Color(0xFF450A0A),
    errorContainer = Color(0xFF7F1D1D),
    onErrorContainer = Color(0xFFFEE2E2),
    outline = OutlineDark,
    outlineVariant = OutlineDark,
    scrim = Color.Black,
)
