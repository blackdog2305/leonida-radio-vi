import { renderStationLogo, renderStationLogoSvg } from './logos.js';
import { RadioBroadcastClock } from './radio-clock.js';
import { fmStaticSfx } from './static-sfx.js';
import { YouTubeRadioPlayer, updateMediaSession } from './player.js';
import { SpotifyWebClient } from './spotify.js';

const PREFS_KEY = 'leonida_radio_web_prefs_v1';

const el = (id) => document.getElementById(id);

const ui = {
  catalogSummary: el('catalogSummary'),
  liveIndicator: el('liveIndicator'),
  liveText: el('liveText'),
  stationCounter: el('stationCounter'),
  carouselViewport: el('carouselViewport'),
  carouselTrack: el('carouselTrack'),
  slotPrev: el('slotPrev'),
  slotCurrent: el('slotCurrent'),
  slotNext: el('slotNext'),
  btnCarouselPrev: el('btnCarouselPrev'),
  btnCarouselNext: el('btnCarouselNext'),
  stationName: el('stationName'),
  stationSub: el('stationSub'),
  tunerFreq: el('tunerFreq'),
  tunerClockLabel: el('tunerClockLabel'),
  tunerCanvas: el('tunerCanvas'),
  trackCover: el('trackCover'),
  coverFallback: el('coverFallback'),
  trackTitle: el('trackTitle'),
  trackArtist: el('trackArtist'),
  trackStatus: el('trackStatus'),
  btnLikeTrack: el('btnLikeTrack'),
  iconLike: el('iconLike'),
  btnOpenExternal: el('btnOpenExternal'),
  eqCanvas: el('eqCanvas'),
  progressFill: el('progressFill'),
  timeCurrent: el('timeCurrent'),
  timeTotal: el('timeTotal'),
  btnResync: el('btnResync'),
  btnPrevStation: el('btnPrevStation'),
  btnPower: el('btnPower'),
  iconPlay: el('iconPlay'),
  iconPause: el('iconPause'),
  btnNextStation: el('btnNextStation'),
  btnNextTrack: el('btnNextTrack'),
  btnToggleMute: el('btnToggleMute'),
  iconVolume: el('iconVolume'),
  volumeSlider: el('volumeSlider'),
  volumeValue: el('volumeValue'),
  sourceDot: el('sourceDot'),
  sourceLabel: el('sourceLabel'),
  btnOpenSettings: el('btnOpenSettings'),
  btnOpenStationsDrawer: el('btnOpenStationsDrawer'),
  btnMobileStations: el('btnMobileStations'),
  btnMobileTracklist: el('btnMobileTracklist'),
  tabStations: el('tabStations'),
  tabTracks: el('tabTracks'),
  tabStationsCount: el('tabStationsCount'),
  tabTracksCount: el('tabTracksCount'),
  panelStations: el('panelStations'),
  panelTracks: el('panelTracks'),
  categoryChips: el('categoryChips'),
  stationGrid: el('stationGrid'),
  trackSearch: el('trackSearch'),
  tracklistContainer: el('tracklistContainer'),
  drawerBackdrop: el('drawerBackdrop'),
  mobileDrawer: el('mobileDrawer'),
  drawerTitle: el('drawerTitle'),
  drawerBody: el('drawerBody'),
  btnCloseDrawer: el('btnCloseDrawer'),
  settingsModal: el('settingsModal'),
  btnCloseSettings: el('btnCloseSettings'),
  optSourceYt: el('optSourceYt'),
  optSourceSpotify: el('optSourceSpotify'),
  spotifyOptDesc: el('spotifyOptDesc'),
  spotifyOptBadge: el('spotifyOptBadge'),
  spotifyRedirectUri: el('spotifyRedirectUri'),
  btnCopyRedirect: el('btnCopyRedirect'),
  spotifyClientId: el('spotifyClientId'),
  spotifyDisconnectedArea: el('spotifyDisconnectedArea'),
  spotifyConnectedArea: el('spotifyConnectedArea'),
  spotifyProfileText: el('spotifyProfileText'),
  spotifyErrorText: el('spotifyErrorText'),
  btnConnectSpotify: el('btnConnectSpotify'),
  btnDisconnectSpotify: el('btnDisconnectSpotify'),
  chkFmStatic: el('chkFmStatic'),
  btnClockRandom: el('btnClockRandom'),
  btnClockWorld: el('btnClockWorld'),
  toast: el('toast')
};

const state = {
  stations: [],
  stationIndex: 0,
  category: 'Todas',
  searchQuery: '',
  musicSource: 'youtube', // 'youtube' | 'spotify'
  clockMode: 'RANDOM_SESSION',
  fmStatic: true,
  isRadioOn: false,
  status: 'stopped', // stopped | tuning | buffering | playing | paused | error
  currentSlot: null,
  currentTrack: null,
  currentVideoId: null,
  candidateIdx: 0,
  consecutiveErrors: 0,
  positionSec: 0,
  durationSec: 210,
  volume: 85,
  muted: false,
  likes: new Set(),
  dragOffsetPx: 0,
  drawerMode: null
};

