#!/usr/bin/env python3
"""
Pre-resolves official YouTube Music / YouTube video IDs for all 846 songs across
the 23 music-only GTA 6 radio stations using the InnerTube client configurations
from https://github.com/Lelonio/Square (WEB 2.20260114.08.00 + WEB_REMIX 1.20260114.03.00).
"""
import json
import os
import re
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

SRC_PATH = "/home/antigravity/leonida-radio-app/app/src/main/assets/stations.json"
OUT_PATH = "/home/antigravity/leonida-radio-web/data/stations.json"
CACHE_PATH = "/home/antigravity/leonida-radio-web/tools/resolve_cache.json"

UA_SQUARE = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0"

cache_lock = threading.Lock()


def parse_len(s: str) -> int:
    if not s:
        return 0
    parts = [p for p in s.strip().split(":") if p.isdigit()]
    if len(parts) == 2:
        return int(parts[0]) * 60 + int(parts[1])
    if len(parts) == 3:
        return int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
    return 0


def primary_artist(artist: str) -> str:
    return artist.split("/")[0].strip() if artist else ""


def score_candidate(title: str, channel: str, dur: int, target_title: str, target_artist: str, target_dur: int) -> int:
    t = title.lower()
    c = channel.lower()
    tt = target_title.lower()
    ta = target_artist.lower()
    score = 0

    if "- topic" in c:
        score += 65
    if ta and len(ta) >= 3 and ta in c:
        score += 46
    if "official audio" in t:
        score += 44
    elif "audio" in t:
        score += 18
    if "official video" in t or "official hd" in t or "official music video" in t:
        score += 28
    if "visualizer" in t:
        score += 25
    if "lyric" in t:
        score += 12
    if "remaster" in t:
        score += 6
    if tt and len(tt) >= 3 and tt in t:
        score += 26
    if ta and len(ta) >= 3 and ta in t:
        score += 20

    if dur > 0 and target_dur > 0:
        diff = abs(dur - target_dur)
        if diff <= 12:
            score += 36
        elif diff <= 30:
            score += 24
        elif diff <= 45:
            score += 15
        elif diff <= 90:
            score += 4
        elif diff > 180:
            score -= 26

    penalties = ("karaoke", "cover", "slowed", "reverb", "8d", "reaction", "tutorial", "nightcore", "full album", "hour loop", "instrumental", "8-bit", "chipmunk", "sped up", "parody")
    for w in penalties:
        if w in t and w not in tt:
            score -= 48
    if ("live" in t or "concert" in t or "tour" in t) and "live" not in tt:
        score -= 30
    if "remix" in t and "remix" not in tt:
        score -= 24
    if "edit" in t and "edit" not in tt:
        score -= 14

    return score


