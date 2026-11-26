// Procedural Web Audio API sound effects + dynamic Robbery/Heist-Themed Music Synthesizer
// Zero external audio files — works seamlessly across PC, Laptop, Android & browsers.

export type MusicMode = 'off' | 'menu' | 'stealth' | 'chase';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicMaster: GainNode | null = null;

  private enabled = true;
  private musicEnabled = true;
  private musicMode: MusicMode = 'off';
  private musicTimerId: number | null = null;
  private musicStep = 0;

  private pickupCombo = 0;
  private lastPickupAt = 0;
  private lastSirenAt = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.syncMusicBus();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.syncMusicBus();
    if (enabled && this.musicMode !== 'off') {
      this.ensureMusicLoop();
    } else if (!enabled) {
      this.stopMusicTimer();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) {
      if (mode !== 'off' && this.musicEnabled && this.enabled) {
        this.ensureMusicLoop();
      }
      return;
    }
    this.musicMode = mode;
    this.musicStep = 0;
    if (mode === 'off') {
      this.stopMusicTimer();
    } else if (this.musicEnabled && this.enabled) {
      this.ensureMusicLoop();
    }
    this.syncMusicBus();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.musicMaster = this.ctx.createGain();
        this.musicMaster.gain.value = 0.24;
        this.musicMaster.connect(this.ctx.destination);
        this.buildNoiseBuffer(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncMusicBus();
    if (this.musicMode !== 'off' && this.musicEnabled && this.enabled) {
      this.ensureMusicLoop();
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): void {
    const length = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private syncMusicBus(): void {
    if (!this.ctx || !this.musicMaster) return;
    const target =
      this.enabled && this.musicEnabled && this.musicMode !== 'off'
        ? this.musicMode === 'chase'
          ? 0.28
          : this.musicMode === 'stealth'
          ? 0.22
          : 0.14
        : 0.0001;
    this.musicMaster.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  private stopMusicTimer(): void {
    if (this.musicTimerId !== null) {
      window.clearTimeout(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private ensureMusicLoop(): void {
    if (this.musicTimerId !== null) return;
    this.scheduleNextMusicBeat();
  }

  private scheduleNextMusicBeat(): void {
    this.stopMusicTimer();
    if (this.musicMode === 'off' || !this.musicEnabled || !this.enabled) return;

    // 16th-note step duration based on robbery theme intensity
    const bpm =
      this.musicMode === 'chase'
        ? 138
        : this.musicMode === 'stealth'
        ? 112
        : 98;
    const baseStepMs = (60 / bpm / 4) * 1000;
    // Slight jazzy swing on stealth/menu grooves
    const swingOffset =
      this.musicMode !== 'chase'
        ? this.musicStep % 2 === 1
          ? baseStepMs * 0.16
          : -baseStepMs * 0.16
        : 0;

    if (this.ctx && this.ctx.state === 'running' && this.musicMaster) {
      this.triggerMusicStep(this.ctx, this.musicMaster, this.musicStep, this.musicMode);
    }

    this.musicStep = (this.musicStep + 1) % 32;
    this.musicTimerId = window.setTimeout(
      () => this.scheduleNextMusicBeat(),
      Math.max(70, Math.round(baseStepMs + swingOffset))
    );
  }

  private triggerMusicStep(
    ctx: AudioContext,
    bus: GainNode,
    step: number,
    mode: MusicMode
  ): void {
    const now = ctx.currentTime + 0.015;

    if (mode === 'stealth' || mode === 'menu') {
      // Classic sneaky spy / bank-robbery chromatic walking bassline (E minor caper)
      // 32 sixteenth-note steps = 2 bars
      const stealthBass: Array<number | null> = [
        40, null, null, 42, 43, null, 44, null,
        45, null, 47, null, 46, null, 45, null,
        40, null, null, 43, 45, null, 46, null,
        47, null, 43, null, 42, null, 38, null,
      ];
      const bassNote = stealthBass[step];
      if (bassNote !== null) {
        this.playHeistBass(ctx, bus, now, midiToFreq(bassNote), 0.24, mode === 'menu' ? 0.34 : 0.45);
      }

      // Jazzy brushed hi-hat shuffle + subtle finger snap
      if (step % 4 === 0 || step % 4 === 2 || step % 4 === 3) {
        const accent = step % 4 === 0 ? 0.09 : step % 4 === 3 ? 0.055 : 0.035;
        this.playHiHat(ctx, bus, now, 0.045, accent);
      }
      if (step % 8 === 4) {
        this.playFingerSnap(ctx, bus, now, mode === 'menu' ? 0.07 : 0.11);
      }

      // Syncopated noir spy electric-piano / vibraphone minor-9th chords
      if (step === 6 || step === 14 || step === 22 || step === 30) {
        const chord =
          step === 14
            ? [57, 60, 64, 67] // Am7
            : step === 30
            ? [59, 63, 66, 69] // B7
            : [52, 55, 59, 62, 66]; // Em9
        this.playSpyChord(ctx, bus, now, chord, 0.28, mode === 'menu' ? 0.045 : 0.065);
      }

      // Playful sneaky heist motif (spy marimba / muted brass riff) during gameplay stealth
      if (mode === 'stealth') {
        const stealthLead: Array<number | null> = [
          null, null, null, 63, 64, null, null, null,
          null, null, 66, 67, null, null, 64, null,
          null, null, null, 63, 64, null, 67, null,
          71, null, 70, null, 69, null, 64, null,
        ];
        const leadNote = stealthLead[step];
        if (leadNote !== null) {
          this.playSpyLead(ctx, bus, now, midiToFreq(leadNote), 0.16, 0.13);
        }
      }
      return;
    }

    if (mode === 'chase') {
      // High-energy Police Escape Chase Heist Groove!
      const chaseBass: Array<number | null> = [
        40, 52, 40, 43, 45, 52, 46, 47,
        40, 52, 43, 40, 47, 46, 45, 43,
        45, 57, 45, 48, 50, 57, 51, 52,
        47, 59, 47, 46, 45, 43, 42, 38,
      ];
      const b = chaseBass[step];
      if (b !== null) {
        this.playHeistBass(ctx, bus, now, midiToFreq(b), 0.13, 0.52, true);
      }

      // Driving heist kick & snare
      if (step % 4 === 0 || step === 10 || step === 26) {
        this.playKick(ctx, bus, now, 0.42);
      }
      if (step % 8 === 4) {
        this.playSnare(ctx, bus, now, 0.24);
      }
      if (step % 2 === 0) {
        this.playHiHat(ctx, bus, now, 0.035, step % 4 === 2 ? 0.11 : 0.055);
      }

      // Dramatic spy-brass chase stabs
      const chaseLead: Array<number | null> = [
        64, null, 67, null, 71, null, 70, 69,
        67, null, 64, null, null, 63, 64, null,
        69, null, 72, null, 76, null, 75, 74,
        71, null, 70, null, 69, null, 67, null,
      ];
      const l = chaseLead[step];
      if (l !== null) {
        this.playBrassStab(ctx, bus, now, midiToFreq(l), 0.15, 0.14);
      }
    }
  }

  private playHeistBass(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    freq: number,
    dur: number,
    vol: number,
    punchy = false
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = punchy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(punchy ? 720 : 420, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playSpyLead(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    freq: number,
    dur: number,
    vol: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 2, time);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playBrassStab(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    freq: number,
    dur: number,
    vol: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playSpyChord(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    midiNotes: number[],
    dur: number,
    vol: number
  ): void {
    midiNotes.forEach((m) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(m), time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    });
  }

  private playKick(ctx: AudioContext, bus: GainNode, time: number, vol: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playSnare(ctx: AudioContext, bus: GainNode, time: number, vol: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1100, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time);
    src.stop(time + 0.12);
  }

  private playHiHat(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    dur: number,
    vol: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5800, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  private playFingerSnap(ctx: AudioContext, bus: GainNode, time: number, vol: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.Q.value = 3.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time);
    src.stop(time + 0.055);
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playUiClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playLocked(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playStep(sneaking: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = sneaking ? 190 : 120;
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);
    gain.gain.setValueAtTime(sneaking ? 0.025 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playLootPickup(isTarget: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isTarget) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const start = now + idx * 0.075;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
      return;
    }

    if (now - this.lastPickupAt < 2.5) {
      this.pickupCombo = Math.min(this.pickupCombo + 1, 7);
    } else {
      this.pickupCombo = 0;
    }
    this.lastPickupAt = now;

    const pitchMult = Math.pow(1.06, this.pickupCombo);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660 * pitchMult, now);
    osc.frequency.setValueAtTime(990 * pitchMult, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playDash(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playHideToggle(entering: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(entering ? 320 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(entering ? 180 : 350, now + 0.1);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.125);
  }

  public playHackComplete(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tones = [440, 587.33, 880];
    tones.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playKeyPickup(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sparkle = [783.99, 987.77, 1174.66, 1567.98];
    sparkle.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playDoorUnlock(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy mechanical latch bolt slide + triumphant unlock chord
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(65, now + 0.14);
    thudGain.gain.setValueAtTime(0.11, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.17);

    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.09 + idx * 0.06;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playSuspicionPing(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.linearRampToValueAtTime(490, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playPoliceAlert(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastSirenAt < 1.1) return;
    this.lastSirenAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.22);
    osc.frequency.linearRampToValueAtTime(640, now + 0.44);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playVictory(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.38, d: 0.45 },
    ];
    melody.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.14, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }

  public playShopBuy(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playCoinToss(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1320, 1760].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.09);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playChallengeStep(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playTrickComplete(kind: 'fake_call' | 'cover_job'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'fake_call') {
      // Playful police-dispatch phone chirp + deceptive decoy chime
      const tones = [880, 1108.73, 880, 1318.51];
      tones.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.07;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      });
      return;
    }

    // Cover-Job Disguise quick snap + sneaky undercover chord
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playToolUse(toolId: 'decoy' | 'smoke' | 'emp' | 'turbo' | 'holo'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (toolId === 'decoy') {
      // Rhythmic boombox beep-boop lure
      [440, 660, 880, 660].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        const t = now + idx * 0.06;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.09);
      });
      return;
    }

    if (toolId === 'smoke') {
      // Poof white noise hiss
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(320, now + 0.36);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.4);
      }
      return;
    }

    if (toolId === 'emp') {
      // Deep electric EMP discharge zap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.42);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.42);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
      return;
    }

    if (toolId === 'holo') {
      // Shimmering sci-fi hologram twin projection sweep
      [523.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(f * 0.85, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.16);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.22);
      });
      return;
    }

    // Turbo Boots rising whoosh
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.28);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playBusted(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 392, t: 0, d: 0.2 },
      { f: 369.99, t: 0.2, d: 0.2 },
      { f: 349.23, t: 0.4, d: 0.2 },
      { f: 293.66, t: 0.6, d: 0.55 },
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now + n.t);
      osc.frequency.setValueAtTime(n.f, now + n.t);
      if (n.t >= 0.6) {
        osc.frequency.linearRampToValueAtTime(n.f * 0.88, now + n.t + n.d);
      }
      gain.gain.setValueAtTime(0.09, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    });
  }
}

export const soundEngine = new SoundEngine();
