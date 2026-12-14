import { SoundscapeId } from '../types/mindspace';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeNode: AudioNode | null = null;
  private gainNode: GainNode | null = null;
  private currentType: SoundscapeId = 'off';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stopAmbient(): void {
    if (this.activeNode) {
      try {
        if ('stop' in this.activeNode && typeof (this.activeNode as AudioScheduledSourceNode).stop === 'function') {
          (this.activeNode as AudioScheduledSourceNode).stop();
        }
        this.activeNode.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      this.activeNode = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      this.gainNode = null;
    }
    this.currentType = 'off';
  }

  public startAmbient(type: SoundscapeId, volume = 0.25): void {
    this.stopAmbient();
    if (type === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.25;
    gain.connect(ctx.destination);
    this.gainNode = gain;
    this.currentType = type;

    if (type === 'focus-hum') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 174; // Calm low focus drone
      osc.connect(gain);
      osc.start();
      this.activeNode = osc;
      return;
    }

    // Generate 2 seconds of smooth noise buffer
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.35;
      }
    } else if (type === 'rain') {
      // Pink noise approximation
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    } else {
      // Brown noise (Library ambient warmth)
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.connect(gain);
    noise.start();
    this.activeNode = noise;
  }

  public setVolume(volume: number): void {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)) * 0.25,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public getCurrentType(): SoundscapeId {
    return this.currentType;
  }

  public playAlertChime(kind: 'complete' | 'distraction'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = kind === 'complete' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(kind === 'complete' ? 528 : 330, now);
    if (kind === 'complete') {
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.25);
    } else {
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.2);
    }

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }
}

export const soundEngine = new SoundEngine();
