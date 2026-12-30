/**
 * Synthesizes a realistic short FM tuning static burst (~290ms) locally using Web Audio API.
 */
class FmStaticSfx {
  constructor() {
    this.ctx = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playBurst(volume = 0.22) {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;

      const duration = 0.29;
      const sampleCount = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let b0 = 0, b1 = 0, b2 = 0, phase = 0;
      const startF = 400 + Math.random() * 140;
      const endF = 1150 + Math.random() * 260;

      for (let i = 0; i < sampleCount; i++) {
        const t = i / sampleCount;
        const env = t < 0.05 ? t / 0.05 : t < 0.7 ? 1 : (1 - t) / 0.3;
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        const pink = (b0 + b1 + b2 + white * 0.14) * 1.1;

        const freq = startF + (endF - startF) * t * t;
        phase += (2 * Math.PI * freq) / ctx.sampleRate;
        const whistle = Math.sin(phase) * 0.14 * Math.sin(t * Math.PI);
        const click = i < 24 ? (1 - i / 24) * 0.6 : 0;

        data[i] = Math.max(-0.98, Math.min(0.98, (pink + whistle + click) * env * volume));
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = 0.65;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {
      // Ignore audio errors on restricted devices
    }
  }
}

export const fmStaticSfx = new FmStaticSfx();