const clock = new RadioBroadcastClock(state.clockMode);
const spotify = new SpotifyWebClient();
let ytPlayer = null;
let tuneTimer = null;
let spotifyTickTimer = null;
let toastTimer = null;
let eqFrame = 0;

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    if (typeof p.stationIndex === 'number') state.stationIndex = p.stationIndex;
    if (p.musicSource === 'spotify' && spotify.isConnected()) state.musicSource = 'spotify';
    if (p.clockMode === 'WORLD_CLOCK_24H') state.clockMode = 'WORLD_CLOCK_24H';
    if (typeof p.fmStatic === 'boolean') state.fmStatic = p.fmStatic;
    if (typeof p.volume === 'number') state.volume = Math.max(0, Math.min(100, p.volume));
    if (Array.isArray(p.likes)) state.likes = new Set(p.likes);
  } catch {
    // Ignore storage errors
  }
  clock.setMode(state.clockMode);
}

function savePrefs() {
  try {
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        stationIndex: state.stationIndex,
        musicSource: state.musicSource,
        clockMode: state.clockMode,
        fmStatic: state.fmStatic,
        volume: state.volume,
        likes: Array.from(state.likes)
      })
    );
  } catch {
    // Ignore
  }
}

function showToast(msg) {
  ui.toast.textContent = msg;
  ui.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    ui.toast.hidden = true;
  }, 2600);
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function currentStation() {
  return state.stations[state.stationIndex] || null;
}

function trackKey(track) {
  if (!track) return '';
  return `${track.a.split('/')[0].trim().toLowerCase()}|${track.t.toLowerCase()}`;
}

function applyThemeForStation(station) {
  if (!station) return;
  document.documentElement.style.setProperty('--accent-1', station.accentPrimary || '#FF3366');
  document.documentElement.style.setProperty('--accent-2', station.accentSecondary || '#FFB020');
}

function renderCarousel() {
  const n = state.stations.length;
  if (!n) return;
  const prev = state.stations[(state.stationIndex - 1 + n) % n];
  const cur = state.stations[state.stationIndex];
  const next = state.stations[(state.stationIndex + 1) % n];

  ui.slotPrev.innerHTML = renderStationLogo(prev);
  ui.slotCurrent.innerHTML = renderStationLogo(cur);
  ui.slotNext.innerHTML = renderStationLogo(next);

  ui.stationName.textContent = cur.name;
  ui.stationSub.textContent = `${cur.frequency} · ${cur.genre} · ${cur.hosts}`;
  ui.stationCounter.textContent = `${String(state.stationIndex + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  ui.tunerFreq.textContent = cur.frequency;
  ui.tunerClockLabel.textContent = state.clockMode === 'WORLD_CLOCK_24H' ? 'RELÓGIO 24H' : 'AO VIVO';
  ui.tabTracksCount.textContent = String(cur.tracks.length);

  applyThemeForStation(cur);
  drawTunerRuler(0);
}

function renderNowPlaying() {
  const st = currentStation();
  const tr = state.currentTrack;

  ui.trackTitle.textContent = tr ? tr.t : st?.name || 'Leonida Radio VI';
  ui.trackArtist.textContent = tr ? tr.a : st?.hosts || '';

  const vid = state.currentVideoId || tr?.ids?.[0] || null;
  if (vid && state.musicSource === 'youtube') {
    const thumb = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    if (ui.trackCover.src !== thumb) ui.trackCover.src = thumb;
    ui.trackCover.style.opacity = '1';
    ui.coverFallback.style.opacity = '0';
  } else if (state.currentCoverUrl) {
    ui.trackCover.src = state.currentCoverUrl;
    ui.trackCover.style.opacity = '1';
    ui.coverFallback.style.opacity = '0';
  } else {
    ui.trackCover.style.opacity = '0';
    ui.coverFallback.style.opacity = '1';
    ui.coverFallback.textContent = (st?.name || 'FM').slice(0, 2).toUpperCase();
  }

  const isLiked = tr && state.likes.has(trackKey(tr));
  ui.btnLikeTrack.classList.toggle('liked', Boolean(isLiked));
  ui.iconLike.setAttribute('fill', isLiked ? 'currentColor' : 'none');

  if (state.musicSource === 'spotify' && tr) {
    ui.btnOpenExternal.href = `https://open.spotify.com/search/${encodeURIComponent(`${tr.a.split('/')[0]} ${tr.t}`)}`;
    ui.btnOpenExternal.title = 'Abrir no Spotify';
  } else if (vid) {
    ui.btnOpenExternal.href = `https://music.youtube.com/watch?v=${vid}`;
    ui.btnOpenExternal.title = 'Abrir no YouTube Music';
  } else if (tr) {
    ui.btnOpenExternal.href = `https://music.youtube.com/search?q=${encodeURIComponent(`${tr.a.split('/')[0]} ${tr.t}`)}`;
    ui.btnOpenExternal.title = 'Abrir no YouTube Music';
  }

  const statusLabels = {
    stopped: 'Toque em Play para ouvir',
    tuning: `Sintonizando ${st?.frequency || ''}...`,
    buffering: state.musicSource === 'spotify' ? 'Conectando ao Spotify...' : 'Carregando faixa oficial...',
    playing: state.musicSource === 'spotify' ? 'No ar · Spotify Connect' : 'No ar · YouTube Music',
    paused: 'Pausado',
    error: state.lastError || 'Erro ao reproduzir — tente novamente'
  };
  ui.trackStatus.textContent = statusLabels[state.status] || '';

  const isLive = state.status === 'playing';
  const isBusy = state.status === 'tuning' || state.status === 'buffering';
  ui.liveIndicator.classList.toggle('is-live', isLive);
  ui.liveText.textContent = isLive ? 'NO AR' : isBusy ? 'SINTONIZANDO' : state.status === 'paused' ? 'PAUSADO' : 'PRONTO';

  const showPause = state.isRadioOn && (state.status === 'playing' || state.status === 'buffering' || state.status === 'tuning');
  ui.iconPlay.hidden = showPause;
  ui.iconPause.hidden = !showPause;
  ui.btnPower.classList.toggle('is-loading', isBusy);

  const pct = state.durationSec > 0 ? Math.min(100, Math.max(0, (state.positionSec / state.durationSec) * 100)) : 0;
  ui.progressFill.style.width = `${pct.toFixed(1)}%`;
  ui.timeCurrent.textContent = formatTime(state.positionSec);
  ui.timeTotal.textContent = formatTime(state.durationSec);

  ui.sourceDot.classList.toggle('spotify', state.musicSource === 'spotify');
  ui.sourceLabel.textContent = state.musicSource === 'spotify' ? 'Spotify' : 'YouTube Music';

  updateMediaSession({
    station: st,
    track: tr,
    isPlaying: isLive,
    onPlayPause: () => togglePower(),
    onPrevStation: () => switchStationBy(-1),
    onNextStation: () => switchStationBy(1)
  });
}

