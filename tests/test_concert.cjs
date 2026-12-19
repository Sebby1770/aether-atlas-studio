const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const vm = require("node:vm");
const Concert = require("../static/concert-model.js");
const Music = require("../static/music.js");

const html = execFileSync("python3", ["-c",
  "from aether_atlas.concert import compile_concert; print(compile_concert()[0].decode())"
], {encoding: "utf8", cwd: __dirname + "/.."});
const catalogue = JSON.parse(html.match(/id="catalogue">(.+?)<\/script>/)[1]);

test("the actual single-file JavaScript is valid as a classic browser script", () => {
  const code = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  new vm.Script(code);
});

test("v1 links accept every permitted tempo and reject malformed or unbounded input", () => {
  const plan = Concert.original();
  for (let bpm = 60; bpm <= 144; bpm++) {
    const reordered = {...plan, bpm, order: [2, 3, 4, 1, 0]};
    assert.deepEqual(Concert.decode(Concert.encode(reordered)), reordered);
  }
  for (const raw of ["", "v2.96.01234.01202.02010", "v1.59.01234.01202.02010",
    "v1.145.01234.01202.02010", "v1.96.01134.01202.02010", "v1.96.01234.01202.02019",
    "v1.96.01234.01202.02010<script>", "v1.96.01234.01202.02010.1"]) {
    assert.equal(Concert.decode(raw), null);
  }
});

test("each arrangement uses the 12 original Studio star IDs and keeps edits when reordered", () => {
  for (let mode = 0; mode <= 2; mode++) {
    const plan = Concert.original();
    plan.order.reverse();
    plan.paths.fill(mode);
    for (const scene of Concert.arrange(catalogue, plan)) {
      assert.equal(scene.score.voice, Concert.voices[plan.sounds[scene.id]]);
      assert.equal(scene.notes.length, 12);
      assert.deepEqual(scene.notes.map(n => n.id), scene.points.map(p => p.id));
      assert.deepEqual(new Set(scene.score.route), new Set(scene.stars.map(s => s.id)));
      assert.ok(scene.notes.every(n => n.midi >= 48 && n.midi <= 83));
      if (mode === 0) assert.deepEqual(scene.score.route, catalogue[scene.id].score.route);
    }
  }
});

test("stereo WAV uses the exact playback samples with a second phrase and silent cuts", () => {
  const plan = Concert.original();
  const scenes = Concert.arrange(catalogue, plan);
  const pcm = Concert.render(scenes);
  const {left, right, sampleRate} = pcm;
  assert.equal(left.length, 75 * sampleRate);
  assert.equal(left.length, right.length);
  const frames = 15 * sampleRate;
  for (let i = 0; i < left.length; i += frames) {
    for (const channel of [left, right]) {
      assert.equal(Math.abs(channel[i]), 0);
      assert.equal(Math.abs(channel[i + frames - 1]), 0);
      assert.notDeepEqual(channel.subarray(i, i + frames / 2), channel.subarray(i + frames / 2, i + frames));
    }
  }
  assert.ok(left.every(v => Math.abs(v) <= 1) && right.every(v => Math.abs(v) <= 1));
  assert.ok(left.some((v, i) => Math.abs(v - right[i]) > .05));
  const wav = Buffer.from(Music.wav(pcm));
  assert.equal(wav.length, 44 + 4 * left.length);
  assert.equal(wav.readUInt32LE(24), sampleRate);
  for (const i of [111, 80104, 495888, 2001111]) {
    assert.equal(wav.readInt16LE(44 + i * 4), Math.round(left[i] * 32767));
  }
  const single = Concert.render([scenes[1]]);
  assert.deepEqual(single.left, left.slice(frames, frames * 2));
});
