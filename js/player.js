/**
 * YouTube IFrame Player API wrapper with 3-tier candidate fallback and MediaSession support.
 */
export class YouTubeRadioPlayer {
  constructor(callbacks) {
    this.cb = callbacks;
    this.player = null;
    this.ready = false;
    this.pendingAction = null;
    this.progressTimer = null;
    this.volume = 85;
    this.muted = false;
    this.initWhenReady();
  }

  initWhenReady() {
    const create = () => {
      if (this.player) return;
      this.player = new window.YT.Player('ytPlayer', {
        width: '2',
        height: '2',
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady: () => {
            this.ready = true;
            this.applyVolume();
            this.startProgressLoop();
            if (this.pendingAction) {
              const fn = this.pendingAction;
              this.pendingAction = null;
              fn();
            }
          },
          onStateChange: (ev) => {
            this.cb.onStateChange?.(ev.data);
          },
          onError: (ev) => {
            this.cb.onError?.(ev.data);
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      create();
    } else {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') prev();
        create();
      };
    }
  }

  startProgressLoop() {
    clearInterval(this.progressTimer);
    this.progressTimer = setInterval(() => {
      if (!this.player || typeof this.player.getCurrentTime !== 'function') return;
      try {
        const cur = this.player.getCurrentTime() || 0;
        const dur = this.player.getDuration() || 0;
        this.cb.onProgress?.(cur, dur);
      } catch {
        // Ignore transient API errors during transitions
      }
    }, 500);
  }

  runOrQueue(fn) {
    if (this.ready && this.player) {
      fn();
    } else {
      this.pendingAction = fn;
    }
  }

  loadAndPlay(videoId, startSeconds = 0) {
    if (!videoId) return;
    this.runOrQueue(() => {
      this.applyVolume();
      this.player.loadVideoById({
        videoId,
        startSeconds: Math.max(0, Math.floor(startSeconds)),
        suggestedQuality: 'small'
      });
      if (typeof this.player.playVideo === 'function') {
        this.player.playVideo();
      }
    });
  }

  play() {
    this.runOrQueue(() => {
      this.applyVolume();
      this.player.playVideo?.();
    });
  }

  pause() {
    if (this.ready && this.player?.pauseVideo) {
      this.player.pauseVideo();
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(100, Number(vol) || 0));
    this.applyVolume();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.applyVolume();
  }

  applyVolume() {
    if (!this.ready || !this.player) return;
    try {
      if (this.muted || this.volume === 0) {
        this.player.mute?.();
      } else {
        this.player.unMute?.();
        this.player.setVolume?.(this.volume);
      }
    } catch {
      // Ignore
    }
  }
}

export function updateMediaSession({ station, track, isPlaying, onPlayPause, onPrevStation, onNextStation }) {
  if (!('mediaSession' in navigator) || !station) return;
  try {
    const vid = track?.ids?.[0];
    const art = vid ? [{ src: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' }] : [];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track?.t || station.name,
      artist: track?.a || station.hosts,
      album: `${station.name} (${station.frequency})`,
      artwork: art
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', onPlayPause);
    navigator.mediaSession.setActionHandler('pause', onPlayPause);
    navigator.mediaSession.setActionHandler('previoustrack', onPrevStation);
    navigator.mediaSession.setActionHandler('nexttrack', onNextStation);
  } catch {
    // Ignore browsers without full MediaSession support
  }
}
