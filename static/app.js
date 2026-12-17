const canvas = document.querySelector("#atlas");
const ctx = canvas.getContext("2d");
const compareCanvas = document.querySelector("#atlas-compare");
const compareCtx = compareCanvas.getContext("2d");
const canvasStage = document.querySelector("#canvas-stage");
const form = document.querySelector("#field-form");
const compareForm = document.querySelector("#compare-form");
const comparePanel = document.querySelector("#compare-panel");
const compareClose = document.querySelector("#compare-close");
const seedInput = document.querySelector("#seed");
const remixWithInput = document.querySelector("#remix-with");
const mixInput = document.querySelector("#mix");
const moodInput = document.querySelector("#mood");
const moodBInput = document.querySelector("#mood-b");
const blendInput = document.querySelector("#blend");
const moodPicker = document.querySelector("#mood-picker");
const densityInput = document.querySelector("#density");
const turbulenceInput = document.querySelector("#turbulence");
const gravityInput = document.querySelector("#gravity");
const layersInput = document.querySelector("#layers");
const symmetryInput = document.querySelector("#symmetry");
const speedInput = document.querySelector("#speed");
const phaseInput = document.querySelector("#phase");
const phaseResetButton = document.querySelector("#phase-reset");
const shuffleButton = document.querySelector("#shuffle");
const undo = document.querySelector("#undo");
const redo = document.querySelector("#redo");
const layersToggle = document.querySelector("#layers-toggle");
const mapLayers = document.querySelector("#map-layers");
const exportPanel = document.querySelector("#export-panel");
const layerState = Object.fromEntries([...mapLayers.querySelectorAll("input")].map(el => [el.dataset.layer, el.checked]));
const previousFields = [];
const nextFields = [];
let requestId = 0;
let compareRequest = 0;
let compareDebounce = null;
let fieldDebounce = null;
let framePending = false;
let imported = false;
let gallery = [];
const playPauseButton = document.querySelector("#play-pause");
const audioReactButton = document.querySelector("#audio-react");
const scoreToggleButton = document.querySelector("#score-toggle");
const trailsButton = document.querySelector("#trails");
const sphereModeButton = document.querySelector("#sphere-mode");
const skyOverlayButton = document.querySelector("#sky-overlay");
const compareModeButton = document.querySelector("#compare-mode");
const exportJsonButton = document.querySelector("#export-json");
const importJsonButton = document.querySelector("#import-json");
const jsonFileInput = document.querySelector("#json-file");
const record3sButton = document.querySelector("#record-3s");
const record8sButton = document.querySelector("#record-8s");
const commandPaletteBtn = document.querySelector("#command-palette-btn");
const commandPalette = document.querySelector("#command-palette");
const commandFilter = document.querySelector("#command-filter");
const commandList = document.querySelector("#command-list");
const physicsInput = document.querySelector("#physics");
const cvdInput = document.querySelector("#cvd");
const identiconEl = document.querySelector("#identicon");
const clusterLegend = document.querySelector("#cluster-legend");
const savePngButton = document.querySelector("#save-png");
const savePoster2xButton = document.querySelector("#save-poster-2x");
const savePoster4xButton = document.querySelector("#save-poster-4x");
const saveSvgButton = document.querySelector("#save-svg");
const saveGalleryButton = document.querySelector("#save-gallery");
const shareUrlButton = document.querySelector("#share-url");
const shareCodeButton = document.querySelector("#share-code");
const fullscreenButton = document.querySelector("#fullscreen");
const presetSelect = document.querySelector("#preset-select");
const galleryList = document.querySelector("#gallery-list");
const galleryRefreshButton = document.querySelector("#gallery-refresh");
const constellationSearchInput = document.querySelector("#constellation-search");
const searchResultsEl = document.querySelector("#search-results");
const starList = document.querySelector("#star-list");
const starCount = document.querySelector("#star-count");
const evolutionTree = document.querySelector("#evolution-tree");
const evolveSeedButton = document.querySelector("#evolve-seed");
const gyroTiltButton = document.querySelector("#gyro-tilt");
const moodSuggestButton = document.querySelector("#mood-suggest");
const seedHistoryEl = document.querySelector("#seed-history");
const compareSeedInput = document.querySelector("#compare-seed");
const compareMoodInput = document.querySelector("#compare-mood");
const compareDensityInput = document.querySelector("#compare-density");
const compareTurbulenceInput = document.querySelector("#compare-turbulence");
const inspector = document.querySelector("#inspector");
const inspectorBody = document.querySelector("#inspector-body");
const inspectorClose = document.querySelector("#inspector-close");
const title = document.querySelector("#field-title");
const statusText = document.querySelector("#status");
const statusDot = document.querySelector("#status-dot");
const glyphCount = document.querySelector("#glyph-count");
const arcCount = document.querySelector("#arc-count");
const stability = document.querySelector("#stability");
const ringCount = document.querySelector("#ring-count");
const notes = document.querySelector("#notes");
const loreEl = document.querySelector("#lore");
const checksum = document.querySelector("#checksum");
const toast = document.querySelector("#toast");
const densityValue = document.querySelector("#density-value");
const turbulenceValue = document.querySelector("#turbulence-value");
const gravityValue = document.querySelector("#gravity-value");
const layersValue = document.querySelector("#layers-value");
const speedValue = document.querySelector("#speed-value");
const blendValue = document.querySelector("#blend-value");
const mixValue = document.querySelector("#mix-value");
const phaseValue = document.querySelector("#phase-value");
const compareDensityValue = document.querySelector("#compare-density-value");
const compareTurbulenceValue = document.querySelector("#compare-turbulence-value");


const MOODS = [
  { id: "aurora", name: "Aurora", colors: ["#54f0b2", "#f7c05f", "#ff6f91", "#7ba7ff"] },
  { id: "ember", name: "Ember", colors: ["#ffb13d", "#5ee3c2", "#ff5c7a", "#a8b4ff"] },
  { id: "tide", name: "Tide", colors: ["#42d9c8", "#ffcf70", "#e87bbf", "#9fb8ff"] },
  { id: "orchid", name: "Orchid", colors: ["#d986ff", "#72efb4", "#ff8758", "#87b8ff"] },
  { id: "nebula", name: "Nebula", colors: ["#b06cff", "#ff6eb4", "#5ce1ff", "#ffd166"] },
  { id: "dusk", name: "Dusk", colors: ["#ff8a5b", "#c77dff", "#ffd166", "#6ec8ff"] },
  { id: "frost", name: "Frost", colors: ["#7dd3fc", "#a5f3fc", "#f0abfc", "#c4b5fd"] },
  { id: "signal", name: "Signal", colors: ["#39ff88", "#faff00", "#ff3366", "#00d4ff"] },
  { id: "magma", name: "Magma", colors: ["#ff4b2e", "#ffb020", "#ff7a18", "#ff8b6b"] },
  { id: "ion", name: "Ion", colors: ["#5ce1ff", "#7d6bff", "#ff4fd8", "#64f5c4"] },
  { id: "umbra", name: "Umbra", colors: ["#c4b08a", "#6e7dff", "#e06c75", "#8a9bb5"] },
  { id: "solar", name: "Solar", colors: ["#ffd166", "#ff9f1c", "#5ee0ff", "#ffe08a"] },
];

const CVD_MATRICES = {
  none: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protanopia: [
    [0.56667, 0.43333, 0],
    [0.55833, 0.44167, 0],
    [0, 0.24167, 0.75833],
  ],
  deuteranopia: [
    [0.625, 0.375, 0],
    [0.7, 0.3, 0],
    [0, 0.3, 0.7],
  ],
  tritanopia: [
    [0.95, 0.05, 0],
    [0, 0.43333, 0.56667],
    [0, 0.475, 0.525],
  ],
};

const seeds = [
  "velvet weather engine",
  "copper bloom relay",
  "quiet orbital market",
  "green signal archive",
  "midnight lighthouse circuit",
  "paper moon observatory",
  "solar orchard protocol",
  "saltwater memory loop",
  "honeycomb comet station",
  "lantern path debugger",
];

const HISTORY_KEY = "aether-seed-history";
const HISTORY_LIMIT = 8;
const PHASE_CYCLE = Math.PI * 2;

let width = 0;
let height = 0;
let compareWidth = 0;
let compareHeight = 0;
let dpr = 1;
let field = null;
let compareField = null;
let running = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let animationSpeed = 1;
let animationTime = 0;
let lastFrame = 0;
let selectedNode = null;
let pointer = { x: 0.5, y: 0.5, active: false };
let presets = [];
let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let phaseScrubbing = false;
let trailsEnabled = false;
let compareMode = false;
let audioReactEnabled = false;
let audioLevel = 0;
let audioContext = null;
let audioAnalyser = null;
let audioStream = null;
let audioData = null;
let gyroEnabled = false;
let gyroTilt = { beta: 0, gamma: 0 };
let selectedStarId = null;
let sphereMode = false;
let sphereRot = { yaw: 0.35, pitch: 0.18 };
let sphereDrag = null;
let skyOverlayEnabled = false;
let skyCatalog = [];
let cvdMode = "none";
let scoreEnabled = false;
let scoreCtx = null;
let scoreNodes = [];
let scoreLfo = null;
let scoreMap = null;
let recording = false;
let commandIndex = 0;
let commandOpen = false;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const stageWidth = canvasStage?.clientWidth || window.innerWidth;
  const paneWidth = compareMode ? stageWidth / 2 : stageWidth;
  width = paneWidth;
  height = canvasStage.clientHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (compareMode) {
    compareWidth = paneWidth;
    compareHeight = height;
    compareCanvas.width = Math.floor(compareWidth * dpr);
    compareCanvas.height = Math.floor(compareHeight * dpr);
    compareCanvas.style.width = `${compareWidth}px`;
    compareCanvas.style.height = `${compareHeight}px`;
    compareCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  invalidate();
}

