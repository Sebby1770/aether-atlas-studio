// Rover space is a 440 m wide traverse centred on the transmitter.
// One local unit is a metre. The parent survey has ten metres per cell.
const Traverse = (() => {
  const T = typeof module === "undefined" ? Terrain : require("./terrain-model.js");
  const center = 512, radius = 220, reach = 32, stop = 22;
  const tones = [0,2,4,7,9,12,14,16].map(offset => 220 * 2 ** (offset / 12));
  const palettes = {
    H2O: ["Frost lantern", "#7cfff1", "water", "Clear fins shelter a bead of liquid inside concentric layers of frost."],
    CO2: ["Carbon sail", "#ffab69", "carbon dioxide", "Amber scales peel from the crystal and vanish in the sunlight."],
    CH4: ["Methane prism", "#84c7ff", "methane", "Blue inclusions cast a moving lattice across the sand."],
    O2: ["Oxygen veil", "#aff995", "oxygen", "Pale green cavities brighten in sequence as the probe passes."],
    NH3: ["Ammonia spire", "#e4b7ff", "ammonia", "Violet needles carry a frost line that follows the shadow of the rover."],
    CO: ["Smoke quartz", "#ffe182", "carbon monoxide", "Fine threads of suspended dust form a hollow spiral inside the lattice."],
  };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const angle = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
  const safe = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  function constrain(x, z) {
    const dx = x - center, dz = z - center;
    const r = Math.max(1, Math.hypot(dx, dz) / radius);
    return {x: center + dx / r, z: center + dz / r};
  }

  function expedition(mission, input = {}) {
    const spectrum = input.discover?.spectrum, contact = input.listen?.contact;
    const gases = Array.isArray(spectrum?.gases)
      ? [...new Set(spectrum.gases.filter(g => typeof g === "string" && Object.hasOwn(palettes, g)))] : [];
    const gas = typeof spectrum?.target === "string" && Object.hasOwn(palettes, spectrum.target)
      ? spectrum.target : gases[0] || Object.keys(palettes)[mission.id];
    if (!gases.includes(gas)) gases.unshift(gas);
    const [gem, color, compound, observation] = palettes[gas];
    const confidence = T.clamp(safe(spectrum?.confidence, .75));
    const exposure = T.clamp(safe(spectrum?.exposure, 1), 0, 10000);
    const motif = contact?.notes;
    const notes = Array.isArray(motif) && motif.length === 5 && motif.every(n => Number.isInteger(n) && n >= 0 && n <= 7)
      ? [...motif] : [0, 4, 2, 6, 4];
    const reply = ["echo", "greet", "trace"].includes(contact?.reply) ? contact.reply : "echo";
    const answer = typeof contact?.answer === "string" ? contact.answer.trim().slice(0, 118) : "";
    const phase = notes.reduce((sum, n) => 8 * sum + n, 0) + 1709 * ["echo", "greet", "trace"].indexOf(reply);
    const seed = (mission.seed + phase + Object.keys(palettes).indexOf(gas) * 21821) >>> 0;
    const rand = T.random(seed);
    const names = {echo: "Echo engine", greet: "Welcome light", trace: "Signal compass"};
    const records = [
      [gem, color, "Mineral", observation + " A scan of the stone reveals traces of " + compound + "."],
      ["Tidal fan", "#ff90b4", "Colony", "A colony of branching fronds marks a buried channel. Each tip emits two flashes when the rover passes."],
      ["Ember vault", "#ffac55", "Geode", "A black crust surrounds a bright inner seam. Its surface is " + Math.round(18 + 23 * rand()) + "° warmer than nearby stone."],
      [names[reply], "#7beaff", "Resonator", "A suspended array answers the " + reply + " transmission. Its rings vibrate in the order " + notes.map(n => n + 1).join(" · ") + "."],
      ["Cloud spindle", "#a2ffc4", "Vent", "A fountain of particles rises through a hollow stem. The plume carries traces of " + palettes[gases.at(-1)][2] + "."],
      ["Nocturne bloom", "#e7a0ff", "Flower", "Translucent petals open in pairs. A ring of luminous pollen surrounds the seed pod."],
      ["The returning chord", "#ffe192", "Anomaly", "The transmitter opened on the fifth note. " + (answer || "A second voice now follows the original call.")],
    ];
    const sites = records.map(([name, tint, kind, detail], id) => {
      // No overlaps. The first specimen is already in scan range.
      const theta = (id - 1) * Math.PI * .4 + (rand() - .5) * .21 - .28;
      const d = 137 + rand() * 44;
      const x = id === 0 ? 523 : id === 6 ? center : center + d * Math.sin(theta);
      const z = id === 0 ? 490 : id === 6 ? center : center - d * Math.cos(theta);
      return {id, x, z, name, color: tint, kind, detail, seed: Math.floor(rand() * 1e8)};
    });
    return {seed, sites, gas, gases, color, confidence, exposure, notes, reply, answer,
      pulse: 1 + confidence * .8, grain: .66 + Math.min(1.6, Math.log1p(exposure) / 4)};
  }

  function initial() {
    return {x: center, z: center, yaw: 0, speed: 0, travel: 0, orbit: -.17, chosen: 0, found: []};
  }

  const unlocked = (state, id) => Number.isInteger(id) && id >= 0 && (id < 6 || (id === 6 && state.found.length >= 6));
  function collect(state, site, code, notes) {
    if (!unlocked(state, site.id) || distance(state, site) > reach || state.found.includes(site.id)) return false;
    if (site.id === 6 && (!Array.isArray(code) || code.length !== 5 || !notes.every((n, i) => code[i] === n))) return false;
    state.found.push(site.id);
    return true;
  }

  function next(state, sites) {
    return sites.filter(s => unlocked(state, s.id) && !state.found.includes(s.id))
      .sort((a, b) => distance(state, a) - distance(state, b))[0];
  }

  function report(state, area, source) {
    return state.found.map(id => {
      const site = area.sites[id];
      const normalized = (origin, offset) => +T.clamp((origin + (offset - center) / 10) / 1024).toFixed(6);
      return {name: site.name.slice(0, 80), detail: site.detail.slice(0, 200),
        x: normalized(source.x, site.x), y: normalized(source.z, site.z)};
    });
  }

  function snapshot(area, state, active) {
    return {seed: area.seed, active, x: +state.x.toFixed(3), z: +state.z.toFixed(3),
      yaw: state.yaw, chosen: state.chosen, found: [...state.found]};
  }

  function restore(area, raw) {
    const result = initial();
    if (!raw || area.seed !== raw.seed || !Array.isArray(raw.found) || raw.found.length > 7) return result;
    for (const id of raw.found) {
      if (!unlocked(result, id) || result.found.includes(id)) return initial();
      result.found.push(id);
    }
    const valid = value => Number.isFinite(value) && value >= center - radius && value <= center + radius;
    if (valid(raw.x) && valid(raw.z)) Object.assign(result, constrain(raw.x, raw.z));
    result.yaw = wrap(safe(raw.yaw));
    if (unlocked(result, raw.chosen)) result.chosen = raw.chosen;
    return result;
  }

  // Rate-limited steering, braking and acceleration. A route is interrupted
  // immediately by the first manual input in the controller.
  function advance(s, drive, destination, dt) {
    let speed = drive.forward * (drive.forward > 0 ? 31 : 18);
    if (destination) {
      const remaining = distance(s, destination) - (destination.id == null ? 1 : stop);
      if (remaining < .32) { s.speed = 0; return true; }
      const change = wrap(angle(s, destination) - s.yaw);
      s.yaw += T.clamp(change, -2.45 * dt, 2.45 * dt);
      speed = Math.abs(change) > .45 ? 0 : Math.min(52, Math.sqrt(110 * remaining), remaining / dt);
    } else s.yaw += drive.turn * dt * 1.6;
    s.yaw = wrap(s.yaw);
    s.speed += T.clamp(speed - s.speed, -72 * dt, 44 * dt);
    const moved = s.speed * dt;
    const q = constrain(s.x + moved * Math.sin(s.yaw), s.z - moved * Math.cos(s.yaw));
    if (Math.abs(moved) > .001 && distance(s, q) < .001) s.speed = 0;
    s.travel += distance(s, q) * Math.sign(s.speed);
    s.x = q.x;
    s.z = q.z;
    return false;
  }

  // A metre-scale caldera inside the survey cell. Preserve the original
  // mountain skyline, grading the centre into traversable dunes.
  function basin(mission, area) {
    const h = T.generate(mission.id, mission.seed);
    const rand = T.random(area.seed), offset = rand() * 31;
    for (let z = 0; z < T.size; z++) {
      for (let x = 0; x < T.size; x++) {
        const r = Math.sqrt((x - center) ** 2 + (z - center) ** 2);
        const p = T.clamp((r - 264) / 164), t = p * p * (3 - 2 * p);
        const drift = Math.sin(.031 * z + offset) * 1.7 + Math.sin(.03 * x + .019 * z) * 1.09;
        const wave = Math.sin(.19 * z + .07 * x + drift) * .17;
        const k = x + z * T.size;
        h[k] = T.mix(9 + drift + wave + rand() * .11, 22 + h[k] * .55, t);
      }
    }
    return h;
  }
  return {tones, expedition, initial, restore, collect, next, snapshot, report, basin, distance, angle, constrain,
    advance, unlocked, wrap, reach, center, radius, stop};
})();
if (typeof module !== "undefined") module.exports = Traverse;
