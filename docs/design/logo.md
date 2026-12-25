# Logo

One geometry, four uses. The mark is a robot head reduced to the parts that survive at 24 px: a head,
a single visor line, two side tabs and a status slit. No eyes, no mouth, no gradient on the glyph
itself — the colour lives in the plate behind it.

## Construction

Everything is drawn on a **108 × 108** canvas, which is the same viewport Android uses for adaptive
icon layers. The numbers below are the ones in `tools/vexia_brand.py`; change them there and every
asset follows.

| Part | x | y | w | h | radius | Fill |
|---|---|---|---|---|---|---|
| Head | 24 | 27 | 60 | 56 | 17 | White |
| Visor | 35 | 41 | 38 | 19 | 9.5 | Indigo 950 `#1E1B4B` |
| Ear, left | 13 | 45 | 8 | 20 | 4 | White |
| Ear, right | 87 | 45 | 8 | 20 | 4 | White |
| Status slit | 46 | 67 | 16 | 4.5 | 2.25 | Cyan 400 `#22D3EE` |

The plate is a 26 dp rounded square filled with the brand gradient on a 0,0 → 108,108 diagonal:
Indigo 600 `#4F46E5` at 0%, Indigo 800 `#312E81` at 62%, Cyan 400 `#22D3EE` at 100%.

**Why these proportions.** A 60-unit head inside a 108-unit plate leaves 24 units of breathing room
per side, which is what keeps the mark legible when Android masks it to a circle. The visor is the
only horizontal mass, so the eye lands on it first; the cyan slit is the single saturated accent and
reads as "this thing is running".

## Clear space and minimum sizes

- **Clear space:** half the plate width on every side. Nothing — text, another icon, a frame edge —
  enters that square.
- **Minimum size:** 24 px for the mark alone. Below that the side tabs merge into the head and the
  mark becomes a blob; use the mono version or drop to the wordmark instead.
- **Wordmark size:** 24 px minimum, with letter-spacing tightened to −1.5% and a 650 weight.

## Variants

| File | Use |
|---|---|
| `logo/vexia-mark.svg` | Primary mark on light or dark surfaces |
| `logo/vexia-mark-mono.svg` | Single colour, visor punched out — Android themed icons, one-colour print |
| `logo/vexia-app-icon.svg` | Store icon: 512 unit canvas, glyph inside the safe zone, plate edge to edge |
| `logo/vexia-lockup.svg` | Horizontal lockup for README headers and press use |
| `logo/vexia-mark-{512,192,96}.png` | Raster exports for web, docs and mail |
| `logo/vexia-app-icon-512.png` | Store listing |
| `logo/vexia-lockup-{light,dark}.png` | Lockups ready to paste into a document |

## Android launcher recipe

Adaptive icons need three layers. The current `ic_launcher_simple_foreground.xml` is a traced
hand drawing — replace it rather than editing it.

1. **Background** — a vector with the gradient, edge to edge (108 × 108 viewport, no inset).
2. **Foreground** — the glyph alone, white, scaled to 0.72 of the viewport and centred. Android crops
   the outer third for the mask, so the head must stay inside the middle 66 units.
3. **Monochrome** — `vexia-mark-mono.svg` as a single `#FFFFFF` path, which Android tints for themed
   icons on Android 13 and later.

Keep `ic_launcher_simple` as the drawable name so `AndroidManifest.xml` needs no change; only the two
layer drawables get rewritten.

## Don'ts

- Don't put the glyph on a saturated plate other than the brand gradient — the visor disappears.
- Don't recolour the visor independently of the plate; they must match or the knockout reads as a gap.
- Don't stretch the lockup, and don't set the wordmark in a serif, a rounded face or all caps.
- Don't add eyes or a mouth. The restraint is the identity.
- Don't place the mark on a photograph without the plate behind it.