// Coalesce UI redraws into a single animation loop, even during a drag.
function invalidate() {
  if (framePending) return;
  framePending = true;
  window.requestAnimationFrame(render);
}

function hexify(text) {
  return String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(applyCvdHex(hex));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyCvdHex(hex) {
  const matrix = CVD_MATRICES[cvdMode] || CVD_MATRICES.none;
  if (cvdMode === "none") return hex;
  const { r, g, b } = hexToRgb(hex);
  const channels = [r / 255, g / 255, b / 255];
  const mapped = matrix.map((row) =>
    Math.max(0, Math.min(1, row[0] * channels[0] + row[1] * channels[1] + row[2] * channels[2])),
  );
  const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, "0");
  return `#${toHex(mapped[0])}${toHex(mapped[1])}${toHex(mapped[2])}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("visible"), 2200);
}

function readHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(stored) ? stored.slice(0, HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

function writeHistory(items) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, HISTORY_LIMIT)));
  } catch {
    // Seed history is optional when storage is unavailable.
  }
}

function pushSeedHistory(seed) {
  const trimmed = seed.trim();
  if (!trimmed) return;
  const next = [trimmed, ...readHistory().filter((item) => item !== trimmed)].slice(0, HISTORY_LIMIT);
  writeHistory(next);
  renderSeedHistory();
}

function renderSeedHistory() {
  const items = readHistory();
  if (!items.length) {
    seedHistoryEl.replaceChildren(Object.assign(document.createElement("p"), { textContent: "Your recent phrases will appear here." }));
    return;
  }
  seedHistoryEl.replaceChildren(
    ...items.map((seed) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `seed-chip${seed === seedInput.value ? " active" : ""}`;
      button.textContent = seed;
      button.title = seed;
      button.addEventListener("click", () => {
        seedInput.value = seed;
        loadField().catch(handleError);
      });
      return button;
    }),
  );
}

function buildMoodOptions(selectEl, selected = "aurora") {
  selectEl.replaceChildren(
    ...MOODS.map((mood) => {
      const option = document.createElement("option");
      option.value = mood.id;
      option.textContent = mood.name;
      if (mood.id === selected) option.selected = true;
      return option;
    }),
  );
}

function buildMoodPicker() {
  buildMoodOptions(moodInput, "umbra");
  buildMoodOptions(moodBInput, "ember");
  buildMoodOptions(compareMoodInput, "ember");

  moodPicker.replaceChildren(
    ...MOODS.map((mood) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mood-option";
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", mood.id === moodInput.value ? "true" : "false");
      button.dataset.mood = mood.id;
      button.title = mood.name;
      button.setAttribute("aria-label", mood.name);
      const [first, second, third] = mood.colors;
      button.style.background = `linear-gradient(135deg, ${first} 15%, ${second} 58%, ${third})`;
      button.addEventListener("click", () => {
        moodInput.value = mood.id;
        syncMoodPicker();
        loadField().catch(handleError);
      });
      return button;
    }),
  );
}

function syncMoodPicker() {
  const selected = MOODS.find(mood => mood.id === moodInput.value) || MOODS[0];
  moodInput.value = selected.id;
  document.querySelector("#palette-name").textContent = selected.name;
  moodPicker.querySelectorAll(".mood-option").forEach(button => {
    const active = button.dataset.mood === selected.id;
    button.setAttribute("aria-checked", String(active));
    button.tabIndex = active ? 0 : -1;
  });
}

function fillRange(input) {
  input.style.setProperty("--progress", ((input.value - input.min) / (input.max - input.min) * 100) + "%");
}

function updateSliderLabels() {
  document.querySelectorAll("input[type=range]").forEach(fillRange);
  densityValue.textContent = densityInput.value;
  turbulenceValue.textContent = `${turbulenceInput.value}%`;
  gravityValue.textContent = `${gravityInput.value}%`;
  layersValue.textContent = layersInput.value;
  speedValue.textContent = `${(Number(speedInput.value) / 100).toFixed(1)}×`;
  blendValue.textContent = `${blendInput.value}%`;
  mixValue.textContent = `${mixInput.value}%`;
  phaseValue.textContent = `${phaseInput.value}°`;
  compareDensityValue.textContent = compareDensityInput.value;
  compareTurbulenceValue.textContent = `${compareTurbulenceInput.value}%`;
  animationSpeed = Number(speedInput.value) / 100;
}

function paramsObject(overrides = {}) {
  const remixWith = (overrides.remix_with ?? remixWithInput.value).trim();
  return {
    seed: overrides.seed ?? seedInput.value,
    mood: overrides.mood ?? moodInput.value,
    density: Number(overrides.density ?? densityInput.value),
    turbulence: Number(overrides.turbulence ?? turbulenceInput.value) / 100,
    gravity: Number(overrides.gravity ?? gravityInput.value) / 100,
    layers: Number(overrides.layers ?? layersInput.value),
    symmetry: Number(overrides.symmetry ?? symmetryInput.value),
    mood_b: overrides.mood_b ?? moodBInput.value,
    blend: Number(overrides.blend ?? blendInput.value) / 100,
    remix_with: remixWith || undefined,
    mix: Number(overrides.mix ?? mixInput.value) / 100,
    physics: overrides.physics ?? physicsInput?.value ?? "drift",
  };
}

function params(overrides = {}) {
  const values = paramsObject(overrides);
  const search = new URLSearchParams({
    seed: values.seed,
    mood: values.mood,
    density: String(values.density),
    turbulence: String(values.turbulence),
    gravity: String(values.gravity),
    layers: String(values.layers),
    symmetry: String(values.symmetry),
    mood_b: values.mood_b,
    blend: String(values.blend),
    physics: values.physics || "drift",
  });
  if (values.remix_with) {
    search.set("remix_with", values.remix_with);
    search.set("mix", String(values.mix));
  }
  return search;
}

function applyParamsFromUrl() {
  const query = new URLSearchParams(window.location.search);
  if (!query.size) return;
  const hiddenLayers = (query.get("hide") || "").split(",");
  for (const box of mapLayers.querySelectorAll("input")) {
    layerState[box.dataset.layer] = box.checked = !hiddenLayers.includes(box.dataset.layer);
  }
  if (query.get("projection") === "sphere") {
    sphereMode = true;
    sphereModeButton.classList.add("active");
    canvasStage.classList.add("rotating");
    for (const key of ["yaw", "pitch"]) {
      if (query.has(key) && Number.isFinite(Number(query.get(key)))) sphereRot[key] = Number(query.get(key));
    }
  }
  if (query.has("seed")) seedInput.value = query.get("seed");
  if (query.has("mood")) moodInput.value = query.get("mood");
  if (query.has("mood_b")) moodBInput.value = query.get("mood_b");
  if (query.has("blend")) blendInput.value = String(Math.round(Number(query.get("blend")) * 100));
  if (query.has("remix_with")) remixWithInput.value = query.get("remix_with");
  if (query.has("mix")) mixInput.value = String(Math.round(Number(query.get("mix")) * 100));
  if (query.has("density")) densityInput.value = query.get("density");
  if (query.has("turbulence")) turbulenceInput.value = String(Math.round(Number(query.get("turbulence")) * 100));
  if (query.has("gravity")) gravityInput.value = String(Math.round(Number(query.get("gravity")) * 100));
  if (query.has("layers")) layersInput.value = query.get("layers");
  if (query.has("symmetry")) symmetryInput.value = query.get("symmetry");
  if (query.has("physics") && physicsInput) physicsInput.value = query.get("physics");
  if (query.has("cvd") && cvdInput) {
    cvdInput.value = query.get("cvd");
    cvdMode = cvdInput.value;
  }
  syncMoodPicker();
  updateSliderLabels();
}

function phaseFromTime(time) {
  const normalized = ((time % PHASE_CYCLE) + PHASE_CYCLE) % PHASE_CYCLE;
  return Math.round((normalized / PHASE_CYCLE) * 360);
}

function timeFromPhase(degrees) {
  return (Number(degrees) / 360) * PHASE_CYCLE;
}

function syncPhaseFromTime() {
  if (phaseScrubbing) return;
  phaseInput.value = String(phaseFromTime(animationTime));
  fillRange(phaseInput);
  phaseValue.textContent = `${phaseInput.value}°`;
}

function syncShareUrl() {
  if (!field) return;
  const query = new URLSearchParams(field.recipe || {});
  if (!field.recipe && !field.remix && !imported) {
    for (const [name, value] of params()) query.set(name, value);
  }
  if (cvdMode !== "none") query.set("cvd", cvdMode);
  const hiddenLayers = Object.keys(layerState).filter(name => !layerState[name]);
  if (hiddenLayers.length) query.set("hide", hiddenLayers.join(","));
  if (sphereMode) {
    query.set("projection", "sphere");
    query.set("yaw", sphereRot.yaw.toFixed(5));
    query.set("pitch", sphereRot.pitch.toFixed(5));
  }
  if (sequencer.open && field.score) query.set("score", Music.encode(field.score));
  window.history.replaceState({}, "", window.location.pathname + (query.size ? "?" + query : ""));
}

function effectiveTurbulence(fieldData) {
  const base = fieldData?.metrics?.turbulence ?? 0.72;
  const audioBoost = audioReactEnabled ? audioLevel * 0.55 : 0;
  return base + audioBoost;
}

function gyroOffset(viewWidth, viewHeight) {
  if (!gyroEnabled) return { x: 0, y: 0, scaleX: 1, scaleY: 1 };
  const gamma = Math.max(-30, Math.min(30, gyroTilt.gamma || 0));
  const beta = Math.max(-20, Math.min(20, (gyroTilt.beta || 0) - 45));
  return {
    x: (gamma / 30) * viewWidth * 0.04,
    y: (beta / 20) * viewHeight * 0.03,
    scaleX: 1 + gamma * 0.0015,
    scaleY: 1 - beta * 0.001,
  };
}

function rotateSphere(x, y, z) {
  const cy = Math.cos(sphereRot.yaw);
  const sy = Math.sin(sphereRot.yaw);
  const cp = Math.cos(sphereRot.pitch);
  const sp = Math.sin(sphereRot.pitch);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  return { x: x1, y: y2, z: z2 };
}

function fieldPointToSphere(nx, ny) {
  const lon = (nx - 0.5) * Math.PI * 2;
  const lat = (ny - 0.5) * Math.PI;
  const cosLat = Math.cos(lat);
  return rotateSphere(cosLat * Math.sin(lon), Math.sin(lat), cosLat * Math.cos(lon));
}

function projectSphere(nx, ny, viewWidth, viewHeight) {
  const vec = fieldPointToSphere(nx, ny);
  const frame = Chart.bounds(viewWidth, viewHeight);
  const radius = frame.diameter * .47;
  return {
    x: frame.x + vec.x * radius,
    y: frame.y + vec.y * radius,
    z: vec.z,
    depth: (vec.z + 1) / 2,
    visible: vec.z > -0.12,
  };
}

function project(node, time, fieldData, viewWidth, viewHeight) {
  const motionScale = reducedMotion ? 0.15 : 1;
  const turbulence = effectiveTurbulence(fieldData);
  const centerPull = fieldData.metrics.gravity * 0.018;
  const noise = Math.sin(time * node.drift * (1 + turbulence * 0.35) + node.phase);
  const eddy = Math.cos(time * (node.drift * 0.7) * (1 + turbulence * 0.2) + node.phase * 1.7);
  const pointerPull = pointer.active && !sphereDrag && running && !reducedMotion ? .006 : 0;
  const px = pointer.x - node.x;
  const py = pointer.y - node.y;
  const dist = Math.hypot(px, py) + 0.001;
  const wobble = .003 * motionScale * (0.75 + turbulence * 0.5);
  const tilt = gyroOffset(viewWidth, viewHeight);
  const nx =
    node.x +
    noise * wobble +
    (0.5 - node.x) * centerPull +
    (px / dist) * pointerPull * node.mass;
  const ny =
    node.y +
    eddy * wobble +
    (0.5 - node.y) * centerPull +
    (py / dist) * pointerPull * node.mass;

  if (sphereMode) {
    const projected = projectSphere(nx, ny, viewWidth, viewHeight);
    return { ...projected, screenDist: 0 };
  }

  const frame = Chart.bounds(viewWidth, viewHeight);
  return {
    x: frame.x + (nx - .5) * tilt.scaleX * frame.diameter + tilt.x,
    y: frame.y + (ny - .5) * tilt.scaleY * frame.diameter + tilt.y,
    z: 1,
    depth: 1,
    visible: true,
    screenDist: 0,
  };
}

function drawRings(targetCtx, fieldData, time, viewWidth, viewHeight) {
  const motion = reducedMotion ? 0 : time;
  const rings = fieldData.rings || [];
  const frame = Chart.bounds(viewWidth, viewHeight);
  if (sphereMode) {
    const radius = frame.diameter * .48;
    rings.forEach((ring, index) => {
      const layerAlpha = 0.1 + (ring.layer || 0) * 0.025;
      targetCtx.save();
      targetCtx.translate(frame.x, frame.y);
      targetCtx.rotate(sphereRot.yaw * 0.45 + ring.tilt + Math.sin(motion * 0.16 + index) * 0.05);
      targetCtx.scale(1, 0.28 + Math.abs(Math.sin(sphereRot.pitch + ring.phase)) * 0.55);
      targetCtx.beginPath();
      targetCtx.arc(0, 0, radius * (0.42 + ring.radius * 0.7), 0, Math.PI * 2);
      targetCtx.strokeStyle = rgba(index % 2 ? fieldData.palette.secondary : fieldData.palette.quiet, layerAlpha);
      targetCtx.lineWidth = Math.max(0.6, ring.width * 0.55);
      targetCtx.stroke();
      targetCtx.restore();
    });
    return;
  }

  rings.forEach((ring, index) => {
    const x = frame.x + (ring.x - .5) * frame.diameter * .36;
    const y = frame.y + (ring.y - .5) * frame.diameter * .36;
    const radius = (ring.radius + .16) * frame.diameter;
    const sweep = Math.PI * (1.1 + Math.sin(motion * 0.35 + ring.phase) * 0.38);
    const layerAlpha = 0.12 + (ring.layer || 0) * 0.03;

    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.rotate(ring.tilt + Math.sin(motion * 0.22 + index) * 0.08);
    targetCtx.scale(1, 0.42);
    targetCtx.beginPath();
    targetCtx.arc(0, 0, radius, ring.phase + motion * 0.16, ring.phase + motion * 0.16 + sweep);
    targetCtx.strokeStyle = rgba(index % 2 ? fieldData.palette.secondary : fieldData.palette.quiet, layerAlpha);
    targetCtx.lineWidth = .5 + ring.width * .34;
    targetCtx.stroke();
    targetCtx.restore();
  });
}

function clusterColor(fieldData, node) {
  if (node && node.cluster != null && Array.isArray(fieldData.clusters)) {
    const cluster = fieldData.clusters.find((item) => item.id === node.cluster);
    if (cluster?.color) return cluster.color;
  }
  return [
    fieldData.palette.primary,
    fieldData.palette.secondary,
    fieldData.palette.accent,
    fieldData.palette.quiet,
  ][node.family % 4];
}

function drawSkyOverlay(targetCtx, viewWidth, viewHeight, palette) {
  if (!skyOverlayEnabled || !skyCatalog.length) return;
  targetCtx.save();
  targetCtx.lineWidth = 1;
  targetCtx.strokeStyle = rgba(palette.mist, 0.22);
  targetCtx.fillStyle = rgba(palette.secondary, 0.45);
  skyCatalog.forEach((asterism) => {
    const points = (asterism.points || []).map(([x, y]) => {
      if (sphereMode) return projectSphere(x, y, viewWidth, viewHeight);
      return { x: x * viewWidth, y: y * viewHeight, visible: true, depth: 1 };
    });
    targetCtx.beginPath();
    let started = false;
    points.forEach((point) => {
      if (!point.visible) {
        started = false;
        return;
      }
      if (!started) {
        targetCtx.moveTo(point.x, point.y);
        started = true;
      } else {
        targetCtx.lineTo(point.x, point.y);
      }
    });
    targetCtx.stroke();
    points.forEach((point) => {
      if (!point.visible) return;
      targetCtx.beginPath();
      targetCtx.arc(point.x, point.y, 1.6, 0, Math.PI * 2);
      targetCtx.fill();
    });
  });
  targetCtx.restore();
}

function drawLinks(targetCtx, fieldData, positions) {
  targetCtx.save();
  targetCtx.globalCompositeOperation = "lighter";
  (fieldData.links || []).forEach((link) => {
    const a = positions[link.source];
    const b = positions[link.target];
    if (!a || !b || (sphereMode && (!a.visible || !b.visible))) return;
    const depth = sphereMode ? Math.min(a.depth, b.depth) : 1;
    const alpha = (.12 + link.weight * .35) * (.35 + depth * .65);
    targetCtx.strokeStyle = rgba(fieldData.palette.quiet, alpha);
    targetCtx.lineWidth = .62 + link.weight * .48;
    targetCtx.beginPath();
    targetCtx.moveTo(a.x, a.y);
    targetCtx.lineTo(b.x, b.y);
    targetCtx.stroke();
  });
  targetCtx.restore();
}

function drawNodes(targetCtx, fieldData, positions, time, selected = null, selectedStarId = null) {
  const motion = reducedMotion ? 0 : time;
  const shrink = Math.min(1, Math.max(.35, Chart.bounds(width, height).diameter / Math.max(280, Math.sqrt(fieldData.nodes.length) * 20)));
  targetCtx.save();
  targetCtx.globalCompositeOperation = "lighter";
  (fieldData.nodes || []).forEach((node, index) => {
    const pos = positions[index];
    const pulse = reducedMotion ? 1 : 0.76 + Math.sin(motion * 1.6 + node.phase) * 0.24;
    if (sphereMode && pos && !pos.visible) return;
    const color = clusterColor(fieldData, node);
    const depth = pos?.depth ?? 1;
    const isSelected = selected && selected.id === node.id;
    const isStar = selectedStarId !== null && selectedStarId === node.id;
    const size = shrink * (sphereMode ? .7 + depth * .55 : 1) * node.r * (.42 + pulse * .18);
    targetCtx.beginPath();
    targetCtx.fillStyle = rgba(color, .13);
    targetCtx.arc(pos.x, pos.y, size * 2.5, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.beginPath();
    targetCtx.fillStyle = rgba(color, .7 + pulse * .3);
    targetCtx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
    targetCtx.fill();
    if (trailsEnabled) {
      targetCtx.strokeStyle = rgba(color, .33);
      targetCtx.lineWidth = size * .7;
      targetCtx.beginPath();
      targetCtx.moveTo(pos.x, pos.y);
      for (let n = 1; n <= 6; n++) {
        const prior = project(node, time - n * .42, fieldData, targetCtx.canvas === compareCanvas ? compareWidth : width, height);
        if (!prior.visible) break;
        targetCtx.lineTo(prior.x, prior.y);
      }
      targetCtx.stroke();
    }

    if (isSelected || isStar) {
      targetCtx.strokeStyle = rgba(isStar ? fieldData.palette.secondary : fieldData.palette.mist, 0.9);
      targetCtx.lineWidth = isStar ? 2 : 1.5;
      targetCtx.beginPath();
      targetCtx.arc(pos.x, pos.y, node.r * (isStar ? 6.2 : 5.2), 0, Math.PI * 2);
      targetCtx.stroke();
    }
  });
  targetCtx.restore();
}

function drawField(targetCtx, fieldData, time, viewWidth, viewHeight, options = {}) {
  if (!fieldData) return [];
  Chart.sky(targetCtx, fieldData, viewWidth, viewHeight, layerState, cvdMode);
  if (layerState.orbits) drawRings(targetCtx, fieldData, time, viewWidth, viewHeight);
  drawSkyOverlay(targetCtx, viewWidth, viewHeight, fieldData.palette);
  const positions = fieldData.nodes.map(node => project(node, time, fieldData, viewWidth, viewHeight));
  if (layerState.links) drawLinks(targetCtx, fieldData, positions);
  drawNodes(targetCtx, fieldData, positions, time, options.selected, options.selectedStarId);
  if (sequencer.open && fieldData === field) {
    Chart.figure(targetCtx, fieldData, positions, { ...layerState, paths: false, labels: false }, null, viewWidth, viewHeight);
    sequencer.draw(targetCtx, positions, viewWidth, viewHeight);
  } else {
    Chart.figure(targetCtx, fieldData, positions, layerState, options.selected, viewWidth, viewHeight);
  }
  return positions;
}

function updateAudioLevel() {
  if (!audioAnalyser || !audioData) return;
  audioAnalyser.getByteFrequencyData(audioData);
  const average = audioData.reduce((sum, value) => sum + value, 0) / audioData.length;
  audioLevel = average / 255;
}

function render(now) {
  framePending = false;
  if (!lastFrame) lastFrame = now;
  const delta = Math.min(.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (audioReactEnabled) updateAudioLevel();
  if (scoreEnabled) updateScoreModulation();
  if (running && !phaseScrubbing) {
    animationTime += delta * animationSpeed;
    syncPhaseFromTime();
  }

  if (field) {
    const positions = drawField(ctx, field, animationTime, width, height, {
      selected: selectedNode,
      selectedStarId,
    });
    canvas.__positions = positions;
  }

  if (compareMode && compareField) {
    drawField(compareCtx, compareField, animationTime, compareWidth, compareHeight);
  }

  if (running || audioReactEnabled || recording || sequencer.playing) {
    invalidate();
  }
}

function updateReadout(payload) {
  const metrics = payload.metrics || {};
  document.querySelector("#map-code").textContent = payload.share_code || "";
  title.textContent = payload.title || payload.seed || "Imported field";
  glyphCount.textContent = metrics.glyphs ?? payload.nodes?.length ?? 0;
  arcCount.textContent = metrics.arcs ?? payload.links?.length ?? 0;
  stability.textContent = `${metrics.stability ?? 0}%`;
  ringCount.textContent = metrics.rings ?? payload.rings?.length ?? 0;
  const share = payload.share_code ? ` · ${payload.share_code}` : "";
  checksum.textContent = `signature ${payload.checksum || "—"}${share}`;
  notes.replaceChildren(
    ...(payload.notes || []).map((note) => {
      const item = document.createElement("p");
      item.textContent = note;
      return item;
    }),
  );
  loreEl.textContent = payload.lore || "";
  renderClusterLegend(payload.clusters || []);
  identiconEl.replaceChildren();
  if (!document.querySelector("#stars").hidden) loadIdenticon(payload.seed, payload.mood);
  refreshPlayback();
}

function renderStarCatalog(stars = []) {
  starCount.textContent = String(stars.length);
  starList.replaceChildren(
    ...stars.map((star) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `star-item${selectedStarId === star.id ? " active" : ""}`;
      button.innerHTML = `
        <span class="star-rank">${hexify(star.rank)}</span>
        <span class="star-meta">
          <strong>${hexify(star.name)}</strong>
          <span>mass ${hexify(star.mass)}</span>
        </span>
      `;
      button.addEventListener("click", () => {
        selectedStarId = star.id;
        selectedNode = field?.nodes.find((node) => node.id === star.id) || null;
        if (sphereMode) {
          sphereRot.yaw = (.5 - selectedNode.x) * Math.PI * 2;
          sphereRot.pitch = (selectedNode.y - .5) * Math.PI;
        }
        if (sphereMode) syncShareUrl();
        starList.querySelectorAll("button").forEach(item => item.classList.toggle("active", item === button));
        updateInspector(selectedNode, star.name);
        invalidate();
      });
      return button;
    }),
  );
}

function updateInspector(node, starName = null) {
  if (!node) {
    inspector.hidden = true;
    inspectorBody.replaceChildren();
    return;
  }
  inspector.hidden = false;
  document.querySelector("#star-name").textContent = starName || "Star " + node.id;
  const rows = [
    ["ID", String(node.id)],
    ["Family", String(node.family)],
    ["Radius", String(node.r)],
    ["Mass", String(node.mass)],
    ["Magnitude", node.magnitude != null ? String(node.magnitude) : "—"],
    ["Spectral", node.spectral || "—"],
    ["Cluster", node.cluster != null ? String(node.cluster) : "—"],
    ["Drift", String(node.drift)],
    ["Phase", String(node.phase)],
    ["X", String(node.x)],
    ["Y", String(node.y)],
    ["Mirrored", node.mirrored ? "yes" : "no"],
  ];
  inspectorBody.replaceChildren(
    ...rows.map(([label, value]) => {
      const wrap = document.createElement("div");
      wrap.innerHTML = `<dt>${label}</dt><dd>${hexify(value)}</dd>`;
      return wrap;
    }),
  );
}

function recipeOf(item) {
  if (item.recipe) return item.recipe;
  // Older exports only recorded the mirrored count and rounded sliders.
  const metrics = item.metrics || {};
  const symmetry = Number(item.symmetry ?? metrics.symmetry ?? 0);
  const factor = [1, 2, 2, 4][symmetry] || 1;
  return {
    seed: item.seed, mood: item.mood, symmetry,
    density: item.density ?? (metrics.glyphs || 132) / factor,
    turbulence: item.turbulence ?? metrics.turbulence ?? .72,
    gravity: item.gravity ?? metrics.gravity ?? .54,
    layers: item.layers ?? metrics.layers ?? 2, physics: item.physics ?? metrics.physics ?? "drift",
    mood_b: item.mood_b ?? "ember", blend: item.blend ?? 0,
    remix_with: item.remix_with ?? "", mix: item.mix ?? 0,
  };
}

function setRecipe(recipe) {
  seedInput.value = recipe.seed;
  moodInput.value = recipe.mood;
  densityInput.value = recipe.density;
  turbulenceInput.value = Math.round(recipe.turbulence * 100);
  gravityInput.value = Math.round(recipe.gravity * 100);
  layersInput.value = recipe.layers;
  symmetryInput.value = recipe.symmetry;
  physicsInput.value = recipe.physics || "drift";
  moodBInput.value = recipe.mood_b || "ember";
  blendInput.value = Math.round((recipe.blend || 0) * 100);
  remixWithInput.value = recipe.remix_with || "";
  mixInput.value = Math.round((recipe.mix || 0) * 100);
  updateSliderLabels();
  syncMoodPicker();
}

function displayField(next, { pushHistory = true, restoring = false, fromFile = false } = {}) {
  clearTimeout(fieldDebounce);
  requestId++;
  if (field && !restoring && (field.checksum !== next.checksum || fromFile || imported ||
      JSON.stringify(field.recipe) !== JSON.stringify(next.recipe))) {
    previousFields.push({ field, imported });
    if (previousFields.length > 30) previousFields.shift();
    nextFields.length = 0;
  }
  if (field) Chart.forget(field);
  field = next;
  imported = fromFile;
  undo.disabled = !previousFields.length;
  redo.disabled = !nextFields.length;
  setRecipe(recipeOf(field));
  selectedNode = null;
  selectedStarId = null;
  updateInspector(null);
  renderStarCatalog(field.stars || []);
  updateReadout(field);
  sequencer.load(field);
  if (pushHistory) pushSeedHistory(field.seed);
  canvas.__positions = null;
  if (scoreEnabled) {
    stopScore();
    toggleScore().catch(handleError);
  }
  invalidate();
}

function travel(source, target) {
  if (!source.length) return;
  const snapshot = source.pop();
  target.push({ field, imported });
  displayField(snapshot.field, { pushHistory: false, restoring: true, fromFile: snapshot.imported });
}

async function loadField({ pushHistory = true, recipe, remix, score } = {}) {
  clearTimeout(fieldDebounce);
  const id = ++requestId;
  const typedSeed = seedInput.value;
  statusText.textContent = "Generating";
  const response = remix
    ? await fetch("/api/remix", { method: "POST", body: JSON.stringify(remix), headers: { "Content-Type": "application/json" } })
    : await fetch("/api/field?" + (recipe ? new URLSearchParams(recipe) : params()));
  const payload = await response.json().catch(() => ({}));
  if (id !== requestId) return;
  if (!response.ok) throw new Error(payload.message || "Field generation failed");
  const draft = seedInput.value;
  if (field?.checksum === payload.checksum && pushHistory && JSON.stringify(field.recipe) === JSON.stringify(payload.recipe) && !recipe && !remix) {
    showToast("Same map. Shuffle the seed to try a new constellation.");
  }
  if (Music.valid(score, payload.nodes.length)) payload.score = score;
  else if (!recipe && field?.checksum === payload.checksum) payload.score = field.score;
  displayField(payload, { pushHistory });
  if (draft !== typedSeed) seedInput.value = draft;
}

function scheduleGeneration() {
  updateSliderLabels();
  requestId++;
  clearTimeout(fieldDebounce);
  fieldDebounce = setTimeout(() => loadField().catch(handleError), 220);
}

function compareParams() {
  return new URLSearchParams({
    seed: compareSeedInput.value,
    mood: compareMoodInput.value,
    density: compareDensityInput.value,
    turbulence: String(Number(compareTurbulenceInput.value) / 100),
    gravity: String(Number(gravityInput.value) / 100),
    layers: layersInput.value,
    symmetry: symmetryInput.value,
  });
}

async function loadCompareField() {
  if (!compareMode) return;
  const id = ++compareRequest;
  const response = await fetch(`/api/field?${compareParams().toString()}`);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Compare field generation failed");
  }
  const result = await response.json();
  if (!compareMode || id !== compareRequest) return;
  compareField = result;
  document.querySelector(".compare-caption").textContent = result.title;
  invalidate();
  statusText.textContent = running ? "Compare live" : "Compare paused";
}

async function toggleAudioReact() {
  if (audioReactEnabled) {
    audioReactEnabled = false;
    audioReactButton.classList.remove("active");
    audioStream?.getTracks().forEach((track) => track.stop());
    audioStream = null;
    await audioContext?.close();
    audioContext = null;
    audioAnalyser = null;
    audioData = null;
    audioLevel = 0;
    statusText.textContent = running ? "Live field" : "Paused";
    showToast("Audio reactivity off");
    return;
  }

  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(audioStream);
    audioAnalyser = audioContext.createAnalyser();
    audioAnalyser.fftSize = 256;
    audioData = new Uint8Array(audioAnalyser.frequencyBinCount);
    source.connect(audioAnalyser);
    audioReactEnabled = true;
    invalidate();
    audioReactButton.classList.add("active");
    statusText.textContent = "Audio live";
    showToast("Mic listening — turbulence reacts");
  } catch (error) {
    showToast(error.message || "Microphone unavailable");
  }
}

function setCompareMode(enabled) {
  compareMode = enabled;
  compareRequest++;
  clearTimeout(compareDebounce);
  document.querySelector(".compare-caption").hidden = !enabled;
  document.querySelector(".panels").scrollTop = 0;
  if (!enabled) document.querySelector(".compare-caption").textContent = "";
  document.body.classList.toggle("compare-active", compareMode);
  compareCanvas.hidden = !compareMode;
  comparePanel.hidden = !compareMode;
  compareModeButton.classList.toggle("active", compareMode);
  resize();
  if (compareMode) {
    loadCompareField().catch(handleError);
  } else {
    compareField = null;
    statusText.textContent = running ? "Live field" : "Paused";
  }
}

async function loadPresets() {
  const response = await fetch("/api/presets");
  if (!response.ok) return;
  const payload = await response.json();
  presets = payload.presets || [];
  presetSelect.replaceChildren(
    Object.assign(document.createElement("option"), { value: "", textContent: "Presets…" }),
    ...presets.map((preset) =>
      Object.assign(document.createElement("option"), {
        value: preset.id,
        textContent: preset.name,
      }),
    ),
  );
}

function applyPreset(presetId) {
  const preset = presets.find((item) => item.id === presetId);
  if (!preset) return;
  setRecipe(recipeOf(preset));
  loadField().catch(handleError);
}

function drawMiniThumb(canvasEl, item) {
  const context = canvasEl.getContext("2d");
  const size = canvasEl.width;
  const glow = context.createRadialGradient(size * .5, size * .5, 1, size * .5, size * .5, size * .65);
  glow.addColorStop(0, item.palette.secondary);
  glow.addColorStop(1, item.palette.ink);
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);
  context.fillStyle = "#080b16aa";
  context.fillRect(0, 0, size, size);
  context.strokeStyle = context.fillStyle = item.palette.mist;
  context.lineWidth = 1.4;
  for (const path of item.preview || []) {
    context.beginPath();
    path.forEach(([x, y], i) => {
      x = size * (.08 + x * .84);
      y = size * (.08 + y * .84);
      if (i) context.lineTo(x, y);
      else context.moveTo(x, y);
      context.fillRect(x - 2, y - 2, 4, 4);
    });
    context.stroke();
  }
}

async function loadGallery() {
  const response = await fetch("/api/gallery");
  if (!response.ok) throw new Error("Cannot read the gallery");
  const payload = await response.json();
  displayGallery(payload.items);
}

async function removeSave(item) {
  if (!window.confirm("Delete “" + item.title + "” from the gallery?")) return;
  const response = await fetch("/api/gallery/" + encodeURIComponent(item.share_code), { method: "DELETE" });
  if (!response.ok) throw new Error("Could not delete the save. Refresh the gallery and retry.");
  const payload = await response.json();
  displayGallery(payload.items);
  showToast("Removed from gallery");
}

function displayGallery(items = []) {
  gallery = items;
  galleryList.replaceChildren();
  if (!items.length) {
    galleryList.append(Object.assign(document.createElement("p"), { textContent: "Save a map to keep its seed, palette, and field settings here." }));
  }
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "gallery-row";
    const button = document.createElement("button");
    button.className = "gallery-item";
    const thumb = document.createElement("canvas");
    thumb.className = "gallery-thumb";
    thumb.width = thumb.height = 112;
    drawMiniThumb(thumb, item);
    const meta = document.createElement("div");
    meta.className = "gallery-meta";
    meta.append(Object.assign(document.createElement("strong"), { textContent: item.title }),
      Object.assign(document.createElement("span"), { textContent: item.seed + " · " + item.share_code }));
    button.append(thumb, meta);
    button.addEventListener("click", () => restoreItem(item));
    const remove = document.createElement("button");
    remove.className = "icon";
    setIcon(remove, "trash", "Delete " + item.title);
    remove.addEventListener("click", () => removeSave(item).catch(handleError));
    row.append(button, remove);
    galleryList.append(row);
  }
  runSearch(constellationSearchInput.value);
}

function restoreItem(item) {
  const recipe = recipeOf(item);
  setRecipe(recipe);
  loadField({ recipe, remix: item.remix, score: item.score }).catch(handleError);
  if (item.metrics && !item.recipe && !item.remix) showToast("Older save restored from available settings");
  constellationSearchInput.value = "";
  runSearch("");
}

async function saveToGallery() {
  if (!field) return;
  const response = await fetch("/api/gallery/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ field }),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Gallery save failed");
  }
  const result = await response.json();
  displayGallery(result.items);
  showToast("Saved to Library · " + result.saved.share_code);
}

function download(blob, filename) {
  if (!blob) {
    showToast("Image too large for this browser. Try a smaller size.");
    return;
  }
  const link = document.createElement("a");
  link.download = filename;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function exportPng() {
  if (!field) return;
  const filename = field.slug + ".png";
  canvas.toBlob(blob => download(blob, filename));
}

function exportPoster(scale = 2) {
  if (!field) return;
  const poster = document.createElement("canvas");
  poster.width = Math.round(width * scale);
  poster.height = Math.round(height * scale);
  const posterCtx = poster.getContext("2d");
  posterCtx.scale(scale, scale);
  drawField(posterCtx, field, animationTime, width, height);
  const filename = field.slug + "-poster-" + scale + "x.png";
  poster.toBlob(blob => download(blob, filename));
}

function exportSvg() {
  if (!field) return;
  const positions = canvas.__positions || field.nodes.map(node => project(node, animationTime, field, width, height));
  const palette = field.palette;
  const svgParts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    `<title>${hexify(field.title)}</title><rect width="100%" height="100%" fill="${applyCvdHex(palette.ink)}"/>`,
  ];
  function segment(i, j, color, opacity) {
    const a = positions[i], b = positions[j];
    if (a.visible && b.visible) svgParts.push(
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${applyCvdHex(color)}" stroke-opacity="${opacity}"/>`,
    );
  }
  if (layerState.links) field.links.forEach(link => segment(link.source, link.target, palette.quiet, .12 + link.weight * .35));
  if (sequencer.open && layerState.paths) {
    const ids = sequencer.score.route;
    ids.forEach((id, i) => segment(id, ids[(i + 1) % ids.length], palette.primary, .95));
  } else if (layerState.paths) for (const path of field.paths || []) {
    path.slice(1).forEach((id, i) => segment(path[i], id, palette.mist, .9));
  }
  field.nodes.forEach((node, index) => {
    const pos = positions[index];
    if (pos.visible) svgParts.push(`<circle cx="${pos.x}" cy="${pos.y}" r="${node.r * .7}" fill="${applyCvdHex(clusterColor(field, node))}"/>`);
  });
  const labels = sequencer.open ? sequencer.notes.map(note => ({ id: note.id, name: note.label })) : field.stars;
  if (layerState.labels) for (const star of labels || []) {
    const pos = positions[star.id];
    if (pos.visible) svgParts.push(`<text x="${pos.x + 9}" y="${pos.y - 9}" fill="${palette.mist}" font-size="12" font-style="italic">${hexify(star.name)}</text>`);
  }
  svgParts.push("</svg>");
  download(new Blob([svgParts.join("")], { type: "image/svg+xml" }), field.slug + ".svg");
}

