// audio.js — tiny WebAudio cues, synthesised on the fly (no files, no network).
// Silent until the player's first input, as browsers require.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.1, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    cast() { noise(0.25, 0.05); tone(700, 0.3, 'sine', 0.03, 240); },
    plip() { tone(520, 0.14, 'sine', 0.1, 190); noise(0.1, 0.06); },
    nibble() { tone(880, 0.07, 'triangle', 0.06); },
    bite() { tone(1180, 0.16, 'square', 0.07); tone(1180, 0.16, 'square', 0.07, null, 0.18); noise(0.2, 0.12); },
    hook() { tone(330, 0.2, 'triangle', 0.12, 520); noise(0.3, 0.14); },
    run() { tone(196, 0.35, 'sawtooth', 0.045, 147); },
    splash() { noise(0.35, 0.16); },
    landed() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.11)); },
    snap() { tone(1400, 0.08, 'square', 0.1, 300); noise(0.15, 0.1); },
    miss() { tone(300, 0.25, 'sine', 0.08, 180); },
    buy() { tone(988, 0.12, 'triangle', 0.1); tone(1319, 0.2, 'triangle', 0.1, null, 0.1); },
    dayEnd() { [392, 523, 659, 523].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, null, i * 0.22)); },
  };
}
