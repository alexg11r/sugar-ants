import { GameSettings, SoundtrackId } from './types';

export interface SoundtrackDef {
  id: SoundtrackId;
  name: string;
  nameEn: string;
  subtitle: string;
  subtitleEn: string;
  mode: 'ambient' | 'triphop' | 'triphop_dub' | 'triphop_velvet' | 'aphex';
  droneFreqs: number[];
  scale: number[];
  filterFreq: number;
  waveType: OscillatorType;
  melodyIntervalMs: number;
}

export const SOUNDTRACKS: SoundtrackDef[] = [
  {
    id: 'emerald',
    name: 'Изумрудный шёпот',
    nameEn: 'Emerald Whisper',
    subtitle: 'Тёплый эмбиент-дрон и перезвоны калимбы',
    subtitleEn: 'Warm ambient drone and kalimba chimes',
    mode: 'ambient',
    droneFreqs: [73.42, 110.0, 185.0],
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99],
    filterFreq: 420,
    waveType: 'sine',
    melodyIntervalMs: 3600
  },
  {
    id: 'triphop',
    name: 'Бристольский туман',
    nameEn: 'Bristol Fog',
    subtitle: 'Трип-хоп в духе Portishead и Massive Attack',
    subtitleEn: 'Moody trip-hop inspired by Portishead & Massive Attack',
    mode: 'triphop',
    droneFreqs: [65.41, 98.0, 155.56],
    scale: [261.63, 293.66, 311.13, 349.23, 392.0, 415.3, 466.16, 523.25],
    filterFreq: 380,
    waveType: 'triangle',
    melodyIntervalMs: 2400
  },
  {
    id: 'triphop_dub',
    name: 'Ночной винил',
    nameEn: 'Midnight Vinyl',
    subtitle: 'Глубокий даб-трип-хоп 72 BPM в ре-миноре',
    subtitleEn: 'Deep 72 BPM dub trip-hop in D minor',
    mode: 'triphop_dub',
    droneFreqs: [73.42, 110.0, 174.61],
    scale: [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33],
    filterFreq: 340,
    waveType: 'triangle',
    melodyIntervalMs: 2600
  },
  {
    id: 'triphop_velvet',
    name: 'Бархатная тень',
    nameEn: 'Velvet Shadow',
    subtitle: 'Меланхоличный трип-хоп с переборами арфы',
    subtitleEn: 'Melancholic trip-hop with plucked harp arpeggios',
    mode: 'triphop_velvet',
    droneFreqs: [82.41, 123.47, 196.0],
    scale: [329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
    filterFreq: 410,
    waveType: 'sine',
    melodyIntervalMs: 2300
  },
  {
    id: 'aphex',
    name: 'Кремниевый сон',
    nameEn: 'Silicon Dream',
    subtitle: 'IDM-электроника в духе Aphex Twin (SAW)',
    subtitleEn: 'Ambient IDM electronics inspired by SAW 85-92',
    mode: 'aphex',
    droneFreqs: [87.31, 130.81, 220.0],
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 659.25],
    filterFreq: 640,
    waveType: 'sawtooth',
    melodyIntervalMs: 1800
  },
  {
    id: 'lunar',
    name: 'Лунная пыль',
    nameEn: 'Lunar Dust',
    subtitle: 'Воздушные хрустальные ноты в ля-миноре',
    subtitleEn: 'Airy crystalline notes in A minor',
    mode: 'ambient',
    droneFreqs: [110.0, 164.81, 261.63],
    scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25],
    filterFreq: 560,
    waveType: 'triangle',
    melodyIntervalMs: 4200
  },
  {
    id: 'deep_nest',
    name: 'Глубокое гнездо',
    nameEn: 'Deep Nest',
    subtitle: 'Землистый резонанс и спокойная маримба',
    subtitleEn: 'Earthy resonance and calm marimba',
    mode: 'ambient',
    droneFreqs: [87.31, 130.81, 196.0],
    scale: [174.61, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25],
    filterFreq: 320,
    waveType: 'sine',
    melodyIntervalMs: 3100
  },
  {
    id: 'starlight',
    name: 'Звёздный путь',
    nameEn: 'Starlight Path',
    subtitle: 'Космические гармоники и высокие колокольчики',
    subtitleEn: 'Cosmic harmonics and high celesta bells',
    mode: 'ambient',
    droneFreqs: [82.41, 123.47, 207.65],
    scale: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25, 739.99, 830.61],
    filterFreq: 680,
    waveType: 'sine',
    melodyIntervalMs: 2900
  }
];

