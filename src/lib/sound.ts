// Every sound is synthesized with the Web Audio API: no mp3 files to download.
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Wooden fish (mõ): short knock through a band-pass filter. */
export function playMo() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(); o.type = "square";
  o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.03);
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 4;
  const g = c.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  o.connect(bp); bp.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.12);
}

/** Temple / church bell: three decaying partials. */
export function playBell(big = false) {
  const c = ac(); if (!c) return;
  const t = c.currentTime, k = big ? 1.6 : 1;
  for (const [f, a, d] of [[432, 0.45, 5], [1296, 0.16, 3], [2160, 0.07, 2]] as const) {
    const o = c.createOscillator(); o.type = "sine"; o.frequency.value = f / (big ? 2 : 1);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * k, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d * k);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d * k + 0.1);
  }
}

/** Bright "ding" for rewards and correct answers. */
export function playDing(high = false) {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  for (const [f, dt] of [[high ? 1318 : 988, 0], [high ? 1760 : 1318, 0.09]] as const) {
    const o = c.createOscillator(); o.type = "triangle"; o.frequency.value = f;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.25, t + dt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.5);
    o.connect(g); g.connect(c.destination); o.start(t + dt); o.stop(t + dt + 0.55);
  }
}

/** Low buzz for wrong answers, red flags, losses. */
export function playBuzz() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(160, t); o.frequency.linearRampToValueAtTime(90, t + 0.35);
  const g = c.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.42);
}

/** Coins clinking. */
export function playCoins() {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime;
  for (let i = 0; i < 5; i++) {
    const t = t0 + i * 0.07 + Math.random() * 0.02;
    const o = c.createOscillator(); o.type = "sine"; o.frequency.value = 2200 + Math.random() * 1400;
    const g = c.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.13);
  }
}

/** Rain (or forest wind when `soft`): filtered noise that loops until the returned stop() is called. */
export function startRain(soft = false): () => void {
  const c = ac(); if (!c) return () => {};
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = soft ? last * 3.5 : w; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = c.createBiquadFilter(); f.type = soft ? "lowpass" : "highpass"; f.frequency.value = soft ? 600 : 1200;
  const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(soft ? 0.5 : 0.12, c.currentTime + 1.5);
  src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  return () => {
    try {
      const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.8);
      src.stop(t + 0.9);
    } catch { /* already stopped */ }
  };
}
