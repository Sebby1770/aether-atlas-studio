// Deepfield ranging uses a single local survey grid. The surrounding
// terrain tiles continuously, but the receiver coordinates are absolute.
const Survey = (() => {
  const T = typeof module === "undefined" ? Terrain : require("./terrain-model.js");
  const labels = ["A", "B", "C"];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const code = point => T.cell(point.x, point.z);
  const valid = key => Number.isInteger(key) && key >= 0 && key < T.size ** 2;
  const text = (value, fallback, length) =>
    typeof value === "string" && value.trim() ? Array.from(value.trim()).slice(0, length).join("") : fallback;

  function hash(name) {
    let h = 2166136261;
    for (const c of name.trim().normalize("NFC").toLowerCase()) {
      h = Math.imul(h ^ c.codePointAt(0), 16777619);
    }
    return h >>> 0;
  }

  function create(input = {}) {
    const name = text(input.name, "Lyra 47", 30);
    const seed = Number.isInteger(input.seed) ? input.seed >>> 0 : hash(name);
    const index = input.discover?.index === 1 ? 1 : 0;
    const planet = text(input.discover?.name, name + (index ? " c" : " b"), 36);
    const terrainSeed = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
    const id = (seed % 5 + index * 3 + 3) % 5;
    const rand = T.random(terrainSeed);
    const jitter = amplitude => Math.round((rand() - .5) * amplitude);
    const sites = [[390, 469], [493, 336], [590, 534]].map(([x, z]) =>
      ({x: x + jitter(40), z: z + jitter(42)}));
    const candidates = [[410, 423], [506, 522], [600, 431]].map(([x, z]) =>
      ({x: x + jitter(28), z: z + jitter(34)}));
    const source = candidates[Math.floor(rand() * 3)];
    const frequency = input.listen?.frequency;
    const biome = T.biomes[id];
    return {
      name, index, planet, id, seed: terrainSeed, sites, candidates, source, title: biome.name,
      color: "#" + biome.sky[2],
      code: text(input.listen?.code, "AE-" + (100 + terrainSeed % 900), 24),
      message: text(input.listen?.message, "The signal repeats just below the ridge.", 175),
      frequency: Number.isFinite(frequency) && frequency > 0 && frequency < 10000
        ? frequency : 118 + Math.round(rand() * 53000) / 1000,
    };
  }

  // Subtract the first squared range equation from each of the other
  // two. Solve the resulting two lines without rounding display values.
  function locate(readings) {
    if (readings.length !== 3) return null;
    const [a, b, c] = readings;
    const square = p => p.x * p.x + p.z * p.z - p.range * p.range;
    const bx = b.x - a.x, bz = b.z - a.z, cx = c.x - a.x, cz = c.z - a.z;
    const det = bx * cz - bz * cx;
    if (Math.abs(det) < 1e-7) return null;
    const d = (square(b) - square(a)) / 2, e = (square(c) - square(a)) / 2;
    return {x: (d * cz - e * bz) / det, z: (e * bx - d * cx) / det};
  }

  function issue(stations, point) {
    if (stations.length >= 3) return "All receivers are active.";
    if (stations.some(p => distance(p, point) < 66)) return "Too close to a receiver. Choose another ridge.";
    if (stations.length === 2) {
      const [a, b] = stations;
      const cross = (b.x - a.x) * (point.z - a.z) - (b.z - a.z) * (point.x - a.x);
      if (Math.abs(cross) / distance(a, b) < 43) return "The sites line up. Move away from the line between A and B.";
    }
    return "";
  }

  function suggestion(mission, stations) {
    if (stations.length >= 3) return null;
    const fallback = [mission.sites[stations.length], ...mission.sites,
      {x: 140, z: 140}, {x: 882, z: 150}, {x: 512, z: 898}];
    return fallback.find(p => !issue(stations, p));
  }

  function sample(mission, stations, point) {
    if (issue(stations, point)) throw new Error("Invalid station geometry");
    return {...point, range: distance(point, mission.source)};
  }

  function snapshot(mission, stations, choice, landed) {
    return {seed: mission.seed, cells: stations.map(code), choice, landed};
  }

  function restore(mission, draft) {
    const empty = {stations: [], choice: 0, landed: false};
    if (!draft || draft.seed !== mission.seed || !Array.isArray(draft.cells) || draft.cells.length > 3) return empty;
    const stations = [];
    for (const id of draft.cells) {
      if (!valid(id)) return empty;
      const point = T.coords(id);
      if (issue(stations, point)) return empty;
      stations.push(sample(mission, stations, point));
    }
    const choice = [0, 1, 2].includes(draft.choice) ? draft.choice : 0;
    const target = locate(stations);
    const landed = !!target && draft.landed === true && distance(target, mission.candidates[choice]) < 1;
    return {stations, choice, landed};
  }

  function report(mission, stations, heights, image) {
    const point = locate(stations);
    if (!point) throw new Error("Three independent ranges are required");
    const xy = p => ({x: +(p.x / T.size).toFixed(6), y: +(p.z / T.size).toFixed(6)});
    const sites = stations.map((p, i) => ({name: "Receiver " + labels[i], ...xy(p)}));
    sites.push({name: "Source " + mission.code, ...xy(point)});
    const at = T.cell(Math.round(point.x), Math.round(point.z));
    return {title: mission.title, elevation: Math.round(heights[at] * 10), sites, image};
  }

  return {labels, distance, code, hash, create, locate, issue, suggestion, sample, snapshot, restore, report};
})();
if (typeof module !== "undefined") module.exports = Survey;