def search_yt_web(query: str, target_title: str, target_artist: str, target_dur: int, max_sec: int) -> list[dict]:
    url = "https://www.youtube.com/youtubei/v1/search?prettyPrint=false"
    payload = {
        "context": {
            "client": {
                "clientName": "WEB",
                "clientVersion": "2.20260114.08.00",
                "hl": "en",
                "gl": "BR",
            }
        },
        "query": query,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "User-Agent": UA_SQUARE,
            "Origin": "https://www.youtube.com",
            "Referer": "https://www.youtube.com/",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    data = json.loads(urllib.request.urlopen(req, timeout=12).read().decode("utf-8"))
    found = {}

    def walk(o):
        if isinstance(o, dict):
            if "videoRenderer" in o:
                vr = o["videoRenderer"]
                vid = vr.get("videoId", "")
                if len(vid) == 11 and vid not in found:
                    title = "".join(r.get("text", "") for r in vr.get("title", {}).get("runs", []))
                    channel = "".join(r.get("text", "") for r in vr.get("ownerText", {}).get("runs", []))
                    if not channel:
                        channel = "".join(r.get("text", "") for r in vr.get("longBylineText", {}).get("runs", []))
                    ln = vr.get("lengthText", {}).get("simpleText", "")
                    dur = parse_len(ln)
                    if 45 <= dur <= max_sec:
                        found[vid] = {
                            "id": vid,
                            "dur": dur,
                            "score": score_candidate(title, channel, dur, target_title, target_artist, target_dur),
                        }
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(data)
    return sorted(found.values(), key=lambda x: x["score"], reverse=True)


def search_ytm_web_remix(query: str, target_title: str, target_artist: str, target_dur: int, max_sec: int) -> list[dict]:
    url = "https://music.youtube.com/youtubei/v1/search?prettyPrint=false"
    payload = {
        "context": {
            "client": {
                "clientName": "WEB_REMIX",
                "clientVersion": "1.20260114.03.00",
                "hl": "en",
                "gl": "BR",
            }
        },
        "query": query,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "User-Agent": UA_SQUARE,
            "X-Goog-Api-Format-Version": "1",
            "X-YouTube-Client-Name": "67",
            "X-YouTube-Client-Version": "1.20260114.03.00",
            "X-Origin": "https://music.youtube.com",
            "Origin": "https://music.youtube.com",
            "Referer": "https://music.youtube.com/",
        },
    )
    data = json.loads(urllib.request.urlopen(req, timeout=12).read().decode("utf-8"))
    found = {}

    def walk(o):
        if isinstance(o, dict):
            if "musicResponsiveListItemRenderer" in o:
                r = o["musicResponsiveListItemRenderer"]
                vid = r.get("playlistItemData", {}).get("videoId", "")
                if len(vid) == 11 and vid not in found:
                    cols = r.get("flexColumns", [])
                    t0 = "".join(x.get("text", "") for x in cols[0].get("musicResponsiveListItemFlexColumnRenderer", {}).get("text", {}).get("runs", [])) if cols else ""
                    t1 = "".join(x.get("text", "") for x in cols[1].get("musicResponsiveListItemFlexColumnRenderer", {}).get("text", {}).get("runs", [])) if len(cols) > 1 else ""
                    if "Episode" in t1:
                        return
                    dur_m = re.search(r"(\d{1,2}:\d{2}(?::\d{2})?)", t1)
                    dur = parse_len(dur_m.group(1)) if dur_m else target_dur
                    if 45 <= dur <= max_sec:
                        bonus = 10 if "Song" in t1 else 0
                        found[vid] = {
                            "id": vid,
                            "dur": dur,
                            "score": score_candidate(t0, t1, dur, target_title, target_artist, target_dur) + bonus,
                        }
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(data)
    return sorted(found.values(), key=lambda x: x["score"], reverse=True)


def resolve_one(artist: str, title: str, target_dur: int, is_classical: bool) -> dict:
    pa = primary_artist(artist)
    max_sec = 1800 if is_classical else 900
    queries = [
        f"{pa} {title} official audio",
        f"{pa} {title}",
    ]
    cands = []
    for q_idx, q in enumerate(queries):
        for attempt in range(2):
            try:
                res = search_yt_web(q, title, pa, target_dur, max_sec)
                if res:
                    cands.extend(res)
                    break
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    time.sleep(1.5 * (attempt + 1))
                else:
                    break
            except Exception:
                time.sleep(0.5)
        if len(cands) >= 3 and cands[0]["score"] >= 80:
            break
        if q_idx == 0 and cands:
            # Already have solid candidates from official audio search
            if cands[0]["score"] >= 55 and len(cands) >= 2:
                break

    if not cands:
        try:
            cands.extend(search_ytm_web_remix(f"{pa} {title}", title, pa, target_dur, max_sec))
        except Exception:
            pass

    # Deduplicate keeping highest score per videoId
    best = {}
    for c in cands:
        vid = c["id"]
        if vid not in best or c["score"] > best[vid]["score"]:
            best[vid] = c
    ranked = sorted(best.values(), key=lambda x: x["score"], reverse=True)[:3]

    if not ranked:
        return {"ids": [], "dur": target_dur}
    return {
        "ids": [c["id"] for c in ranked],
        "dur": ranked[0]["dur"] if ranked[0]["dur"] >= 45 else target_dur,
    }


