#!/usr/bin/env python3
"""Single source of truth for the Vexia brand assets.

Run from the repository root:

    pip install --quiet pillow
    python3 docs/design/tools/vexia_brand.py

Writes SVG sources and PNG exports into docs/design/logo/ and the preview
board into docs/design/board.png. The geometry below is deliberately
parametric: change HEAD / VISOR / EAR and every asset follows.
"""

from __future__ import annotations

import os
from PIL import Image, ImageDraw, ImageFont

OUT_SVG = os.path.join("docs", "design", "logo")
OUT_PNG = os.path.join("docs", "design", "logo")
OUT_BOARD = os.path.join("docs", "design", "board.png")

# ---------------------------------------------------------------- palette
INDIGO_600 = "#4F46E5"
INDIGO_800 = "#312E81"
INDIGO_950 = "#1E1B4B"
CYAN_400 = "#22D3EE"
WHITE = "#FFFFFF"
INK = "#0F172A"
SLATE_500 = "#64748B"
SURFACE_DARK = "#0B0D12"
HAIRLINE_DARK = "#232838"

# ---------------------------------------------------------------- geometry
# All coordinates live in a 108 x 108 canvas, the same viewport Android uses
# for adaptive icon layers, so one geometry serves the icon and the website.
HEAD = (24, 27, 60, 56, 17)      # x, y, w, h, radius
VISOR = (35, 41, 38, 19, 9.5)    # the single visor line, no face detail
EAR_L = (13, 45, 8, 20, 4)
EAR_R = (87, 45, 8, 20, 4)
STATUS = (46, 67, 16, 4.5, 2.25) # the cyan status slit under the visor


def rounded_rect_path(x, y, w, h, r) -> str:
    """A rounded rectangle as an SVG subpath, used to punch holes."""
    return (
        f"M{x + r},{y} H{x + w - r} A{r},{r} 0 0 1 {x + w},{y + r} "
        f"V{y + h - r} A{r},{r} 0 0 1 {x + w - r},{y + h} "
        f"H{x + r} A{r},{r} 0 0 1 {x},{y + h - r} "
        f"V{y + r} A{r},{r} 0 0 1 {x + r},{y} Z"
    )


def rect(x, y, w, h, r, fill) -> str:
    return (
        f'  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'
    )


def gradient_def(gid="vexiaGradient", x1=0, y1=0, x2=108, y2=108) -> str:
    return (
        f'  <linearGradient id="{gid}" gradientUnits="userSpaceOnUse" '
        f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">\n'
        f'    <stop offset="0" stop-color="{INDIGO_600}"/>\n'
        f'    <stop offset="0.62" stop-color="{INDIGO_800}"/>\n'
        f'    <stop offset="1" stop-color="{CYAN_400}"/>\n'
        f"  </linearGradient>"
    )


def glyph(fill_head: str, fill_visor: str, fill_status: str) -> str:
    """The robot head. `fill_visor` should match the surface behind it."""
    hx, hy, hw, hh, hr = HEAD
    parts = [rect(hx, hy, hw, hh, hr, fill_head)]
    parts += [
        rect(*EAR_L, fill_head),
        rect(*EAR_R, fill_head),
        rect(*VISOR, fill_visor),
        rect(*STATUS, fill_status),
    ]
    return "\n".join(parts)


def svg_mark() -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108" role="img" aria-label="Vexia">
  <defs>
{gradient_def()}
  </defs>
  <rect x="0" y="0" width="108" height="108" rx="26" fill="url(#vexiaGradient)"/>
{glyph(WHITE, INDIGO_950, CYAN_400)}
</svg>
"""


def svg_mark_mono() -> str:
    """Single-colour mark with the visor punched out, for themed icons."""
    hx, hy, hw, hh, hr = HEAD
    vx, vy, vw, vh, vr = VISOR
    d = rounded_rect_path(hx, hy, hw, hh, hr) + " " + rounded_rect_path(vx, vy, vw, vh, vr)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108" role="img" aria-label="Vexia">
  <path fill="currentColor" fill-rule="evenodd" d="{d}"/>
  {rect(*EAR_L, fill='currentColor')}
  {rect(*EAR_R, fill='currentColor')}
</svg>
"""


