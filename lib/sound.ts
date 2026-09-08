export class Sound {
  context: AudioContext | null = null;
  muted = false;
  lastShot = 0;
  music: {
    master: GainNode;
    nodes: (OscillatorNode | AudioBufferSourceNode)[];
    glint?: ReturnType<typeof setTimeout>;
  } | null = null;
  unlock() {
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => {});
    } catch {}
  }
  startMusic() {
    if (this.muted || this.music || !this.context) return;
    const c = this.context;
    if (c.state !== 'running') return;
    const t = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, t);
    master.gain.exponentialRampToValueAtTime(0.06, t + 3);
    master.connect(c.destination);
    // 저역 드론: 살짝 어긋난 두 오실레이터를 로우패스 필터로 통과시켜 불안한 우주선 배경음을 만든다.
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 7;
    filter.connect(master);
    const nodes: (OscillatorNode | AudioBufferSourceNode)[] = [];
    for (const [freq, type, gain] of [
      [55, 'sawtooth', 0.5],
      [55.4, 'sine', 0.5],
      [82.41, 'triangle', 0.28],
      [220, 'sine', 0.05],
    ] as [number, OscillatorType, number][]) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const g = c.createGain();
      g.gain.value = gain;
      o.connect(g);
      g.connect(filter);
      o.start(t);
      nodes.push(o);
    }
    // 느린 LFO로 필터를 쓸어 숨쉬는 듯한 긴장감을 준다.
    const lfo = c.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.06;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 170;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(t);
    nodes.push(lfo);
    this.music = { master, nodes };
    this.scheduleGlint();
  }
  private scheduleGlint() {
    const delay = 4000 + Math.random() * 7000;
    const glint = setTimeout(() => {
      const c = this.context;
      if (!this.music || !c || this.muted) return;
      const t = c.currentTime;
      // 간헐적으로 멀리서 울리는 금속성 소나 핑 — 호러 분위기의 악센트.
      const o = c.createOscillator();
      o.type = 'triangle';
      const base = [523, 622, 415, 349][Math.floor(Math.random() * 4)];
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 0.55, t + 1.6);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      o.connect(g);
      g.connect(this.music.master);
      o.start(t);
      o.stop(t + 1.9);
      this.scheduleGlint();
    }, delay);
    if (this.music) this.music.glint = glint;
  }
  stopMusic() {
    if (!this.music || !this.context) return;
    const c = this.context,
      t = c.currentTime,
      m = this.music;
    clearTimeout(m.glint);
    m.master.gain.cancelScheduledValues(t);
    m.master.gain.setValueAtTime(Math.max(0.0001, m.master.gain.value), t);
    m.master.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    for (const n of m.nodes) {
      try {
        n.stop(t + 0.9);
      } catch {}
    }
    setTimeout(() => {
      try {
        m.master.disconnect();
      } catch {}
    }, 1100);
    this.music = null;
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
    if (this.music) clearTimeout(this.music.glint);
    this.music = null;
    void this.context?.close().catch(() => {});
  }
}
