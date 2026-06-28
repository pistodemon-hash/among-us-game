// ============================================================
// AUDIO SYSTEM — procedural audio using Web Audio API
// ============================================================

let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

function playTone(freq, type, duration, volume = 0.3, delay = 0) {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  } catch (_) {}
}

function playNoise(duration, volume = 0.1, filterFreq = 1000) {
  try {
    const ctx = getCtx();
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + duration);
  } catch (_) {}
}

export const Audio = {
  /** Footstep tick */
  step() {
    playNoise(0.05, 0.04, 200);
  },

  /** Task interaction click */
  taskClick() {
    playTone(880, 'sine', 0.08, 0.2);
  },

  /** Task completed */
  taskComplete() {
    playTone(660, 'sine', 0.1, 0.3);
    playTone(880, 'sine', 0.1, 0.3, 0.1);
    playTone(1100, 'sine', 0.15, 0.3, 0.2);
  },

  /** Kill effect */
  kill() {
    playNoise(0.3, 0.5, 300);
    playTone(220, 'sawtooth', 0.3, 0.4);
  },

  /** Emergency meeting button */
  emergency() {
    for (let i = 0; i < 3; i++) {
      playTone(880, 'square', 0.2, 0.4, i * 0.25);
      playTone(440, 'square', 0.2, 0.2, i * 0.25 + 0.1);
    }
  },

  /** Body reported */
  report() {
    playTone(330, 'sawtooth', 0.4, 0.5);
    playTone(220, 'sawtooth', 0.4, 0.4, 0.2);
  },

  /** Voting confirmed */
  vote() {
    playTone(440, 'sine', 0.1, 0.25);
    playTone(550, 'sine', 0.1, 0.25, 0.08);
  },

  /** Win sound */
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => playTone(n, 'sine', 0.3, 0.4, i * 0.15));
  },

  /** Defeat sound */
  lose() {
    const notes = [440, 370, 311, 262];
    notes.forEach((n, i) => playTone(n, 'sawtooth', 0.4, 0.4, i * 0.2));
  },

  /** Sabotage alert siren */
  sabotage() {
    for (let i = 0; i < 2; i++) {
      playTone(660, 'sawtooth', 0.15, 0.35, i * 0.3);
      playTone(550, 'sawtooth', 0.15, 0.3, i * 0.3 + 0.15);
    }
  },

  /** Vent whoosh */
  vent() {
    playNoise(0.2, 0.2, 800);
    playTone(200, 'sine', 0.2, 0.1);
  },

  /** Door close */
  door() {
    playNoise(0.1, 0.3, 150);
  },

  /** Eject whoosh */
  eject() {
    playNoise(0.6, 0.3, 500);
    playTone(150, 'sine', 0.5, 0.2);
    playTone(80, 'sine', 0.5, 0.15, 0.3);
  },

  /** UI button click */
  click() {
    playTone(700, 'sine', 0.05, 0.15);
  },

  /** Resume AudioContext if suspended (browsers require user gesture) */
  resume() {
    try {
      const ctx = getCtx();
      if (ctx.state === 'suspended') ctx.resume();
    } catch (_) {}
  },
};
