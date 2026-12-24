// Gentle Web Audio API synthesizer for playful, kid-friendly feedback

class SoundEffectsManager {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playPop(pitchMultiplier = 1) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(320 * pitchMultiplier, now);
      osc.frequency.exponentialRampToValueAtTime(750 * pitchMultiplier, now + 0.08);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Audio context might be restricted before interaction
    }
  }

  playHover(frequency = 520) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(frequency, now);
      osc.frequency.exponentialRampToValueAtTime(frequency * 1.3, now + 0.12);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // Audio restriction fallback
    }
  }

  playFanfare() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const startTime = this.ctx.currentTime + idx * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.25);
      });
    } catch {
      // Audio fallback
    }
  }

  playBubble() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(400 + Math.random() * 200, now);
      osc.frequency.exponentialRampToValueAtTime(800 + Math.random() * 300, now + 0.08);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore
    }
  }

  playWhoosh() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.35);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.36);
    } catch {
      // Ignore
    }
  }

  playDrip() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.08);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {}
  }

  playZap() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch {}
  }

  playChime(pitchMultiplier = 1) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880 * pitchMultiplier, now);
      osc.frequency.exponentialRampToValueAtTime(1320 * pitchMultiplier, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {}
  }

  playRumble() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.18);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {}
  }

  // ---- noise-based effects for the lab and the island ----
  private noise(seconds: number) {
    const ctx = this.ctx!; const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; return src;
  }

  playBoom() {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const n = this.noise(1.6); const f = this.ctx.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(1800, now); f.frequency.exponentialRampToValueAtTime(80, now + 1.4);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.7, now); g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      n.connect(f); f.connect(g); g.connect(this.ctx.destination); n.start(now); n.stop(now + 1.6);
      const o = this.ctx.createOscillator(); const og = this.ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(120, now); o.frequency.exponentialRampToValueAtTime(30, now + 0.8);
      og.gain.setValueAtTime(0.6, now); og.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      o.connect(og); og.connect(this.ctx.destination); o.start(now); o.stop(now + 0.9);
    } catch { /* ignore */ }
  }

  playFizz(seconds = 2) {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const n = this.noise(seconds); const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3500;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.12, now + 0.15); g.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      n.connect(f); f.connect(g); g.connect(this.ctx.destination); n.start(now); n.stop(now + seconds);
    } catch { /* ignore */ }
  }

  playPour() {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      for (let k = 0; k < 6; k++) {
        const t = now + k * 0.07; const o = this.ctx.createOscillator(); const g = this.ctx.createGain(); o.type = 'sine';
        const base = 500 + Math.random() * 500; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.8, t + 0.06);
        g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + 0.08);
      }
    } catch { /* ignore */ }
  }

  playCollect() {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [880, 1175, 1568].forEach((fr, k) => {
        const t = now + k * 0.07; const o = this.ctx!.createOscillator(); const g = this.ctx!.createGain(); o.type = 'triangle';
        o.frequency.setValueAtTime(fr, t); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g); g.connect(this.ctx!.destination); o.start(t); o.stop(t + 0.2);
      });
    } catch { /* ignore */ }
  }

  // ---- playing with things at home ----
  /** one note: for pianos, guitars and little tunes */
  playNote(freq: number, seconds = 0.4, type: OscillatorType = 'triangle', loud = 0.12) {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(loud, now + 0.012); g.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      o.connect(g); g.connect(this.ctx.destination); o.start(now); o.stop(now + seconds + 0.02);
    } catch { /* ignore */ }
  }

  /** a drum: 0 boom, 1 snare, 2 cymbal */
  playDrum(kind: 0 | 1 | 2) {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (kind === 0) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.setValueAtTime(150, now); o.frequency.exponentialRampToValueAtTime(45, now + 0.14);
        g.gain.setValueAtTime(0.35, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2); o.connect(g); g.connect(this.ctx.destination); o.start(now); o.stop(now + 0.22); return;
      }
      const len = kind === 1 ? 0.14 : 0.3, n = this.noise(len), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); f.type = 'highpass'; f.frequency.value = kind === 1 ? 1200 : 6500;
      g.gain.setValueAtTime(kind === 1 ? 0.16 : 0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + len); n.connect(f); f.connect(g); g.connect(this.ctx.destination); n.start(now); n.stop(now + len);
    } catch { /* ignore */ }
  }

  /** a soft sleepy breath */
  playSnore() {
    if (!this.enabled) return; this.init(); if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(110, now); o.frequency.linearRampToValueAtTime(170, now + 0.6); o.frequency.linearRampToValueAtTime(420, now + 0.75); o.frequency.linearRampToValueAtTime(300, now + 1.2);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.07, now + 0.4); g.gain.linearRampToValueAtTime(0.02, now + 0.7); g.gain.linearRampToValueAtTime(0.035, now + 0.8); g.gain.linearRampToValueAtTime(0.0001, now + 1.2);
      o.connect(g); g.connect(this.ctx.destination); o.start(now); o.stop(now + 1.25);
    } catch { /* ignore */ }
  }
}

class BackgroundMusicManager {
  private audio: HTMLAudioElement | null = null;
  public isPlaying: boolean = false;
  public enabled: boolean = true;
  private volume: number = 0.4;
  private listenersAttached: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initAudio();
    }
  }

  private initAudio() {
    if (this.audio) return;
    try {
      this.audio = new Audio('/theme.mp3');
      this.audio.loop = true;
      this.audio.volume = this.volume;
      this.audio.preload = 'auto';

      this.audio.onerror = () => {
        // Fallback to /audio/science-theme.mp3 if needed
        if (this.audio && !this.audio.src.includes('science-theme.mp3')) {
          this.audio.src = '/audio/science-theme.mp3';
          if (this.enabled && this.isPlaying) {
            this.audio.play().catch(() => {});
          }
        }
      };

      this.audio.onplay = () => {
        this.isPlaying = true;
      };

      this.audio.onpause = () => {
        this.isPlaying = false;
      };
    } catch {
      // Audio element initialization might fail in non-browser environments
    }
  }

  public start() {
    if (!this.enabled) return;
    this.initAudio();
    if (!this.audio) return;

    this.audio.volume = this.volume;
    const playPromise = this.audio.play();

    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          this.isPlaying = true;
        })
        .catch(() => {
          // Autoplay restricted until user interaction
          if (!this.listenersAttached && typeof window !== 'undefined') {
            this.listenersAttached = true;
            const unlock = () => {
              if (this.enabled && this.audio) {
                this.audio.play().then(() => {
                  this.isPlaying = true;
                }).catch(() => {});
              }
              window.removeEventListener('pointerdown', unlock);
              window.removeEventListener('keydown', unlock);
              window.removeEventListener('touchstart', unlock);
            };
            window.addEventListener('pointerdown', unlock, { once: true });
            window.addEventListener('keydown', unlock, { once: true });
            window.addEventListener('touchstart', unlock, { once: true });
          }
        });
    }
  }

  public pause() {
    if (this.audio) {
      this.audio.pause();
      this.isPlaying = false;
    }
  }

  public toggle() {
    if (this.isPlaying) {
      this.enabled = false;
      this.pause();
    } else {
      this.enabled = true;
      this.start();
    }
    return this.isPlaying;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.start();
    } else {
      this.pause();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audio) {
      this.audio.volume = this.volume;
    }
  }

  public getVolume() {
    return this.volume;
  }
}

export const soundFx = new SoundEffectsManager();
export const bgMusic = new BackgroundMusicManager();
