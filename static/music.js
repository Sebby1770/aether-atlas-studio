// Pure score model shared by the editor, audio renderer and export tests.
const Music = (() => {
  const scales = {
    pentatonic: [0, 2, 4, 7, 9],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    major: [0, 2, 4, 5, 7, 9, 11],
    whole: [0, 2, 4, 6, 8, 10],
  };
  const voices = {
    glass: { program: 10, attack: .008, decay: .42, partials: [[1, .65], [2.003, .19], [3, .08], [4.01, .04], [.5, .12]] },
    harp: { program: 46, attack: .004, decay: .24, partials: [[1, .59], [2, .26], [3, .15], [4, .08], [5, .05]] },
    halo: { program: 89, attack: .075, decay: .56, partials: [[1, .46], [.996, .23], [1.004, .19], [.5, .27], [2, .07]] },
  };
  const sampleRate = 32000;
  const maxSteps = 24;
  const keys = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const name = midi => keys[midi % 12] + (Math.floor(midi / 12) - 1);

  function valid(score, count) {
    return score && Number.isInteger(score.bpm) && score.bpm >= 48 && score.bpm <= 180
      && Number.isInteger(score.key) && score.key >= 48 && score.key <= 59
      && Object.hasOwn(voices, score.voice) && Object.hasOwn(scales, score.scale)
      && Array.isArray(score.route) && score.route.length <= maxSteps
      && score.route.every(id => Number.isInteger(id) && id >= 0 && id < count);
  }

  function encode(score) {
    return [score.bpm, score.key, score.scale, score.voice, ...score.route].join(".");
  }

  function decode(text, count) {
    const [tempo, key, scale, voice, ...route] = text.split(".");
    if (!route.every(value => /^\d+$/.test(value))) return null;
    const score = { bpm: Number(tempo), key: Number(key), scale, voice, route: route.map(Number) };
    return valid(score, count) ? score : null;
  }

  function pattern(field, mode) {
    const stars = field.stars?.length ? field.stars : field.nodes.slice(0, 12);
    const theta = node => Math.atan2(node.y - .5, node.x - .5);
    const orbit = stars.map(star => star.id)
      .sort((a, b) => theta(field.nodes[a]) - theta(field.nodes[b]) || a - b);
    if (mode === "weave") {
      const half = Math.ceil(orbit.length / 2);
      return orbit.slice(0, half).flatMap((id, i) => [id, orbit[i + half]]).filter(id => id != null);
    }
    if (mode === "mass") return stars.map(star => star.id);
    return orbit;
  }

  function noteFor(node, score) {
    // North is high. Two octaves span the map, with the root at both poles.
    const scale = scales[score.scale];
    const degree = Math.round((1 - node.y) * scale.length * 2);
    const midi = score.key + scale[degree % scale.length] + 12 * Math.floor(degree / scale.length);
    return {
      id: node.id, midi, label: name(midi),
      velocity: Math.round(52 + Math.min(node.r / 4.2, 1) * 56),
      pan: .12 + node.x * .76,
      sustain: .7 + Math.min(2.6, Math.max(0, node.mass)) * .24,
    };
  }

  function notes(field, score) {
    return score.route.map(id => noteFor(field.nodes[id], score));
  }

  // Mix a seamless loop. Each decaying tail and its stereo reflections wrap
  // into the beginning of the buffer, including for a single-note motif.
  function synthesize(notes, bpm, voice) {
    const preset = voices[voice];
    const beat = sampleRate * 60 / bpm;
    const length = Math.round(beat * notes.length);
    const left = new Float32Array(length);
    const right = new Float32Array(length);
    for (let index = 0; index < notes.length; index++) {
      const note = notes[index];
      const start = Math.round(index * beat);
      const freq = 440 * 2 ** ((note.midi - 69) / 12);
      const pan = note.pan * Math.PI / 2;
      const amplitude = .46 * note.velocity / 127;
      const l = amplitude * Math.cos(pan), r = amplitude * Math.sin(pan);
      const decay = preset.decay * note.sustain;
      const size = Math.ceil(Math.min(3.4, 6 * decay) * sampleRate);
      const attack = preset.attack * sampleRate;
      const mono = new Float32Array(size);
      // An oscillator recurrence avoids per-sample trigonometry. The envelope
      // decays a little faster for each upper partial.
      for (const [ratio, weight] of preset.partials) {
        const omega = 2 * Math.PI * freq * ratio / sampleRate;
        const damp = Math.exp(-Math.max(1, ratio ** .73) / (decay * sampleRate));
        const c = Math.cos(omega) * damp, s = Math.sin(omega) * damp;
        let x = weight, y = 0;
        for (let i = 0; i < size; i++) {
          mono[i] += y;
          const next = x * c - y * s;
          y = x * s + y * c;
          x = next;
        }
      }
      const echo = Math.round(beat * .75);
      for (let i = 0; i < size; i++) {
        const signal = mono[i] * Math.min(1, i / attack, (size - i) / 400);
        const j = (start + i) % length;
        const k = (j + echo) % length;
        const m = (k + echo) % length;
        left[j] += signal * l;
        right[j] += signal * r;
        left[k] += signal * r * .22;
        right[k] += signal * l * .22;
        left[m] += signal * l * .085;
        right[m] += signal * r * .085;
      }
    }
    for (let i = 0; i < length; i++) {
      left[i] = Math.tanh(left[i] * 1.38);
      right[i] = Math.tanh(right[i] * 1.38);
    }
    return { left, right, sampleRate };
  }

  function wav({ left, right, sampleRate }) {
    const bytes = new Uint8Array(44 + left.length * 4);
    const view = new DataView(bytes.buffer);
    const text = (at, value) => bytes.set(new TextEncoder().encode(value), at);
    const u16 = (at, value) => view.setUint16(at, value, true);
    const u32 = (at, value) => view.setUint32(at, value, true);
    text(0, "RIFF"); u32(4, bytes.length - 8); text(8, "WAVEfmt ");
    u32(16, 16); u16(20, 1); u16(22, 2); u32(24, sampleRate);
    u32(28, sampleRate * 4); u16(32, 4); u16(34, 16);
    text(36, "data"); u32(40, bytes.length - 44);
    for (let i = 0; i < left.length; i++) {
      view.setInt16(44 + i * 4, Math.round(left[i] * 32767), true);
      view.setInt16(46 + i * 4, Math.round(right[i] * 32767), true);
    }
    return bytes;
  }

  function midi(notes, bpm, voice) {
    // Format 0, one track, 96 ticks per quarter. Every delta fits a byte.
    const tempo = Math.round(60000000 / bpm);
    const events = [0, 0xff, 0x51, 3, tempo >> 16, tempo >> 8, tempo, 0, 0xc0, voices[voice].program];
    for (const note of notes) {
      events.push(0, 0xb0, 10, Math.round(note.pan * 127), 0, 0x90, note.midi, note.velocity, 96, 0x80, note.midi, 0);
    }
    events.push(0, 0xff, 0x2f, 0);
    return Uint8Array.from([
      77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96,
      77, 84, 114, 107, 0, 0, events.length >> 8, events.length, ...events,
    ]);
  }

  return { valid, encode, decode, pattern, notes, noteFor, name, maxSteps, synthesize, wav, midi };
})();

if (typeof module !== "undefined") module.exports = Music;
