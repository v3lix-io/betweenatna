// Procedural Web Audio API ambient café soundscape loop at very low volume.
// Adds subtle coffeehouse depth (warm room murmur, occasional distant cup clink, gentle steam hiss)
// synchronized with the AudioLyricsPlayer play/pause toggle.
export class CafeAmbience {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private eventTimer: number | null = null;
  private running = false;

  public async start(): Promise<void> {
    if (this.running) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        await Promise.race([
          this.ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 120)),
        ]);
      }
      if (this.ctx.state !== "running") {
        return;
      }

      const now = this.ctx.currentTime;
      if (!this.masterGain) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.0001, now);
        this.masterGain.connect(this.ctx.destination);
      }

      // Fade in gently to a very subtle background level
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.065, now + 0.5);

      this.startRoomLoop();
      this.running = true;

      if (this.eventTimer !== null) {
        window.clearInterval(this.eventTimer);
      }
      this.eventTimer = window.setInterval(() => {
        this.triggerCafeMicroEvent();
      }, 2800);
    } catch {
      this.running = false;
    }
  }

  public stop(): void {
    this.running = false;
    if (this.eventTimer !== null) {
      window.clearInterval(this.eventTimer);
      this.eventTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    }
    if (this.noiseSource) {
      const src = this.noiseSource;
      this.noiseSource = null;
      window.setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // Ignore already-stopped source
        }
      }, 280);
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      window.setTimeout(() => {
        void ctxToClose.close();
      }, 300);
    }
  }

  private startRoomLoop(): void {
    if (!this.ctx || !this.masterGain || this.noiseSource) return;

    const sampleRate = this.ctx.sampleRate;
    const durationSec = 6;
    const length = sampleRate * durationSec;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish warm noise buffer with crossfaded ends for a seamless loop
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const fadeSamples = Math.floor(sampleRate * 0.15);
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      const blended = data[i] * t + data[tailIdx] * (1 - t);
      data[i] = blended;
      data[tailIdx] = blended;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    // Warm coffeehouse room tone bandpass
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(520, this.ctx.currentTime);
    bandpass.Q.setValueAtTime(0.75, this.ctx.currentTime);

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(1400, this.ctx.currentTime);

    source.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(this.masterGain);
    source.start();

    this.noiseSource = source;
  }

  private triggerCafeMicroEvent(): void {
    if (!this.ctx || !this.masterGain || !this.running || this.ctx.state !== "running") {
      return;
    }

    const now = this.ctx.currentTime;
    const roll = Math.random();

    if (roll < 0.55) {
      // Delicate porcelain cup & spoon clink
      const baseFreq = 2200 + Math.random() * 750;
      const freqs = [baseFreq, baseFreq * 1.48];
      for (const freq of freqs) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
    } else if (roll < 0.85) {
      // Soft distant espresso steam puff
      const sampleRate = this.ctx.sampleRate;
      const puffLen = Math.floor(sampleRate * 0.45);
      const puffBuf = this.ctx.createBuffer(1, puffLen, sampleRate);
      const ch = puffBuf.getChannelData(0);
      for (let i = 0; i < puffLen; i += 1) {
        ch[i] = (Math.random() * 2 - 1) * 0.22;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = puffBuf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3200, now);
      filter.Q.setValueAtTime(1.4, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
    }
  }
}
