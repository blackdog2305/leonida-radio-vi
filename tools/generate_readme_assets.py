#!/usr/bin/env python3
"""Generate crisp README visual showcase assets for Leonida Radio VI into docs/."""

import html
import json
import subprocess
import sys
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
FULL_BLEED_IDS = {"thrillbilly_mud_club"}
FRAMED_SQUARE_IDS = {"the_vault", "sniper_la_perle"}
LIGHT_BACKING_IDS = {"symphony_fm", "worldwide_fm", "afrobank_fm"}


def build_hero_html() -> str:
    return """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@600;700&family=Outfit:wght@700;800;900&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1400px;
    height: 580px;
    overflow: hidden;
    background: #090a12;
    font-family: 'Inter', system-ui, sans-serif;
    color: #f5f6fa;
  }
  .canvas {
    position: relative;
    width: 1400px;
    height: 580px;
    overflow: hidden;
  }
  .bg {
    position: absolute;
    inset: 0;
    background: url('./assets/bg-gtavi.webp') center 24% / cover no-repeat;
    transform: scale(1.03);
    filter: saturate(1.12) contrast(1.05) brightness(0.72);
  }
  .scrim {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(52% 80% at 18% 50%, rgba(255, 46, 147, 0.24), transparent 72%),
      radial-gradient(42% 60% at 78% 18%, rgba(255, 176, 32, 0.2), transparent 68%),
      linear-gradient(90deg, rgba(9, 10, 18, 0.94) 0%, rgba(9, 10, 18, 0.84) 44%, rgba(9, 10, 18, 0.56) 72%, rgba(9, 10, 18, 0.78) 100%);
  }
  .accent-line {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 4px;
    background: linear-gradient(90deg, #ff2e93 0%, #ffb020 55%, #00e5cc 100%);
  }
  .layout {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: 580px 1fr;
    align-items: center;
    padding: 46px 54px;
    gap: 28px;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #00e5cc;
    text-transform: uppercase;
    margin-bottom: 18px;
  }
  .live-dot {
    width: 8px; height: 8px;
    border-radius: 50%;
    background: #ff2e93;
    box-shadow: 0 0 12px #ff2e93;
  }
  h1 {
    font-family: 'Outfit', sans-serif;
    font-size: 62px;
    font-weight: 900;
    line-height: 0.98;
    letter-spacing: 0.02em;
    text-shadow: 0 10px 30px rgba(0,0,0,0.55);
  }
  .vi {
    background: linear-gradient(135deg, #ff2e93 0%, #ffb020 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 0 18px rgba(255, 46, 147, 0.42));
  }
  .subtitle {
    margin-top: 18px;
    font-size: 19px;
    line-height: 1.48;
    color: #e4e7f2;
    max-width: 520px;
    text-shadow: 0 2px 12px rgba(0,0,0,0.65);
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    margin-top: 26px;
  }
  .pill {
    padding: 7px 13px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    background: rgba(255,255,255,0.09);
    border: 1px solid rgba(255,255,255,0.18);
    backdrop-filter: blur(8px);
    color: #f5f6fa;
  }
  .pill.highlight {
    background: rgba(255, 46, 147, 0.2);
    border-color: rgba(255, 46, 147, 0.55);
    color: #ffd6e9;
  }
  .url-bar {
    margin-top: 28px;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 11px 18px;
    border-radius: 12px;
    background: rgba(12, 13, 22, 0.84);
    border: 1px solid rgba(255, 176, 32, 0.45);
    box-shadow: 0 14px 34px rgba(0,0,0,0.45);
    font-family: 'JetBrains Mono', monospace;
    font-size: 14px;
    font-weight: 700;
    color: #ffd23f;
  }
  .url-icon {
    width: 10px; height: 10px;
    border-radius: 50%;
    background: #1db954;
    box-shadow: 0 0 10px #1db954;
  }
  /* Mockups stage */
  .mockups {
    position: relative;
    height: 460px;
    width: 100%;
  }
  .desktop-frame {
    position: absolute;
    top: 24px;
    left: 0;
    width: 632px;
    border-radius: 16px;
    background: #10121c;
    border: 1px solid rgba(255,255,255,0.22);
    overflow: hidden;
    box-shadow: 0 28px 70px rgba(0,0,0,0.72), 0 0 40px rgba(255, 46, 147, 0.16);
  }
  .browser-chrome {
    height: 28px;
    background: #181a28;
    border-bottom: 1px solid rgba(255,255,255,0.08);
    display: flex;
    align-items: center;
    padding: 0 12px;
    gap: 6px;
  }
  .dot { width: 9px; height: 9px; border-radius: 50%; }
  .d-r { background: #ff5f57; }
  .d-y { background: #febc2e; }
  .d-g { background: #28c840; }
  .chrome-url {
    margin-left: 10px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    color: #9ba1b8;
    background: rgba(0,0,0,0.28);
    padding: 3px 10px;
    border-radius: 999px;
  }
  .desktop-frame img {
    display: block;
    width: 100%;
    height: auto;
  }
  .phone-frame {
    position: absolute;
    right: -4px;
    bottom: -12px;
    width: 196px;
    border-radius: 30px;
    padding: 7px;
    background: linear-gradient(160deg, #2b2f45, #11131e);
    border: 1px solid rgba(255,255,255,0.28);
    box-shadow: 0 28px 65px rgba(0,0,0,0.82), 0 0 28px rgba(0, 229, 204, 0.16);
  }
  .phone-screen {
    border-radius: 23px;
    overflow: hidden;
    background: #0b0b10;
  }
  .phone-screen img {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="bg"></div>
    <div class="scrim"></div>
    <div class="accent-line"></div>
    <div class="layout">
      <div class="left">
        <div class="eyebrow"><span class="live-dot"></span>GTA VI · Vice City &amp; Leonida · Web &amp; PWA</div>
        <h1>LEONIDA<br/>RADIO <span class="vi">VI</span></h1>
        <p class="subtitle">As 23 estações musicais oficiais do GTA 6 com 846 músicas — direto no celular e no PC.</p>
        <div class="pills">
          <span class="pill highlight">23 Rádios Oficiais</span>
          <span class="pill">846 Músicas</span>
          <span class="pill">YouTube Music</span>
          <span class="pill">Spotify Connect</span>
          <span class="pill">Só Músicas</span>
        </div>
        <div class="url-bar">
          <span class="url-icon"></span>
          <span>blackdog2305.github.io/leonida-radio-vi</span>
        </div>
      </div>
      <div class="mockups">
        <div class="desktop-frame">
          <div class="browser-chrome">
            <span class="dot d-r"></span>
            <span class="dot d-y"></span>
            <span class="dot d-g"></span>
            <span class="chrome-url">blackdog2305.github.io/leonida-radio-vi/</span>
          </div>
          <img src="./docs/preview-desktop.png" alt="Desktop preview" />
        </div>
        <div class="phone-frame">
          <div class="phone-screen">
            <img src="./docs/preview-mobile.png" alt="Mobile preview" />
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""


def build_stations_wall_html(stations: list[dict]) -> str:
    cards = []
    for s in stations:
        sid = s["id"]
        p = s.get("accentPrimary", "#ff2e93")
        sec = s.get("accentSecondary", "#ffb020")
        is_full = sid in FULL_BLEED_IDS
        is_framed = sid in FRAMED_SQUARE_IDS
        is_light = sid in LIGHT_BACKING_IDS
        med_cls = "medallion"
        if is_light:
            med_cls += " is-light"
        elif is_framed:
            med_cls += " is-framed"
        img_cls = "cover" if is_full else ("framed" if is_framed else "contain")
        cards.append(
            f"""<div class="card" style="--a1:{html.escape(p)};--a2:{html.escape(sec)};">
  <div class="{med_cls}">
    <img class="{img_cls}" src="./assets/logos/{html.escape(sid)}.webp" alt="{html.escape(s['name'])}" />
  </div>
  <div class="st-name">{html.escape(s['name'])}</div>
  <div class="st-meta">{html.escape(s['frequency'])} · {len(s['tracks'])} faixas</div>
