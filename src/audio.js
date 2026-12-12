const BGM_TRACK_URLS = {
  room: './assets/personal/bgm.mp3',
  court: './assets/personal/bgm_court.mp3',
  tinker: './assets/personal/bgm_tinker.mp3',
  study: './assets/personal/bgm_study.mp3',
  desk: './assets/personal/bgm_desk.mp3'
};

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.rainGain = null;
    this.rainTarget = 0;
    this.bgmTracks = new Map();
    this.currentBgmKey = 'room';
    this.bgmFadeTimer = null;
    this.cutsceneDucked = false;
    this._muteListeners = new Set();
  }

  ensureContext() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  unlock() {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.02);
      } catch {}
      this._initRainBed(ctx);
    }
    this._ensureBgmPlaying();
  }

  _getBgmTargetVol() {
    if (this.muted) return 0;
    if (this.cutsceneDucked) return 0.04;
    return 0.22;
  }

  _getOrCreateTrack(trackKey) {
    const key = BGM_TRACK_URLS[trackKey] ? trackKey : 'room';
    if (this.bgmTracks.has(key)) return this.bgmTracks.get(key);
    try {
      const audio = new Audio(BGM_TRACK_URLS[key]);
      audio.loop = true;
      audio.volume = 0;
      this.bgmTracks.set(key, audio);
      return audio;
    } catch {
      return null;
    }
  }

  _ensureBgmPlaying() {
    if (this.muted || !this.unlocked) return;
    const audio = this._getOrCreateTrack(this.currentBgmKey);
    if (!audio) return;
    audio.volume = this._getBgmTargetVol();
    if (audio.paused) {
      audio.play().catch(() => {});
    }
  }

  setBgmTrack(trackKey = 'room') {
    const targetKey = BGM_TRACK_URLS[trackKey] ? trackKey : 'room';
    const prevKey = this.currentBgmKey;
    if (targetKey === prevKey) {
      this._syncBgmVolume();
      return;
    }

    this.currentBgmKey = targetKey;
    if (this.bgmFadeTimer) {
      clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }

    if (this.muted || !this.unlocked) {
      const prevAudio = this.bgmTracks.get(prevKey);
      if (prevAudio) {
        prevAudio.volume = 0;
        prevAudio.pause();
      }
      return;
    }

    const prevAudio = this.bgmTracks.get(prevKey);
    const nextAudio = this._getOrCreateTrack(targetKey);
    if (!nextAudio) return;

    const targetVol = this._getBgmTargetVol();
    const startPrevVol = prevAudio ? prevAudio.volume : 0;
    const startNextVol = nextAudio.volume;
    nextAudio.play().catch(() => {});

    const steps = 14;
    let tick = 0;
    this.bgmFadeTimer = setInterval(() => {
      tick += 1;
      const t = Math.min(1, tick / steps);
      const goalVol = this._getBgmTargetVol();

      this.bgmTracks.forEach((track, key) => {
        if (key === this.currentBgmKey) {
          track.volume = startNextVol + (goalVol - startNextVol) * t;
        } else if (key === prevKey) {
          track.volume = Math.max(0, startPrevVol * (1 - t));
        } else if (t >= 1) {
          track.volume = 0;
          track.pause();
        }
      });

      if (t >= 1) {
        clearInterval(this.bgmFadeTimer);
        this.bgmFadeTimer = null;
        this.bgmTracks.forEach((track, key) => {
          if (key !== this.currentBgmKey) {
            track.volume = 0;
            track.pause();
          } else {
            track.volume = this._getBgmTargetVol();
          }
        });
      }
    }, 25);

    if (!prevAudio && startNextVol === 0) {
      nextAudio.volume = Math.min(targetVol, 0.04);
    }
  }

  _initRainBed(ctx) {
    if (this.rainGain) return;
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const bufferSize = sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.rainGain = gain;
    } catch {}
  }

  setRainLevel(level) {
    this.rainTarget = Math.max(0, Math.min(1, level));
    if (!this.rainGain || !this.ctx) return;
    try {
      const target = this.muted || this.cutsceneDucked ? 0 : this.rainTarget * 0.045;
      this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    } catch {}
  }

  _syncBgmVolume() {
    if (this.bgmFadeTimer) return;
    const active = this.bgmTracks.get(this.currentBgmKey);
    if (active) {
      active.volume = this._getBgmTargetVol();
    }
  }

  setCutsceneDuck(ducked) {
    this.cutsceneDucked = Boolean(ducked);
    if (this.rainGain && this.ctx) {
      try {
        const target = this.muted || this.cutsceneDucked ? 0 : this.rainTarget * 0.045;
        this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
      } catch {}
    }
    this._syncBgmVolume();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.rainGain && this.ctx) {
      try {
        const target = this.muted || this.cutsceneDucked ? 0 : this.rainTarget * 0.045;
        this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      } catch {}
    }
    if (this.muted) {
      if (this.bgmFadeTimer) {
        clearInterval(this.bgmFadeTimer);
        this.bgmFadeTimer = null;
      }
      this.bgmTracks.forEach((track) => {
        track.volume = 0;
        track.pause();
      });
    } else if (this.unlocked) {
      this._ensureBgmPlaying();
    }
    this._muteListeners.forEach((fn) => {
      try {
        fn(this.muted);
      } catch {}
    });
  }

  onMuteChange(listener) {
    if (typeof listener !== 'function') return () => {};
    this._muteListeners.add(listener);
    return () => this._muteListeners.delete(listener);
  }

  playTone(freq, duration = 0.1, type = 'sine', volume = 0.07, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {}
  }

  playClick() {
    this.playTone(540, 0.06, 'triangle', 0.055);
  }

  playTypeTick() {
    this.playTone(460 + Math.random() * 70, 0.028, 'sine', 0.018);
  }

  playPageFlip() {
    this.playTone(392, 0.07, 'sine', 0.045, 0);
    this.playTone(587.33, 0.09, 'triangle', 0.04, 0.045);
  }

  playChoiceChime() {
    this.playTone(523.25, 0.14, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.07, 0.08);
    this.playTone(783.99, 0.22, 'sine', 0.075, 0.16);
  }

  playSwish() {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const len = Math.floor((ctx.sampleRate || 44100) * 0.18);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800;
        filter.Q.value = 1.1;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch {}
    }
    this.playTone(587.33, 0.12, 'triangle', 0.06, 0.06);
    this.playTone(880, 0.16, 'sine', 0.055, 0.12);
  }

  playCoinInsert() {
    this.playTone(1180, 0.07, 'square', 0.045, 0);
    this.playTone(1560, 0.14, 'triangle', 0.065, 0.065);
  }

  playShutter() {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const len = Math.floor((ctx.sampleRate || 44100) * 0.035);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1900;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.09, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

        src.connect(hp);
        hp.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch {}
    }
    this.playTone(190, 0.04, 'triangle', 0.05, 0.015);
  }

  playRimBounce() {
    this.playTone(165, 0.08, 'triangle', 0.08, 0);
    this.playTone(118, 0.1, 'sine', 0.06, 0.03);
  }

  playArcadeHit(heavy = false) {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const dur = heavy ? 0.14 : 0.08;
        const len = Math.floor((ctx.sampleRate || 44100) * dur);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = heavy ? 950 : 1400;
        const g = ctx.createGain();
        g.gain.setValueAtTime(heavy ? 0.14 : 0.09, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        src.start();
      } catch {}
    }
    this.playTone(heavy ? 120 : 185, heavy ? 0.12 : 0.07, 'square', 0.06, 0);
  }

  playArcadeKO() {
    [420, 310, 220, 130].forEach((f, idx) => {
      this.playTone(f, 0.16, 'sawtooth', 0.07, idx * 0.085);
    });
  }

  playGreenRelease() {
    this.playTone(880, 0.14, 'triangle', 0.075, 0);
    this.playTone(1318.5, 0.18, 'sine', 0.075, 0.055);
    this.playTone(1760, 0.24, 'sine', 0.065, 0.11);
  }

  playElectricHit() {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const dur = 0.24;
        const sr = ctx.sampleRate || 44100;
        const len = Math.floor(sr * dur);
        const buf = ctx.createBuffer(1, len, sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1350;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        src.start();
      } catch {}
    }
    this.playTone(95, 0.22, 'sine', 0.12, 0);
    this.playTone(1480, 0.05, 'sawtooth', 0.06, 0.01);
    this.playTone(2240, 0.06, 'triangle', 0.065, 0.045);
    this.playTone(1760, 0.07, 'sawtooth', 0.05, 0.09);
  }

  playBlockClink() {
    this.playTone(260, 0.06, 'triangle', 0.075, 0);
    this.playTone(740, 0.035, 'square', 0.035, 0.01);
  }

  playMarbleClack() {
    this.playTone(2350, 0.032, 'sine', 0.07, 0);
    this.playTone(3120, 0.025, 'triangle', 0.04, 0.012);
  }

  playChalkTap() {
    this.playTone(920 + Math.random() * 180, 0.025, 'triangle', 0.028, 0);
  }

  playPowerFlicker() {
    this.playTone(120, 0.08, 'sawtooth', 0.055, 0);
    this.playTone(115, 0.06, 'sawtooth', 0.045, 0.14);
    this.playTone(90, 0.16, 'triangle', 0.06, 0.28);
  }

  playFocusBeep() {
    this.playTone(2200, 0.045, 'sine', 0.045, 0);
    this.playTone(2200, 0.055, 'sine', 0.045, 0.075);
  }

  playCoffeeSip() {
    this.playTone(680, 0.05, 'sine', 0.04, 0);
    this.playTone(523.25, 0.16, 'triangle', 0.05, 0.07);
  }

  playPowerUp() {
    this.playTone(280, 0.05, 'triangle', 0.05, 0);
    this.playTone(440, 0.14, 'sine', 0.05, 0.05);
    this.playTone(659.25, 0.22, 'sine', 0.06, 0.12);
  }

  playDoorUnlock() {
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, idx) => {
      this.playTone(freq, 0.28, 'triangle', 0.065, idx * 0.08);
    });
  }

  playCandleBlow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const len = Math.floor((ctx.sampleRate || 44100) * 0.32);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {}
    this.playTone(987.77, 0.18, 'sine', 0.05, 0.1);
  }

  playBirthdayChime() {
    // Warm celebratory arpeggio
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.08, idx * 0.1);
    });
  }

  playPaperCrinkle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const sr = ctx.sampleRate || 44100;
      const dur = 0.22;
      const len = Math.floor(sr * dur);
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Double micro-envelope mimics stiff textured cardstock folding/sliding
        const e1 = Math.exp(-Math.pow((t - 0.18) / 0.11, 2));
        const e2 = 0.72 * Math.exp(-Math.pow((t - 0.56) / 0.18, 2));
        ch[i] = (Math.random() * 2 - 1) * Math.min(1, e1 + e2);
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400;
      bp.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.085, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {}
  }

  playTapeStick() {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const sr = ctx.sampleRate || 44100;
        const dur = 0.06;
        const len = Math.floor(sr * dur);
        const buf = ctx.createBuffer(1, len, sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }

        const src = ctx.createBufferSource();
        src.buffer = buf;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

        src.connect(hp);
        hp.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch {}
    }
    this.playTone(195, 0.07, 'triangle', 0.055, 0);
  }

  playPageFlip() {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const sr = ctx.sampleRate || 44100;
        const dur = 0.22;
        const len = Math.floor(sr * dur);
        const buf = ctx.createBuffer(1, len, sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.sin(Math.min(1, t / 0.28) * Math.PI * 0.5) * Math.pow(1 - t, 1.55);
          ch[i] = (Math.random() * 2 - 1) * env;
        }

        const src = ctx.createBufferSource();
        src.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600, ctx.currentTime);
        bp.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + dur);
        bp.Q.value = 1.1;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.095, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

        src.connect(bp);
        bp.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch {}
    }
    this.playTone(135, 0.08, 'sine', 0.035, 0.14);
  }

  playFireworkLaunch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const sr = ctx.sampleRate || 44100;
      const dur = 0.42;
      const len = Math.floor(sr * dur);
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        ch[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.7;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(700, ctx.currentTime);
      bp.frequency.exponentialRampToValueAtTime(1900, ctx.currentTime + dur);
      bp.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.055, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      // Subtle airy whistle
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1080, ctx.currentTime + dur);
      oscGain.gain.setValueAtTime(0.001, ctx.currentTime);
      oscGain.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 0.08);
      oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {}
  }

  playFireworkBurst() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const sr = ctx.sampleRate || 44100;

      // Deep distant rooftop boom
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(92, now);
      boomOsc.frequency.exponentialRampToValueAtTime(30, now + 0.34);
      boomGain.gain.setValueAtTime(0.16, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      boomOsc.connect(boomGain);
      boomGain.connect(ctx.destination);
      boomOsc.start(now);
      boomOsc.stop(now + 0.38);

      // Filtered burst air thump
      const dur = 0.48;
      const len = Math.floor(sr * dur);
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.9);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      // Staggered delicate high sparkle crackles
      [0.09, 0.165, 0.24, 0.32].forEach((offset, idx) => {
        const snapLen = Math.floor(sr * 0.035);
        const sBuf = ctx.createBuffer(1, snapLen, sr);
        const sCh = sBuf.getChannelData(0);
        for (let i = 0; i < snapLen; i++) {
          sCh[i] = (Math.random() * 2 - 1) * (1 - i / snapLen);
        }
        const sSrc = ctx.createBufferSource();
        sSrc.buffer = sBuf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2200 + idx * 650;
        bp.Q.value = 1.6;

        const sGain = ctx.createGain();
        sGain.gain.setValueAtTime(0.045, now + offset);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.035);

        sSrc.connect(bp);
        bp.connect(sGain);
        sGain.connect(ctx.destination);
        sSrc.start(now + offset);
      });
    } catch {}
  }
}

export const sound = new SoundManager();