async function copyShareUrl() {
  if (!field || field.remix || !field.recipe) return showToast("Export this custom field as JSON to share it.");
  const url = window.location.href;
  try {
    await navigator.clipboard.writeText(url);
    showToast("Share URL copied");
  } catch {
    showToast(url);
  }
}

async function copyShareCode() {
  if (!field?.share_code) return;
  try {
    await navigator.clipboard.writeText(field.share_code);
    showToast(`Share code ${field.share_code} copied`);
  } catch {
    showToast(field.share_code);
  }
}

async function loadIdenticon(seed, mood) {
  if (!identiconEl) return;
  try {
    const response = await fetch(`/api/identicon?seed=${encodeURIComponent(seed)}&mood=${encodeURIComponent(mood)}`);
    if (!response.ok) return;
    const payload = await response.json();
    if (field?.seed === seed && field?.mood === mood) identiconEl.innerHTML = payload.svg || "";
  } catch {
    identiconEl.innerHTML = "";
  }
}

function renderClusterLegend(clusters = []) {
  if (!clusterLegend) return;
  clusterLegend.replaceChildren(
    ...clusters.map((cluster) => {
      const row = document.createElement("div");
      row.className = "cluster-chip";
      row.innerHTML = `<i style="background:${applyCvdHex(cluster.color)};color:${applyCvdHex(cluster.color)}"></i><span>${hexify(cluster.name)}</span><em>${cluster.node_ids.length}</em>`;
      return row;
    }),
  );
}

