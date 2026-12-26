// Gölge Malikanesi — Prosedürel Web Audio Ses Motoru (harici ses dosyası kullanmaz)

const MUTE_STORAGE_KEY = 'golge_malikanesi_muted';

class ManorAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Depolama erişilemezse yoksay
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.12,
    delay: number = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, q: number, volume: number, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + delay);
    filter.Q.setValueAtTime(q, ctx.currentTime + delay);
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.03);
  }

  public playDialClick(): void {
    this.playTone(420, 0.045, 'triangle', 0.1, 0, 190);
    this.playTone(1250, 0.025, 'sine', 0.04, 0, 880);
  }

  public playUnlock(): void {
    this.playTone(220, 0.14, 'triangle', 0.14, 0, 140);
    this.playTone(523.25, 0.28, 'triangle', 0.11, 0.09);
    this.playTone(659.25, 0.36, 'sine', 0.1, 0.21);
    this.playTone(783.99, 0.55, 'sine', 0.09, 0.34);
  }

  public playError(): void {
    this.playTone(175, 0.18, 'sawtooth', 0.08, 0, 130);
    this.playTone(138, 0.26, 'sawtooth', 0.08, 0.13, 98);
  }

  public playVentSend(): void {
    this.playNoise(0.55, 680, 2.2, 0.11, 0);
    this.playTone(260, 0.22, 'triangle', 0.06, 0.05, 110);
  }

  public playVentArrive(): void {
    this.playTone(180, 0.14, 'triangle', 0.15, 0, 75);
    this.playTone(698.46, 0.22, 'sine', 0.08, 0.11);
    this.playTone(880, 0.28, 'sine', 0.07, 0.22);
  }

  public playGlassClink(): void {
    this.playTone(2150, 0.16, 'sine', 0.07, 0, 1980);
    this.playTone(3220, 0.12, 'sine', 0.045, 0.015, 2980);
  }

  public playAcidHiss(): void {
    this.playNoise(0.85, 3400, 1.1, 0.1, 0);
    this.playNoise(0.45, 1900, 2.0, 0.06, 0.25);
  }

  public playValveTurn(): void {
    this.playTone(145, 0.18, 'sawtooth', 0.06, 0, 96);
    this.playNoise(0.28, 1650, 3.0, 0.07, 0.06);
  }

  public playClockChime(): void {
    // Büyük sarkaçlı saat çanı
    const freqs = [293.66, 587.33, 880];
    freqs.forEach((f, idx) => {
      this.playTone(f, 1.4 - idx * 0.25, 'sine', 0.09 / (idx + 1), 0);
    });
    this.playTone(220, 1.6, 'triangle', 0.08, 0.65);
  }

  public playTick(): void {
    this.playTone(980, 0.032, 'square', 0.03, 0, 520);
  }

  public playVictory(): void {
    const chord = [293.66, 369.99, 440, 587.33, 739.99];
    chord.forEach((f, i) => {
      this.playTone(f, 1.25, 'triangle', 0.09, i * 0.12);
    });
    this.playTone(880, 1.5, 'sine', 0.08, 0.72);
  }

  public playByKey(key: string): void {
    switch (key) {
      case 'dial':
      case 'click':
        this.playDialClick();
        break;
      case 'unlock':
        this.playUnlock();
        break;
      case 'error':
        this.playError();
        break;
      case 'vent_send':
        this.playVentSend();
        break;
      case 'vent_arrive':
        this.playVentArrive();
        break;
      case 'glass':
        this.playGlassClink();
        break;
      case 'acid':
        this.playAcidHiss();
        break;
      case 'valve':
        this.playValveTurn();
        break;
      case 'clock':
      case 'chime':
        this.playClockChime();
        break;
      case 'tick':
        this.playTick();
        break;
      case 'victory':
        this.playVictory();
        break;
      default:
        break;
    }
  }
}

export const manorAudio = new ManorAudioEngine();
