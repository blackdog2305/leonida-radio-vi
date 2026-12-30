/**
 * Optional Spotify OAuth 2.0 PKCE (S256) + Spotify Connect integration for HTTPS Web.
 * Compliant with Spotify 2025/2026 OAuth requirements (no implicit grant, no localhost).
 */

const STORAGE_KEY = 'leonida_spotify_web_v1';

function base64UrlEncode(bytes) {
  let str = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) str += String.fromCharCode(arr[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(len = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

async function sha256Base64Url(plain) {
  const data = new TextEncoder().encode(plain);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(hash);
}

export class SpotifyWebClient {
  constructor() {
    this.data = this.load();
    this.trackCache = new Map();
  }

  getRedirectUri() {
    return window.location.origin + window.location.pathname;
  }

  load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  isConnected() {
    return Boolean(this.data.accessToken);
  }

  getProfileLabel() {
    if (!this.isConnected()) return '';
    return `${this.data.displayName || 'Spotify'} (${(this.data.product || 'spotify').toUpperCase()})`;
  }

  async startAuth(clientId) {
    const clean = String(clientId || '').trim();
    if (!clean) throw new Error('Informe o Client ID do Spotify.');
    const verifier = randomString(64);
    const challenge = await sha256Base64Url(verifier);
    const state = randomString(24);
    this.data.clientId = clean;
    this.data.verifier = verifier;
    this.data.oauthState = state;
    this.save();

    const params = new URLSearchParams({
      client_id: clean,
      response_type: 'code',
      redirect_uri: this.getRedirectUri(),
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
      scope: 'user-read-private user-read-playback-state user-modify-playback-state user-library-modify'
    });
    window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
  }

  async handleCallbackIfPresent() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const err = params.get('error');
    if (!code && !err) return { handled: false };

    // Clean URL immediately
    window.history.replaceState({}, document.title, window.location.pathname);

    if (err) {
      return { handled: true, ok: false, error: `Spotify cancelado: ${err}` };
    }
    if (!state || state !== this.data.oauthState || !this.data.verifier || !this.data.clientId) {
      return { handled: true, ok: false, error: 'Validação OAuth inválida.' };
    }

    try {
      const body = new URLSearchParams({
        client_id: this.data.clientId,
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.getRedirectUri(),
        code_verifier: this.data.verifier
      });
      const resp = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const tok = await resp.json();
      this.data.accessToken = tok.access_token;
      this.data.refreshToken = tok.refresh_token || this.data.refreshToken || '';
      this.data.expiresAt = Date.now() + ((tok.expires_in || 3600) - 60) * 1000;
      delete this.data.verifier;
      delete this.data.oauthState;
      this.save();

      const meResp = await fetch('https://api.spotify.com/v1/me', {
        headers: { Authorization: `Bearer ${this.data.accessToken}` }
      });
      if (meResp.ok) {
        const me = await meResp.json();
        this.data.displayName = me.display_name || me.id;
        this.data.product = me.product || 'free';
        this.save();
      }
      return { handled: true, ok: true };
    } catch (e) {
      return { handled: true, ok: false, error: `Falha ao autenticar Spotify: ${e.message}` };
    }
  }

  async ensureToken() {
    if (!this.data.accessToken) return null;
    if (Date.now() < (this.data.expiresAt || 0)) return this.data.accessToken;
    if (!this.data.refreshToken || !this.data.clientId) return null;
    try {
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: this.data.refreshToken,
        client_id: this.data.clientId
      });
      const resp = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });
      if (!resp.ok) return null;
      const tok = await resp.json();
      this.data.accessToken = tok.access_token;
      this.data.refreshToken = tok.refresh_token || this.data.refreshToken;
      this.data.expiresAt = Date.now() + ((tok.expires_in || 3600) - 60) * 1000;
      this.save();
      return this.data.accessToken;
    } catch {
      return null;
    }
  }

  async searchTrack(title, artist) {
    const primary = String(artist || '').split('/')[0].trim();
    const key = `${primary.toLowerCase()}|${title.toLowerCase()}`;
    if (this.trackCache.has(key)) return this.trackCache.get(key);
    const token = await this.ensureToken();
    if (!token) return null;
    const q = encodeURIComponent(`${title} ${primary}`);
    const resp = await fetch(`https://api.spotify.com/v1/search?q=${q}&type=track&limit=3`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    const item = json?.tracks?.items?.[0];
    if (!item) return null;
    const info = {
      id: item.id,
      uri: item.uri,
      art: item.album?.images?.[0]?.url || '',
      durSec: Math.round((item.duration_ms || 210000) / 1000)
    };
    this.trackCache.set(key, info);
    return info;
  }

  async playTrackUris(uris, positionSec) {
    const token = await this.ensureToken();
    if (!token) return { ok: false, error: 'Sessão Spotify expirada.' };
    const devResp = await fetch('https://api.spotify.com/v1/me/player/devices', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const devs = devResp.ok ? (await devResp.json()).devices || [] : [];
    const device = devs.find((d) => d.is_active) || devs[0];
    if (!device) {
      return { ok: false, error: 'Abra o app Spotify em algum aparelho e clique em Play novamente.' };
    }
    const resp = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(device.id)}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ uris, position_ms: Math.max(0, Math.floor(positionSec * 1000)) })
    });
    if (resp.status === 204 || resp.ok) {
      return { ok: true, deviceName: device.name };
    }
    if (resp.status === 403) {
      return { ok: false, error: 'O controle remoto Spotify exige Premium. Use YouTube Music!' };
    }
    return { ok: false, error: `Spotify retornou HTTP ${resp.status}.` };
  }

  async pause() {
    const token = await this.ensureToken();
    if (!token) return;
    await fetch('https://api.spotify.com/v1/me/player/pause', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
  }

  disconnect() {
    const clientId = this.data.clientId || '';
    this.data = { clientId };
    this.save();
  }
}
