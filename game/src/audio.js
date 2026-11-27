// audio.js — every sound is synthesized with WebAudio oscillators and noise: no audio
// files, nothing to load. A tiny step-sequenced barn-dance loop plays under the run, and
// each game event gets its own short, readable sting.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  const ensure = () => {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    return true;
  };

  /** One oscillator note: frequency glide from `from` to `to` over `seconds`. */
  const note = (from, to, seconds, type = 'square', volume = 0.16, when = 0) => {
    if (!ensure()) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  };

  /** A burst of filtered noise, for thuds, rustles and the net's swish. */
  const noise = (seconds, volume = 0.2, frequency = 800, when = 0) => {
    if (!ensure()) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  };

  // A cheerful two-bar loop: bass note then two plucks, in a folk-dance pattern.
  const MELODY = [392, 523, 587, 523, 440, 523, 659, 587, 392, 523, 587, 784, 659, 587, 523, 440];
  const playMusicStep = () => {
    if (!context || muted) return;
    const step = musicStep % MELODY.length;
    if (step % 4 === 0) note(step < 8 ? 131 : 98, step < 8 ? 131 : 98, 0.22, 'triangle', 0.11);
    note(MELODY[step], MELODY[step], 0.13, 'triangle', 0.055);
    musicStep += 1;
  };

  return {
    /** Call from a user gesture so the browser allows sound. */
    unlock: () => ensure(),
    jump: () => note(300, 660, 0.16, 'square', 0.12),
    duck: () => noise(0.08, 0.1, 1200),
    corn: () => {
      note(880, 880, 0.07, 'sine', 0.16);
      note(1318, 1318, 0.12, 'sine', 0.16, 0.07);
    },
    nearMiss: () => note(1200, 1800, 0.09, 'sine', 0.1),
    hit: () => {
      noise(0.18, 0.3, 500);
      note(700, 180, 0.28, 'sawtooth', 0.18);
      note(950, 500, 0.2, 'square', 0.12, 0.05); // the squawk
    },
    stage: () => {
      note(523, 523, 0.1, 'square', 0.12);
      note(659, 659, 0.1, 'square', 0.12, 0.1);
      note(784, 784, 0.18, 'square', 0.12, 0.2);
    },
    caught: () => {
      note(392, 392, 0.16, 'sawtooth', 0.14);
      note(330, 330, 0.16, 'sawtooth', 0.14, 0.16);
      note(262, 196, 0.4, 'sawtooth', 0.16, 0.32);
      noise(0.3, 0.2, 700, 0.1);
    },
    escaped: () => {
      const line = [523, 659, 784, 1046, 784, 1046, 1318];
      line.forEach((f, i) => note(f, f, 0.16, 'square', 0.12, i * 0.11));
    },
    startMusic: () => {
      if (!ensure() || musicTimer) return;
      musicTimer = window.setInterval(playMusicStep, 168);
    },
    stopMusic: () => {
      if (musicTimer) window.clearInterval(musicTimer);
      musicTimer = null;
    },
    toggleMute: () => {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: () => muted,
  };
}