async function loadSkyCatalog() {
  try {
    const response = await fetch("/api/sky-catalog");
    if (!response.ok) return;
    const payload = await response.json();
    skyCatalog = payload.asterisms || payload.items || [];
    invalidate();
  } catch {
    skyCatalog = [];
  }
}

function toggleSphereMode(force) {
  if (sequencer.open && force !== false) {
    showPanel(document.querySelector("#compose-tab"));
    if (sphereMode) return;
  }
  sphereMode = typeof force === "boolean" ? force : !sphereMode;
  sphereModeButton?.classList.toggle("active", sphereMode);
  canvasStage.classList.toggle("rotating", sphereMode);
  syncShareUrl();
  showToast(sphereMode ? "Celestial sphere on — drag to rotate" : "Celestial sphere off");
  invalidate();
}

function toggleSkyOverlay(force) {
  skyOverlayEnabled = typeof force === "boolean" ? force : !skyOverlayEnabled;
  skyOverlayButton?.classList.toggle("active", skyOverlayEnabled);
  showToast(skyOverlayEnabled ? "Sky overlay on" : "Sky overlay off");
  invalidate();
}

function clientAudioMap(fieldData) {
  const seed = fieldData?.seed || seedInput.value || "signal";
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  const intervals = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
  return {
    bpm: 72 + (hash % 89),
    root_hz: Number((110 * 2 ** (((hash >>> 8) % 24) / 12)).toFixed(4)),
    intervals,
    lfo_hz: Number((0.08 + ((hash >>> 16) % 72) / 100).toFixed(4)),
    scale: "pentatonic",
  };
}