def main():
    raw_stations = json.load(open(SRC_PATH, encoding="utf-8"))
    music_stations = [s for s in raw_stations if not s.get("isTalkStation")]
    print(f"Loaded {len(music_stations)} music-only stations (excluded {len(raw_stations) - len(music_stations)} talk stations).")

    os.makedirs(os.path.dirname(CACHE_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)

    cache = {}
    if os.path.exists(CACHE_PATH):
        cache = json.load(open(CACHE_PATH, encoding="utf-8"))

    # Collect unique (artist, title) tasks
    tasks = {}
    for s in music_stations:
        is_classical = s["id"] == "symphony_fm"
        for t in s["tracks"]:
            key = f"{primary_artist(t['artist']).lower()}|{t['title'].lower()}"
            if key not in cache or not cache[key].get("ids"):
                tasks[key] = (t["artist"], t["title"], t["durationSec"], is_classical)

    print(f"Unique tracks needing resolution: {len(tasks)} (cached: {len(cache)})")
    t0 = time.time()

    def run_batch(todo_dict, workers):
        done = 0
        total = len(todo_dict)
        with ThreadPoolExecutor(max_workers=workers) as ex:
            futs = {
                ex.submit(resolve_one, a, ti, dur, cls): key
                for key, (a, ti, dur, cls) in todo_dict.items()
            }
            for fut in as_completed(futs):
                key = futs[fut]
                res = fut.result()
                with cache_lock:
                    cache[key] = res
                    done += 1
                    if done % 50 == 0 or done == total:
                        print(f"  Progress: {done}/{total} ({time.time() - t0:.1f}s)")
                        with open(CACHE_PATH, "w", encoding="utf-8") as cf:
                            json.dump(cache, cf, ensure_ascii=False)

    if tasks:
        run_batch(tasks, workers=14)

    # Second retry pass for any unresolved tracks with gentler concurrency
    missing = {k: v for k, v in tasks.items() if not cache.get(k, {}).get("ids")}
    if missing:
        print(f"Retrying {len(missing)} unresolved tracks with lower concurrency...")
        time.sleep(2.0)
        run_batch(missing, workers=4)

    # Save final cache
    with open(CACHE_PATH, "w", encoding="utf-8") as cf:
        json.dump(cache, cf, ensure_ascii=False)

    # Build slim, music-only stations.json for web deployment (no full-station video IDs)
    out_stations = []
    total_tracks = 0
    resolved_tracks = 0
    unresolved_list = []
    for s in music_stations:
        out_tracks = []
        for idx, t in enumerate(s["tracks"]):
            key = f"{primary_artist(t['artist']).lower()}|{t['title'].lower()}"
            info = cache.get(key, {"ids": [], "dur": t["durationSec"]})
            ids = info.get("ids", [])
            dur = info.get("dur") or t["durationSec"]
            total_tracks += 1
            if ids:
                resolved_tracks += 1
            else:
                unresolved_list.append(f"{s['id']}: {t['title']} - {t['artist']}")
            out_tracks.append({
                "i": idx,
                "t": t["title"],
                "a": t["artist"],
                "d": int(dur),
                "ids": ids,
            })
        out_stations.append({
            "id": s["id"],
            "name": s["name"],
            "frequency": s["frequency"],
            "genre": s["genre"],
            "category": s["category"],
            "hosts": s["hosts"],
            "tagline": s["tagline"],
            "accentPrimary": s["accentPrimary"],
            "accentSecondary": s["accentSecondary"],
            "logoStyle": s["logoStyle"],
            "tracks": out_tracks,
        })

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(out_stations, f, ensure_ascii=False, separators=(",", ":"))

    pct = (resolved_tracks / total_tracks * 100.0) if total_tracks else 0.0
    print(f"\nDONE in {time.time() - t0:.1f}s!")
    print(f"Stations: {len(out_stations)} | Tracks: {total_tracks} | Resolved: {resolved_tracks} ({pct:.2f}%)")
    print(f"Output size: {os.path.getsize(OUT_PATH)} bytes -> {OUT_PATH}")
    if unresolved_list:
        print(f"Unresolved ({len(unresolved_list)}):")
        for u in unresolved_list[:20]:
            print("  -", u)


if __name__ == "__main__":
    main()
