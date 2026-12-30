#!/usr/bin/env python3
"""Download and optimize official GTA 6 radio station logos from GTA Wiki (Fandom)."""

import io
import json
import os
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "logos"
CONTACT_SHEET_PATH = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "373144b3-7ca3-479b-b924-3955fa6a4214/scratch/logos_contact_sheet.png"
)

STATION_FILES = [
    ("flash_fm", "File:Radio flash fm.png"),
    ("vice_city_fm", "File:Radio vice city fm.png"),
    ("emotion_98_3", "File:Radio emotion.png"),
    ("v_rock", "File:Radio v rock.png"),
    ("vcrr", "File:Radio vcrr.png"),
    ("cocoteo_fm", "File:Radio cocoteo fm.png"),
    ("honey_fm", "File:Radio honey fm.png"),
    ("dirty_south_classics", "File:Radio dirty south classics.png"),
    ("circoloco", "File:Radio circoloco.png"),
    ("the_vault", "File:Radio thevault.jpg"),
    ("stockyard_fm", "File:Radio stockyard fm.png"),
    ("the_chamber", "File:Radio the chamber.png"),
    ("afrobank_fm", "File:Radio afrobank fm.png"),
    ("radio_la_ola", "File:Radio la ola.png"),
    ("worldwide_fm", "File:Radio worldwide fm.png"),
    ("leonida_jazz", "File:Radio leonida jazz.png"),
    ("back_country", "File:Radio back country.png"),
    ("gloriana_blues", "File:Radio gloriana blues.png"),
    ("thrillbilly_mud_club", "File:Radio mudclub.png"),
    ("radio_on_u", "File:Radio on u.png"),
    ("kaleidoscope_fm", "File:Radio kaleidoscope.png"),
    ("sniper_la_perle", "File:Radio laperle.jpg"),
    ("symphony_fm", "File:Radio symphony fm.png"),
]

FULL_BLEED_IDS = {"the_vault", "thrillbilly_mud_club", "sniper_la_perle"}


def fetch_fandom_urls(titles):
    q = urllib.parse.urlencode(
        {
            "action": "query",
            "titles": "|".join(titles),
            "prop": "imageinfo",
            "iiprop": "url",
            "format": "json",
        }
    )
    req = urllib.request.Request(
        f"https://gta.fandom.com/api.php?{q}",
        headers={"User-Agent": "Mozilla/5.0 (compatible; LeonidaRadioVI/1.0)"},
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        data = json.loads(r.read().decode("utf-8"))
    url_map = {}
    for page in data.get("query", {}).get("pages", {}).values():
        ii = page.get("imageinfo")
        if ii and ii[0].get("url"):
            url_map[page["title"]] = ii[0]["url"]
    return url_map


def trim_transparent_borders(im: Image.Image) -> Image.Image:
    alpha = im.getchannel("A")
    # Compute transparency ratio on a downsampled copy
    small = alpha.resize((64, 64))
    data = list(small.get_flattened_data())
    trans_ratio = sum(1 for a in data if a < 20) / len(data)
    if trans_ratio > 0.05:
        bbox = alpha.point(lambda p: 255 if p > 12 else 0).getbbox()
        if bbox:
            im = im.crop(bbox)
    return im


def build_contact_sheet(results):
    CONTACT_SHEET_PATH.parent.mkdir(parents=True, exist_ok=True)
    cols = 5
    rows = (len(results) + cols - 1) // cols
    cell_w, cell_h = 240, 260
    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (16, 17, 26, 255))
    draw = ImageDraw.Draw(sheet)

    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
    except OSError:
        font = ImageFont.load_default()

    for idx, (sid, out_path, w, h, lum) in enumerate(results):
        col = idx % cols
        row = idx // cols
        x0 = col * cell_w
        y0 = row * cell_h
        cx = x0 + cell_w // 2
        cy = y0 + 112
        r = 90

        # Draw dark circular medallion
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(24, 26, 38, 255), outline=(255, 64, 129, 220), width=3)

        logo = Image.open(out_path).convert("RGBA")
        if sid in FULL_BLEED_IDS:
            scale = max((r * 2) / logo.width, (r * 2) / logo.height)
            lw, lh = int(logo.width * scale), int(logo.height * scale)
            resized = logo.resize((lw, lh), Image.Resampling.LANCZOS)
            left = (lw - r * 2) // 2
            top = (lh - r * 2) // 2
            cropped = resized.crop((left, top, left + r * 2, top + r * 2))
            mask = Image.new("L", (r * 2, r * 2), 0)
            ImageDraw.Draw(mask).ellipse((0, 0, r * 2 - 1, r * 2 - 1), fill=255)
            sheet.paste(cropped, (cx - r, cy - r), mask)
        else:
            logo.thumbnail((int(r * 1.64), int(r * 1.64)), Image.Resampling.LANCZOS)
            sheet.alpha_composite(logo, (cx - logo.width // 2, cy - logo.height // 2))

        label = f"{sid}"
        sub = f"{w}x{h} lum={lum:.0f}"
        draw.text((x0 + 12, y0 + 212), label, fill=(245, 246, 250, 255), font=font)
        draw.text((x0 + 12, y0 + 232), sub, fill=(160, 168, 190, 255), font=font)

    sheet.convert("RGB").save(CONTACT_SHEET_PATH, format="PNG")
    print(f"Contact sheet saved: {CONTACT_SHEET_PATH}")


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    titles = [t for _, t in STATION_FILES]
    url_map = fetch_fandom_urls(titles)

    missing = [t for t in titles if t not in url_map]
    if missing:
        raise RuntimeError(f"Missing Fandom URLs: {missing}")

    results = []
    total_bytes = 0
    for sid, title in STATION_FILES:
        url = url_map[title]
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (compatible; LeonidaRadioVI/1.0)"},
        )
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read()

        im = Image.open(io.BytesIO(raw)).convert("RGBA")
        im = trim_transparent_borders(im)
        im.thumbnail((512, 512), Image.Resampling.LANCZOS)

        out_path = OUT_DIR / f"{sid}.webp"
        im.save(out_path, format="WEBP", quality=92, method=6)
        size_b = out_path.stat().st_size
        total_bytes += size_b

        # Compute opaque luminance
        small = im.resize((64, 64))
        opaque = [(r, g, b) for r, g, b, a in small.get_flattened_data() if a > 128]
        lum = sum(0.299 * r + 0.587 * g + 0.114 * b for r, g, b in opaque) / max(1, len(opaque))

        print(f"OK {sid:22s} -> {im.width:3d}x{im.height:<3d} {size_b/1024:5.1f} KB  lum={lum:5.1f}")
        results.append((sid, out_path, im.width, im.height, lum))

    print(f"\nDownloaded {len(results)}/23 logos ({total_bytes/1024:.1f} KB total)")
    build_contact_sheet(results)


if __name__ == "__main__":
    main()