async function fetchAudioMap() {
  try {
    const response = await fetch(`/api/audio-map?${params().toString()}${field?.checksum ? `&checksum=${field.checksum}` : ""}`);
    if (response.ok) return response.json();
  } catch {
    /* fall through to client map */
  }
  return clientAudioMap(field);
}

function stopScore() {
  scoreNodes.forEach((node) => {
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  });
  scoreNodes = [];
  scoreLfo = null;
  scoreMap = null;
  scoreCtx?.close();
  scoreCtx = null;
  scoreEnabled = false;
  scoreToggleButton?.classList.remove("active");
}

function updateScoreModulation() {
  if (!scoreEnabled || !scoreLfo || !scoreMap || !field) return;
  const turbulence = effectiveTurbulence(field);
  scoreLfo.frequency.value = scoreMap.lfo_hz * (1 + turbulence * 1.8);
}

async function toggleScore() {
  if (sequencer.open) showPanel(document.querySelector("#compose-tab"));
  if (scoreEnabled) {
    stopScore();
    showToast("Score off");
    statusText.textContent = running ? (audioReactEnabled ? "Audio live" : "Live field") : "Paused";
    return;
  }
  const map = (!imported && field?.audio) || await fetchAudioMap();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) {
    showToast("Web Audio is not supported");
    return;
  }
  scoreMap = map;
  scoreCtx = new Ctx();
  const master = scoreCtx.createGain();
  master.gain.value = 0.07;
  master.connect(scoreCtx.destination);

  const lfo = scoreCtx.createOscillator();
  const lfoGain = scoreCtx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = map.lfo_hz || 0.2;
  lfoGain.gain.value = 0.035;
  lfo.connect(lfoGain);
  lfo.start();
  scoreLfo = lfo;
  scoreNodes.push(lfo);

  (map.intervals || [1, 1.5, 2]).forEach((ratio, index) => {
    const osc = scoreCtx.createOscillator();
    const gain = scoreCtx.createGain();
    osc.type = index % 2 ? "sine" : "triangle";
    osc.frequency.value = (map.root_hz || 220) * ratio;
    gain.gain.value = 0.1 / Math.max(map.intervals.length, 1);
    lfoGain.connect(gain.gain);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    scoreNodes.push(osc);
  });

  const pulse = scoreCtx.createOscillator();
  const pulseGain = scoreCtx.createGain();
  pulse.type = "sine";
  pulse.frequency.value = (map.bpm || 96) / 60;
  pulseGain.gain.value = 0.02;
  pulse.connect(pulseGain);
  pulseGain.connect(master);
  pulse.start();
  scoreNodes.push(pulse);

  scoreEnabled = true;
  scoreToggleButton?.classList.add("active");
  statusText.textContent = "Score live";
  showToast(`Score · ${map.scale} · ${map.bpm} bpm`);
  invalidate();
}

