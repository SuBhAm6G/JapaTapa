import type { SoundStyle } from '../domain';

interface WindowWithWebkitAudio {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

const MASTER_AMPLIFICATION = 2.0;

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private outputBus: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const audioWin = window as unknown as WindowWithWebkitAudio;
    const AudioCtx = audioWin.AudioContext ?? audioWin.webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(MASTER_AMPLIFICATION, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-6, ctx.currentTime);
    compressor.knee.setValueAtTime(12, ctx.currentTime);
    compressor.ratio.setValueAtTime(6, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.12, ctx.currentTime);

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    this.ctx = ctx;
    this.outputBus = masterGain;
    return this.ctx;
  }

  private getOutputDestination(ctx: AudioContext): AudioNode {
    return this.outputBus ?? ctx.destination;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.04);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      channel[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public unlock(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
  }

  public play(style: SoundStyle): void {
    if (style === 'mute') return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        this.synthesize(ctx, style);
      }).catch(() => undefined);
      return;
    }

    this.synthesize(ctx, style);
  }

  private synthesize(ctx: AudioContext, style: SoundStyle): void {
    const now = ctx.currentTime;
    if (style === 'wooden-bead') {
      this.playWoodenBead(ctx, now);
    } else if (style === 'brass-chime') {
      this.playBrassChime(ctx, now);
    } else if (style === 'temple-bell') {
      this.playTempleBell(ctx, now);
    }
  }

  private playWoodenBead(ctx: AudioContext, now: number): void {
    const dest = this.getOutputDestination(ctx);

    // 1. Short filtered wood-tap transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.Q.setValueAtTime(3.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.18, now + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);

    noise.start(now);
    noise.stop(now + 0.03);

    // 2. Warm hollow tulasi/sandalwood body resonance
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.055);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.22, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(bodyGain);
    bodyGain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.075);
  }

  private playBrassChime(ctx: AudioContext, now: number): void {
    const dest = this.getOutputDestination(ctx);
    const partials: ReadonlyArray<{ freq: number; amp: number; decay: number }> = [
      { freq: 880, amp: 0.14, decay: 0.58 },
      { freq: 1324, amp: 0.08, decay: 0.44 },
      { freq: 1986, amp: 0.04, decay: 0.31 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + p.decay + 0.02);
    }
  }

  private playTempleBell(ctx: AudioContext, now: number): void {
    const dest = this.getOutputDestination(ctx);
    const partials: ReadonlyArray<{ freq: number; amp: number; decay: number }> = [
      { freq: 528, amp: 0.18, decay: 1.25 },
      { freq: 1054, amp: 0.09, decay: 0.88 },
      { freq: 1418, amp: 0.05, decay: 0.62 },
      { freq: 2116, amp: 0.025, decay: 0.4 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + p.decay + 0.03);
    }
  }
}

export const soundEngine = new ProceduralAudioEngine();

export const SOUND_STYLE_LABELS: Readonly<Record<SoundStyle, string>> = {
  'wooden-bead': 'Wooden Bead Tap',
  'brass-chime': 'Gentle Brass Chime',
  'temple-bell': 'Soft Temple Bell',
  mute: 'Silent / Mute',
};