function buildCategoryChips(targetContainer, onChange) {
  const cats = ['Todas', ...Array.from(new Set(state.stations.map((s) => s.category)))];
  targetContainer.innerHTML = '';
  cats.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-btn${state.category === cat ? ' active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.category = cat;
      onChange();
    });
    targetContainer.appendChild(btn);
  });
}

function buildStationGrid(targetContainer, onPicked) {
  targetContainer.innerHTML = '';
  state.stations.forEach((st, idx) => {
    if (state.category !== 'Todas' && st.category !== state.category) return;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `station-tile${idx === state.stationIndex ? ' active' : ''}`;
    tile.style.setProperty('--tile-accent', st.accentPrimary);
    tile.innerHTML = `
      <div class="tile-logo">${renderStationLogo(st, { compact: true })}</div>
      <div class="tile-info">
        <div class="tile-name">${st.name}</div>
        <div class="tile-meta">${st.frequency} · ${st.tracks.length} faixas</div>
      </div>
    `;
    tile.addEventListener('click', () => {
      selectStation(idx, { playStatic: true });
      onPicked?.();
    });
    targetContainer.appendChild(tile);
  });
}

function buildTracklist(targetContainer, query) {
  const st = currentStation();
  if (!st) return;
  const q = String(query || '').trim().toLowerCase();
  const filtered = q
    ? st.tracks.filter((t) => t.t.toLowerCase().includes(q) || t.a.toLowerCase().includes(q))
    : st.tracks;

  targetContainer.innerHTML = '';
  if (!filtered.length) {
    targetContainer.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem;padding:12px;">Nenhuma música encontrada.</p>';
    return;
  }

  filtered.forEach((tr) => {
    const isOnAir = state.currentTrack && state.currentTrack.t === tr.t && state.currentTrack.a === tr.a;
    const row = document.createElement('div');
    row.className = `track-row${isOnAir ? ' is-onair' : ''}`;
    const vid = tr.ids?.[0];
    const extHref = vid
      ? `https://music.youtube.com/watch?v=${vid}`
      : `https://music.youtube.com/search?q=${encodeURIComponent(`${tr.a.split('/')[0]} ${tr.t}`)}`;

    row.innerHTML = `
      <span class="track-num">${isOnAir ? '▶' : tr.i + 1}</span>
      <div class="track-row-meta">
        <div class="track-row-title">
          <span>${tr.t}</span>
          ${isOnAir ? '<span class="onair-tag">NO AR</span>' : ''}
        </div>
        <div class="track-row-artist">${tr.a}</div>
      </div>
      <span class="track-row-dur">${formatTime(tr.d)}</span>
      <a class="track-row-link" href="${extHref}" target="_blank" rel="noopener noreferrer" title="Abrir no YouTube Music" aria-label="Abrir ${tr.t} no YouTube Music">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
          <polyline points="15 3 21 3 21 9"></polyline>
          <line x1="10" y1="14" x2="21" y2="3"></line>
        </svg>
      </a>
    `;
    targetContainer.appendChild(row);
  });
}