function pickRecorderMime() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

async function recordCanvas(seconds = 3) {
  if (recording) {
    showToast("Already recording");
    return;
  }
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
    showToast("Recording is not supported in this browser");
    return;
  }
  const mime = pickRecorderMime();
  if (!mime) {
    showToast("WebM recording is not supported");
    return;
  }
  const stream = canvas.captureStream(30);
  if (sequencer.playing && sequencer.recordBus) {
    const audioTrack = sequencer.recordBus.stream.getAudioTracks()[0];
    if (audioTrack) stream.addTrack(audioTrack.clone());
  }
  const recorder = new MediaRecorder(stream, { mimeType: mime });
  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size) chunks.push(event.data);
  };
  recorder.onerror = () => {
    recording = false;
    showToast("Recording failed");
  };
  recorder.onstop = () => {
    stream.getTracks().forEach(track => track.stop());
    recording = false;
    record3sButton?.classList.remove("active");
    record8sButton?.classList.remove("active");
    if (!chunks.length) {
      showToast("Recording produced no data");
      return;
    }
    const blob = new Blob(chunks, { type: mime });
    const link = document.createElement("a");
    link.download = `${field?.slug || "aether-atlas"}-${seconds}s.webm`;
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
    showToast(`Recorded ${seconds}s video`);
  };

  recording = true;
  (seconds >= 8 ? record8sButton : record3sButton)?.classList.add("active");
  if (!running) togglePlayback();
  recorder.start();
  showToast(`Recording ${seconds}s…`);
  invalidate();
  window.setTimeout(() => {
    if (recorder.state !== "inactive") recorder.stop();
  }, seconds * 1000);
}

