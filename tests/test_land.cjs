const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const Terrain = require("../static/terrain-model.js");
const Survey = require("../static/land-model.js");

test("the shipped instrument is a single compilable classic browser script", () => {
  const html = readFileSync(__dirname + "/../docs/deepfield.html", "utf8");
  const [, script] = html.match(/<script>([\s\S]+?)<\/script>/);
  new vm.Script(script);
  assert.ok(html.includes("<head>"));
  assert.doesNotMatch(script, /localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
});

test("seed normalization and candidate selection agree with the mission", () => {
  assert.equal(Survey.hash(" Lyra 47 "), 1569020492);
  assert.equal(Survey.hash("ÉTOILE"), Survey.hash("e\u0301toile"));
  const a = Survey.create(), b = Survey.create({seed: 1569020492, discover: {index: 1}});
  assert.equal(a.title, "Amethyst Reach");
  assert.notEqual(a.seed, b.seed);
  assert.notEqual(a.id, b.id);
  assert.deepEqual(a, Survey.create());
  const custom = Survey.create({listen: {frequency: 142.002070, code: "AE-714"}});
  assert.equal(custom.frequency.toFixed(6), "142.002070");
  assert.equal(custom.code, "AE-714");
  assert.notEqual(Terrain.generate(a.id, a.seed)[34567], Terrain.generate(a.id, b.seed)[34567]);
});

test("three independent range measurements recover each hidden source", () => {
  for (let seed = 0; seed < 240; seed++) {
    const mission = Survey.create({seed, discover: {index: seed % 2}});
    const readings = [];
    while (readings.length < 3) {
      const next = Survey.suggestion(mission, readings);
      assert.equal(Survey.issue(readings, next), "");
      readings.push(Survey.sample(mission, readings, next));
    }
    assert.ok(Survey.distance(Survey.locate(readings), mission.source) < 1e-7);
    assert.equal(Survey.suggestion(mission, readings), null);
  }
});

test("custom sites reject duplicate and nearly collinear positions", () => {
  const mission = Survey.create();
  const points = [{x: 170, z: 170}, {x: 753, z: 753}];
  assert.ok(Survey.issue(points, points[0]));
  assert.ok(Survey.issue(points, {x: 410, z: 401}));
  assert.equal(Survey.locate(points), null);
  const thirds = Survey.suggestion(mission, points);
  const measured = [...points, thirds].map(p => Survey.sample(mission, [], p));
  assert.ok(Survey.distance(Survey.locate(measured), mission.source) < 1e-7);
});

test("draft restore recomputes distances and rejects wrong worlds and false landings", () => {
  const mission = Survey.create();
  const stations = mission.sites.map(p => Survey.sample(mission, [], p));
  const choice = mission.candidates.indexOf(mission.source);
  const draft = Survey.snapshot(mission, stations, choice, true);
  assert.deepEqual(Survey.restore(mission, draft), {stations, choice, landed: true});
  for (const bad of [{cells: [-1]}, {seed: 0}, {cells: [120,120]}, {cells: [1.25]}, {cells: [2 ** 20]}]) {
    assert.equal(Survey.restore(mission, {...draft, ...bad}).stations.length, 0);
  }
  assert.equal(Survey.restore(mission, {...draft, choice: (choice + 1) % 3}).landed, false);
});

test("the landing report uses the real elevation and four normalized coordinates", () => {
  const mission = Survey.create();
  const readings = mission.sites.map(p => Survey.sample(mission, [], p));
  const map = Terrain.generate(mission.id, mission.seed);
  const out = Survey.report(mission, readings, map, "photograph");
  assert.equal(out.image, "photograph");
  assert.equal(out.elevation, Math.round(map[Survey.code(mission.source)] * 10));
  assert.equal(out.sites.length, 4);
  for (const p of out.sites) assert.ok(p.x >= 0 && p.x < 1 && p.y >= 0 && p.y < 1);
  assert.throws(() => Survey.report(mission, [], map, ""), /independent/);
});
