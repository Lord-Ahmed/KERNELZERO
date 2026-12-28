/**
 * Procedural Web Audio API synthesizer — zero external audio files.
 * Single shared AudioContext unlocked synchronously on the first user gesture
 * (pointerup / touchend / keydown) without `await` before `resume()`, and
 * resumed again on `visibilitychange` for iOS `interrupted` state recovery.
 */
class KernelSynth {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private comboCount = 0;
  private lastClickAt = 0;
  private unlockBound = false;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  bindAutoUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      this.ensureContextSync();
    };

    window.addEventListener('pointerup', unlock, { passive: true });
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.ctx && (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')) {
        try {
          void this.ctx.resume();
        } catch {
          // Ignore resume errors
        }
      }
    });
  }

  private ensureContextSync(): AudioContext | null {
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

    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      try {
        void this.ctx.resume();
      } catch {
        // Ignore resume errors
      }
    }

    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.12);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      this.noiseBuffer = buf;
    }

    return this.ctx;
  }

  private ready(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.ensureContextSync();
    if (!ctx || ctx.state === 'closed') return null;
    return ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, volume: number, cutoffHz = 2400, delay = 0): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  /** (1) Crisp mechanical click with combo pitch rise and Heat coloration. */
  playClick(heatPct = 0): void {
    const nowMs = Date.now();
    if (nowMs - this.lastClickAt < 450) {
      this.comboCount = Math.min(12, this.comboCount + 1);
    } else {
      this.comboCount = 0;
    }
    this.lastClickAt = nowMs;

    const basePitch = 520 + this.comboCount * 22 + Math.min(100, heatPct) * 2.2;
    this.playTone(basePitch, basePitch * 0.42, 0.045, 'triangle', 0.08);
    this.playNoiseBurst(0.025, 0.045, 3200 + heatPct * 18);
  }

  /** (2) Clean terminal confirmation chirp for buying nodes/upgrades. */
  playBuy(): void {
    this.playTone(440, 660, 0.065, 'square', 0.045, 0);
    this.playTone(660, 880, 0.09, 'triangle', 0.065, 0.045);
  }

  /** (3) Ascending triad for firewall breach or Breach Matrix success. */
  playBreachSuccess(): void {
    this.playTone(392, 392, 0.1, 'triangle', 0.06, 0);
    this.playTone(523.25, 523.25, 0.11, 'triangle', 0.065, 0.06);
    this.playTone(783.99, 1046.5, 0.22, 'sine', 0.08, 0.12);
    this.playNoiseBurst(0.06, 0.03, 4000, 0.12);
  }

  /** (4) Warm amber hum pulse when crossing into Redline overclock. */
  playRedline(): void {
    this.playTone(190, 320, 0.16, 'sawtooth', 0.05, 0);
    this.playTone(320, 260, 0.18, 'triangle', 0.055, 0.09);
  }

  /** (5) Urgent dual-beep firewall throttle alert. */
  playAlert(): void {
    this.playTone(880, 620, 0.11, 'sawtooth', 0.065, 0);
    this.playTone(880, 520, 0.15, 'sawtooth', 0.07, 0.14);
    this.playNoiseBurst(0.08, 0.045, 1800, 0);
  }

  /** (6) Compressed purge hiss + optional Ghost Evasion chime. */
  playFlush(isGhostEvasion = false): void {
    this.playNoiseBurst(0.11, 0.07, 1400, 0);
    this.playTone(460, 180, 0.12, 'sine', 0.06, 0);
    if (isGhostEvasion) {
      this.playTone(587.33, 880, 0.18, 'sine', 0.075, 0.08);
      this.playTone(1174.66, 1174.66, 0.22, 'triangle', 0.06, 0.16);
    }
  }

  /** (7) Deep resonant chord for achievement unlocks & Wipe & Reboot prestige. */
  playPrestige(): void {
    this.playTone(130.81, 261.63, 0.45, 'sawtooth', 0.045, 0);
    this.playTone(261.63, 392.0, 0.35, 'triangle', 0.06, 0.08);
    this.playTone(523.25, 783.99, 0.4, 'sine', 0.075, 0.18);
    this.playTone(1046.5, 1046.5, 0.5, 'sine', 0.06, 0.32);
  }
}

export const synth = new KernelSynth();
