# Design tokens

Everything below is definable today in `ui/theme/`. The right-hand column names the Compose slot it
should occupy, so this document and the code stay one artefact.

## Colour

Indigo carries the brand; cyan is **reserved for live activity**. That reservation is the point: when
something pulses cyan in Vexia, an agent is working. Amber, green and red mean status, never style.

### Brand

| Token | Value | Use |
|---|---|---|
| `primary` | `#4F46E5` Indigo 600 | Primary actions, active nav, links |
| `onPrimary` | `#FFFFFF` | Text on primary |
| `primaryContainer` | `#E0E7FF` / `#312E81` | Selected rows, chips (light / dark) |
| `onPrimaryContainer` | `#1E1B4B` / `#E0E7FF` | |
| `accent` | `#22D3EE` Cyan 400 | Streaming cursor, live tool runs, progress |
| `tertiary` | `#8B5CF6` Violet 500 | Agent-authored content, memory highlights |

### Surfaces

| Token | Light | Dark |
|---|---|---|
| `background` | `#FAFAFB` | `#0B0D12` |
| `surface` | `#FFFFFF` | `#12151C` |
| `surfaceVariant` | `#F1F5F9` | `#1B1F28` |
| `outline` (hairline) | `#E2E8F0` | `#232838` |
| `onSurface` | `#0F172A` | `#E6EAF2` |
| `onSurfaceVariant` | `#475569` | `#A7B0C0` |
| `onSurfaceMuted` | `#94A3B8` | `#6B7688` |

### Status

| Token | Value | Meaning |
|---|---|---|
| `success` | `#10B981` | Tool succeeded, file written, test passed |
| `warning` | `#F59E0B` | Permission pending, budget low |
| `error` | `#EF4444` | Tool failed, request rejected |
| `info` | `#3B82F6` | Neutral notice |

### Agent run states

One ramp, used identically by the tool-run card, the workflow canvas and the status bar:

| State | Colour | Shape cue |
|---|---|---|
| Queued | `#8B5CF6` | Hollow dot, 1 dp ring |
| Running | `#22D3EE` | Filled dot with a 2 s pulse |
| Succeeded | `#10B981` | Filled dot with a check |
| Failed | `#EF4444` | Filled dot with an exclamation |
| Cancelled | `#64748B` | Hollow dot, struck through |

Colour never carries the state alone — every one of these pairs with an icon or a label, which is what
makes the interface survive colour blindness and greyscale screenshots.

### Dynamic colour

Android 12+ currently hands the app the wallpaper palette. Under this direction, **turn that off for
brand surfaces** (navigation, composer, tool cards) and keep it as an opt-in setting only: a wallpaper
palette will fight the cyan "something is running" signal. The existing switch lives in
`ThemeColorSchemeResolver`; the change is to default it off rather than inherit.

## Typography

Body text stays on the system face (Roboto) — it is the most legible option for dense UI, costs no
download and already ships. The wordmark is the exception: Inter at 650 weight, −1.5% tracking.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| `displaySmall` | 34 / 40 | 600 | Empty-state headlines |
| `titleLarge` | 22 / 28 | 600 | Screen titles, sheet headers |
| `titleMedium` | 17 / 24 | 600 | Card headers, section leads |
| `bodyLarge` | 16 / 24 | 400 | Chat and prose |
| `bodyMedium` | 14 / 20 | 400 | Secondary text, table cells |
| `labelSmall` | 11 / 16 | 600, +6% tracking, uppercase | Section labels, token counts |
| `mono` | 13 / 20 | 400 | Code, logs, terminal output (JetBrains Mono, then Roboto Mono) |

Small-caps labels are the signature of the "precise tool" look: `labelSmall` in `onSurfaceMuted`,
always uppercase, always with tracking.

## Spacing and density

4 dp grid, no exceptions. `4 / 8 / 12 / 16 / 24 / 32 / 48`.

- Screen gutter **16 dp**; list row minimum height **56 dp**; touch targets **48 dp**.
- Chat bubble padding 12 dp horizontal, 10 dp vertical; consecutive bubbles from one author 2 dp apart.
- Dividers are **1 dp** `outline`, never shadows. Elevation is expressed by surface tint plus hairline,
  not by drop shadows — flat things read faster.
- Terminal and log views drop to 13/20 mono with 2 dp row padding; density is the feature there.

## Shape

| Token | Radius | Use |
|---|---|---|
| `small` | 8 dp | Inputs, chips, small buttons |
| `medium` | 14 dp | Cards, tool-run blocks, message bubbles |
| `large` | 20 dp | Bottom sheets, dialogs |
| `full` | 999 dp | Avatars, status pills, send button |

## Motion

| Interaction | Duration | Curve |
|---|---|---|
| Hover / press / toggle | 120 ms | `FastOutSlowIn` |
| Content swap, expand | 200 ms | `StandardEasing` |
| Sheet, screen transition | 300 ms | `EmphasizedDecelerate` |
| Streaming cursor | 1 s loop, 400 ms blink | `LinearEasing` |
| Running-state pulse | 2 s loop, opacity 0.4 → 1 | `LinearEasing` |

Respect `Settings.Global.ANIMATOR_DURATION_SCALE` and the reduce-motion setting: with motion off, the
pulse becomes a static filled dot and the streaming cursor stops blinking.

## Migration order

1. ~~Replace `Color.kt` and the static schemes in `ThemeColorSchemeResolver` with the tokens above;
   set dynamic colour to opt-in.~~ **Done** — `Color.kt` holds the tokens and both theme entry points
   (`Theme.kt`, `ThemeColorSchemeResolver.kt`) use them; wallpaper colour is no longer consumed.
2. ~~Replace the `Typography` object in `Type.kt` with the scale above.~~ **Done** — all fifteen
   styles are defined, with small-caps tracking on `labelSmall`.
3. ~~Swap the launcher icon layers per [`logo.md`](logo.md#android-launcher-recipe).~~ **Done** —
   gradient background, 0.72-scaled glyph foreground and a separate monochrome layer.
4. Rebuild the chat screen and the tool-run card against [`screens.md`](screens.md).
5. Sweep the remaining screens. Begun: workflow node states, the workflow canvas, log levels,
   permission warnings and the memory graph now read from the ramps. What is left is classified in
   [`color-sweep.md`](color-sweep.md), and not all of it should move.