function exportFieldJson() {
  if (!field) return;
  const blob = new Blob([JSON.stringify(field, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.download = `${field.slug || "aether-atlas"}.json`;
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Field JSON exported");
}

async function importFieldJson(file) {
  if (file.size > 2 * 1024 * 1024) throw new Error("Choose an atlas JSON file under 2 MiB");
  const payload = JSON.parse(await file.text());
  const response = await fetch("/api/validate", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!result.valid) throw new Error(result.message || "Invalid field JSON");
  displayField(payload.field && payload.nodes == null ? payload.field : payload, { fromFile: true });
  showToast("Field JSON imported");
}

const COMMANDS = [
  { id: "play-sky", label: "Play or pause star sequence", shortcut: "P", run: () => sequencer.toggle() },
  { id: "generate", label: "Regenerate field", shortcut: "R", run: () => loadField().catch(handleError) },
  { id: "save", label: "Save to gallery", shortcut: "S", run: () => saveToGallery().catch(handleError) },
  { id: "export-png", label: "Export PNG", run: exportPng },
  { id: "export-svg", label: "Export SVG", run: exportSvg },
  { id: "export-json", label: "Export field JSON", run: exportFieldJson },
  { id: "import-json", label: "Import field JSON", run: () => jsonFileInput?.click() },
  { id: "sphere", label: "Toggle celestial sphere", shortcut: "3", run: () => toggleSphereMode() },
  { id: "score", label: "Toggle soundtrack", shortcut: "M", run: () => toggleScore().catch(handleError) },
  { id: "record-3", label: "Record 3 second video", shortcut: "V", run: () => recordCanvas(3).catch(handleError) },
  { id: "record-8", label: "Record 8 second video", run: () => recordCanvas(8).catch(handleError) },
  { id: "sky", label: "Toggle sky overlay", run: () => toggleSkyOverlay() },
  { id: "fullscreen", label: "Toggle fullscreen", shortcut: "F", run: toggleFullscreen },
  { id: "trails", label: "Toggle particle trails", run: () => trailsButton?.click() },
  { id: "mic", label: "Toggle microphone reactivity", run: () => toggleAudioReact().catch(handleError) },
  ...MOODS.map((mood) => ({
    id: `mood-${mood.id}`,
    label: `Mood: ${mood.name}`,
    run: () => {
      moodInput.value = mood.id;
      syncMoodPicker();
      loadField().catch(handleError);
    },
  })),
];

function visibleCommands() {
  const needle = (commandFilter?.value || "").trim().toLowerCase();
  return COMMANDS.filter((command) => !needle || command.label.toLowerCase().includes(needle) || command.id.includes(needle));
}

function renderCommandList() {
  const items = visibleCommands();
  commandIndex = Math.max(0, Math.min(commandIndex, items.length - 1));
  commandList.replaceChildren(
    ...items.map((command, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = `command-item${index === commandIndex ? " active" : ""}`;
      button.innerHTML = `<span>${command.label}</span>${command.shortcut ? `<kbd>${command.shortcut}</kbd>` : ""}`;
      button.addEventListener("click", () => runCommand(command));
      item.append(button);
      return item;
    }),
  );
  commandList.querySelector(".active")?.scrollIntoView({ block: "nearest" });
  if (!items.length) commandList.append("No matching commands.");
}

function openCommandPalette() {
  commandOpen = true;
  commandPalette.showModal();
  commandFilter.value = "";
  commandIndex = 0;
  renderCommandList();
  commandFilter.focus();
}

function closeCommandPalette() {
  commandOpen = false;
  commandPalette.close();
}

function runCommand(command) {
  closeCommandPalette();
  command.run();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

function runSearch(query) {
  const search = query.trim().toLowerCase();
  searchResultsEl.hidden = !search;
  galleryList.hidden = !!search;
  searchResultsEl.replaceChildren();
  if (!search) return;
  const results = [...gallery, ...presets].filter(item =>
    [item.title, item.name, item.seed, item.share_code, item.checksum, item.id]
      .some(value => value?.toLowerCase().includes(search)));
  for (const item of results) {
    const button = document.createElement("button");
    button.className = "search-item";
    button.append(Object.assign(document.createElement("strong"), { textContent: item.title || item.name }),
      Object.assign(document.createElement("span"), { textContent: (item.share_code || "Preset") + " · " + item.seed }));
    button.addEventListener("click", () => restoreItem(item));
    searchResultsEl.append(button);
  }
  if (!results.length) searchResultsEl.append("No matching maps or presets.");
}

async function evolveSeed() {
  statusText.textContent = "Evolving";
  const response = await fetch(`/api/evolve?${params().toString()}&generations=5`);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Evolution failed");
  }
  const payload = await response.json();
  const bestSeed = payload.best?.seed;
  evolutionTree.replaceChildren(
    ...payload.lineage.map((node) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `evolution-node${node.seed === bestSeed ? " best" : ""}`;
      card.innerHTML = `
        <span class="gen">Gen ${node.generation}</span>
        <span class="seed">${hexify(node.seed)}</span>
        <span class="fitness">fitness ${node.fitness}</span>
      `;
      card.addEventListener("click", () => {
        seedInput.value = node.seed;
        loadField().catch(handleError);
      });
      return card;
    }),
  );
  if (bestSeed) {
    seedInput.value = bestSeed;
    await loadField();
    showToast(`Evolved best seed: ${bestSeed}`);
  }
}

async function fetchMoodSuggestion() {
  const response = await fetch("/api/mood-suggest?hour=" + new Date().getHours());
  if (!response.ok) return null;
  return response.json();
}

async function applyMoodSuggestion({ reload = true } = {}) {
  const payload = await fetchMoodSuggestion();
  if (!payload) return;
  moodInput.value = payload.mood;
  syncMoodPicker();
  updateSliderLabels();
  if (reload) await loadField();
  showToast(`${payload.period} mood → ${payload.name}`);
}

function toggleGyroTilt() {
  if (gyroEnabled) {
    gyroEnabled = false;
    gyroTilt = { beta: 0, gamma: 0 };
    gyroTiltButton.classList.remove("active");
    window.removeEventListener("deviceorientation", handleDeviceOrientation);
    showToast("Gyroscope tilt off");
    invalidate();
    return;
  }

  if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
    DeviceOrientationEvent.requestPermission()
      .then((state) => {
        if (state === "granted") enableGyro();
        else showToast("Gyroscope permission denied");
      })
      .catch(() => showToast("Gyroscope unavailable"));
    return;
  }
  enableGyro();
}

function enableGyro() {
  gyroEnabled = true;
  gyroTiltButton.classList.add("active");
  window.addEventListener("deviceorientation", handleDeviceOrientation);
  showToast("Gyroscope tilt on");
  invalidate();
}

function handleDeviceOrientation(event) {
  gyroTilt = { beta: event.beta || 0, gamma: event.gamma || 0 };
}

function refreshPlayback() {
  setIcon(playPauseButton, running ? "pause" : "play", running ? "Pause (Space)" : "Play (Space)");
  statusDot.parentElement.classList.toggle("paused", !running);
  statusText.textContent = running ? audioReactEnabled ? "Audio live" : scoreEnabled ? "Score live" : "Live field" : "Paused";
  lastFrame = 0;
  invalidate();
}

function togglePlayback() {
  running = !running;
  if (running) phaseScrubbing = false;
  refreshPlayback();
}

function toggleFullscreen() {
  if (!document.body.classList.contains("fullscreen-ui")) {
    document.body.classList.add("fullscreen-ui");
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.body.classList.remove("fullscreen-ui");
    if (document.fullscreenElement) document.exitFullscreen?.();
  }
  resize();
}

function findNodeAt(clientX, clientY) {
  if (!field || !canvas.__positions) return null;
  const rect = canvas.getBoundingClientRect();
  let closest = null;
  let closestDist = Infinity;
  field.nodes.forEach((node, index) => {
    const pos = canvas.__positions[index];
    if (!pos?.visible) return;
    const dx = pos.x - clientX + rect.left;
    const dy = pos.y - clientY + rect.top;
    const dist = Math.hypot(dx, dy);
    if (dist < Math.max(sequencer.open ? 17 : 8, node.r * 4.5) && dist < closestDist) {
      closest = node;
      closestDist = dist;
    }
  });
  return closest;
}

function handleError(error) {
  statusText.textContent = "Check input";
  showToast(error.message);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadField().catch(handleError);
});

[moodBInput, densityInput, gravityInput, layersInput, symmetryInput, physicsInput,
  blendInput, mixInput, remixWithInput, turbulenceInput].forEach(control => {
  control.addEventListener("input", scheduleGeneration);
});

speedInput.addEventListener("input", updateSliderLabels);

phaseInput.addEventListener("input", () => {
  phaseScrubbing = true;
  running = false;
  animationTime = timeFromPhase(phaseInput.value);
  updateSliderLabels();
  refreshPlayback();
});

phaseResetButton.addEventListener("click", () => {
  phaseInput.value = "0";
  animationTime = 0;
  updateSliderLabels();
  invalidate();
});

shuffleButton.addEventListener("click", () => {
  const base = seeds[Math.floor(Math.random() * seeds.length)];
  seedInput.value = `${base} ${Math.floor(100 + Math.random() * 900)}`;
  loadField().catch(handleError);
});


playPauseButton.addEventListener("click", togglePlayback);
audioReactButton.addEventListener("click", () => toggleAudioReact().catch(handleError));
scoreToggleButton?.addEventListener("click", () => toggleScore().catch(handleError));
sphereModeButton?.addEventListener("click", () => toggleSphereMode());
skyOverlayButton?.addEventListener("click", () => toggleSkyOverlay());
exportJsonButton?.addEventListener("click", exportFieldJson);
importJsonButton?.addEventListener("click", () => jsonFileInput?.click());
jsonFileInput?.addEventListener("change", () => {
  const file = jsonFileInput.files?.[0];
  jsonFileInput.value = "";
  if (file) importFieldJson(file).catch(handleError);
});
record3sButton?.addEventListener("click", () => recordCanvas(3).catch(handleError));
record8sButton?.addEventListener("click", () => recordCanvas(8).catch(handleError));
commandPaletteBtn?.addEventListener("click", openCommandPalette);
commandFilter?.addEventListener("input", () => {
  commandIndex = 0;
  renderCommandList();
});
commandPalette?.addEventListener("click", (event) => {
  if (event.target === commandPalette) closeCommandPalette();
});
cvdInput?.addEventListener("change", () => {
  cvdMode = cvdInput.value || "none";
  if (field) {
    syncShareUrl();
    updateReadout(field);
    invalidate();
  }
});
trailsButton.addEventListener("click", () => {
  trailsEnabled = !trailsEnabled;
  trailsButton.classList.toggle("active", trailsEnabled);
  showToast(trailsEnabled ? "Particle trails on" : "Particle trails off");
  invalidate();
});
compareModeButton.addEventListener("click", () => setCompareMode(!compareMode));
compareClose.addEventListener("click", () => setCompareMode(false));
compareForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadCompareField().catch(handleError);
});
[compareDensityInput, compareTurbulenceInput, compareMoodInput].forEach((control) => {
  control.addEventListener("input", () => {
    updateSliderLabels();
    clearTimeout(compareDebounce);
    compareDebounce = setTimeout(() => loadCompareField().catch(handleError), 200);
  });
});
savePngButton.addEventListener("click", exportPng);
savePoster2xButton.addEventListener("click", () => exportPoster(2));
savePoster4xButton.addEventListener("click", () => exportPoster(4));
saveSvgButton.addEventListener("click", exportSvg);
saveGalleryButton.addEventListener("click", () => saveToGallery().catch(handleError));
shareUrlButton.addEventListener("click", () => copyShareUrl().catch(handleError));
document.querySelector("#export-share").addEventListener("click", () => copyShareUrl().catch(handleError));
shareCodeButton.addEventListener("click", () => copyShareCode().catch(handleError));
evolveSeedButton.addEventListener("click", () => evolveSeed().catch(handleError));
gyroTiltButton.addEventListener("click", toggleGyroTilt);
moodSuggestButton.addEventListener("click", () => applyMoodSuggestion().catch(handleError));
constellationSearchInput.addEventListener("input", () => runSearch(constellationSearchInput.value));
fullscreenButton.addEventListener("click", toggleFullscreen);
galleryRefreshButton.addEventListener("click", () => loadGallery().catch(handleError));
inspectorClose.addEventListener("click", () => {
  selectedNode = null;
  selectedStarId = null;
  renderStarCatalog(field?.stars || []);
  updateInspector(null);
  invalidate();
});

