// Lightweight Web Audio API cozy farm sound effects

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPlow() {
    this.playTone(150, 75, 0.14, 'triangle', 0.16);
    this.playTone(110, 60, 0.11, 'sine', 0.1, 0.04);
  }

  playPlant() {
    this.playTone(320, 480, 0.11, 'sine', 0.12);
    this.playTone(460, 620, 0.1, 'triangle', 0.09, 0.05);
  }

  playWater() {
    this.playTone(540, 820, 0.12, 'sine', 0.08);
    this.playTone(680, 980, 0.12, 'sine', 0.07, 0.06);
  }

  playHarvest() {
    this.playTone(523.25, 587.33, 0.1, 'triangle', 0.13);
    this.playTone(659.25, 783.99, 0.14, 'triangle', 0.13, 0.07);
    this.playTone(1046.5, 1174.66, 0.18, 'sine', 0.1, 0.14);
  }

  playCoin() {
    this.playTone(987.77, 1318.51, 0.1, 'sine', 0.12);
    this.playTone(1318.51, 1567.98, 0.18, 'sine', 0.12, 0.08);
  }

  playStep() {
    this.playTone(180, 120, 0.045, 'sine', 0.03);
  }

  playError() {
    this.playTone(220, 150, 0.14, 'sawtooth', 0.07);
  }

  playClearWithered() {
    this.playTone(190, 110, 0.11, 'triangle', 0.11);
    this.playTone(140, 80, 0.12, 'sine', 0.09, 0.05);
  }

  playShoo() {
    this.playTone(620, 420, 0.09, 'sawtooth', 0.07);
    this.playTone(540, 740, 0.1, 'triangle', 0.08, 0.06);
  }

  playBark() {
    this.playTone(380, 210, 0.09, 'sawtooth', 0.11);
    this.playTone(420, 240, 0.09, 'sawtooth', 0.1, 0.11);
  }

  playPet() {
    this.playTone(587.33, 783.99, 0.12, 'sine', 0.1);
    this.playTone(783.99, 1046.5, 0.14, 'triangle', 0.09, 0.08);
  }

  playHonk() {
    this.playTone(290, 285, 0.13, 'sawtooth', 0.12);
    this.playTone(365, 360, 0.13, 'sawtooth', 0.09);
    this.playTone(290, 285, 0.18, 'sawtooth', 0.12, 0.17);
    this.playTone(365, 360, 0.18, 'sawtooth', 0.09, 0.17);
  }

  playUfo() {
    this.playTone(440, 880, 0.22, 'sine', 0.09);
    this.playTone(880, 520, 0.22, 'sine', 0.09, 0.18);
    this.playTone(520, 1040, 0.28, 'triangle', 0.09, 0.36);
  }

  playBonk() {
    this.playTone(310, 140, 0.11, 'triangle', 0.14);
    this.playTone(520, 680, 0.1, 'sine', 0.1, 0.07);
  }

  playSip() {
    this.playTone(420, 680, 0.09, 'sine', 0.1);
    this.playTone(640, 960, 0.11, 'triangle', 0.11, 0.08);
    this.playTone(880, 1320, 0.16, 'sine', 0.1, 0.16);
  }

  playExhausted() {
    this.playTone(330, 220, 0.18, 'triangle', 0.1);
    this.playTone(220, 150, 0.24, 'sine', 0.09, 0.16);
  }

  playWarningBell() {
    this.playTone(784, 784, 0.18, 'triangle', 0.14);
    this.playTone(1046.5, 1046.5, 0.26, 'sine', 0.13, 0.16);
    this.playTone(784, 784, 0.22, 'triangle', 0.12, 0.36);
  }

  playTick() {
    this.playTone(920, 620, 0.06, 'triangle', 0.1);
  }
}

export const sound = new SoundEngine();