</div>"""
        )

    # 24th summary tile for symmetrical 6x4 grid
    total_tracks = sum(len(s["tracks"]) for s in stations)
    cards.append(
        f"""<div class="card summary-card">
  <div class="sum-num">{total_tracks}</div>
  <div class="sum-title">Músicas Oficiais</div>
  <div class="sum-sub">Só música · 24h ao vivo</div>
  <div class="sum-badge">ZERO COMERCIAIS</div>
</div>"""
    )

    cards_html = "\n".join(cards)
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=JetBrains+Mono:wght@600;700&family=Outfit:wght@700;800;900&display=swap" rel="stylesheet" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1400px;
    height: 880px;
    overflow: hidden;
    background: #090a12;
    font-family: 'Inter', system-ui, sans-serif;
    color: #f5f6fa;
  }}
  .canvas {{
    position: relative;
    width: 1400px;
    height: 880px;
    padding: 36px 42px 34px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }}
  .bg {{
    position: absolute;
    inset: 0;
    background: url('./assets/bg-gtavi.webp') center 22% / cover no-repeat;
    filter: saturate(1.05) brightness(0.4) blur(3px);
    transform: scale(1.04);
  }}
  .scrim {{
    position: absolute;
    inset: 0;
    background:
      radial-gradient(60% 50% at 18% 12%, rgba(255,46,147,0.18), transparent 70%),
      radial-gradient(50% 50% at 88% 85%, rgba(255,176,32,0.16), transparent 72%),
      linear-gradient(180deg, rgba(10,11,19,0.72) 0%, rgba(9,10,16,0.88) 100%);
  }}
  .header, .grid {{ position: relative; z-index: 2; }}
  .header {{
    display: flex;
    align-items: center;
    justify-content: space-between;
  }}
  .title-wrap h2 {{
    font-family: 'Outfit', sans-serif;
    font-size: 32px;
    font-weight: 900;
    letter-spacing: 0.04em;
  }}
  .title-wrap h2 span {{
    color: #ff2e93;
  }}
  .title-wrap p {{
    margin-top: 4px;
    font-size: 14px;
    color: #c2c8dc;
  }}
  .badge {{
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #ffd23f;
    background: rgba(255, 176, 32, 0.14);
    border: 1px solid rgba(255, 176, 32, 0.45);
    padding: 9px 16px;
    border-radius: 999px;
  }}
  .grid {{
    flex: 1;
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    grid-template-rows: repeat(4, 1fr);
    gap: 14px;
  }}
  .card {{
    background: rgba(16, 18, 29, 0.8);
    border: 1px solid rgba(255, 255, 255, 0.11);
    border-radius: 18px;
    padding: 14px 10px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    backdrop-filter: blur(12px);
    box-shadow: 0 12px 26px rgba(0,0,0,0.34);
  }}
  .medallion {{
    width: 102px;
    height: 102px;
    border-radius: 50%;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(
      circle at 50% 44%,
      color-mix(in srgb, var(--a1) 34%, rgba(34, 36, 52, 0.9)) 0%,
      rgba(13, 14, 22, 0.94) 72%,
      rgba(8, 9, 14, 0.98) 100%
    );
    border: 2.5px solid color-mix(in srgb, var(--a1) 75%, var(--a2));
    box-shadow: 0 8px 20px rgba(0,0,0,0.5), 0 0 18px color-mix(in srgb, var(--a1) 24%, transparent);
    margin-bottom: 10px;
  }}
  .medallion.is-light {{
    background: radial-gradient(
      circle at 50% 48%,
      rgba(246, 248, 255, 0.95) 0%,
      rgba(218, 224, 240, 0.88) 66%,
      color-mix(in srgb, var(--a1) 42%, rgba(30, 32, 46, 0.92)) 100%
    );
  }}
  .medallion.is-framed {{
    background: radial-gradient(
      circle at 50% 48%,
      color-mix(in srgb, var(--a1) 44%, rgba(20, 21, 32, 0.95)) 0%,
      rgba(10, 11, 18, 0.98) 78%
    );
  }}
  .medallion img.contain {{
    width: 78%;
    height: 78%;
    object-fit: contain;
    filter: drop-shadow(0 3px 6px rgba(0,0,0,0.45));
  }}
  .medallion.is-light img.contain {{
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.18));
  }}
  .medallion img.cover {{
    width: 100%;
    height: 100%;
    object-fit: cover;
  }}
  .medallion img.framed {{
    width: 68%;
    height: 68%;
    object-fit: contain;
    border-radius: 10px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.55);
  }}
  .st-name {{
    font-family: 'Outfit', sans-serif;
    font-size: 13.5px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.15;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .st-meta {{
    margin-top: 3px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10.5px;
    color: #aeb5cc;
  }}
  .summary-card {{
    background: linear-gradient(145deg, rgba(255, 46, 147, 0.34) 0%, rgba(255, 176, 32, 0.24) 100%);
    border: 1.5px solid rgba(255, 176, 32, 0.62);
    box-shadow: 0 12px 30px rgba(255, 46, 147, 0.22);
  }}
  .sum-num {{
    font-family: 'Outfit', sans-serif;
    font-size: 56px;
    font-weight: 900;
    line-height: 1;
    background: linear-gradient(180deg, #ffffff 10%, #ffd23f 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }}
  .sum-title {{
    margin-top: 6px;
    font-family: 'Outfit', sans-serif;
    font-size: 16px;
    font-weight: 800;
    color: #ffffff;
  }}
  .sum-sub {{
    margin-top: 4px;
    font-size: 11.5px;
    color: #f0e6f5;
  }}
  .sum-badge {{
    margin-top: 12px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(10, 11, 18, 0.62);
    border: 1px solid rgba(255,255,255,0.28);
    color: #ffffff;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <div class="bg"></div>
    <div class="scrim"></div>
    <div class="header">
      <div class="title-wrap">
        <h2>AS <span>23 ESTAÇÕES</span> MUSICAIS OFICIAIS</h2>
        <p>Logos oficiais do GTA 6 · Seleção direta sem talk shows e sem comerciais</p>
      </div>
      <div class="badge">{total_tracks} MÚSICAS · 100% RESOLVIDAS · SEM COMERCIAIS</div>
    </div>
    <div class="grid">
      {cards_html}
    </div>
  </div>
</body>
</html>"""


