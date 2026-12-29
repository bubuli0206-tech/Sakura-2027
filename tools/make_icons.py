#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""사주풀이 PWA 앱 아이콘 생성 — 먹색 바탕 · 금색 테두리 · 붉은 낙관 命.

    python3 tools/make_icons.py

출력: icons/icon-192.png, icon-512.png, apple-touch-icon.png(180), icon-maskable-512.png
"""
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(ROOT, "icons")

INK = (21, 22, 31, 255)
INK_TOP = (29, 31, 46, 255)
INK_BOT = (15, 16, 24, 255)
GOLD = (201, 162, 75, 255)
GOLD_SOFT = (224, 189, 110, 255)
PAPER = (246, 241, 230, 255)
SEAL = (178, 58, 47, 255)
SEAL_HI = (198, 70, 56, 255)
SEAL_LO = (150, 44, 36, 255)

FONT_CANDIDATES = [
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf",
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf",
    "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSerifCJK-Regular.ttc",
]


def find_font():
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            return p
    raise SystemExit("CJK 폰트를 찾지 못했습니다.")


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return m


def vertical_gradient(size, top, bottom):
    img = Image.new("RGBA", (size, size))
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        for x in range(size):
            px[x, y] = (r, g, b, 255)
    return img


def radial_glow(size, center, radius, color):
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = glow.load()
    cx, cy = center
    for y in range(max(0, cy - radius), min(size, cy + radius)):
        for x in range(max(0, cx - radius), min(size, cx + radius)):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / radius
            if d < 1:
                a = int(color[3] * (1 - d) ** 2)
                px[x, y] = (color[0], color[1], color[2], a)
    return glow


def add_grain(img, strength=7, seed=7):
    rnd = random.Random(seed)
    px = img.load()
    w, h = img.size
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            n = rnd.randint(-strength, strength)
            r, g, b, a = px[x, y]
            px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)), a)
    return img


def draw_seal(base, size, side, radius, font_path):
    """붉은 낙관(命)을 가운데 그린다."""
    cx = size // 2
    top = cx - side // 2

    # 그림자
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((top + 6, top + 14, top + side + 6, top + side + 14), radius=radius, fill=(0, 0, 0, 150))
    shadow = shadow.filter(ImageFilter.GaussianBlur(20))
    base.alpha_composite(shadow)

    # 낙관 몸체 (위에서 아래로 살짝 그라데이션)
    seal = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    spx = seal.load()
    for y in range(side):
        t = y / (side - 1)
        if t < 0.5:
            u = t / 0.5
            c = tuple(int(SEAL_HI[i] + (SEAL[i] - SEAL_HI[i]) * u) for i in range(3))
        else:
            u = (t - 0.5) / 0.5
            c = tuple(int(SEAL[i] + (SEAL_LO[i] - SEAL[i]) * u) for i in range(3))
        for x in range(side):
            spx[x, y] = (c[0], c[1], c[2], 255)
    mask = rounded_mask(side, radius)
    base.paste(seal, (top, top), mask)

    d = ImageDraw.Draw(base)
    # 안쪽 종이빛 얇은 테두리
    inset = max(8, side // 24)
    d.rounded_rectangle((top + inset, top + inset, top + side - inset, top + side - inset),
                        radius=max(6, radius - inset), outline=(246, 241, 230, 105), width=max(3, side // 90))

    # 命 글자
    font_size = int(side * 0.66)
    font = ImageFont.truetype(font_path, font_size)
    cx = size // 2
    cy = size // 2
    # 중심 보정 (실제 글리프 바운딩박스 기준)
    try:
        bbox = font.getbbox("命")
        gw = bbox[2] - bbox[0]
        gh = bbox[3] - bbox[1]
        tx = cx - gw // 2 - bbox[0]
        ty = cy - gh // 2 - bbox[1]
    except Exception:
        tx, ty = cx, cy
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        d.text((tx + dx, ty + dy), "命", font=font, fill=PAPER)
    d.text((tx, ty), "命", font=font, fill=PAPER)


def make_icon(size, font_path, maskable=False):
    # 고해상도(2x)로 그린 뒤 줄인다
    hi = max(size * 2, 1024)
    base = vertical_gradient(hi, INK_TOP, INK_BOT)
    base.alpha_composite(radial_glow(hi, (hi // 2, int(hi * 0.46)), int(hi * 0.52), (70, 62, 110, 70)))
    add_grain(base, 6)

    d = ImageDraw.Draw(base)
    if maskable:
        # 마스커블: 안전 영역(가운데 80%) 안에 금색 원과 낙관만
        r = int(hi * 0.30)
        c = hi // 2
        d.ellipse((c - r, c - r, c + r, c + r), outline=GOLD, width=max(5, hi // 110))
        draw_seal(base, hi, int(hi * 0.38), int(hi * 0.055), font_path)
    else:
        # 이중 금색 프레임
        inset = int(hi * 0.062)
        d.rounded_rectangle((inset, inset, hi - inset, hi - inset),
                            radius=int(hi * 0.115), outline=GOLD, width=max(6, int(hi * 0.014)))
        inset2 = inset + int(hi * 0.028)
        d.rounded_rectangle((inset2, inset2, hi - inset2, hi - inset2),
                            radius=int(hi * 0.09), outline=(246, 241, 230, 70), width=max(2, int(hi * 0.003)))
        # 네 모서리 작은 금색 점
        for px_, py_ in ((inset, inset), (hi - inset, inset), (inset, hi - inset), (hi - inset, hi - inset)):
            rr = max(5, int(hi * 0.011))
            d.ellipse((px_ - rr, py_ - rr, px_ + rr, py_ + rr), fill=GOLD_SOFT)
        draw_seal(base, hi, int(hi * 0.44), int(hi * 0.06), font_path)

    out = base.convert("RGB").resize((size, size), Image.LANCZOS)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    font_path = find_font()
    make_icon(512, font_path, maskable=False).save(os.path.join(OUT, "icon-512.png"), optimize=True)
    make_icon(192, font_path, maskable=False).save(os.path.join(OUT, "icon-192.png"), optimize=True)
    make_icon(180, font_path, maskable=False).save(os.path.join(OUT, "apple-touch-icon.png"), optimize=True)
    make_icon(512, font_path, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"), optimize=True)
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
