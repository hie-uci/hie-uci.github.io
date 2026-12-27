// Hands the microphone samples to the page in periods of 1024, aligned to the sample clock of the sweep (src/lib/soundRadar.ts).
class Recorder extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(1024); this.n = 0; }
  process([input]) {
    const x = input[0];
    if (!x) { this.n = 0; return true; }
    if (this.n === 0 && currentFrame % 1024 !== 0) return true;
    this.block.set(x, this.n); this.n += x.length;
    if (this.n === 1024) { this.port.postMessage(this.block.slice()); this.n = 0; }
    return true;
  }
}
registerProcessor('recorder', Recorder);
