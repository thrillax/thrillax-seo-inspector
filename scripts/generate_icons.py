#!/usr/bin/env python3
"""Generate simple Thrillax SEO Inspector icons."""

from pathlib import Path

from PIL import Image, ImageDraw

NAVY = (0x36, 0x2F, 0x53, 255)
SKY = (0x50, 0xB0, 0xE3, 255)
WHITE = (255, 255, 255, 255)

SIZES = (16, 32, 48, 128)
OUT = Path(__file__).resolve().parents[1] / "icons"


def draw_icon(size: int) -> Image.Image:
    scale = 8
    canvas = size * scale
    img = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    radius = int(canvas * 0.22)
    draw.rounded_rectangle((0, 0, canvas - 1, canvas - 1), radius=radius, fill=NAVY)

    cx = canvas * 0.44
    cy = canvas * 0.42
    outer = canvas * 0.24
    inner = canvas * 0.145
    ring = max(scale, int(canvas * 0.055))

    draw.ellipse((cx - outer, cy - outer, cx + outer, cy + outer), fill=SKY)
    draw.ellipse((cx - inner, cy - inner, cx + inner, cy + inner), fill=NAVY)
    draw.ellipse(
        (cx - inner + ring * 0.15, cy - inner + ring * 0.15, cx + inner - ring * 0.15, cy + inner - ring * 0.15),
        outline=WHITE,
        width=max(1, int(scale * 0.6)),
    )

    handle_w = canvas * 0.075
    x1 = cx + outer * 0.62
    y1 = cy + outer * 0.62
    x2 = canvas * 0.78
    y2 = canvas * 0.78
    draw.line((x1, y1, x2, y2), fill=SKY, width=int(handle_w * 1.7))
    draw.ellipse((x2 - handle_w, y2 - handle_w, x2 + handle_w, y2 + handle_w), fill=SKY)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        draw_icon(size).save(OUT / f"icon{size}.png", format="PNG")


if __name__ == "__main__":
    main()
