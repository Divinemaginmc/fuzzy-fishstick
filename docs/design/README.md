# Vexia design direction

The app ships Material 3 with Android's dynamic colour on Android 12+ and the Compose template's
purple everywhere else. That purple was never a decision — it is the wizard default that survived the
initial import. This directory is the design of record for the interface and the brand, so the next
person does not have to guess what "Vexia" is supposed to look like.

## The direction in one line

**A precise tool, not a chatbot.** Vexia runs long agent tasks on a phone: tools fire, terminals
print, files change. The interface should feel like an instrument that reports state honestly —
dense, quiet, information first — and let colour mean something.

| Decision | Choice |
|---|---|
| Logo mark | Evolve the robot: one head, one visor, no face detail |
| Colour | Indigo `#4F46E5` → cyan `#22D3EE`, dark surfaces by default |
| Style | Precise tool: hairline dividers, small-caps labels, minimal chrome |
| Motion | Short and functional; no decoration that delays reading |

## What is in here

| File | Contents |
|---|---|
| [`logo.md`](logo.md) | Logo construction, clear space, variants, asset index, Android icon recipe |
| [`tokens.md`](tokens.md) | Colour, typography, spacing, shape, motion — with the Compose names |
| [`screens.md`](screens.md) | Information architecture and the five key screens, component by component |
| [`logo/`](logo/) | The assets themselves, SVG sources plus PNG exports |
| [`board.png`](board.png) | One-page visual summary of this direction |
| [`tools/vexia_brand.py`](tools/vexia_brand.py) | Generates every logo asset from one geometry definition |

Regenerate the assets after changing geometry:

```bash
pip install --quiet pillow
python3 docs/design/tools/vexia_brand.py
```

## Status

Steps 1–3 of the migration are done; the screens are not.

| Step | State |
|---|---|
| Palette in `ui/theme/Color.kt`, dynamic colour dropped | **Done** |
| Type scale in `ui/theme/Type.kt` | **Done** |
| Launcher icon layers | **Done** |
| Chat/tool-run components | **Built** — `ui/common/components`: `ToolRunCard`, `RunStatusDot`, `HairlineDivider`, `SectionLabel`; wiring into the transcript is next |
| Sweep of ad-hoc `Color(0x…)` literals | **Started** — see [`color-sweep.md`](color-sweep.md) |

The remaining order is in [`tokens.md`](tokens.md#migration-order).

## On Figma

The Figma connection available to this workspace is read-only — it can read files, export nodes and
post comments, but it cannot create a file or add frames. So the deliverable here is a spec plus
exportable assets rather than a live Figma file:

- `board.png` and everything in `logo/` can be dragged straight into a Figma file.
- The screens in [`screens.md`](screens.md) are specified in measurable terms (sizes, spacing, colour
  tokens) so they can be rebuilt as frames without translation.
- If you want commentary on an existing Figma file, give me its link and I can read it, export
  frames and post pinned comments to it.
