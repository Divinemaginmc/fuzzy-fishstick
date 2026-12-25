# Colour sweep

`Color(0xFF…)` literals scattered through the UI, and what happened to them. Run
`rg -o 'Color\(0x[0-9A-Fa-f]{8}\)' app/src/main/java --glob '*.kt'` for the live list.

## Converted to tokens

| Area | File | What changed |
|---|---|---|
| Workflow node run states | `ui/features/workflow/components/DraggableNodeCard.kt` | running → `AgentRunning`, success → `AgentSucceeded`, skipped → `AgentCancelled`, failed → `AgentFailed` |
| Workflow canvas | `ui/features/workflow/components/GridWorkflowCanvas.kt` | edge and badge colours from `AgentSucceeded` / `AgentFailed` / `StatusInfo` / `StatusWarning` / `AgentCancelled` |
| Log viewer | `ui/features/toolbox/screens/logcat/LogModels.kt` | level colours from the status ramp; the Chinese level names became Verbose / Debug / Info / Warning / Error / Fatal / Silent / Unknown |
| Permission warnings | `ui/features/toolbox/screens/apppermissions/AppPermissionsScreen.kt`, `ui/features/demo/components/PermissionLevelCard.kt` | amber "needs update" states → `StatusWarning`; neutral → `InkFaintLight` |
| Memory graph | `ui/features/memory/screens/graph/GraphVisualizer.kt` | edges and faint labels from `OutlineLight` / `InkFaintLight` |

## Deliberately left alone

These are not ad-hoc values — each is a self-contained colour system, and forcing them into the
brand tokens would make them worse.

| Area | Files | Why |
|---|---|---|
| Editor syntax theme | `.../chat/webview/workspace/editor/theme/EditorTheme.kt` (38) | Language scopes need their own palette (keyword, string, comment…); it is a code-editor theme, not app chrome |
| Markdown code blocks | `ui/common/markdown/EnhancedCodeBlock.kt` (17), `CanvasMonospaceCodeBlockBody.kt` | Same reason: syntax highlighting |
| Colour picker | `ui/features/settings/components/ColorPickerDialog.kt` (16) | The swatches *are* the content |
| Home-screen widgets | `widget/ToolPkgDesktopWidgetDslRenderer.kt`, `ToolPkgDesktopGlanceWidget.kt`, `VoiceAssistantGlanceWidget.kt` | Glance day/night pairs with the widget DSL's own default palette; not Compose Material surfaces |
| Floating assistant art | `ui/floating/ui/ball/*`, `SiriBall.kt`, `BallParticles.kt`, `GlassyChip.kt`, screen-OCR overlays, `RainbowBorderOverlay.kt`, `WaveVisualizer.kt` | Decorative gradients and particles; the brand does not own these hues |
| Category hues | node-type colours in `DraggableNodeCard.kt`, permission-group colours in `AppPermissionsScreen.kt`, `AnnualReportEntryBadge.kt`, `UIOperationOverlay.kt` | They encode *category*, not status. If they should become tokens, they need a category ramp in `Color.kt` first — a design decision, not a find-and-replace |

## Numbers

275 literal colours remain in `app/src/main/java`; 45 of those are the token definitions themselves in
`ui/theme/Color.kt`, so 230 are in UI code. Of those 230, roughly 120 sit in the excluded systems
listed above (editor 38, code blocks 20, picker 16, widgets 20, floating art 26).

The rest — about 110 across the category-hue files — is the remaining judgement call. `rg -c
'Color\(0x' app/src/main/java --glob '*.kt' | sort -t: -k2 -rn` sorts the work by file.