def wait_all_images(page):
    page.evaluate(
        """async () => {
            if (document.fonts && document.fonts.ready) await document.fonts.ready;
            const imgs = Array.from(document.querySelectorAll('img'));
            imgs.forEach(img => { if (img.loading === 'lazy') img.loading = 'eager'; });
            await Promise.all(imgs.map(img =>
                img.complete ? Promise.resolve() : new Promise(res => { img.onload = res; img.onerror = res; })
            ));
        }"""
    )


def optimize_png(path: Path):
    im = Image.open(path)
    im.save(path, format="PNG", optimize=True)


def main():
    DOCS.mkdir(parents=True, exist_ok=True)
    with open(ROOT / "data" / "stations.json", encoding="utf-8") as f:
        stations = json.load(f)

    tmp_hero = ROOT / ".tmp_hero_banner.html"
    tmp_wall = ROOT / ".tmp_stations_wall.html"
    tmp_hero.write_text(build_hero_html(), encoding="utf-8")
    tmp_wall.write_text(build_stations_wall_html(stations), encoding="utf-8")

    proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", "8766", "--bind", "127.0.0.1"],
        cwd=str(ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        time.sleep(0.8)
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # 1. Desktop main preview (1440x900)
            dp = browser.new_page(viewport={"width": 1440, "height": 900})
            dp.goto("http://127.0.0.1:8766/", wait_until="networkidle", timeout=25000)
            wait_all_images(dp)
            dp.wait_for_timeout(450)
            dp.screenshot(path=str(DOCS / "preview-desktop.png"), full_page=False)

            # 2. Desktop tracklist preview (Vice City FM + Músicas tab)
            dp.locator("#stationGrid .station-tile", has_text="Vice City FM").first.click()
            dp.wait_for_timeout(350)
            dp.locator("#tabTracks").click()
            wait_all_images(dp)
            dp.wait_for_timeout(350)
            dp.screenshot(path=str(DOCS / "preview-desktop-tracks.png"), full_page=False)
            dp.close()

            # 3. Mobile main preview (390x844 @2x)
            mp = browser.new_page(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
            )
            mp.goto("http://127.0.0.1:8766/", wait_until="networkidle", timeout=25000)
            wait_all_images(mp)
            mp.wait_for_timeout(450)
            mp.screenshot(path=str(DOCS / "preview-mobile.png"), full_page=False)

            # 4. Mobile stations drawer preview
            mp.locator("#btnMobileStations").click()
            mp.wait_for_timeout(350)
            wait_all_images(mp)
            mp.wait_for_timeout(300)
            mp.screenshot(path=str(DOCS / "preview-mobile-stations.png"), full_page=False)
            mp.close()

            # 5. Hero banner (1400x580)
            hp = browser.new_page(viewport={"width": 1400, "height": 580})
            hp.goto("http://127.0.0.1:8766/.tmp_hero_banner.html", wait_until="networkidle", timeout=25000)
            wait_all_images(hp)
            hp.wait_for_timeout(400)
            hp.screenshot(path=str(DOCS / "hero-banner.png"), full_page=False)
            hp.close()

            # 6. 23-Station visual wall (1400x880)
            wp = browser.new_page(viewport={"width": 1400, "height": 880})
            wp.goto("http://127.0.0.1:8766/.tmp_stations_wall.html", wait_until="networkidle", timeout=25000)
            wait_all_images(wp)
            wp.wait_for_timeout(400)
            wp.screenshot(path=str(DOCS / "stations-wall.png"), full_page=False)
            wp.close()

            browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=5)
        tmp_hero.unlink(missing_ok=True)
        tmp_wall.unlink(missing_ok=True)

    total_kb = 0
    for name in [
        "hero-banner.png",
        "preview-desktop.png",
        "preview-desktop-tracks.png",
        "preview-mobile.png",
        "preview-mobile-stations.png",
        "stations-wall.png",
    ]:
        out = DOCS / name
        optimize_png(out)
        kb = out.stat().st_size / 1024
        total_kb += kb
        im = Image.open(out)
        print(f"OK {name:28s} {im.width}x{im.height}  {kb:6.1f} KB")
    print(f"Total docs/ size: {total_kb/1024:.2f} MB")


if __name__ == "__main__":
    main()
