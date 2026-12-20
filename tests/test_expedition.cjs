const test = require("node:test");
const assert = require("node:assert/strict");
const Terrain = require("../static/terrain-model.js");
const Concert = require("../static/concert-model.js");
const Music = require("../static/music.js");
const {execFileSync} = require("node:child_process");

const catalogue = JSON.parse(execFileSync("python3", ["-c",
  "import json; from aether_atlas.concert import catalogue; print(json.dumps(catalogue()))"
], {cwd: __dirname + "/.."}));
const scenes = Concert.arrange(catalogue, Concert.original());

test("a seeded million-cell terrain per planet, each with a playable starter path", () => {
  const examples = new Set();
  for (const scene of scenes) {
    const id = scene.id;
    const map = Terrain.generate(id);
    assert.equal(map.length, 1024 * 1024);
    assert.ok(map.every(v => Number.isFinite(v) && v >= 0));
    assert.ok(map.some(v => v === 0));
    assert.ok(map.some(v => v > 50));
    const example = Terrain.example(id);
    assert.equal(new Set(example).size, 5);
    const notes = example.map(key => Terrain.describe(map, key, scene).note.midi);
    assert.ok(new Set(notes).size >= 2);
    examples.add(notes.join(","));
    if (id === 0) assert.deepEqual(Terrain.generate(id), map);
  }
  assert.equal(examples.size, 5);
});

test("surface links bound world, sample count and coordinates, and preserve empty paths", () => {
  const max = Array(5).fill(Array(8).fill(1024 * 1024 - 1));
  assert.deepEqual(Terrain.decode(Terrain.encode(4, max)), {world: 4, routes: max});
  const routes = [[], null, [0, 1, 84, 84], [], null];
  assert.deepEqual(Terrain.decode(Terrain.encode(null, routes)), {world: null, routes});
  for (const value of [null, "", "x", "9", "5.0000", "0.zzzz", "0.123", "0.----", "o.<script>",
    "0.0000.0000.0000.0000.0000.0000", "0." + "0000".repeat(9)]) {
    assert.equal(Terrain.decode(value), null);
  }
});

test("toroidal positions and the flight camera take the short path across a seam", () => {
  assert.deepEqual(Terrain.coords(Terrain.cell(-1, 1026)), {x: 1023, z: 2});
  const path = [Terrain.cell(1000, 800), Terrain.cell(24, 800)];
  const pose = Terrain.flight(path, .5);
  assert.equal(Terrain.wrap(pose.target.x), 0);
  assert.equal(pose.target.z, 800);
  for (const key of path) {
    const single = Terrain.flight([key], .75);
    assert.deepEqual(single.target, Terrain.coords(key));
    assert.ok(single.x >= 0 && single.x < 1024 && single.z >= 0 && single.z < 1024);
  }
});

test("height raises pitch, east pans right, camera motion leaves the route unchanged", () => {
  const scene = scenes[0], map = new Float32Array(1024 * 1024);
  const start = Terrain.cell(2, 444), east = Terrain.cell(712, 444);
  const water = Terrain.describe(map, start, scene);
  const sea = Terrain.describe(map, east, scene);
  assert.equal(water.note.midi, sea.note.midi);
  assert.ok(sea.note.pan > water.note.pan);
  map[start] = 120;
  const summit = Terrain.describe(map, start, scene);
  assert.ok(summit.note.midi > water.note.midi);
  const phrase = Terrain.score(map, [start, east], scene);
  Terrain.flight([start, east], .24);
  assert.deepEqual(phrase, Terrain.score(map, [start, east], scene));
  assert.equal(phrase.length, 8);
  assert.equal(phrase[0].midi, summit.note.midi);
  assert.equal(phrase[2].midi, summit.note.midi - 12);
  assert.equal(phrase[4].midi, sea.note.midi);
});

test("the exported stereo recording and MIDI use four beats per beacon at concert tempo", () => {
  const scene = scenes[2], map = Terrain.generate(2);
  const path = Terrain.example(2);
  const pcm = Terrain.soundtrack(map, path, scene);
  const n = path.length * 4 * 60 / scene.score.bpm * 32000;
  assert.equal(pcm.left.length, n);
  assert.equal(pcm.right.length, n);
  assert.ok(pcm.left.every(v => Math.abs(v) <= 1));
  assert.ok(pcm.right.some(v => v > .09));
  const wav = Music.wav(pcm);
  assert.equal(wav.length, 44 + 4 * n);
  const midi = Music.midi(Terrain.score(map, path, scene), scene.score.bpm, scene.score.voice);
  assert.equal(midi.filter(v => v === 0x90).length, 20);
  assert.throws(() => Terrain.soundtrack(map, [], scene), RangeError);
});