presetSelect.addEventListener("change", () => {
  if (!presetSelect.value) return;
  applyPreset(presetSelect.value);
  presetSelect.value = "";
});

canvas.addEventListener("pointerdown", (event) => {
  if (!sphereMode) return;
  sphereDrag = {
    x: event.clientX,
    y: event.clientY,
    yaw: sphereRot.yaw,
    pitch: sphereRot.pitch,
    moved: false,
  };
  canvas.setPointerCapture?.(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (sphereMode && sphereDrag) {
    const dx = event.clientX - sphereDrag.x;
    const dy = event.clientY - sphereDrag.y;
    if (Math.hypot(dx, dy) > 3) sphereDrag.moved = true;
    sphereRot.yaw = sphereDrag.yaw + dx * 0.008;
    sphereRot.pitch = Math.max(-1.2, Math.min(1.2, sphereDrag.pitch + dy * 0.008));
    invalidate();
  }
  const rect = canvas.getBoundingClientRect();
  const frame = Chart.bounds(width, height);
  pointer = {
    x: .5 + (event.clientX - rect.left - frame.x) / frame.diameter,
    y: .5 + (event.clientY - rect.top - frame.y) / frame.diameter,
    active: !sphereDrag,
  };
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});

canvas.addEventListener("pointerup", () => {
  const dragged = sphereDrag?.moved;
  if (dragged) syncShareUrl();
  sphereDrag = dragged ? { moved: true } : null;
  window.setTimeout(() => {
    if (sphereDrag?.moved) sphereDrag = null;
  }, 0);
});

canvas.addEventListener("click", (event) => {
  if (sphereMode && sphereDrag?.moved) {
    sphereDrag = null;
    return;
  }
  const node = findNodeAt(event.clientX, event.clientY);
  if (sequencer.open) {
    if (node) sequencer.add(node.id);
    else showToast("Choose a bright star or use the star list.");
    return;
  }
  selectedNode = node;
  const star = field?.stars?.find((item) => item.id === node?.id);
  selectedStarId = star?.id ?? null;
  renderStarCatalog(field?.stars || []);
  updateInspector(node, star?.name);
  invalidate();
});

new ResizeObserver(resize).observe(canvasStage);
window.addEventListener("resize", resize);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) document.body.classList.remove("fullscreen-ui");
});

window.addEventListener("keydown", (event) => {
  if (exportPanel.open) return;
  if (commandOpen) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeCommandPalette();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      commandIndex += 1;
      renderCommandList();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      commandIndex -= 1;
      renderCommandList();
      return;
    }
    if (event.key === "Enter" && event.target === commandFilter) {
      event.preventDefault();
      const items = visibleCommands();
      if (items[commandIndex]) runCommand(items[commandIndex]);
      return;
    }
  }

  if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (commandOpen) closeCommandPalette();
    else openCommandPalette();
    return;
  }

  if (event.key === "Escape") {
    if (!inspector.hidden) inspectorClose.click();
    else if (!mapLayers.hidden) layersToggle.click();
    else if (document.body.classList.contains("fullscreen-ui") && !document.fullscreenElement) toggleFullscreen();
    return;
  }
  if (event.target.matches("input, textarea, select") || commandOpen) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    if (sequencer.open) (event.shiftKey ? sequencer.controls.redo : sequencer.controls.undo).click();
    else if (event.shiftKey) redo.click();
    else undo.click();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === " " && event.target.matches("button, summary, a")) return;
  const key = event.key.toLowerCase();
  if (key === " ") {
    event.preventDefault();
    if (sequencer.open) sequencer.toggle();
    else togglePlayback();
  } else if (key === "p") {
    sequencer.toggle();
  } else if (key === "r") {
    loadField().catch(handleError);
  } else if (key === "s") {
    saveToGallery().catch(handleError);
  } else if (key === "f") {
    toggleFullscreen();
  } else if (key === "k") {
    event.preventDefault();
    openCommandPalette();
  } else if (key === "3") {
    toggleSphereMode();
  } else if (key === "m") {
    toggleScore().catch(handleError);
  } else if (key === "v") {
    recordCanvas(event.shiftKey ? 8 : 3).catch(handleError);
  }
});

window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => {
  reducedMotion = event.matches;
  if (reducedMotion && running) togglePlayback();
});

const ICONS = {
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  music: "M9 17V5l11-2v12M9 17c0 4-7 5-7 1 0-3 7-5 7-1m11-2c0 4-7 5-7 1 0-3 7-5 7-1",
  undo: "M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3",
  redo: "m15 4 6 6-6 6m6-6H10a6 6 0 0 0-6 6v3",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  link: "m10 14 4-4m-2-3 3-3a4 4 0 0 1 6 6l-3 3m-6 4-3 3a4 4 0 0 1-6-6l3-3",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  pause: "M8 5v14h1V5zm7 0v14h1V5z",
  play: "M7 4v16l12-8z",
  reset: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
  audio: "M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4",
  layers: "m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5m-20 4 10 5 10-5",
  globe: "M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0m0 0h18m-9-9c-5 5-5 13 0 18 5-5 5-13 0-18",
  compare: "M3 4h18v16H3zm9 0v16m-6-4V8m3 0v8",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  sliders: "M3 7h7m4 0h7m-18 10h3m4 0h11M10 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  stars: "M5 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0m17 2a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-9 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M4 7l6 10m2 0 7-8M5 5l13 2",
  book: "M3 4v16M7 4v16M11 4v16m4-15 5 15",
  shuffle: "M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3",
  spark: "M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3M19 2v6m-3-3h6",
  close: "M5 5l14 14M5 19 19 5",
  trash: "M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
};

function setIcon(button, name, title) {
  if (title) {
    button.title = title;
    button.setAttribute("aria-label", title);
  }
  button.querySelector("svg")?.remove();
  button.insertAdjacentHTML("afterbegin",
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`);
}

document.querySelectorAll("[data-icon]").forEach(button => setIcon(button, button.dataset.icon, button.title));
undo.addEventListener("click", () => travel(previousFields, nextFields));
redo.addEventListener("click", () => travel(nextFields, previousFields));

const tabs = [...document.querySelectorAll("[role=tab]")];
const sequencer = new StarSequencer();
function showPanel(active) {
  tabs.forEach(tab => {
    const selected = tab === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  });
  document.querySelector(".panels").scrollTop = 0;
  sequencer.setOpen(active.id === "score-tab");
  if (active.id === "stars-tab" && field && !identiconEl.childElementCount) loadIdenticon(field.seed, field.mood);
}
tabs.forEach(tab => tab.addEventListener("click", () => showPanel(tab)));

function navigateChoices(container, elements, row) {
  container.addEventListener("keydown", event => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const index = (elements.indexOf(event.target) + moves[event.key] + elements.length) % elements.length;
    elements[index].focus();
    elements[index].click();
  });
}

layersToggle.addEventListener("click", () => {
  mapLayers.hidden = !mapLayers.hidden;
  layersToggle.setAttribute("aria-expanded", String(!mapLayers.hidden));
});
mapLayers.addEventListener("change", event => {
  layerState[event.target.dataset.layer] = event.target.checked;
  syncShareUrl();
  invalidate();
});
document.addEventListener("pointerdown", event => {
  if (!mapLayers.hidden && !mapLayers.contains(event.target) && !layersToggle.contains(event.target)) layersToggle.click();
});
document.querySelectorAll("button[aria-pressed]").forEach(button => {
  new MutationObserver(() => button.setAttribute("aria-pressed", String(button.classList.contains("active"))))
    .observe(button, { attributes: true, attributeFilter: ["class"] });
});

document.getElementById("export-midi").onclick = () => sequencer.controls.midi.click();
document.getElementById("export-wav").onclick = () => sequencer.controls.wav.click();
document.querySelector("#export").addEventListener("click", () => {
  if (!field) return;
  document.querySelector("#export-size").textContent = field.title + " · " + canvas.width + " × " + canvas.height + " px";
  document.getElementById("sound-exports").hidden = !sequencer.open || !sequencer.notes.length;
  if (sequencer.playing && sequencer.recordBus) document.getElementById("export-size").textContent += " · Video with audio";
  exportPanel.showModal();
});
exportPanel.addEventListener("click", event => {
  if (event.target.closest("button") || event.target === exportPanel) exportPanel.close();
});
commandPalette.addEventListener("close", () => { commandOpen = false; });
commandPalette.querySelector("[data-close]").addEventListener("click", closeCommandPalette);

buildMoodPicker();
syncMoodPicker();
updateSliderLabels();
applyParamsFromUrl();
navigateChoices(moodPicker, [...moodPicker.querySelectorAll("button")], 6);
navigateChoices(document.querySelector(".tabs"), tabs, 1);
renderSeedHistory();
registerServiceWorker();
loadSkyCatalog().catch(() => {});
loadPresets().catch(handleError);
loadGallery().catch(handleError);
loadField({ pushHistory: false }).catch(handleError);
resize();
