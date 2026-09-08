export class Sound {
  context: AudioContext | null = null;
  muted = false;
  lastShot = 0;
  unlock() {
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => {});
    } catch {}
  }
  play = (type: string) => {
    if (this.muted || !this.context || this.context.state !== 'running') return;
    const c = this.context,
      t = c.currentTime;
    if (type === 'shot' && t - this.lastShot < 0.085) return;
    if (type === 'shot') this.lastShot = t;
    const tones: Record<string, [number, number, number, OscillatorType]> = {
      shot: [190, 48, 0.045, 'sawtooth'],
      shotgun: [95, 25, 0.1, 'sawtooth'],
      rail: [800, 70, 0.18, 'triangle'],
      hurt: [90, 30, 0.16, 'square'],
      kill: [150, 50, 0.03, 'triangle'],
      level: [440, 880, 0.4, 'sine'],
      alert: [180, 90, 0.5, 'sawtooth'],
      boss: [220, 660, 0.4, 'triangle'],
      dead: [110, 20, 0.8, 'sawtooth'],
    };
    const [from, to, duration, wave] = tones[type] || tones.shot;
    const o = c.createOscillator(),
      v = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + duration);
    v.gain.setValueAtTime(type === 'shot' ? 0.025 : 0.06, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(v);
    v.connect(c.destination);
    o.start(t);
    o.stop(t + duration);
  };
  close() {
    void this.context?.close().catch(() => {});
  }
}
