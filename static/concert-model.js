// Versioned, bounded arrangements. Positions in the catalogue never change.
const Concert = (() => {
  const music = typeof module !== "undefined" ? require("./music.js") : Music;
  const voices = ["glass", "harp", "halo"];
  const paths = ["orbit", "weave", "mass"];
  const original = () => ({
    bpm: 96, order: [0, 1, 2, 3, 4], sounds: [0, 1, 2, 0, 2], paths: [0, 2, 0, 1, 0],
  });
  const encode = plan => ["v1", plan.bpm, ...[plan.order, plan.sounds, plan.paths].map(a => a.join(""))].join(".");
  function decode(value) {
    if (!/^v1\.\d{2,3}\.[0-4]{5}\.[0-2]{5}\.[0-2]{5}$/.test(value)) return null;
    const [, bpm, order, sounds, patterns] = value.split(".");
    if (+bpm < 60 || +bpm > 144 || new Set(order).size !== 5) return null;
    return { bpm: +bpm, order: Array.from(order, Number), sounds: Array.from(sounds, Number), paths: Array.from(patterns, Number) };
  }

  function arrange(catalogue, plan) {
    return plan.order.map(id => {
      const field = catalogue[id];
      // Keep original Studio IDs even though only the brightest twelve are bundled.
      const nodes = Object.fromEntries(field.stars.map(star => [star.id, star]));
      const sky = { stars: field.stars, nodes };
      const score = { ...field.score, route: music.pattern(sky, paths[plan.paths[id]]),
        voice: voices[plan.sounds[id]], bpm: plan.bpm };
      const notes = music.notes(sky, score);
      return { ...field, score, notes, id, points: score.route.map(key => nodes[key]) };
    });
  }

  // Each movement plays twice. On its return a second voice answers in a
  // lower octave, a dotted eighth behind. A quiet tonic and fifth span both.
  const beats = 24;
  function render(scenes) {
    const { bpm } = scenes[0].score;
    const sampleRate = 32000;
    const frames = Math.round(sampleRate * 60 / bpm * beats / 2);
    const length = frames * 2 * scenes.length;
    const left = new Float32Array(length), right = new Float32Array(length);
    scenes.forEach(({ notes, score }, i) => {
      const melody = music.synthesize(notes, bpm, score.voice);
      const harmony = music.synthesize(notes.map(n => ({ ...n, midi: n.midi - 12, pan: 1 - n.pan })), bpm, "halo");
      const delay = Math.round(frames / 16);
      const omega = 2 * Math.PI * 440 * 2 ** ((score.key - 24 - 69) / 12) / sampleRate;
      for (let j = 0; j < 2 * frames; j++) {
        const index = i * 2 * frames + j;
        const t = j * omega;
        const end = 2 * frames - 1 - j;
        const pad = Math.min(1, j / 19000, end / 19000)
          * (.064 * Math.sin(t) + .04 * Math.sin(t * 1.498) + .022 * Math.sin(t * 2.004));
        const echo = Math.max(0, Math.min(1, (j - frames - delay) / 2800)) * .49;
        const k = (j + frames - delay) % frames;
        const gate = Math.min(1, j / 400, end / 4600) * .61;
        left[index] = (melody.left[j % frames] + harmony.left[k] * echo + pad) * gate;
        right[index] = (melody.right[j % frames] + harmony.right[k] * echo + pad) * gate;
      }
    });
    return { sampleRate, left, right };
  }
  return { original, voices, paths, encode, decode, arrange, render, beats };
})();
if (typeof module !== "undefined") module.exports = Concert;