def svg_app_icon() -> str:
    """512 px store/marketing icon: gradient plate, glyph inside the safe zone."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 108 108" role="img" aria-label="Vexia app icon">
  <defs>
{gradient_def()}
  </defs>
  <rect x="0" y="0" width="108" height="108" fill="url(#vexiaGradient)"/>
{glyph(WHITE, INDIGO_950, CYAN_400)}
</svg>
"""


def svg_lockup() -> str:
    """Horizontal lockup for README and press use; wordmark set in Inter."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="520" height="128" viewBox="0 0 520 128" role="img" aria-label="Vexia">
  <defs>
{gradient_def(x1=0, y1=0, x2=108, y2=108)}
  </defs>
  <g transform="translate(12 10) scale(1)">
    <rect x="0" y="0" width="108" height="108" rx="26" fill="url(#vexiaGradient)"/>
{glyph(WHITE, INDIGO_950, CYAN_400)}
  </g>
  <text x="146" y="76" font-family="Inter, 'Inter Tight', 'Helvetica Neue', Arial, sans-serif"
        font-size="62" font-weight="650" letter-spacing="-1.5" fill="{INK}">Vexia</text>
</svg>
"""


# ---------------------------------------------------------------- raster
def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def hex_rgb(value: str):
    value = value.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def gradient_plate(size: int, radius_ratio: float = 0.24) -> Image.Image:
    """Indigo to cyan diagonal plate, plus a rounded corner mask."""
    small = Image.new("RGB", (128, 128))
    px = small.load()
    for y in range(128):
        for x in range(128):
            t = (x + y) / 254
            if t < 0.62:
                px[x, y] = lerp(hex_rgb(INDIGO_600), hex_rgb(INDIGO_800), t / 0.62)
            else:
                px[x, y] = lerp(hex_rgb(INDIGO_800), hex_rgb(CYAN_400), (t - 0.62) / 0.38)
    plate = small.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size * 4 - 1, size * 4 - 1),
        radius=int(size * 4 * radius_ratio),
        fill=255,
    )
    plate.putalpha(mask.resize((size, size), Image.LANCZOS))
    return plate


def draw_glyph(img: Image.Image, size: int, scale: float, offset=(0.0, 0.0)):
    """Draw the robot head scaled from the 108-unit canvas onto `img`."""
    d = ImageDraw.Draw(img)
    unit = size / 108 * scale
    ox = (size - 108 * unit) / 2 + offset[0] * size
    oy = (size - 108 * unit) / 2 + offset[1] * size

    def box(geom):
        x, y, w, h, r = geom
        return (
            ox + x * unit,
            oy + y * unit,
            ox + (x + w) * unit,
            oy + (y + h) * unit,
        )

    for geom in (EAR_L, EAR_R, HEAD):
        x0, y0, x1, y1 = box(geom)
        d.rounded_rectangle((x0, y0, x1, y1), radius=geom[4] * unit, fill=WHITE)
    x0, y0, x1, y1 = box(VISOR)
    d.rounded_rectangle((x0, y0, x1, y1), radius=VISOR[4] * unit, fill=INDIGO_950)
    x0, y0, x1, y1 = box(STATUS)
    d.rounded_rectangle((x0, y0, x1, y1), radius=STATUS[4] * unit, fill=CYAN_400)


def png_mark(size: int) -> Image.Image:
    plate = gradient_plate(size)
    draw_glyph(plate, size, 1.0)
    return plate


def png_app_icon(size: int) -> Image.Image:
    img = Image.new("RGB", (128, 128))
    px = img.load()
    for y in range(128):
        for x in range(128):
            t = (x + y) / 254
            if t < 0.62:
                px[x, y] = lerp(hex_rgb(INDIGO_600), hex_rgb(INDIGO_800), t / 0.62)
            else:
                px[x, y] = lerp(hex_rgb(INDIGO_800), hex_rgb(CYAN_400), (t - 0.62) / 0.38)
    icon = img.resize((size, size), Image.LANCZOS).convert("RGBA")
    draw_glyph(icon, size, 0.72)  # keep inside the adaptive-icon safe zone
    return icon


