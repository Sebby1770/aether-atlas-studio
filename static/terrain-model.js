// Expedition data is independent of the DOM and rendering resolution.
// The same 1024 × 1024 toroidal height field drives navigation, picking,
// pitch, map shading, the flyover and the coordinates in a shared score.
const Terrain = (() => {
  const music = typeof module !== "undefined" ? require("./music.js") : Music;
  const size = 1024, mask = size - 1, limit = 8;
  const wrap = n => (n % size + size) % size;
  const delta = n => wrap(n + size / 2) - size / 2;
  const cell = (x, z) => (Math.floor(x) & mask) + (Math.floor(z) & mask) * size;
  const coords = id => ({ x: id & mask, z: id >>> 10 });
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = t => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + t * (b - a);
  const rgb = hex => hex.match(/../g).map(v => parseInt(v, 16));
  const biomes = [
    { name: "Amethyst Reach", sea: "Silver river", mid: "Crystal shelf", peak: "Violet spire",
      sky: ["090924", "372467", "ac69bb", "ffbf99"], land: ["433072", "ad75ae", "ffe6dc"], water: ["353692", "8dc9ff"] },
    { name: "Twin Sun Mesa", sea: "Salt lake", mid: "Dune field", peak: "Basalt mesa",
      sky: ["1f1228", "793041", "f57e38", "ffdd82"], land: ["762c28", "e26f2d", "ffdea0"], water: ["ac5733", "ffda80"] },
    { name: "Prism Fjord", sea: "Melt channel", mid: "Blue ice", peak: "Glacial ridge",
      sky: ["041223", "024959", "29b3ab", "ffe3b5"], land: ["085165", "62cecd", "edffff"], water: ["00798a", "a9fff4"] },
    { name: "Coral Sound", sea: "Rose lagoon", mid: "Coral shoal", peak: "Opal bluff",
      sky: ["230f38", "712460", "ee4e80", "ffe09b"], land: ["991b54", "e35585", "ffd0b9"], water: ["77216d", "ffd3ca"] },
    { name: "Cobalt Rift", sea: "Luminous rift", mid: "Glass plain", peak: "Obsidian summit",
      sky: ["020b1c", "08275f", "336ee2", "c4e6ff"], land: ["10294e", "2d6bc8", "dfefff"], water: ["0b84ea", "85f0ff"] },
  ];
  const home = () => ({ x: 512, z: 800, yaw: 0, horizon: .437, lift: 75 });
  function example(id) {
    const shift = [0, 12, -16, 9, -8][id];
    return [[405, 485], [439, 387], [517, 509], [588, 407], [625, 485]]
      .map(([x, z], i) => cell(x + (i % 2 ? shift : 0), z + shift * (i - 2)));
  }

  // A period separates worlds. A dash is an intentionally empty route.
  // Unvisited worlds are omitted. An "o" prefix restores the orbital view.
  function encode(world, routes) {
    const parts = routes.map(path => !path ? "" : path.length
      ? path.map(id => id.toString(36).padStart(4, "0")).join("") : "-");
    while (parts.length && !parts.at(-1)) parts.pop();
    return [world == null ? "o" : String(world), ...parts].join(".");
  }

  function decode(raw) {
    if (typeof raw !== "string" || raw.length > 166 || !/^[0-4o](?:\.(?:[0-9a-z]{0,32}|-)){0,5}$/.test(raw)) return null;
    const [id, ...pieces] = raw.split(".");
    const routes = Array(5).fill(null);
    for (const [i, piece] of pieces.entries()) {
      if (!piece) continue;
      if (piece === "-") { routes[i] = []; continue; }
      if (piece.length % 4) return null;
      routes[i] = piece.match(/.{4}/g).map(token => parseInt(token, 36));
      if (routes[i].some(key => key >= size * size)) return null;
    }
    return { world: id === "o" ? null : Number(id), routes };
  }

  function random(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  // Sample the low-frequency noise on an integer lattice so the borders
  // meet exactly. Fill entire scanlines to avoid millions of allocations.
  function noiseLayer(dest, rand, period, amplitude, ridges) {
    const n = size / period;
    const field = Float32Array.from({length: n * n}, rand);
    const t = Float32Array.from({length: period}, (_, i) => smooth(i / period));
    for (let z = 0; z < size; z++) {
      const j = Math.floor(z / period);
      const v = t[z % period];
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n, row = (j + 1) % n;
        const a = mix(field[j * n + i], field[row * n + i], v);
        const b = mix(field[j * n + next], field[row * n + next], v);
        const start = z * size + i * period;
        for (let k = 0; k < period; k++) {
          const value = mix(a, b, t[k]);
          dest[start + k] += amplitude * (ridges ? 1 - Math.abs(2 * value - 1) : value);
        }
      }
    }
  }

  function generate(id, seed = 0) {
    const rand = random(9981 + id * 7283 + seed);
    const heights = new Float32Array(size * size);
    const field = new Float32Array(size * size);
    const heightScale = [.59, .72, .64, .48, .69][id];
    let amp = 1;
    for (let period = 128; period >= 2; period /= 2) {
      noiseLayer(field, rand, period, amp, id !== 1 && period >= 8);
      amp *= [.52, .44, .53, .49, .56][id];
    }
    // A winding glacial channel cuts across the highlands. Per-world
    // profiles add terraces, broken floes, flooded calderas or basalt spurs.
    for (let z = 0; z < size; z++) {
      const phase = 2 * Math.PI * z / size;
      const bend = 49 * Math.sin(phase * 3 + 1.45 + id) + 17 * Math.sin(phase * 7 + id);
      const mouth = 1 - Math.cos(phase + 1.65);
      for (let x = 0; x < size; x++) {
        const key = z * size + x;
        const n = field[key];
        const dx = Math.abs(delta(x - 512 - bend - 15 * (n - .95)));
        const slope = smooth(clamp((dx - 14) / 230));
        const distant = smooth(clamp((mouth - 1.05) / .85));
        const foothill = clamp((dx - 15) / 65);
        const range = clamp(slope + distant * .77);
        let h = n * (9 + 26 * foothill + 78 * range) - 17 + 15 * range;
        if (id === 1) h = h * 1.36 + 10 * Math.tanh((h - 29) * .38) + 2.5 * Math.sin(h * .6);
        if (id === 2) h += Math.sin(.15 * h) * 3 + 5;
        if (id === 3) h = h * 1.35 - 21 + 12 * Math.sin(phase * 6 + x * Math.PI / 64);
        if (id === 4) h += 13 * Math.tanh((n - .85) * 4);
        heights[key] = Math.max(0, h * heightScale * smooth(clamp(Math.hypot(x - 512, z - 800) / 116)));
      }
    }
    return heights;
  }

  function describe(map, key, scene) {
    const {x, z} = coords(key);
    const height = map[key], bio = biomes[scene.id];
    const type = !height ? bio.sea : height < 32 ? bio.mid : bio.peak;
    const node = {
      id: key, x: x / mask, y: 1 - Math.min(1, Math.sqrt(height / 105) * .77 + (1 - z / mask) * .23),
      r: 2.2 + 1.8 * z / size, mass: height ? .95 + height / 126 : 2.4,
    };
    return { x, z, height, type, note: music.noteFor(node, scene.score) };
  }

  // Gently move the camera from one waypoint to the next. Unwrap each
  // segment independently to follow the shorter path across the map edge.
  function flight(path, step) {
    const i = Math.floor(step) % path.length;
    const a = coords(path[i]), b = coords(path[(i + 1) % path.length]);
    const t = smooth(step % 1);
    const yaw = -.24 + .54 * Math.sin(2 * Math.PI * step / path.length);
    const x = a.x + t * delta(b.x - a.x), z = a.z + t * delta(b.z - a.z);
    return { x: wrap(x - Math.sin(yaw) * 248), z: wrap(z + Math.cos(yaw) * 248),
      yaw, horizon: .285, lift: 104 + 18 * Math.sin(step * Math.PI / path.length), target: {x, z} };
  }

  // Each stop occupies four beats. The ground sets the opening note.
  // The two stars that answer it come from the current concert arrangement.
  const beats = 4;
  function score(map, path, scene) {
    return path.flatMap((key, i) => {
      const {note, x, z} = describe(map, key, scene);
      const star = scene.notes[(Math.floor(x / 86) + i) % scene.notes.length];
      const answer = scene.notes[(Math.floor(z / 86) + i + 5) % scene.notes.length];
      return [note, {...star, velocity: 55}, {...note, midi: note.midi - 12, velocity: 77},
        {...answer, velocity: 43}];
    });
  }

  function soundtrack(map, path, scene) {
    if (!path.length) throw new RangeError("Choose a waypoint first");
    const notes = score(map, path, scene);
    const pcm = music.synthesize(notes, scene.score.bpm, scene.score.voice);
    const n = pcm.left.length;
    for (let i = 0; i < n; i++) {
      const fade = Math.min(1, i / 300, (n - i - 1) / 4600);
      pcm.left[i] *= fade;
      pcm.right[i] *= fade;
    }
    return pcm;
  }

  return {size, limit, home, biomes, wrap, clamp, mix, delta, cell, coords, rgb,
    beats, score, soundtrack,
    example, encode, decode, generate, describe, random, flight};
})();
if (typeof module !== "undefined") module.exports = Terrain;