function refreshSidePanels() {
  buildCategoryChips(ui.categoryChips, refreshSidePanels);
  buildStationGrid(ui.stationGrid);
  buildTracklist(ui.tracklistContainer, state.searchQuery);
  if (state.drawerMode === 'stations') renderDrawer('stations');
  if (state.drawerMode === 'tracks') renderDrawer('tracks');
}

function renderDrawer(mode) {
  state.drawerMode = mode;
  ui.drawerBody.innerHTML = '';
  ui.drawerBackdrop.hidden = false;
  ui.mobileDrawer.hidden = false;

  if (mode === 'stations') {
    ui.drawerTitle.textContent = `Todas as ${state.stations.length} Rádios`;
    const chips = document.createElement('div');
    chips.className = 'chip-row';
    const grid = document.createElement('div');
    grid.className = 'station-grid';
    buildCategoryChips(chips, () => renderDrawer('stations'));
    buildStationGrid(grid, closeDrawer);
    ui.drawerBody.append(chips, grid);
  } else {
    const st = currentStation();
    ui.drawerTitle.textContent = `${st?.name || 'Rádio'} (${st?.tracks.length || 0} músicas)`;
    const wrap = document.createElement('div');
    wrap.className = 'search-wrap';
    wrap.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`;
    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = 'Buscar música ou artista...';
    input.value = state.searchQuery;
    wrap.appendChild(input);

    const list = document.createElement('div');
    list.className = 'tracklist-scroll';
    input.addEventListener('input', () => {
      state.searchQuery = input.value;
      buildTracklist(list, state.searchQuery);
    });
    buildTracklist(list, state.searchQuery);
    ui.drawerBody.append(wrap, list);
  }
}

function closeDrawer() {
  state.drawerMode = null;
  ui.drawerBackdrop.hidden = true;
  ui.mobileDrawer.hidden = true;
}

function previewCurrentStationTrack() {
  const st = currentStation();
  if (!st) return;
  const slot = clock.getCurrentSlot(st);
  if (!slot) return;
  state.currentSlot = slot;
  state.currentTrack = slot.track;
  state.currentVideoId = slot.track.ids?.[0] || null;
  state.currentCoverUrl = null;
  state.candidateIdx = 0;
  state.positionSec = slot.startOffsetSec;
  state.durationSec = slot.track.d || 210;
  renderNowPlaying();
  refreshSidePanels();
}

function selectStation(index, { playStatic = true } = {}) {
  const n = state.stations.length;
  if (!n) return;
  const wrapped = ((index % n) + n) % n;
  const changed = wrapped !== state.stationIndex;
  state.stationIndex = wrapped;
  savePrefs();
  renderCarousel();
  previewCurrentStationTrack();
  if (changed && state.isRadioOn) {
    tuneCurrentStation({ playStatic });
  }
}

function switchStationBy(delta) {
  selectStation(state.stationIndex + delta, { playStatic: true });
}

function togglePower() {
  if (!state.isRadioOn) {
    state.isRadioOn = true;
    tuneCurrentStation({ playStatic: true });
  } else if (state.status === 'playing' || state.status === 'buffering' || state.status === 'tuning') {
    pauseRadio();
  } else {
    state.status = 'playing';
    if (state.musicSource === 'spotify') {
      tuneCurrentStation({ playStatic: false });
    } else {
      ytPlayer.play();
      renderNowPlaying();
    }
  }
}

function pauseRadio() {
  clearTimeout(tuneTimer);
  clearInterval(spotifyTickTimer);
  state.status = 'paused';
  if (state.musicSource === 'spotify') {
    spotify.pause();
  } else {
    ytPlayer?.pause();
  }
  renderNowPlaying();
}

function tuneCurrentStation({ playStatic = true } = {}) {
  clearTimeout(tuneTimer);
  clearInterval(spotifyTickTimer);
  state.consecutiveErrors = 0;
  state.lastError = '';
  state.status = 'tuning';
  renderNowPlaying();

  const st = currentStation();
  if (!st) return;

  // Immediate static burst inside user gesture path on mobile browsers
  if (playStatic && state.fmStatic) {
    fmStaticSfx.playBurst(state.muted ? 0 : (state.volume / 100) * 0.25);
  }

  tuneTimer = setTimeout(async () => {
    const slot = clock.getCurrentSlot(st);
    if (!slot) return;
    state.currentSlot = slot;
    state.currentTrack = slot.track;
    state.candidateIdx = 0;
    state.positionSec = slot.startOffsetSec;
    state.durationSec = slot.track.d || 210;
    state.status = 'buffering';
    renderNowPlaying();
    refreshSidePanels();

    if (state.musicSource === 'spotify') {
      await startSpotifyPlayback(slot);
    } else {
      const vid = slot.track.ids?.[0];
      state.currentVideoId = vid || null;
      if (!vid) {
        skipAfterFailure();
        return;
      }
      ytPlayer.loadAndPlay(vid, slot.startOffsetSec);
    }
  }, 210);
}

async function startSpotifyPlayback(slot) {
  if (!spotify.isConnected()) {
    state.status = 'error';
    state.lastError = 'Conecte o Spotify em Contas & Ajustes ou use YouTube Music.';
    renderNowPlaying();
    return;
  }
  const toResolve = [slot.track, ...slot.upcoming.slice(0, 4)];
  const hits = (await Promise.all(toResolve.map((t) => spotify.searchTrack(t.t, t.a)))).filter(Boolean);
  if (!hits.length) {
    skipAfterFailure();
    return;
  }
  const first = hits[0];
  state.currentCoverUrl = first.art;
  state.durationSec = first.durSec || slot.track.d;
  const startSec = Math.min(slot.startOffsetSec, Math.max(0, state.durationSec - 10));
  const res = await spotify.playTrackUris(hits.map((h) => h.uri), startSec);
  if (!res.ok) {
    state.status = 'error';
    state.lastError = res.error;
    renderNowPlaying();
    return;
  }
  state.positionSec = startSec;
  state.status = 'playing';
  renderNowPlaying();
  showToast(`Tocando no Spotify (${res.deviceName})`);

  clearInterval(spotifyTickTimer);
  spotifyTickTimer = setInterval(() => {
    if (state.status !== 'playing' || state.musicSource !== 'spotify') return;
    state.positionSec += 1;
    if (state.positionSec >= state.durationSec) {
      advanceTrack();
    } else {
      renderNowPlaying();
    }
  }, 1000);
}

function advanceTrack() {
  const st = currentStation();
  if (!st) return;
  clock.advanceToNextTrack(st);
  state.isRadioOn = true;
  tuneCurrentStation({ playStatic: false });
}

function skipAfterFailure() {
  state.consecutiveErrors += 1;
  if (state.consecutiveErrors >= 5) {
    state.status = 'error';
    state.lastError = 'Várias faixas indisponíveis — verifique sua conexão.';
    renderNowPlaying();
    return;
  }
  const st = currentStation();
  if (!st) return;
  clock.advanceToNextTrack(st);
  tuneCurrentStation({ playStatic: false });
}

function handleYtStateChange(ytState) {
  if (state.musicSource !== 'youtube') return;
  if (ytState === 1) {
    state.consecutiveErrors = 0;
    state.status = 'playing';
    renderNowPlaying();
  } else if (ytState === 3 && state.isRadioOn) {
    state.status = 'buffering';
    renderNowPlaying();
  } else if (ytState === 2 && state.status === 'playing') {
    state.status = 'paused';
    renderNowPlaying();
  } else if (ytState === 0) {
    advanceTrack();
  }
}

function handleYtError() {
  if (state.musicSource !== 'youtube') return;
  const ids = state.currentTrack?.ids || [];
  if (state.candidateIdx + 1 < ids.length) {
    state.candidateIdx += 1;
    const altId = ids[state.candidateIdx];
    state.currentVideoId = altId;
    state.status = 'buffering';
    renderNowPlaying();
    ytPlayer.loadAndPlay(altId, state.positionSec);
  } else {
    skipAfterFailure();
  }
}

function drawTunerRuler(fraction = 0) {
  const canvas = ui.tunerCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const st = currentStation();
  const accent1 = st?.accentPrimary || '#FF3366';
  const accent2 = st?.accentSecondary || '#FFB020';
  const cx = w / 2;
  const step = w / 28;
  const phase = (fraction * step * 4) % step;

  for (let i = -18; i <= 18; i++) {
    const x = cx + i * step - phase;
    if (x < 0 || x > w) continue;
    const dist = Math.abs(x - cx) / (w / 2);
    const alpha = Math.max(0.1, 1 - dist * 0.85);
    const isMajor = (i + state.stationIndex * 4) % 4 === 0;
    const th = isMajor ? h * 0.68 : h * 0.34;
    ctx.strokeStyle = isMajor ? accent2 : '#ffffff';
    ctx.globalAlpha = isMajor ? alpha * 0.9 : alpha * 0.35;
    ctx.lineWidth = isMajor ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x, h - th);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.strokeStyle = accent1;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 2);
  ctx.lineTo(cx, h);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, 7, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function animateEqualizer() {
  eqFrame += 0.08;
  const canvas = ui.eqCanvas;
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const st = currentStation();
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, st?.accentPrimary || '#FF3366');
    grad.addColorStop(1, st?.accentSecondary || '#FFB020');
    ctx.fillStyle = grad;

    const bars = 24;
    const gap = 8;
    const bw = (w - gap * (bars - 1)) / bars;
    const active = state.status === 'playing' && !state.muted;

    for (let i = 0; i < bars; i++) {
      let factor;
      if (active) {
        factor = 0.42 + 0.36 * Math.sin(eqFrame + i * 0.55) + 0.2 * Math.sin(eqFrame * 1.9 - i * 0.35);
      } else {
        factor = 0.14 + (i % 4) * 0.03;
      }
      factor = Math.max(0.12, Math.min(1, factor));
      const bh = h * factor;
      const x = i * (bw + gap);
      const y = (h - bh) / 2;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, bw, bh, 4);
      } else {
        ctx.rect(x, y, bw, bh);
      }
      ctx.fill();
    }
  }
  requestAnimationFrame(animateEqualizer);
}

function attachCarouselSwipe() {
  const vp = ui.carouselViewport;
  let dragging = false;
  let startX = 0;
  let deltaX = 0;

  const setTransforms = (dx) => {
    const w = vp.clientWidth || 320;
    const frac = Math.max(-1, Math.min(1, dx / (w * 0.55)));
    ui.slotCurrent.style.transform = `translate3d(${dx}px, 0, 0) scale(${1 - Math.abs(frac) * 0.22})`;
    ui.slotCurrent.style.opacity = String(1 - Math.abs(frac) * 0.52);
    ui.slotPrev.style.transform = `translate3d(calc(-112% + ${dx}px), 0, 0) scale(${0.74 + Math.max(0, frac) * 0.26})`;
    ui.slotPrev.style.opacity = String(0.38 + Math.max(0, frac) * 0.62);
    ui.slotNext.style.transform = `translate3d(calc(112% + ${dx}px), 0, 0) scale(${0.74 + Math.max(0, -frac) * 0.26})`;
    ui.slotNext.style.opacity = String(0.38 + Math.max(0, -frac) * 0.62);
    drawTunerRuler(-frac);
  };

  const resetTransforms = () => {
    ui.slotCurrent.style.transform = '';
    ui.slotCurrent.style.opacity = '';
    ui.slotPrev.style.transform = '';
    ui.slotPrev.style.opacity = '';
    ui.slotNext.style.transform = '';
    ui.slotNext.style.opacity = '';
    drawTunerRuler(0);
  };

  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.carousel-arrow')) return;
    dragging = true;
    startX = e.clientX;
    deltaX = 0;
    ui.carouselTrack.classList.add('is-dragging');
    vp.setPointerCapture(e.pointerId);
  });

  vp.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    deltaX = e.clientX - startX;
    setTransforms(deltaX);
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    ui.carouselTrack.classList.remove('is-dragging');
    const threshold = 52;
    if (deltaX <= -threshold) {
      resetTransforms();
      switchStationBy(1);
    } else if (deltaX >= threshold) {
      resetTransforms();
      switchStationBy(-1);
    } else {
      resetTransforms();
    }
    deltaX = 0;
  };

  vp.addEventListener('pointerup', endDrag);
  vp.addEventListener('pointercancel', endDrag);

  ui.slotPrev.addEventListener('click', () => switchStationBy(-1));
  ui.slotNext.addEventListener('click', () => switchStationBy(1));
}

function syncSettingsModal() {
  ui.optSourceYt.classList.toggle('active', state.musicSource === 'youtube');
  ui.optSourceYt.querySelector('.option-check').textContent = state.musicSource === 'youtube' ? 'Ativo' : 'Selecionar';
  ui.optSourceSpotify.classList.toggle('active', state.musicSource === 'spotify');
  ui.spotifyOptBadge.textContent = state.musicSource === 'spotify' ? 'Ativo' : 'Selecionar';
  ui.spotifyRedirectUri.textContent = spotify.getRedirectUri();
  ui.spotifyClientId.value = spotify.data.clientId || '';

  const connected = spotify.isConnected();
  ui.spotifyDisconnectedArea.hidden = connected;
  ui.spotifyConnectedArea.hidden = !connected;
  if (connected) {
    ui.spotifyProfileText.textContent = `Conectado: ${spotify.getProfileLabel()}`;
    ui.spotifyOptDesc.textContent = `Conectado como ${spotify.getProfileLabel()}`;
  } else {
    ui.spotifyOptDesc.textContent = 'Conecte sua conta Spotify Premium via OAuth PKCE.';
  }

  ui.chkFmStatic.checked = state.fmStatic;
  ui.btnClockRandom.classList.toggle('active', state.clockMode === 'RANDOM_SESSION');
  ui.btnClockWorld.classList.toggle('active', state.clockMode === 'WORLD_CLOCK_24H');
}

function bindEvents() {
  ui.btnCarouselPrev.addEventListener('click', () => switchStationBy(-1));
  ui.btnCarouselNext.addEventListener('click', () => switchStationBy(1));
  ui.btnPrevStation.addEventListener('click', () => switchStationBy(-1));
  ui.btnNextStation.addEventListener('click', () => switchStationBy(1));
  ui.btnPower.addEventListener('click', togglePower);
  ui.btnNextTrack.addEventListener('click', advanceTrack);
  ui.btnResync.addEventListener('click', () => {
    const st = currentStation();
    if (!st) return;
    clock.jumpToRandomMoment(st);
    state.isRadioOn = true;
    showToast('Ressintonizado em outro momento ao vivo!');
    tuneCurrentStation({ playStatic: true });
  });

  ui.btnLikeTrack.addEventListener('click', () => {
    const key = trackKey(state.currentTrack);
    if (!key) return;
    if (state.likes.has(key)) {
      state.likes.delete(key);
      showToast('Removida das curtidas');
    } else {
      state.likes.add(key);
      showToast('Adicionada às curtidas');
    }
    savePrefs();
    renderNowPlaying();
  });

  ui.btnToggleMute.addEventListener('click', () => {
    state.muted = !state.muted;
    ytPlayer?.setMuted(state.muted);
    ui.iconVolume.style.opacity = state.muted ? '0.4' : '1';
    showToast(state.muted ? 'Som mutado' : 'Som ativado');
  });

  ui.volumeSlider.value = String(state.volume);
  ui.volumeValue.textContent = `${state.volume}%`;
  ui.volumeSlider.addEventListener('input', () => {
    state.volume = Number(ui.volumeSlider.value);
    state.muted = state.volume === 0;
    ui.volumeValue.textContent = `${state.volume}%`;
    ytPlayer?.setVolume(state.volume);
    ytPlayer?.setMuted(state.muted);
    savePrefs();
  });

  // Desktop sidebar tabs
  const setTab = (which) => {
    const isSt = which === 'stations';
    ui.tabStations.classList.toggle('active', isSt);
    ui.tabStations.setAttribute('aria-selected', String(isSt));
    ui.tabTracks.classList.toggle('active', !isSt);
    ui.tabTracks.setAttribute('aria-selected', String(!isSt));
    ui.panelStations.classList.toggle('active', isSt);
    ui.panelTracks.classList.toggle('active', !isSt);
  };
  ui.tabStations.addEventListener('click', () => setTab('stations'));
  ui.tabTracks.addEventListener('click', () => setTab('tracks'));

  ui.trackSearch.addEventListener('input', () => {
    state.searchQuery = ui.trackSearch.value;
    buildTracklist(ui.tracklistContainer, state.searchQuery);
  });

  // Mobile drawers
  ui.btnOpenStationsDrawer.addEventListener('click', () => renderDrawer('stations'));
  ui.btnMobileStations.addEventListener('click', () => renderDrawer('stations'));
  ui.btnMobileTracklist.addEventListener('click', () => renderDrawer('tracks'));
  ui.btnCloseDrawer.addEventListener('click', closeDrawer);
  ui.drawerBackdrop.addEventListener('click', closeDrawer);

  // Settings modal
  ui.btnOpenSettings.addEventListener('click', () => {
    syncSettingsModal();
    ui.settingsModal.hidden = false;
  });
  ui.btnCloseSettings.addEventListener('click', () => (ui.settingsModal.hidden = true));
  ui.settingsModal.addEventListener('click', (e) => {
    if (e.target === ui.settingsModal) ui.settingsModal.hidden = true;
  });

  ui.optSourceYt.addEventListener('click', () => {
    if (state.musicSource !== 'youtube') {
      spotify.pause();
      state.musicSource = 'youtube';
      savePrefs();
      syncSettingsModal();
      renderNowPlaying();
      if (state.isRadioOn) tuneCurrentStation({ playStatic: true });
    }
  });

  ui.optSourceSpotify.addEventListener('click', () => {
    if (!spotify.isConnected()) {
      showToast('Conecte seu Spotify abaixo primeiro!');
      return;
    }
    if (state.musicSource !== 'spotify') {
      ytPlayer?.pause();
      state.musicSource = 'spotify';
      savePrefs();
      syncSettingsModal();
      renderNowPlaying();
      if (state.isRadioOn) tuneCurrentStation({ playStatic: true });
    }
  });

  ui.btnCopyRedirect.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(spotify.getRedirectUri());
      showToast('Redirect URI copiada!');
    } catch {
      showToast('Copie manualmente a URI exibida.');
    }
  });

  ui.btnConnectSpotify.addEventListener('click', async () => {
    ui.spotifyErrorText.hidden = true;
    try {
      await spotify.startAuth(ui.spotifyClientId.value);
    } catch (e) {
      ui.spotifyErrorText.textContent = e.message;
      ui.spotifyErrorText.hidden = false;
    }
  });

  ui.btnDisconnectSpotify.addEventListener('click', () => {
    spotify.disconnect();
    if (state.musicSource === 'spotify') {
      state.musicSource = 'youtube';
      savePrefs();
    }
    syncSettingsModal();
    renderNowPlaying();
    showToast('Spotify desconectado');
  });

  ui.chkFmStatic.addEventListener('change', () => {
    state.fmStatic = ui.chkFmStatic.checked;
    savePrefs();
  });

  ui.btnClockRandom.addEventListener('click', () => {
    state.clockMode = 'RANDOM_SESSION';
    clock.setMode(state.clockMode);
    savePrefs();
    syncSettingsModal();
    renderCarousel();
    if (state.isRadioOn) tuneCurrentStation({ playStatic: false });
  });

  ui.btnClockWorld.addEventListener('click', () => {
    state.clockMode = 'WORLD_CLOCK_24H';
    clock.setMode(state.clockMode);
    savePrefs();
    syncSettingsModal();
    renderCarousel();
    if (state.isRadioOn) tuneCurrentStation({ playStatic: false });
  });

  // Keyboard shortcuts for PC
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchStationBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchStationBy(-1);
    } else if (e.key === ' ') {
      e.preventDefault();
      togglePower();
    } else if (e.key.toLowerCase() === 'r') {
      ui.btnResync.click();
    } else if (e.key.toLowerCase() === 'n') {
      advanceTrack();
    } else if (e.key.toLowerCase() === 'm') {
      ui.btnToggleMute.click();
    } else if (e.key === 'Escape') {
      closeDrawer();
      ui.settingsModal.hidden = true;
    }
  });
}

async function init() {
  document.addEventListener(
    'error',
    (e) => {
      const target = e.target;
      if (!(target instanceof HTMLImageElement) || !target.classList.contains('station-logo-img')) return;
      const medallion = target.closest('.station-medallion');
      if (!medallion) return;
      const stationId = medallion.dataset.stationId;
      const compact = medallion.dataset.compact === '1';
      const st = state.stations.find((s) => s.id === stationId);
      if (st) {
        medallion.outerHTML = renderStationLogoSvg(st, { compact });
      }
    },
    true
  );

  loadPrefs();
  bindEvents();
  attachCarouselSwipe();

  // Check Spotify PKCE callback if returning from auth
  const spCb = await spotify.handleCallbackIfPresent();
  if (spCb.handled) {
    if (spCb.ok) {
      state.musicSource = 'spotify';
      savePrefs();
      showToast('Spotify conectado com sucesso!');
    } else {
      showToast(spCb.error || 'Falha ao conectar Spotify');
    }
  }

  ytPlayer = new YouTubeRadioPlayer({
    onStateChange: handleYtStateChange,
    onError: handleYtError,
    onProgress: (cur, dur) => {
      if (state.musicSource !== 'youtube' || dur <= 5) return;
      state.positionSec = cur;
      state.durationSec = dur;
      const pct = Math.min(100, Math.max(0, (cur / dur) * 100));
      ui.progressFill.style.width = `${pct.toFixed(1)}%`;
      ui.timeCurrent.textContent = formatTime(cur);
      ui.timeTotal.textContent = formatTime(dur);
    }
  });
  ytPlayer.setVolume(state.volume);

  try {
    const resp = await fetch('./data/stations.json');
    state.stations = await resp.json();
    if (state.stationIndex >= state.stations.length) state.stationIndex = 0;
    const totalSongs = state.stations.reduce((acc, s) => acc + s.tracks.length, 0);
    ui.catalogSummary.textContent = `${state.stations.length} estações musicais · ${totalSongs} músicas`;
    ui.tabStationsCount.textContent = String(state.stations.length);
  } catch (e) {
    ui.trackTitle.textContent = 'Erro ao carregar estações';
    ui.trackStatus.textContent = String(e.message || e);
    return;
  }

  renderCarousel();
  previewCurrentStationTrack();
  syncSettingsModal();
  requestAnimationFrame(animateEqualizer);

  // Register PWA service worker when hosted over HTTPS / localhost
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