def png_lockup(width: int, dark: bool) -> Image.Image:
    height = int(width * 128 / 520)
    img = Image.new("RGBA", (width, height), hex_rgb(SURFACE_DARK) + (255,) if dark else (255, 255, 255, 255))
    mark = png_mark(int(height * 0.84))
    img.alpha_composite(mark, (int(height * 0.09), int(height * 0.09)))
    font = load_font(int(height * 0.52), bold=True)
    d = ImageDraw.Draw(img)
    colour = "#E6EAF2" if dark else INK
    d.text((int(height * 1.16), height * 0.5), "Vexia", font=font, fill=colour, anchor="lm")
    return img


def load_font(size: int, bold: bool = False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


# ---------------------------------------------------------------- board
def board() -> Image.Image:
    w, h = 1600, 1320
    img = Image.new("RGB", (w, h), hex_rgb(SURFACE_DARK))
    d = ImageDraw.Draw(img)
    title = load_font(46, bold=True)
    label = load_font(22)
    small = load_font(18)

    d.text((64, 56), "Vexia — visual direction", font=title, fill="#E6EAF2")
    d.text((64, 118), "Precise tool · indigo to cyan · robot mark, one visor, no face", font=label, fill=SLATE_500)

    # marks on light and dark
    for i, size in enumerate((192, 96, 48, 24)):
        icon = png_mark(size)
        x = 64 + i * 220
        img.paste(icon, (x, 200), icon)
        d.text((x, 200 + 200), f"{size}px", font=small, fill=SLATE_500)

    lock = png_lockup(700, dark=True)
    img.paste(lock, (64, 470), lock)
    light = png_lockup(640, dark=False)
    img.paste(light, (860, 500), light)

    # palette
    swatches = [
        ("Indigo 600", INDIGO_600),
        ("Indigo 800", INDIGO_800),
        ("Indigo 950", INDIGO_950),
        ("Cyan 400", CYAN_400),
        ("Ink", INK),
        ("Slate 500", SLATE_500),
        ("Surface", SURFACE_DARK),
        ("Hairline", HAIRLINE_DARK),
    ]
    for i, (name, colour) in enumerate(swatches):
        x = 64 + (i % 4) * 380
        y = 700 + (i // 4) * 150
        d.rounded_rectangle((x, y, x + 340, y + 90), radius=16, fill=hex_rgb(colour))
        d.text((x, y + 104), name, font=small, fill=SLATE_500)
        d.text((x + 250, y + 104), colour, font=small, fill=SLATE_500)

    # type scale
    sizes = [("Display 34/40", 44), ("Title 22/28", 30), ("Body 16/24", 24), ("Caption 12/16", 18)]
    y = 1040
    for name, size in sizes:
        d.text((64, y), "The agent that does the work", font=load_font(size, bold=(size > 30)), fill="#E6EAF2")
        d.text((900, y + max(0, size // 2 - 6)), name, font=small, fill=SLATE_500)
        y += size + 32

    d.text((64, h - 56), "docs/design · generated by tools/vexia_brand.py", font=small, fill=SLATE_500)
    return img


def main() -> None:
    os.makedirs(OUT_SVG, exist_ok=True)

    files = {
        "vexia-mark.svg": svg_mark(),
        "vexia-mark-mono.svg": svg_mark_mono(),
        "vexia-app-icon.svg": svg_app_icon(),
        "vexia-lockup.svg": svg_lockup(),
    }
    for name, body in files.items():
        with open(os.path.join(OUT_SVG, name), "w", encoding="utf-8") as handle:
            handle.write(body)

    png_mark(512).save(os.path.join(OUT_PNG, "vexia-mark-512.png"))
    png_mark(192).save(os.path.join(OUT_PNG, "vexia-mark-192.png"))
    png_mark(96).save(os.path.join(OUT_PNG, "vexia-mark-96.png"))
    png_app_icon(512).save(os.path.join(OUT_PNG, "vexia-app-icon-512.png"))
    png_lockup(1200, dark=False).save(os.path.join(OUT_PNG, "vexia-lockup-light.png"))
    png_lockup(1200, dark=True).save(os.path.join(OUT_PNG, "vexia-lockup-dark.png"))

    board().save(OUT_BOARD)
    print("wrote", OUT_SVG, "and", OUT_BOARD)


if __name__ == "__main__":
    main()