export class MeditativeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private padNodes: { stop: () => void }[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private seqTimer: number | null = null;
  private nextStepTime = 0;
  private autoSwitchTimer: number | null = null;
  private stepIndex = 0;

  private settings: GameSettings;
  private initialized = false;
  private focusMuted = false;
  private adMuted = false;
  private lastDigSound = 0;
  private nextDigAllowedMs = 0;
  private digStreakCount = 0;
  private lastHeavyChipMs = 0;
  private lastArtSound = 0;
  private lastExpireSound = 0;
  onTrackAutoSwitch?: (track: SoundtrackDef) => void;

  constructor(initialSettings: GameSettings) {
    this.settings = { ...initialSettings };
  }

  private getCurrentTrack(): SoundtrackDef {
    return SOUNDTRACKS.find((t) => t.id === this.settings.soundtrack) || SOUNDTRACKS[0];
  }

  isAnyAudioEnabled(): boolean {
    return this.settings.musicEnabled || this.settings.sfxEnabled;
  }

  applySettings(next: GameSettings) {
    const trackChanged = next.soundtrack !== this.settings.soundtrack;
    const autoChanged = next.autoSwitchTrack !== this.settings.autoSwitchTrack;
    this.settings = { ...next };

    if (!this.initialized) return;
    if (trackChanged) {
      this.rebuildMusicEngine();
    }
    if (autoChanged || trackChanged) {
      this.resetAutoSwitchTimer();
    }
    this.syncGains();
  }

  private resetAutoSwitchTimer() {
    if (this.autoSwitchTimer !== null) {
      window.clearInterval(this.autoSwitchTimer);
      this.autoSwitchTimer = null;
    }
    if (!this.settings.autoSwitchTrack) return;

    // Automatically rotate to the next soundtrack every 2.5 minutes (150,000 ms) by default!
    this.autoSwitchTimer = window.setInterval(() => {
      if (!this.settings.autoSwitchTrack || !this.settings.musicEnabled) return;
      const idx = SOUNDTRACKS.findIndex((t) => t.id === this.settings.soundtrack);
      const nextTrack = SOUNDTRACKS[(idx + 1) % SOUNDTRACKS.length];
      this.settings.soundtrack = nextTrack.id;
      this.rebuildMusicEngine();
      this.onTrackAutoSwitch?.(nextTrack);
    }, 150000);
  }

  ensureStarted() {
    if (!this.initialized) {
      this.init();
    } else if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncGains();
  }

  private getMusicGainValue(): number {
    if (!this.settings.musicEnabled) return 0;
    const v = typeof this.settings.musicVolume === 'number'
      ? this.settings.musicVolume
      : (this.settings.volume ?? 0.42);
    return Math.max(0, Math.min(1, v)) * 0.4;
  }

  private getSfxGainValue(): number {
    if (!this.settings.sfxEnabled) return 0;
    const v = typeof this.settings.sfxVolume === 'number'
      ? this.settings.sfxVolume
      : (this.settings.volume ?? 0.9);
    return Math.max(0, Math.min(1, v)) * 0.92;
  }

  private init() {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      // Use 'playback' latencyHint so Android/iOS allocate a generous hardware audio buffer (eliminates mobile crackles & stutter!)
      try {
        this.ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.ctx = new AudioCtx();
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.getMusicGainValue();
      this.musicBus.connect(this.masterGain);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.getSfxGainValue();
      // Warm cinematic low-end body & smooth dynamics limiter on SFX bus (prevents clipping & adds movie-like punch!)
      const sfxWarmth = this.ctx.createBiquadFilter();
      sfxWarmth.type = 'lowshelf';
      sfxWarmth.frequency.value = 155;
      sfxWarmth.gain.value = 4.0;
      const sfxComp = this.ctx.createDynamicsCompressor();
      sfxComp.threshold.value = -14;
      sfxComp.knee.value = 16;
      sfxComp.ratio.value = 4;
      sfxComp.attack.value = 0.004;
      sfxComp.release.value = 0.14;
      this.sfxBus.connect(sfxWarmth);
      sfxWarmth.connect(sfxComp);
      sfxComp.connect(this.masterGain);

      // Pre-generate 1 second of white noise for trip-hop snares / hats / IDM clicks
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Portal/Y8 requirement: immediately mute & suspend audio when tab is hidden or window loses focus,
      // and restore respecting player's audio settings when focus returns.
      const syncFocusAudio = () => {
        const lost = document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());
        this.setFocusMuted(lost);
      };
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.setFocusMuted(true);
        else syncFocusAudio();
      });
      window.addEventListener('blur', () => this.setFocusMuted(true));
      window.addEventListener('pagehide', () => this.setFocusMuted(true));
      window.addEventListener('focus', () => {
        if (!document.hidden) this.setFocusMuted(false);
      });
      window.addEventListener('pageshow', () => {
        if (!document.hidden) this.setFocusMuted(false);
      });

      this.initialized = true;
      this.rebuildMusicEngine();
      this.resetAutoSwitchTimer();
      this.syncGains();
    } catch {
      this.initialized = false;
    }
  }

  /**
   * Hardware-clock Web Audio lookahead scheduler (Chris Wilson pattern):
   * Schedules musical steps 280ms ahead on AudioContext.currentTime every 45ms so
   * mobile JS frame hiccups / GC pauses NEVER cause soundtrack stutter or rhythm drift!
   */
  private startLookaheadSequencer(stepSec: number, onStep: (stepIndex: number, when: number) => void) {
    if (!this.ctx) return;
    const scheduleAheadSec = 0.28;
    const lookaheadMs = 45;
    this.nextStepTime = this.ctx.currentTime + 0.06;

    const tick = () => {
      if (!this.ctx || !this.settings.musicEnabled || this.ctx.state !== 'running') {
        if (this.ctx) this.nextStepTime = this.ctx.currentTime + 0.06;
        return;
      }
      const now = this.ctx.currentTime;
      // If thread paused (e.g. backgrounded phone), cleanly re-anchor without a burst of catch-up notes!
      if (this.nextStepTime < now - 0.15) {
        this.nextStepTime = now + 0.06;
      }
      let guard = 0;
      while (this.nextStepTime < now + scheduleAheadSec && guard < 8) {
        onStep(this.stepIndex, this.nextStepTime);
        this.nextStepTime += stepSec;
        this.stepIndex++;
        guard++;
      }
    };

    tick();
    this.seqTimer = window.setInterval(tick, lookaheadMs);
  }

  private stopMusicEngine() {
    for (const n of this.padNodes) {
      try {
        n.stop();
      } catch {
        // Ignore already stopped
      }
    }
    this.padNodes = [];
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private rebuildMusicEngine() {
    this.stopMusicEngine();
    if (!this.ctx || !this.musicBus) return;

    const track = this.getCurrentTrack();
    this.stepIndex = 0;

    if (track.mode === 'triphop') {
      this.startTripHopEngine();
    } else if (track.mode === 'triphop_dub') {
      this.startTripHopDubEngine();
    } else if (track.mode === 'triphop_velvet') {
      this.startTripHopVelvetEngine();
    } else if (track.mode === 'aphex') {
      this.startAphexEngine();
    } else {
      this.startAmbientEngine(track);
    }
  }

  /* =========================================================
     1. AMBIENT MEDITATIVE ENGINE
     ========================================================= */
  private startAmbientEngine(track: SoundtrackDef) {
    if (!this.ctx || !this.musicBus) return;

    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.16;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = track.filterFreq;
    filter.Q.value = 0.7;

    padGain.connect(filter);
    filter.connect(this.musicBus);

    track.droneFreqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : track.waveType;
      osc.frequency.value = freq;

      const voiceGain = this.ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.48 : 0.22;

      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07 + idx * 0.032;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.07;

      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);
      osc.connect(voiceGain);
      voiceGain.connect(padGain);

      osc.start();
      lfo.start();
      this.padNodes.push(osc, lfo);
    });

    this.startLookaheadSequencer(track.melodyIntervalMs / 1000, (_idx, when) => {
      const note = track.scale[Math.floor(Math.random() * track.scale.length)];
      const delay = Math.max(0, when - (this.ctx?.currentTime ?? when));
      this.playToneInternal(note, 2.2, 0.055, 'sine', delay, true);
    });
  }

  /* =========================================================
     2. TRIP-HOP ENGINE (Portishead / Massive Attack ~76 BPM)
     ========================================================= */
  private startTripHopEngine() {
    if (!this.ctx || !this.musicBus) return;

    // Subtle dark vinyl/room low drone
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.06;
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 260;
    padGain.connect(padFilter);
    padFilter.connect(this.musicBus);

    const drone = this.ctx.createOscillator();
    drone.type = 'triangle';
    drone.frequency.value = 65.41; // C2
    drone.connect(padGain);
    drone.start();
    this.padNodes.push(drone);

    // 76 BPM => 16th note = 0.197s (hardware-clock lookahead scheduled!)
    const stepSec = 0.197;
    const bassBars = [65.41, 51.91, 49.0, 58.27]; // C2 -> Ab1 -> G1 -> Bb1
    const chords: number[][] = [
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [207.65, 261.63, 311.13, 392.0], // Abmaj7
      [196.0, 246.94, 293.66, 349.23], // G7 (dark tension)
      [233.08, 293.66, 349.23, 415.3]  // Bb7 / Fm6 feel
    ];
    const hauntNotes = [523.25, 466.16, 415.3, 392.0, 311.13];

    this.startLookaheadSequencer(stepSec, (idx, when) => {
      const step = idx % 16;
      const bar = Math.floor(idx / 16) % 4;
      const t = when + (step % 2 === 1 ? 0.022 : 0);

      if (step === 0 || step === 10 || (step === 7 && bar % 2 === 1)) {
        this.playDrumKick(125, 40, 0.28, 0.26, t);
      }
      if (step === 4 || step === 12) {
        this.playTripHopSnare(t);
      }
      if (step % 2 === 0 || step === 15) {
        const accent = step % 4 === 2 ? 0.045 : 0.024;
        this.playHat(accent, 0.05, 5200, t);
      }
      if (step === 0 || step === 10) {
        this.playWarmBass(bassBars[bar], step === 0 ? 0.95 : 0.65, 0.2, t);
      }
      if (step === 0) {
        const chord = chords[bar];
        chord.forEach((f, cIdx) => {
          this.playRhodesNote(f, 2.4, 0.042, when + cIdx * 0.028);
        });
      }
      if ((step === 6 || step === 14) && Math.random() < 0.42) {
        const f = hauntNotes[Math.floor(Math.random() * hauntNotes.length)];
        this.playVibratoLead(f, 1.4, 0.036, t);
      }
    });
  }

  /* =========================================================
     2B. TRIP-HOP DUB ENGINE («Ночной винил» ~72 BPM, D minor)
     ========================================================= */
  private startTripHopDubEngine() {
    if (!this.ctx || !this.musicBus) return;

    const stepSec = 0.208; // 72 BPM
    const bassBars = [73.42, 73.42, 58.27, 65.41]; // D2 -> D2 -> Bb1 -> C2
    const dubChords: number[][] = [
      [293.66, 349.23, 440.0], // Dm
      [293.66, 349.23, 440.0],
      [233.08, 293.66, 349.23], // Bb
      [261.63, 329.63, 392.0]   // C
    ];

    this.startLookaheadSequencer(stepSec, (idx, when) => {
      const step = idx % 16;
      const bar = Math.floor(idx / 16) % 4;
      const t = when + (step % 2 === 1 ? 0.025 : 0);

      if (step === 0 || step === 9 || (step === 11 && bar === 3)) {
        this.playDrumKick(115, 36, 0.34, 0.27, t);
      }
      if (step === 4 || step === 12) {
        this.playTripHopSnare(t);
      }
      if (step === 6 || step === 14) {
        this.playAnalogRim(0.045, t);
      }
      if (step % 2 === 0) {
        this.playHat(step % 4 === 2 ? 0.04 : 0.02, 0.045, 4800, t);
      }
      if (step === 0 || step === 6 || step === 10) {
        this.playWarmBass(bassBars[bar], 0.85, 0.22, t);
      }
      if (step === 3) {
        dubChords[bar].forEach((f) => this.playRhodesNote(f, 0.9, 0.048, t));
      } else if (step === 6) {
        dubChords[bar].forEach((f) => this.playRhodesNote(f, 0.7, 0.024, t));
      }
    });
  }

  /* =========================================================
     2C. TRIP-HOP VELVET ENGINE («Бархатная тень» ~82 BPM, E minor)
     ========================================================= */
  private startTripHopVelvetEngine() {
    if (!this.ctx || !this.musicBus) return;

    const stepSec = 0.183; // 82 BPM
    const bassBars = [82.41, 65.41, 73.42, 61.74]; // E2 -> C2 -> D2 -> B1
    const harpNotes = [329.63, 392.0, 493.88, 587.33, 659.25, 493.88, 392.0, 369.99];

    this.startLookaheadSequencer(stepSec, (idx, when) => {
      const step = idx % 16;
      const bar = Math.floor(idx / 16) % 4;
      const t = when + (step % 2 === 1 ? 0.018 : 0);

      if (step === 0 || step === 7 || step === 10) {
        this.playDrumKick(132, 42, 0.25, 0.23, t);
      }
      if (step === 4 || step === 12) {
        this.playTripHopSnare(t);
      }
      if (step % 2 === 0 || step === 13) {
        this.playHat(0.026, 0.04, 6000, t);
      }
      if (step === 0 || step === 8) {
        this.playWarmBass(bassBars[bar], 0.9, 0.17, t);
      }
      if (step % 2 === 0) {
        const n = harpNotes[(step / 2 + bar) % harpNotes.length];
        this.playRhodesNote(n, 1.3, 0.036, t);
      }
      if (step === 12 && bar % 2 === 1) {
        this.playVibratoLead(659.25, 1.5, 0.03, t);
      }
    });
  }

  /* =========================================================
     3. APHEX TWIN / IDM ENGINE (SAW 85–92 ~114 BPM)
     ========================================================= */
  private startAphexEngine() {
    if (!this.ctx || !this.musicBus) return;

    // Warm detuned Juno-style analog pad with slow resonant filter sweep
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.085;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 580;
    filter.Q.value = 2.6;

    const filterLfo = this.ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.09;
    const filterLfoGain = this.ctx.createGain();
    filterLfoGain.gain.value = 260;
    filterLfo.connect(filterLfoGain);
    filterLfoGain.connect(filter.frequency);
    filterLfo.start();
    this.padNodes.push(filterLfo);

    padGain.connect(filter);
    filter.connect(this.musicBus);

    // Warm suspended pad voices (F2, C3, G3, A3) with lush analog detune
    const padFreqs = [87.31, 130.81, 196.0, 220.0];
    padFreqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = idx % 2 === 0 ? -7 : 7;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.36 : 0.22;
      osc.connect(g);
      g.connect(padGain);
      osc.start();
      this.padNodes.push(osc);
    });

    // 114 BPM => 16th note = 0.131s (hardware-clock lookahead scheduled!)
    const stepSec = 0.131;
    const arpScale = [349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const bassProg = [87.31, 73.42, 116.54, 130.81]; // F2 -> D2 -> Bb2 -> C3

    this.startLookaheadSequencer(stepSec, (idx, when) => {
      const step = idx % 16;
      const bar = Math.floor(idx / 16) % 4;

      if (step === 0 || step === 6 || step === 10 || (step === 14 && bar === 3)) {
        this.playDrumKick(155, 48, 0.16, 0.19, when);
      }
      if (step === 2 || step === 5 || step === 8 || step === 11 || step === 13 || step === 15) {
        const bright = step === 8 || step === 15 ? 8500 : 6200;
        const vol = step === 8 ? 0.038 : 0.02;
        this.playHat(vol, 0.028, bright, when);
      }
      if (step === 4 || step === 12 || (step === 9 && bar % 2 === 1)) {
        this.playAnalogRim(step === 9 ? 0.035 : 0.065, when);
      }
      if (step === 0 || step === 8) {
        this.playWarmBass(bassProg[bar], 0.55, 0.13, when);
      }
      if (idx % 3 === 0 || idx % 5 === 0) {
        const noteIdx = (idx * 2 + bar) % arpScale.length;
        if (Math.random() < 0.72) {
          this.playFmBell(arpScale[noteIdx], 0.85, 0.048, when);
        }
      }
    });
  }

  /* =========================================================
     SYNTHESIS PRIMITIVES (EXACT HARDWARE-CLOCK TIMING + CLEAN GC)
     ========================================================= */
  private playDrumKick(startHz: number, endHz: number, dur: number, vol: number, atTime: number) {
    if (!this.ctx || !this.musicBus) return;
    const now = Math.max(this.ctx.currentTime, atTime);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + dur * 0.55);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playTripHopSnare(atTime: number) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const now = Math.max(this.ctx.currentTime, atTime);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 0.85;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.onended = () => {
      try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch {}
    };
    src.start(now);
    src.stop(now + 0.26);

    const body = this.ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190, now);
    body.frequency.exponentialRampToValueAtTime(115, now + 0.09);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.08, now);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    body.connect(bGain);
    bGain.connect(this.musicBus);
    body.onended = () => {
      try { body.disconnect(); bGain.disconnect(); } catch {}
    };
    body.start(now);
    body.stop(now + 0.12);
  }

  private playHat(vol: number, dur: number, hpFreq: number, atTime: number) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const now = Math.max(this.ctx.currentTime, atTime);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hpFreq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.onended = () => {
      try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch {}
    };
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  private playAnalogRim(vol: number, atTime?: number) {
    if (!this.ctx || !this.musicBus) return;
    const now = Math.max(this.ctx.currentTime, atTime ?? this.ctx.currentTime);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(now);
    osc.stop(now + 0.06);
  }

  private playWarmBass(freq: number, dur: number, vol: number, atTime: number) {
    if (!this.ctx || !this.musicBus) return;
    const now = Math.max(this.ctx.currentTime, atTime);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.onended = () => {
      try { osc.disconnect(); filter.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private playRhodesNote(freq: number, dur: number, vol: number, atTime: number) {
    if (!this.ctx || !this.musicBus) return;
    const now = Math.max(this.ctx.currentTime, atTime);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const tine = this.ctx.createOscillator();
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 2, now);
    const tineGain = this.ctx.createGain();
    tineGain.gain.setValueAtTime(vol * 0.35, now);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    tine.connect(tineGain);
    tineGain.connect(this.musicBus);
    gain.connect(this.musicBus);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch {}
    };
    tine.onended = () => {
      try { tine.disconnect(); tineGain.disconnect(); } catch {}
    };
    osc.start(now);
    tine.start(now);
    osc.stop(now + dur + 0.04);
    tine.stop(now + 0.28);
  }

  private playVibratoLead(freq: number, dur: number, vol: number, atTime: number) {
    if (!this.ctx || !this.musicBus) return;
    const now = Math.max(this.ctx.currentTime, atTime);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const vib = this.ctx.createOscillator();
    vib.frequency.value = 5.4;
    const vibGain = this.ctx.createGain();
    vibGain.gain.value = 4.5;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.onended = () => {
      try { osc.disconnect(); vib.disconnect(); vibGain.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.05);
    vib.stop(now + dur + 0.05);
  }

  private playFmBell(freq: number, dur: number, vol: number, atTime?: number) {
    if (!this.ctx || !this.musicBus) return;
    const now = Math.max(this.ctx.currentTime, atTime ?? this.ctx.currentTime);
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const outGain = this.ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.0, now);

    modGain.gain.setValueAtTime(freq * 0.55, now);
    modGain.gain.exponentialRampToValueAtTime(0.01, now + dur * 0.45);

    outGain.gain.setValueAtTime(0.0001, now);
    outGain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    outGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(outGain);
    outGain.connect(this.musicBus);

    carrier.onended = () => {
      try { carrier.disconnect(); mod.disconnect(); modGain.disconnect(); outGain.disconnect(); } catch {}
    };
    carrier.start(now);
    mod.start(now);
    carrier.stop(now + dur + 0.03);
    mod.stop(now + dur + 0.03);
  }

  setFocusMuted(muted: boolean) {
    if (this.focusMuted === muted) return;
    this.focusMuted = muted;
    this.syncGains();
  }

  setAdMuted(muted: boolean) {
    if (this.adMuted === muted) return;
    this.adMuted = muted;
    this.syncGains();
  }

  private syncGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const forceSilence = this.focusMuted || this.adMuted;
    if (forceSilence) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0, now);
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
      return;
    }
    if (this.isAnyAudioEnabled() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(1.0, now, 0.08);

    if (this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(this.getMusicGainValue(), now, 0.14);
    }
    if (this.sfxBus) {
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(this.getSfxGainValue(), now, 0.08);
    }
  }

  private playToneInternal(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
    isMusic = false
  ) {
    if (!this.ctx || !this.sfxBus || !this.musicBus) return;
    if (isMusic && !this.settings.musicEnabled) return;
    if (!isMusic && !this.settings.sfxEnabled) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(isMusic ? this.musicBus : this.sfxBus);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  /** Deep cinematic sub-bass impact layer for weighty, tactile SFX! */
  private playSubImpact(startHz: number, endHz: number, dur: number, vol: number, delay = 0) {
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endHz), t + Math.min(dur * 0.7, 0.28));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.onended = () => {
      try { osc.disconnect(); g.disconnect(); } catch {}
    };
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  /** Warm resonant filtered harmonic note for rich, spacious cinematic chimes! */
  private playWarmResonantTone(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    delay = 0,
    cutoff = 1400
  ) {
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 1.45, now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.42), now + duration);
    lp.Q.value = 1.4;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxBus);
    osc.onended = () => {
      try { osc.disconnect(); lp.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playSpawn() {
    const scale = this.getCurrentTrack().scale;
    const note = scale[Math.floor(Math.random() * 5)];
    this.playSubImpact(120, 56, 0.16, 0.095);
    this.playWarmResonantTone(note * 0.5, 0.36, 0.075, 'triangle', 0, 900);
    this.playToneInternal(note, 0.38, 0.085, 'sine', 0.01);
  }

  /**
   * Soft, organic ASMR granular nibble sound — ONLY audible when zoomed in close!
   * Anti-machine-gun organic spacing (175-310ms + gentle swarm attenuation) prevents repetitive knocking
   * even when 25+ ants dig simultaneously, while keeping subtle material distinction per rock type.
   */
  playDigTick(intensity = 0.7, material: 'soft' | 'clay' | 'stone' | 'quartz' | 'obsidian' = 'soft') {
    if (intensity <= 0.06) return;
    const now = performance.now();
    if (now < this.nextDigAllowedMs) return;
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;

    // Track continuous digging streaks so large swarms sound like a calm organic rustle instead of a jackhammer!
    if (now - this.lastDigSound < 480) {
      this.digStreakCount = Math.min(12, this.digStreakCount + 1);
    } else {
      this.digStreakCount = 0;
    }
    this.lastDigSound = now;

    // Irregular human/organic spacing + occasional micro-pause ("breath") during sustained swarm digging
    const baseGap = 170 + Math.random() * 115;
    const streakSpread = this.digStreakCount > 4 ? 35 + Math.random() * 85 : 0;
    const microPause = this.digStreakCount >= 7 && Math.random() < 0.28 ? 170 + Math.random() * 140 : 0;
    this.nextDigAllowedMs = now + baseGap + streakSpread + microPause;

    // Smoothly calm volume slightly during sustained swarms so it stays cozy and never fatiguing
    const swarmCalm = this.digStreakCount > 2 ? Math.max(0.62, 1 - (this.digStreakCount - 2) * 0.045) : 1;
    const dynVar = 0.78 + Math.random() * 0.34;
    const clamped = Math.max(0.05, Math.min(1, intensity)) * swarmCalm * dynVar;
    const t = this.ctx.currentTime;
    const scale = this.getCurrentTrack().scale;

    // 1. Primary layer: silky granular crunch/rustle from noiseBuffer (soft 11-16ms attack => ZERO percussive knocking!)
    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const nFilt = this.ctx.createBiquadFilter();
      const nGain = this.ctx.createGain();
      const offset = Math.random() * 0.75;
      let attackSec = 0.013;
      let crunchDur = 0.062;
      let crunchVol = 0.058 * clamped;

      if (material === 'quartz') {
        nFilt.type = 'bandpass';
        nFilt.frequency.value = 3000 + Math.random() * 850;
        nFilt.Q.value = 1.4;
        attackSec = 0.011;
        crunchDur = 0.068;
        crunchVol = 0.048 * clamped;
      } else if (material === 'obsidian') {
        nFilt.type = 'bandpass';
        nFilt.frequency.value = 2150 + Math.random() * 650;
        nFilt.Q.value = 1.9;
        attackSec = 0.012;
        crunchDur = 0.072;
        crunchVol = 0.066 * clamped;
      } else if (material === 'stone') {
        nFilt.type = 'bandpass';
        nFilt.frequency.value = 1520 + Math.random() * 480;
        nFilt.Q.value = 1.3;
        attackSec = 0.012;
        crunchDur = 0.068;
        crunchVol = 0.064 * clamped;
      } else if (material === 'clay') {
        nFilt.type = 'bandpass';
        nFilt.frequency.value = 1020 + Math.random() * 340;
        nFilt.Q.value = 1.05;
        attackSec = 0.014;
        crunchDur = 0.064;
        crunchVol = 0.058 * clamped;
      } else {
        nFilt.type = 'bandpass';
        nFilt.frequency.value = 780 + Math.random() * 280;
        nFilt.Q.value = 0.85;
        attackSec = 0.015;
        crunchDur = 0.058;
        crunchVol = 0.052 * clamped;
      }

      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.linearRampToValueAtTime(crunchVol, t + attackSec);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + crunchDur);

      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(this.sfxBus);
      nSrc.onended = () => {
        try { nSrc.disconnect(); nFilt.disconnect(); nGain.disconnect(); } catch {}
      };
      nSrc.start(t, offset, crunchDur + 0.015);
    }

    // 2. Subtle melodic/textural whisper (NO kick-drum sub-impact, NO sawtooth, NO sharp pitch-drop thump!)
    // Plays on ~55% of nibbles for soft/clay/stone, and gently shimmers on quartz/obsidian.
    const wantTone = material === 'quartz' || material === 'obsidian' || Math.random() < 0.52;
    if (wantTone) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (material === 'quartz') {
        const base = (scale[Math.floor(Math.random() * Math.min(5, scale.length))] || 520) * (1.5 + Math.random() * 0.14);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 0.96, t + 0.14);
        lp.type = 'lowpass';
        lp.frequency.value = 3400;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.042 * clamped, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.145);
      } else if (material === 'obsidian') {
        const base = (scale[Math.floor(Math.random() * 4)] || 320) * (1.05 + Math.random() * 0.1);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 0.86, t + 0.095);
        lp.type = 'bandpass';
        lp.frequency.value = 1180 + clamped * 420;
        lp.Q.value = 1.4;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.036 * clamped, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.105);
      } else if (material === 'stone') {
        const base = (scale[Math.floor(Math.random() * 4)] || 260) * (0.85 + Math.random() * 0.1);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 0.88, t + 0.082);
        lp.type = 'lowpass';
        lp.frequency.value = 640 + clamped * 260;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.036 * clamped, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      } else {
        const base = (scale[Math.floor(Math.random() * 5)] || 300) * (0.9 + Math.random() * 0.12);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.075);
        lp.type = 'lowpass';
        lp.frequency.value = 560 + clamped * 240;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.028 * clamped, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.082);
      }

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxBus);
      osc.onended = () => {
        try { osc.disconnect(); lp.disconnect(); gain.disconnect(); } catch {}
      };
      osc.start(t);
      osc.stop(t + (material === 'quartz' ? 0.155 : 0.115));
    }

    // 3. Occasional very soft low pebble crumb ONLY on hard stone/obsidian (max once per 0.85s, never knocking!)
    if ((material === 'stone' || material === 'obsidian') && now - this.lastHeavyChipMs >= 850 && intensity > 0.45) {
      this.lastHeavyChipMs = now;
      this.playWarmResonantTone(material === 'obsidian' ? 148 : 176, 0.09, 0.028 * clamped, 'sine', 0.006, 360);
    }
  }

  /** Soft dreamy harmonic chord when ants uncover a fresh contour segment of the hidden artwork! */
  playArtLineResonance(step = 0) {
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const scale = this.getCurrentTrack().scale;
    const baseIdx = step % Math.max(1, scale.length - 2);
    const f1 = (scale[baseIdx] || 392) * 1.5;
    const f2 = (scale[(baseIdx + 2) % scale.length] || 523.25) * 1.5;
    this.playToneInternal(f1, 0.62, 0.062, 'sine', 0);
    this.playToneInternal(f2, 0.78, 0.054, 'triangle', 0.055);
  }

  /** Crisp subtle UI hover blip */
  playUiHover() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.03);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.042, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.042);
  }

  /** Clean tactile cinematic UI button click */
  playUiClick() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(145, t + 0.05);
    lp.type = 'lowpass';
    lp.frequency.value = 1100;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxBus);
    osc.onended = () => {
      try { osc.disconnect(); lp.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(t);
    osc.stop(t + 0.068);
    this.playSubImpact(110, 52, 0.075, 0.065);
  }

  /** Original Sugar Ants studio signature: warm bioluminescent kalimba cascade as the ant draws GrAx! */
  playSplashLogo() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const notes = [329.63, 392.0, 493.88, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this.playToneInternal(f, 0.52, 0.055, 'sine', 0.08 + idx * 0.095);
      this.playToneInternal(f * 2, 0.25, 0.02, 'triangle', 0.08 + idx * 0.095);
    });
  }

  /** Epic 4-beat subterranean seismic intro impacts (0=Blocks, 1=Colony, 2=One Sugar, 3=Launch Drop!) */
  playIntroBeat(step: 0 | 1 | 2 | 3) {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;

    // 1. Subterranean seismic bass impact (escalates in weight & presence across beats!)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    const startFreq = [115, 130, 148, 165][step];
    const endFreq = [36, 41, 46, 32][step];
    const subDur = step === 3 ? 0.95 : 0.48;
    subOsc.frequency.setValueAtTime(startFreq, t);
    subOsc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.22);
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.exponentialRampToValueAtTime(step === 3 ? 0.3 : 0.22, t + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + subDur);
    subOsc.connect(subGain);
    subGain.connect(this.sfxBus);
    subOsc.start(t);
    subOsc.stop(t + subDur + 0.05);

    // 2. Crisp tactile mineral/mandible transient snap
    const snapOsc = this.ctx.createOscillator();
    const snapGain = this.ctx.createGain();
    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(640 + step * 190, t);
    snapOsc.frequency.exponentialRampToValueAtTime(160, t + 0.055);
    snapGain.gain.setValueAtTime(0.0001, t);
    snapGain.gain.exponentialRampToValueAtTime(0.11, t + 0.004);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    snapOsc.connect(snapGain);
    snapGain.connect(this.sfxBus);
    snapOsc.start(t);
    snapOsc.stop(t + 0.075);

    // 3. Signature rising harmonic identity per beat!
    if (step === 0) {
      // Beat 0 — Massive Rock Strata: low gritty fifth + fast crystalline ticks
      this.playToneInternal(146.83, 0.85, 0.075, 'sawtooth', 0.01);
      this.playToneInternal(220.0, 0.75, 0.065, 'triangle', 0.04);
      [587.33, 659.25, 739.99, 880.0].forEach((f, i) => {
        this.playToneInternal(f, 0.14, 0.032, 'sine', 0.07 + i * 0.07);
      });
    } else if (step === 1) {
      // Beat 1 — Ant Colony Awakening: bioluminescent emerald swarm arpeggio
      const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
      notes.forEach((f, i) => {
        this.playToneInternal(f, 0.42, 0.062, i % 2 === 0 ? 'triangle' : 'sine', 0.02 + i * 0.055);
      });
    } else if (step === 2) {
      // Beat 2 — ONE SUGAR: radiant golden crystalline chord shimmer
      const notes = [329.63, 493.88, 659.25, 987.77, 1318.51];
      notes.forEach((f, i) => {
        this.playToneInternal(f, 0.95, 0.068, 'sine', 0.015 + i * 0.05);
      });
    } else {
      // Beat 3 — EPIC LAUNCH DROP: grand resonant fanfare melting into the map!
      const chord = [146.83, 220.0, 293.66, 369.99, 440.0, 587.33, 880.0, 1174.66];
      chord.forEach((f, i) => {
        this.playToneInternal(f, 1.35, i < 2 ? 0.08 : 0.06, i < 3 ? 'triangle' : 'sine', i * 0.028);
      });
    }
  }

  /** Original atmospheric "Dive into the Colony" chapter swell: soft warm drone + glassy water-drop notes */
  playChapterIntro() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const scale = this.getCurrentTrack().scale;
    const root = (scale[0] || 220) * 0.5;

    // Gentle subterranean warm swell
    for (const mult of [1, 1.5, 2]) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(root * mult, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.exponentialRampToValueAtTime(920, t + 1.4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(mult === 1 ? 0.09 : 0.045, t + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 2.5);
    }

    // Delicate glassy dewdrop chimes
    const chimes = [scale[2] || 329.63, scale[4] || 440, scale[5] || 493.88, (scale[2] || 329.63) * 2];
    chimes.forEach((f, idx) => {
      this.playToneInternal(f, 0.9, 0.055, 'sine', 0.25 + idx * 0.28);
    });
  }

  /** Crisp organic pop-pop-pop when initial nest chamber opens */
  playRevealPop(step: number) {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = 220 + step * 75;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 0.8, t);
    osc.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.055);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  /** Subtle joyful ding when completing a tutorial hint step */
  playHintDone() {
    this.playToneInternal(587.33, 0.22, 0.075, 'sine', 0);
    this.playToneInternal(880, 0.34, 0.085, 'sine', 0.06);
  }

  /** Warm golden triumphant chime when unlocking an Achievement (+1% ant speed!) */
  playAchievementUnlock() {
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      this.playToneInternal(f, 0.55, 0.085, 'sine', idx * 0.065);
      this.playToneInternal(f * 1.5, 0.3, 0.025, 'triangle', idx * 0.065 + 0.02);
    });
  }

  /** Magical shimmering cinematic arpeggio when discovering a Secret Collectible Artifact */
  playArtifactFound() {
    this.playSubImpact(150, 46, 0.72, 0.24);
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      this.playWarmResonantTone(f * 0.5, 1.2, 0.075, 'triangle', idx * 0.075, 1100);
      this.playToneInternal(f, 1.1, 0.095, 'sine', idx * 0.075 + 0.015);
    });
  }

  /** Grand euphoric cinematic fanfare when a map reaches 100% cleared! */
  playEpicClearFanfare() {
    this.playSubImpact(160, 38, 1.5, 0.3);
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      this.playWarmResonantTone(f * 0.5, 2.6, 0.075, 'triangle', idx * 0.08, 1200);
      this.playToneInternal(f, 2.7, 0.105, 'sine', idx * 0.085);
    });
  }

  playArtReveal(intensity = 1) {
    if (intensity <= 0.04) return;
    const now = performance.now();
    if (now - this.lastArtSound < 280) return;
    this.lastArtSound = now;
    const clamped = Math.max(0.04, Math.min(1, intensity));
    const scale = this.getCurrentTrack().scale;
    const note = scale[Math.min(scale.length - 1, 4 + Math.floor(Math.random() * 4))];
    this.playWarmResonantTone(note, 0.52, 0.04 * clamped, 'triangle', 0, 1400);
    this.playToneInternal(note * 2, 0.5, 0.036 * clamped, 'sine', 0.015);
  }

  playCrystal(comboStep = 0) {
    const scale = this.getCurrentTrack().scale;
    const pitchMult = Math.pow(2, Math.min(8, Math.max(0, comboStep)) / 12);
    const idx = Math.min(scale.length - 3, Math.floor(Math.random() * Math.max(1, scale.length - 2)));
    this.playSubImpact(135, 58, 0.22, 0.13);
    this.playWarmResonantTone(scale[idx] * 0.5 * pitchMult, 0.5, 0.08, 'triangle', 0, 1200);
    this.playToneInternal(scale[idx] * pitchMult, 0.55, 0.11, 'sine', 0);
    this.playToneInternal(scale[idx + 2] * pitchMult, 0.68, 0.095, 'sine', 0.07);
    this.playToneInternal(scale[idx + 2] * 2 * pitchMult, 0.42, 0.042, 'sine', 0.105);
  }

  /** Soft harmonic chime when breaking through a wall into a big artwork reveal or biome milestone */
  playBreakthroughChime() {
    const scale = this.getCurrentTrack().scale;
    this.playToneInternal(scale[0], 0.65, 0.06, 'sine', 0);
    this.playToneInternal(scale[2], 0.72, 0.055, 'triangle', 0.06);
    this.playToneInternal(scale[4] || scale[scale.length - 1], 0.85, 0.05, 'sine', 0.12);
  }

  /** Gentle wooden-glass "tap the glass" ping when nudging free ants in an empty tunnel */
  playTapGlass() {
    const scale = this.getCurrentTrack().scale;
    const f = scale[Math.floor(Math.random() * Math.min(4, scale.length))] * 1.5;
    this.playToneInternal(f, 0.18, 0.045, 'sine', 0);
  }

  /** Grand Cinematic "Found a Diamond!" Sugar discovery fanfare: crystal glint + seismic drop + harp sweep + grand chord swell! */
  playSugarFound() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;

    // 1. Deep cinematic seismic bass drop (impact moment!)
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, t);
    sub.frequency.exponentialRampToValueAtTime(48, t + 0.42);
    subG.gain.setValueAtTime(0.0001, t);
    subG.gain.exponentialRampToValueAtTime(0.32, t + 0.014);
    subG.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
    sub.connect(subG);
    subG.connect(this.sfxBus);
    sub.start(t);
    sub.stop(t + 1.9);

    // 2. Crisp cut-diamond glass-chime transient right on impact
    this.playToneInternal(2093.0, 0.55, 0.075, 'sine', 0.0);
    this.playToneInternal(2637.02, 0.48, 0.055, 'triangle', 0.025);
    this.playToneInternal(3135.96, 0.65, 0.042, 'sine', 0.055);

    // 3. Ascending celestial harp / diamond shimmer cascade during camera swoop (0.08s .. 0.85s)
    const diamondNotes = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98, 2093.0];
    diamondNotes.forEach((f, i) => {
      const delay = 0.08 + i * 0.072;
      this.playToneInternal(f, 2.0 - i * 0.05, i < 4 ? 0.105 : 0.085, 'sine', delay);
      if (i >= 3) {
        this.playToneInternal(f * 2, 0.72, 0.03, 'triangle', delay + 0.03);
      }
    });

    // 4. Grand warm orchestral triumph swell peaking as cinema banner & card bloom (+0.85s)
    const grandChord = [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    grandChord.forEach((f, idx) => {
      this.playToneInternal(f, 2.8, idx < 2 ? 0.08 : 0.068, idx < 2 ? 'triangle' : 'sine', 0.85 + idx * 0.032);
    });
  }

  playUpgrade() {
    const scale = this.getCurrentTrack().scale;
    this.playSubImpact(140, 52, 0.26, 0.15);
    this.playWarmResonantTone(scale[3] * 0.5, 0.45, 0.09, 'triangle', 0, 1200);
    this.playWarmResonantTone(scale[3], 0.38, 0.095, 'triangle', 0.015, 1800);
    this.playToneInternal(scale[5], 0.58, 0.115, 'sine', 0.07);
    this.playToneInternal(scale[5] * 1.5, 0.42, 0.045, 'sine', 0.12);
  }

  /** Deep resonant golden chord when unlocking a permanent Colony Blessing */
  playBlessingUnlock() {
    this.ensureStarted();
    this.playSubImpact(155, 42, 0.85, 0.26);
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      this.playWarmResonantTone(f * 0.5, 1.4, 0.075, 'triangle', idx * 0.065, 1300);
      this.playToneInternal(f, 1.5, 0.088, 'sine', idx * 0.065 + 0.015);
    });
  }

  /** Cinematic bass-drop + rising harmonic surge when activating Colony Overdrive Pulse! */
  playOverdrivePulse() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    this.playSubImpact(180, 36, 0.78, 0.3);
    const t = this.ctx.currentTime;
    const sweep = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(110, t);
    sweep.frequency.exponentialRampToValueAtTime(440, t + 0.42);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, t);
    lp.frequency.exponentialRampToValueAtTime(2400, t + 0.42);
    lp.Q.value = 3.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    sweep.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    sweep.onended = () => {
      try { sweep.disconnect(); lp.disconnect(); g.disconnect(); } catch {}
    };
    sweep.start(t);
    sweep.stop(t + 0.7);
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.playToneInternal(f, 0.68, 0.07, 'sine', 0.08 + idx * 0.045);
    });
  }

  /** Subtle shimmering chime when Queen mutation spawns a special ant (camera-proximity scaled!) */
  playMutationSpawn(intensity = 1) {
    if (intensity <= 0.04) return;
    const clamped = Math.max(0.04, Math.min(1, intensity));
    const scale = this.getCurrentTrack().scale;
    this.playSubImpact(125, 58, 0.2, 0.08 * clamped);
    this.playToneInternal(scale[4], 0.42, 0.075 * clamped, 'sine', 0);
    this.playToneInternal(scale[6], 0.52, 0.065 * clamped, 'sine', 0.07);
    this.playToneInternal(scale[7] || scale[6] * 1.2, 0.6, 0.055 * clamped, 'triangle', 0.14);
  }

  /** Very quiet, gentle descending sigh when a summoned ant's lifespan ends (ONLY when close & visible!) */
  playAntExpire(intensity = 1) {
    if (intensity <= 0.04) return;
    const now = performance.now();
    if (now - this.lastExpireSound < 600) return;
    this.lastExpireSound = now;
    const clamped = Math.max(0.04, Math.min(1, intensity));
    const scale = this.getCurrentTrack().scale;
    this.playToneInternal(scale[2] * 0.5, 0.28, 0.042 * clamped, 'sine', 0);
    this.playToneInternal(scale[0] * 0.5, 0.36, 0.035 * clamped, 'sine', 0.08);
  }

  /** Warm golden cinematic sonar ping when launching the Bloodhound (Ищейка) ant */
  playCompassLaunch() {
    const scale = this.getCurrentTrack().scale;
    this.playSubImpact(140, 52, 0.35, 0.18);
    this.playWarmResonantTone(scale[3] * 0.5, 0.65, 0.09, 'triangle', 0, 1000);
    this.playToneInternal(scale[3], 0.45, 0.095, 'sine', 0.01);
    this.playToneInternal(scale[5] * 1.5, 0.85, 0.08, 'sine', 0.07);
  }

  /** Deep seismic rumble + shimmering overtone when an Explosive Spore or Beetle detonates! */
  playSporeBlast() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;
    // Deep cinematic sub drop
    this.playSubImpact(175, 34, 0.52, 0.28);
    // Filtered seismic noise burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, t);
      lp.frequency.exponentialRampToValueAtTime(160, t + 0.34);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.sfxBus);
      src.onended = () => {
        try { src.disconnect(); lp.disconnect(); ng.disconnect(); } catch {}
      };
      src.start(t);
      src.stop(t + 0.4);
    }
    this.playWarmResonantTone(220, 0.38, 0.08, 'triangle', 0.02, 1100);
    this.playToneInternal(659.25, 0.44, 0.045, 'sine', 0.06);
  }

  /** Sparkling upward rush chime with sub-swell when Sugar Dust triggers colony speed fever! */
  playSugarDustRush() {
    this.playSubImpact(130, 58, 0.38, 0.16);
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, idx) => {
      this.playWarmResonantTone(f * 0.5, 0.5, 0.055, 'triangle', idx * 0.05, 1400);
      this.playToneInternal(f, 0.58, 0.075, 'sine', idx * 0.05);
    });
  }

  /** Organic shimmering hatch chime when an Ancient Cocoon frees allied ants! */
  playCocoonHatch() {
    this.playSubImpact(125, 50, 0.32, 0.15);
    const notes = [329.63, 440, 587.33, 783.99];
    notes.forEach((f, idx) => {
      this.playWarmResonantTone(f, 0.52, 0.08, idx % 2 === 0 ? 'triangle' : 'sine', idx * 0.055, 1600);
    });
  }

  /** Deep resonant sonar pheromone pulse when placing a Pheromone Beacon */
  playBeaconPlace() {
    this.playSubImpact(135, 52, 0.32, 0.17);
    this.playWarmResonantTone(246.94, 0.48, 0.085, 'triangle', 0, 1000);
    this.playToneInternal(493.88, 0.38, 0.075, 'sine', 0.01);
    this.playToneInternal(739.99, 0.52, 0.065, 'sine', 0.055);
  }

  /** Heavy cinematic thud + low-passed crunch when crushing all active ants */
  playCrushAll() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const t = this.ctx.currentTime;
    this.playSubImpact(165, 34, 0.42, 0.28);
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, t);
    lp.frequency.exponentialRampToValueAtTime(140, t + 0.24);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    osc.onended = () => {
      try { osc.disconnect(); lp.disconnect(); g.disconnect(); } catch {}
    };
    osc.start(t);
    osc.stop(t + 0.3);
    this.playWarmResonantTone(145, 0.28, 0.09, 'triangle', 0.03, 520);
  }

  /** Rich bubbly acid-sizzle burst when an Evolved Scout triggers a poison collision blast */
  playPoisonBlast(intensity = 0.7) {
    if (intensity <= 0.04) return;
    this.playSubImpact(130, 56, 0.16, 0.09 * intensity);
    this.playWarmResonantTone(280, 0.22, 0.06 * intensity, 'triangle', 0, 1200);
    this.playToneInternal(560, 0.24, 0.042 * intensity, 'sine', 0.03);
  }

  /** Triumphant ascending colony horn & crystalline chord when unlocking a new Ant class on a map! */
  playAntUnlock() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    this.playSubImpact(145, 58, 0.42, 0.22);
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
    notes.forEach((f, idx) => {
      const delay = idx * 0.065;
      this.playWarmResonantTone(f * 0.5, 0.62, 0.072, 'triangle', delay, 1650);
      this.playToneInternal(f, 0.72, 0.088, idx === notes.length - 1 ? 'triangle' : 'sine', delay);
    });
    this.playToneInternal(1174.66, 0.85, 0.048, 'sine', 0.28);
  }

  /** Dramatic resonant harmonic swell + shimmering metamorphosis chime when unlocking an Evolution / Mutation! */
  playEvolutionUnlock() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    this.playSubImpact(195, 42, 0.68, 0.3);
    const chord = [220.0, 329.63, 440.0, 554.37, 659.25, 880.0];
    chord.forEach((f, idx) => {
      const delay = idx * 0.055;
      this.playWarmResonantTone(f, 0.95, 0.068, idx < 3 ? 'sawtooth' : 'triangle', delay, 1250 + idx * 240);
    });
    const shimmer = [880.0, 1108.73, 1318.51, 1760.0];
    shimmer.forEach((f, idx) => {
      this.playToneInternal(f, 0.78, 0.052, 'sine', 0.22 + idx * 0.065);
    });
  }

  /** Epic royal treasure fanfare when purchasing an item in the Colony Shop! */
  playShopPurchase() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    this.playSubImpact(170, 46, 0.72, 0.3);
    const fanfare = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      const delay = idx * 0.072;
      this.playWarmResonantTone(f * 0.5, 0.88, 0.075, 'triangle', delay, 1800);
      this.playToneInternal(f, 0.92, 0.082, 'sine', delay);
    });
    // Golden final crown sparkle
    this.playToneInternal(1318.51, 1.05, 0.055, 'sine', 0.46);
    this.playToneInternal(1567.98, 1.15, 0.052, 'sine', 0.54);
    this.playToneInternal(2093.0, 1.25, 0.042, 'sine', 0.62);
  }

  /** Mysterious glittering chime when discovering a hidden Easter Egg! */
  playSecretChime() {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    this.playSubImpact(130, 55, 0.38, 0.16);
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      this.playToneInternal(f, 0.68, 0.068, idx % 2 === 0 ? 'sine' : 'triangle', idx * 0.06);
    });
  }

  /** Crisp playful twinkling spark when clicking the Main Menu SUGAR ANTS logo! */
  playLogoSpark(combo = 1) {
    this.ensureStarted();
    if (!this.ctx || !this.sfxBus || !this.settings.sfxEnabled) return;
    const pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const base = pent[(Math.max(1, combo) - 1) % pent.length];
    this.playToneInternal(base, 0.24, 0.068, 'sine', 0);
    this.playToneInternal(base * 1.5, 0.28, 0.048, 'triangle', 0.035);
  }
}
