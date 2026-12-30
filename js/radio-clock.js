/**
 * Continuous live broadcast clock simulating all 23 GTA 6 music stations simultaneously.
 */

function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RadioBroadcastClock {
  constructor(mode = 'RANDOM_SESSION') {
    this.mode = mode;
    this.sessionSeed = Math.floor(Math.random() * 0xffffffff) >>> 0;
    this.sessionStartMs = Date.now();
    this.shuffledCache = new Map();
    this.offsetCache = new Map();
    this.manualShiftSec = new Map();
  }

  setMode(mode) {
    this.mode = mode === 'WORLD_CLOCK_24H' ? 'WORLD_CLOCK_24H' : 'RANDOM_SESSION';
  }

  randomizeSession() {
    this.sessionSeed = Math.floor(Math.random() * 0xffffffff) >>> 0;
    this.sessionStartMs = Date.now();
    this.shuffledCache.clear();
    this.offsetCache.clear();
    this.manualShiftSec.clear();
  }

  getShuffledPlaylist(station) {
    if (!station || !station.tracks?.length) return [];
    if (this.shuffledCache.has(station.id)) {
      return this.shuffledCache.get(station.id);
    }
    const rng = mulberry32((hashStr(station.id) ^ this.sessionSeed) >>> 0);
    const arr = station.tracks.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    this.shuffledCache.set(station.id, arr);
    return arr;
  }

  getBaseOffset(station, totalSec) {
    if (totalSec <= 0) return 0;
    if (this.offsetCache.has(station.id)) return this.offsetCache.get(station.id);
    const rng = mulberry32((hashStr(station.id) * 31 ^ (this.sessionSeed >>> 3)) >>> 0);
    const off = Math.floor(rng() * totalSec);
    this.offsetCache.set(station.id, off);
    return off;
  }

  getContinuousOffsetSec(station, nowMs = Date.now()) {
    const playlist = this.getShuffledPlaylist(station);
    const totalSec = playlist.reduce((acc, t) => acc + Math.max(1, t.d || 210), 0) || 1;
    const shift = this.manualShiftSec.get(station.id) || 0;
    let raw = 0;
    if (this.mode === 'WORLD_CLOCK_24H') {
      raw = Math.floor(nowMs / 1000) + (hashStr(station.id) % totalSec) + shift;
    } else {
      const elapsed = Math.max(0, Math.floor((nowMs - this.sessionStartMs) / 1000));
      raw = this.getBaseOffset(station, totalSec) + elapsed + shift;
    }
    return ((raw % totalSec) + totalSec) % totalSec;
  }

  getCurrentSlot(station, nowMs = Date.now()) {
    const playlist = this.getShuffledPlaylist(station);
    if (!playlist.length) return null;
    const offset = this.getContinuousOffsetSec(station, nowMs);
    let cursor = 0;
    for (let i = 0; i < playlist.length; i++) {
      const track = playlist[i];
      const dur = Math.max(1, track.d || 210);
      if (offset < cursor + dur || i === playlist.length - 1) {
        let inside = Math.min(dur - 1, Math.max(0, offset - cursor));
        let chosenIdx = i;
        if (dur - inside < 10 && playlist.length > 1) {
          chosenIdx = (i + 1) % playlist.length;
          inside = 0;
        }
        const chosenTrack = playlist[chosenIdx];
        const chosenDur = Math.max(1, chosenTrack.d || 210);
        const upcoming = [];
        for (let k = 1; k <= Math.min(6, playlist.length - 1); k++) {
          upcoming.push(playlist[(chosenIdx + k) % playlist.length]);
        }
        return {
          stationId: station.id,
          orderIndex: chosenIdx,
          track: chosenTrack,
          startOffsetSec: inside,
          remainingSec: chosenDur - inside,
          upcoming
        };
      }
      cursor += dur;
    }
    return null;
  }

  advanceToNextTrack(station, nowMs = Date.now()) {
    const slot = this.getCurrentSlot(station, nowMs);
    if (!slot) return null;
    const prev = this.manualShiftSec.get(station.id) || 0;
    this.manualShiftSec.set(station.id, prev + Math.max(1, slot.remainingSec));
    return this.getCurrentSlot(station, nowMs);
  }

  jumpToRandomMoment(station, nowMs = Date.now()) {
    const playlist = this.getShuffledPlaylist(station);
    const totalSec = playlist.reduce((acc, t) => acc + Math.max(1, t.d || 210), 0) || 1;
    const jump = Math.floor(totalSec * (0.18 + Math.random() * 0.64));
    const prev = this.manualShiftSec.get(station.id) || 0;
    this.manualShiftSec.set(station.id, prev + jump);
    return this.getCurrentSlot(station, nowMs);
  }
}
