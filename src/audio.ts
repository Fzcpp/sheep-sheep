/** 纯 WebAudio 合成音效，没有外部音频文件；首次手势后才初始化。 */

export class AudioKit {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setEnabled(value: boolean): void {
    this.enabled = value;
    if (this.master) this.master.gain.value = value ? 0.22 : 0;
  }

  private tone(freq: number, start: number, duration: number, type: OscillatorType = 'sine', volume = 1): void {
    if (!this.ctx || !this.master || !this.enabled) return;
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  pick(): void { this.tone(520, 0, 0.10, 'triangle', 0.55); this.tone(780, 0.03, 0.09, 'sine', 0.3); }
  blocked(): void { this.tone(140, 0, 0.16, 'sawtooth', 0.28); }
  match(): void {
    this.tone(660, 0, 0.16, 'triangle', 0.5);
    this.tone(880, 0.07, 0.18, 'triangle', 0.45);
    this.tone(1320, 0.14, 0.22, 'sine', 0.35);
  }
  tool(): void { this.tone(380, 0, 0.12, 'square', 0.25); this.tone(620, 0.08, 0.16, 'triangle', 0.35); }
  undo(): void { this.tone(440, 0, 0.12, 'sine', 0.4); this.tone(330, 0.07, 0.14, 'sine', 0.3); }
  win(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.12, 0.38, 'triangle', 0.5));
  }
  lose(): void {
    [392, 330, 262].forEach((f, i) => this.tone(f, i * 0.16, 0.36, 'sawtooth', 0.24));
  }
  click(): void { this.tone(600, 0, 0.06, 'sine', 0.3); }
}
