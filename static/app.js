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
const regenerateButton = document.querySelector("#regenerate");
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
const dock = document.querySelector(".dock");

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
let running = true;
let animationSpeed = 1;
let animationTime = 0;
let lastFrame = 0;
let selectedNode = null;
let pointer = { x: 0.5, y: 0.5, active: false };
let presets = [];
let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let turbulenceDebounce = null;
let remixDebounce = null;
let blendDebounce = null;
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
let searchDebounce = null;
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
  height = window.innerHeight;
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

  if (dock) {
    document.documentElement.style.setProperty("--dock-height", `${dock.offsetHeight}px`);
  }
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
  localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, HISTORY_LIMIT)));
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
  buildMoodOptions(moodInput, "aurora");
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
      button.innerHTML = `
        <span>${mood.name}</span>
        <span class="mood-swatches" aria-hidden="true">
          ${mood.colors.map((color) => `<i style="background:${color}"></i>`).join("")}
        </span>
      `;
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
  moodPicker.querySelectorAll(".mood-option").forEach((button) => {
    button.setAttribute("aria-checked", button.dataset.mood === moodInput.value ? "true" : "false");
  });
}

function updateSliderLabels() {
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
  phaseValue.textContent = `${phaseInput.value}°`;
}

function syncShareUrl() {
  const next = `${window.location.pathname}?${params().toString()}`;
  window.history.replaceState({}, "", next);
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
  const radius = Math.min(viewWidth, viewHeight) * 0.42;
  return {
    x: viewWidth * 0.5 + vec.x * radius,
    y: viewHeight * 0.5 + vec.y * radius,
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
  const pointerPull = pointer.active && !sphereDrag ? 0.035 : 0.012;
  const px = pointer.x - node.x;
  const py = pointer.y - node.y;
  const dist = Math.hypot(px, py) + 0.001;
  const wobble = 0.006 * motionScale * (0.75 + turbulence * 0.5);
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

  return {
    x: (0.5 + (nx - 0.5) * tilt.scaleX) * viewWidth + tilt.x,
    y: (0.5 + (ny - 0.5) * tilt.scaleY) * viewHeight + tilt.y,
    z: 1,
    depth: 1,
    visible: true,
    screenDist: 0,
  };
}

function drawBackground(targetCtx, palette, time, viewWidth, viewHeight, fadeTrails = false) {
  if (fadeTrails) {
    targetCtx.fillStyle = rgba(palette.ink, 0.16);
    targetCtx.fillRect(0, 0, viewWidth, viewHeight);
    return;
  }

  const motion = reducedMotion ? 0 : time;
  const glow = targetCtx.createRadialGradient(
    viewWidth * (0.28 + Math.sin(motion * 0.13) * 0.05),
    viewHeight * 0.28,
    10,
    viewWidth * 0.48,
    viewHeight * 0.45,
    Math.max(viewWidth, viewHeight) * 0.82,
  );
  glow.addColorStop(0, rgba(palette.primary, 0.2));
  glow.addColorStop(0.42, rgba(palette.accent, 0.09));
  glow.addColorStop(1, applyCvdHex(palette.ink));
  targetCtx.fillStyle = glow;
  targetCtx.fillRect(0, 0, viewWidth, viewHeight);

  targetCtx.save();
  targetCtx.globalAlpha = 0.13;
  targetCtx.strokeStyle = rgba(palette.mist, 0.26);
  targetCtx.lineWidth = 1;
  const gap = Math.max(34, Math.min(viewWidth, viewHeight) / 18);
  for (let x = (motion * 4) % gap; x < viewWidth; x += gap) {
    targetCtx.beginPath();
    targetCtx.moveTo(x, 0);
    targetCtx.lineTo(x + viewHeight * 0.16, viewHeight);
    targetCtx.stroke();
  }
  targetCtx.restore();
}

function drawRings(targetCtx, fieldData, time, viewWidth, viewHeight) {
  const motion = reducedMotion ? 0 : time;
  const rings = fieldData.rings || [];
  if (sphereMode) {
    const radius = Math.min(viewWidth, viewHeight) * 0.42;
    rings.forEach((ring, index) => {
      const layerAlpha = 0.1 + (ring.layer || 0) * 0.025;
      targetCtx.save();
      targetCtx.translate(viewWidth * 0.5, viewHeight * 0.5);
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
    const x = ring.x * viewWidth;
    const y = ring.y * viewHeight;
    const radius = ring.radius * Math.min(viewWidth, viewHeight);
    const sweep = Math.PI * (1.1 + Math.sin(motion * 0.35 + ring.phase) * 0.38);
    const layerAlpha = 0.12 + (ring.layer || 0) * 0.03;

    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.rotate(ring.tilt + Math.sin(motion * 0.22 + index) * 0.08);
    targetCtx.scale(1, 0.42);
    targetCtx.beginPath();
    targetCtx.arc(0, 0, radius, ring.phase + motion * 0.16, ring.phase + motion * 0.16 + sweep);
    targetCtx.strokeStyle = rgba(index % 2 ? fieldData.palette.secondary : fieldData.palette.quiet, layerAlpha);
    targetCtx.lineWidth = ring.width;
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
    const alpha = (0.04 + link.weight * 0.19) * (0.35 + depth * 0.65);
    const gradient = targetCtx.createLinearGradient(a.x, a.y, b.x, b.y);
    gradient.addColorStop(0, rgba(fieldData.palette.primary, alpha));
    gradient.addColorStop(1, rgba(fieldData.palette.accent, alpha * 0.9));
    targetCtx.strokeStyle = gradient;
    targetCtx.lineWidth = 0.45 + link.weight * 1.2;
    targetCtx.beginPath();
    targetCtx.moveTo(a.x, a.y);
    targetCtx.lineTo(b.x, b.y);
    targetCtx.stroke();
  });
  targetCtx.restore();
}

function drawNodes(targetCtx, fieldData, positions, time, selected = null, selectedStarId = null) {
  const motion = reducedMotion ? 0 : time;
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
    const trailAlpha = (trailsEnabled ? 0.42 : isSelected || isStar ? 1 : 0.86) * (0.4 + depth * 0.6);
    const size = (sphereMode ? 0.7 + depth * 0.55 : 1) * (node.r * (reducedMotion ? 1 : pulse));

    targetCtx.beginPath();
    targetCtx.fillStyle = rgba(color, isSelected || isStar ? 0.28 : trailsEnabled ? 0.1 : 0.17);
    targetCtx.arc(pos.x, pos.y, size * 3.8, 0, Math.PI * 2);
    targetCtx.fill();

    targetCtx.beginPath();
    targetCtx.fillStyle = rgba(color, trailAlpha);
    targetCtx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
    targetCtx.fill();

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

function drawComets(targetCtx, fieldData, time, viewWidth, viewHeight) {
  if (reducedMotion) return;
  targetCtx.save();
  targetCtx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i += 1) {
    const angle = time * (0.11 + i * 0.006) + i * 0.76;
    const radius = Math.min(viewWidth, viewHeight) * (0.12 + (i % 5) * 0.07);
    const x = viewWidth * 0.5 + Math.cos(angle) * radius;
    const y = viewHeight * 0.5 + Math.sin(angle * 1.17) * radius * 0.72;
    targetCtx.strokeStyle = rgba(i % 2 ? fieldData.palette.secondary : fieldData.palette.primary, 0.22);
    targetCtx.lineWidth = 1.1;
    targetCtx.beginPath();
    targetCtx.moveTo(x, y);
    targetCtx.lineTo(x - Math.cos(angle) * 34, y - Math.sin(angle * 1.17) * 24);
    targetCtx.stroke();
  }
  targetCtx.restore();
}

function drawField(targetCtx, fieldData, time, viewWidth, viewHeight, options = {}) {
  if (!fieldData) return [];
  drawBackground(targetCtx, fieldData.palette, time, viewWidth, viewHeight, options.fadeTrails);
  drawRings(targetCtx, fieldData, time, viewWidth, viewHeight);
  drawSkyOverlay(targetCtx, viewWidth, viewHeight, fieldData.palette);
  const positions = (fieldData.nodes || []).map((node) => project(node, time, fieldData, viewWidth, viewHeight));
  drawLinks(targetCtx, fieldData, positions);
  drawComets(targetCtx, fieldData, time, viewWidth, viewHeight);
  drawNodes(targetCtx, fieldData, positions, time, options.selected, options.selectedStarId);
  return positions;
}

function updateAudioLevel() {
  if (!audioAnalyser || !audioData) return;
  audioAnalyser.getByteFrequencyData(audioData);
  const average = audioData.reduce((sum, value) => sum + value, 0) / audioData.length;
  audioLevel = average / 255;
}

function render(now) {
  if (!lastFrame) lastFrame = now;
  const delta = (now - lastFrame) / 1000;
  lastFrame = now;
  if (audioReactEnabled) updateAudioLevel();
  if (scoreEnabled) updateScoreModulation();
  if (running && !reducedMotion && !phaseScrubbing) {
    animationTime += delta * animationSpeed;
    syncPhaseFromTime();
  }

  if (field) {
    const positions = drawField(ctx, field, animationTime, width, height, {
      fadeTrails: trailsEnabled,
      selected: selectedNode,
      selectedStarId,
    });
    canvas.__positions = positions;
  }

  if (compareMode && compareField) {
    drawField(compareCtx, compareField, animationTime, compareWidth, compareHeight, {
      fadeTrails: trailsEnabled,
    });
  }

  if (running || phaseScrubbing || trailsEnabled || audioReactEnabled || scoreEnabled || recording || sphereMode) {
    requestAnimationFrame(render);
  }
}

function updateReadout(payload) {
  const metrics = payload.metrics || {};
  const palette = payload.palette || {};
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
  if (payload.seed) loadIdenticon(payload.seed, payload.mood || "aurora");
  statusText.textContent = running
    ? audioReactEnabled
      ? "Audio live"
      : scoreEnabled
        ? "Score live"
        : "Live field"
    : phaseScrubbing
      ? "Scrubbing"
      : "Paused";
  if (palette.secondary) {
    statusDot.style.background = applyCvdHex(palette.secondary);
    statusDot.style.boxShadow = `0 0 22px ${applyCvdHex(palette.secondary)}`;
  }
  if (palette.accent) document.documentElement.style.setProperty("--hot", applyCvdHex(palette.accent));
  if (palette.primary) document.documentElement.style.setProperty("--leaf", applyCvdHex(palette.primary));
  if (palette.secondary) document.documentElement.style.setProperty("--gold", applyCvdHex(palette.secondary));
  if (palette.quiet) document.documentElement.style.setProperty("--blue", applyCvdHex(palette.quiet));
}

function renderStarCatalog(stars = []) {
  starCount.textContent = String(stars.length);
  starList.replaceChildren(
    ...stars.map((star) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `star-item${selectedStarId === star.id ? " active" : ""}`;
      button.innerHTML = `
        <span class="star-rank">${star.rank}</span>
        <span class="star-meta">
          <strong>${star.name}</strong>
          <span>mass ${star.mass}</span>
        </span>
      `;
      button.addEventListener("click", () => {
        selectedStarId = star.id;
        selectedNode = field?.nodes.find((node) => node.id === star.id) || null;
        renderStarCatalog(stars);
        updateInspector(selectedNode, star.name);
        requestAnimationFrame(render);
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
  const rows = [
    ["Star", starName || "—"],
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
      wrap.innerHTML = `<dt>${label}</dt><dd>${value}</dd>`;
      return wrap;
    }),
  );
}

async function loadField({ pushHistory = true } = {}) {
  statusText.textContent = "Generating";
  const response = await fetch(`/api/field?${params().toString()}`);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Field generation failed");
  }
  field = await response.json();
  selectedNode = null;
  selectedStarId = null;
  updateInspector(null);
  renderStarCatalog(field.stars || []);
  updateReadout(field);
  syncShareUrl();
  if (pushHistory) pushSeedHistory(field.seed);
  resize();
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
  statusText.textContent = "Generating compare";
  const response = await fetch(`/api/field?${compareParams().toString()}`);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Compare field generation failed");
  }
  compareField = await response.json();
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
    audioReactButton.classList.add("active");
    statusText.textContent = "Audio live";
    showToast("Mic listening — turbulence reacts");
  } catch (error) {
    showToast(error.message || "Microphone unavailable");
  }
}

function setCompareMode(enabled) {
  compareMode = enabled;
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
  seedInput.value = preset.seed;
  moodInput.value = preset.mood;
  densityInput.value = String(preset.density);
  turbulenceInput.value = String(Math.round(preset.turbulence * 100));
  gravityInput.value = String(Math.round(preset.gravity * 100));
  layersInput.value = String(preset.layers);
  symmetryInput.value = String(preset.symmetry);
  syncMoodPicker();
  updateSliderLabels();
  loadField().catch(handleError);
}

function drawMiniThumb(canvasEl, item) {
  const context = canvasEl.getContext("2d");
  const size = canvasEl.width;
  const palette = item.palette;
  const gradient = context.createRadialGradient(size * 0.35, size * 0.35, 2, size * 0.5, size * 0.5, size * 0.72);
  gradient.addColorStop(0, palette.primary);
  gradient.addColorStop(1, palette.ink);
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const seed = item.seed.length;
  for (let i = 0; i < 10; i += 1) {
    const angle = ((seed + i * 17) % 360) * (Math.PI / 180);
    const radius = size * (0.12 + (i % 4) * 0.05);
    const x = size * 0.5 + Math.cos(angle) * radius;
    const y = size * 0.5 + Math.sin(angle * 1.1) * radius;
    context.beginPath();
    context.fillStyle = [palette.primary, palette.secondary, palette.accent, palette.quiet][i % 4];
    context.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    context.fill();
  }
}

async function loadGallery() {
  const response = await fetch("/api/gallery");
  if (!response.ok) return;
  const payload = await response.json();
  const items = payload.items || [];
  galleryList.replaceChildren(
    ...(items.length
      ? items.map((item) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "gallery-item";
          const thumb = document.createElement("canvas");
          thumb.className = "gallery-thumb";
          thumb.width = 64;
          thumb.height = 64;
          drawMiniThumb(thumb, item);
          const meta = document.createElement("div");
          meta.className = "gallery-meta";
          const code = item.share_code ? ` · ${item.share_code}` : "";
          meta.innerHTML = `<strong>${item.title}</strong><span>${item.seed}${code}</span>`;
          button.append(thumb, meta);
          button.addEventListener("click", () => {
            seedInput.value = item.seed;
            moodInput.value = item.mood;
            if (item.metrics) {
              densityInput.value = String(item.metrics.glyphs <= 220 ? Math.min(item.metrics.glyphs, 220) : 132);
              turbulenceInput.value = String(Math.round((item.metrics.turbulence || 0.72) * 100));
              gravityInput.value = String(Math.round((item.metrics.gravity || 0.54) * 100));
              layersInput.value = String(item.metrics.layers ?? 2);
              symmetryInput.value = String(item.metrics.symmetry ?? 0);
            }
            syncMoodPicker();
            updateSliderLabels();
            loadField().catch(handleError);
          });
          return button;
        })
      : [Object.assign(document.createElement("p"), { className: "gallery-meta", textContent: "No saves yet." })]),
  );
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
  showToast("Saved to gallery");
  await loadGallery();
}

function exportPng() {
  const link = document.createElement("a");
  link.download = `${field?.slug || "aether-atlas"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast("PNG exported");
}

function exportPoster(scale = 2) {
  if (!field) return;
  const poster = document.createElement("canvas");
  const posterWidth = Math.floor(width * scale);
  const posterHeight = Math.floor(height * scale);
  poster.width = posterWidth;
  poster.height = posterHeight;
  const posterCtx = poster.getContext("2d");
  drawField(posterCtx, field, animationTime, posterWidth, posterHeight, {
    selected: selectedNode,
    selectedStarId,
  });

  const link = document.createElement("a");
  link.download = `${field.slug}-poster-${scale}x.png`;
  link.href = poster.toDataURL("image/png");
  link.click();
  showToast(`Poster exported at ${scale}×`);
}

function exportSvg() {
  if (!field) return;
  const positions = canvas.__positions || field.nodes.map((node) => ({
    x: node.x * width,
    y: node.y * height,
  }));
  const palette = field.palette;
  const svgParts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    `<rect width="100%" height="100%" fill="${palette.ink}"/>`,
  ];

  field.links.forEach((link) => {
    const a = positions[link.source];
    const b = positions[link.target];
    svgParts.push(
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${palette.primary}" stroke-opacity="${0.08 + link.weight * 0.25}" stroke-width="${0.5 + link.weight}" />`,
    );
  });

  field.nodes.forEach((node, index) => {
    const pos = positions[index];
    const color = [palette.primary, palette.secondary, palette.accent, palette.quiet][node.family % 4];
    svgParts.push(`<circle cx="${pos.x}" cy="${pos.y}" r="${node.r * 2.4}" fill="${color}" fill-opacity="0.85"/>`);
  });

  svgParts.push("</svg>");
  const blob = new Blob([svgParts.join("")], { type: "image/svg+xml" });
  const link = document.createElement("a");
  link.download = `${field.slug}.svg`;
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("SVG exported");
}

async function copyShareUrl() {
  const url = `${window.location.origin}${window.location.pathname}?${params().toString()}`;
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
    identiconEl.innerHTML = payload.svg || "";
  } catch {
    identiconEl.innerHTML = "";
  }
}

function renderClusterLegend(clusters = []) {
  if (!clusterLegend) return;
  clusterLegend.replaceChildren(
    ...clusters.slice(0, 10).map((cluster) => {
      const row = document.createElement("div");
      row.className = "cluster-chip";
      row.innerHTML = `<i style="background:${applyCvdHex(cluster.color)};color:${applyCvdHex(cluster.color)}"></i><span>${cluster.name}</span><em>${cluster.node_ids.length}</em>`;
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
  } catch {
    skyCatalog = [];
  }
}

function toggleSphereMode(force) {
  sphereMode = typeof force === "boolean" ? force : !sphereMode;
  sphereModeButton?.classList.toggle("active", sphereMode);
  showToast(sphereMode ? "Celestial sphere on — drag to rotate" : "Celestial sphere off");
  requestAnimationFrame(render);
}

function toggleSkyOverlay(force) {
  skyOverlayEnabled = typeof force === "boolean" ? force : !skyOverlayEnabled;
  skyOverlayButton?.classList.toggle("active", skyOverlayEnabled);
  showToast(skyOverlayEnabled ? "Sky overlay on" : "Sky overlay off");
  requestAnimationFrame(render);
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
  if (scoreEnabled) {
    stopScore();
    showToast("Score off");
    statusText.textContent = running ? (audioReactEnabled ? "Audio live" : "Live field") : "Paused";
    return;
  }
  const map = await fetchAudioMap();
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
  requestAnimationFrame(render);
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
  requestAnimationFrame(render);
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
  const text = await file.text();
  const payload = JSON.parse(text);
  const response = await fetch("/api/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!result.valid) throw new Error(result.message || "Invalid field JSON");
  const next = payload.field && payload.nodes == null ? payload.field : payload;
  field = next;
  if (next.seed) seedInput.value = next.seed;
  if (next.mood) moodInput.value = next.mood;
  if (next.physics && physicsInput) physicsInput.value = next.physics;
  syncMoodPicker();
  selectedNode = null;
  selectedStarId = null;
  updateInspector(null);
  renderStarCatalog(field.stars || []);
  updateReadout(field);
  showToast("Field JSON imported");
  requestAnimationFrame(render);
}

const COMMANDS = [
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
}

function openCommandPalette() {
  commandOpen = true;
  commandPalette.hidden = false;
  commandFilter.value = "";
  commandIndex = 0;
  renderCommandList();
  commandFilter.focus();
}

function closeCommandPalette() {
  commandOpen = false;
  commandPalette.hidden = true;
}

function runCommand(command) {
  closeCommandPalette();
  command.run();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

async function runSearch(query) {
  const trimmed = query.trim();
  if (!trimmed) {
    searchResultsEl.hidden = true;
    searchResultsEl.replaceChildren();
    return;
  }
  const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
  if (!response.ok) return;
  const payload = await response.json();
  const results = payload.results || [];
  searchResultsEl.hidden = false;
  searchResultsEl.replaceChildren(
    ...results.slice(0, 8).map((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "search-item";
      const label = item.source === "preset" ? item.name : item.title;
      const detail = item.source === "preset" ? item.seed : `${item.seed} · ${item.checksum}`;
      button.innerHTML = `<strong>${label}</strong><span>${item.source} · ${detail}</span>`;
      button.addEventListener("click", () => {
        seedInput.value = item.seed;
        moodInput.value = item.mood || moodInput.value;
        if (item.metrics) {
          densityInput.value = String(Math.min(item.metrics.glyphs || 132, 220));
          turbulenceInput.value = String(Math.round((item.metrics.turbulence || 0.72) * 100));
          gravityInput.value = String(Math.round((item.metrics.gravity || 0.54) * 100));
          layersInput.value = String(item.metrics.layers ?? 2);
          symmetryInput.value = String(item.metrics.symmetry ?? 0);
        }
        syncMoodPicker();
        updateSliderLabels();
        constellationSearchInput.value = "";
        searchResultsEl.hidden = true;
        loadField().catch(handleError);
      });
      return button;
    }),
  );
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
        <span class="seed">${node.seed}</span>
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
  const response = await fetch("/api/mood-suggest");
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

async function suggestMoodOnLoad() {
  if (new URLSearchParams(window.location.search).has("mood")) return;
  const payload = await fetchMoodSuggestion();
  if (!payload) return;
  moodInput.value = payload.mood;
  syncMoodPicker();
  updateSliderLabels();
}

function toggleGyroTilt() {
  if (gyroEnabled) {
    gyroEnabled = false;
    gyroTilt = { beta: 0, gamma: 0 };
    gyroTiltButton.classList.remove("active");
    window.removeEventListener("deviceorientation", handleDeviceOrientation);
    showToast("Gyroscope tilt off");
    requestAnimationFrame(render);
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
  requestAnimationFrame(render);
}

function handleDeviceOrientation(event) {
  gyroTilt = { beta: event.beta || 0, gamma: event.gamma || 0 };
}

function togglePlayback() {
  running = !running;
  playPauseButton.textContent = running ? "⏸" : "▶";
  if (running) phaseScrubbing = false;
  statusText.textContent = running ? (audioReactEnabled ? "Audio live" : "Live field") : "Paused";
  lastFrame = 0;
  requestAnimationFrame(render);
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
    document.body.classList.add("fullscreen-ui");
  } else {
    document.exitFullscreen?.();
    document.body.classList.remove("fullscreen-ui");
  }
}

function findNodeAt(clientX, clientY) {
  if (!field || !canvas.__positions) return null;
  let closest = null;
  let closestDist = Infinity;
  field.nodes.forEach((node, index) => {
    const pos = canvas.__positions[index];
    const dx = pos.x - clientX;
    const dy = pos.y - clientY;
    const dist = Math.hypot(dx, dy);
    if (dist < node.r * 4.5 && dist < closestDist) {
      closest = node;
      closestDist = dist;
    }
  });
  return closest;
}

function handleError(error) {
  statusText.textContent = error.message;
  showToast(error.message);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadField().catch(handleError);
});

[moodInput, moodBInput, densityInput, gravityInput, layersInput, symmetryInput, physicsInput].forEach((control) => {
  control.addEventListener("input", () => {
    updateSliderLabels();
    if (!control) return;
    if (control === moodInput) syncMoodPicker();
    if (control === moodBInput) {
      window.clearTimeout(blendDebounce);
      blendDebounce = window.setTimeout(() => loadField().catch(handleError), 220);
      return;
    }
    loadField().catch(handleError);
  });
});

blendInput.addEventListener("input", () => {
  updateSliderLabels();
  window.clearTimeout(blendDebounce);
  blendDebounce = window.setTimeout(() => loadField().catch(handleError), 220);
});

mixInput.addEventListener("input", () => {
  updateSliderLabels();
  window.clearTimeout(remixDebounce);
  remixDebounce = window.setTimeout(() => loadField().catch(handleError), 280);
});

remixWithInput.addEventListener("input", () => {
  window.clearTimeout(remixDebounce);
  remixDebounce = window.setTimeout(() => loadField().catch(handleError), 420);
});

turbulenceInput.addEventListener("input", () => {
  updateSliderLabels();
  if (field) {
    field.metrics.turbulence = Number(turbulenceInput.value) / 100;
    statusText.textContent = "Turbulence live";
  }
  window.clearTimeout(turbulenceDebounce);
  turbulenceDebounce = window.setTimeout(() => loadField().catch(handleError), 280);
});

speedInput.addEventListener("input", updateSliderLabels);

phaseInput.addEventListener("pointerdown", () => {
  phaseScrubbing = true;
  running = false;
  playPauseButton.textContent = "▶";
});

phaseInput.addEventListener("input", () => {
  phaseScrubbing = true;
  running = false;
  playPauseButton.textContent = "▶";
  animationTime = timeFromPhase(phaseInput.value);
  updateSliderLabels();
  statusText.textContent = "Scrubbing";
  requestAnimationFrame(render);
});

phaseInput.addEventListener("pointerup", () => {
  phaseScrubbing = true;
});

phaseResetButton.addEventListener("click", () => {
  phaseInput.value = "0";
  animationTime = 0;
  updateSliderLabels();
  requestAnimationFrame(render);
});

shuffleButton.addEventListener("click", () => {
  const base = seeds[Math.floor(Math.random() * seeds.length)];
  seedInput.value = `${base} ${Math.floor(100 + Math.random() * 900)}`;
  loadField().catch(handleError);
});

regenerateButton.addEventListener("click", () => loadField().catch(handleError));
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
    renderClusterLegend(field.clusters || []);
    updateReadout(field);
    requestAnimationFrame(render);
  }
});
trailsButton.addEventListener("click", () => {
  trailsEnabled = !trailsEnabled;
  trailsButton.classList.toggle("active", trailsEnabled);
  showToast(trailsEnabled ? "Particle trails on" : "Particle trails off");
  requestAnimationFrame(render);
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
    loadCompareField().catch(handleError);
  });
});
savePngButton.addEventListener("click", exportPng);
savePoster2xButton.addEventListener("click", () => exportPoster(2));
savePoster4xButton.addEventListener("click", () => exportPoster(4));
saveSvgButton.addEventListener("click", exportSvg);
saveGalleryButton.addEventListener("click", () => saveToGallery().catch(handleError));
shareUrlButton.addEventListener("click", () => copyShareUrl().catch(handleError));
shareCodeButton.addEventListener("click", () => copyShareCode().catch(handleError));
evolveSeedButton.addEventListener("click", () => evolveSeed().catch(handleError));
gyroTiltButton.addEventListener("click", toggleGyroTilt);
moodSuggestButton.addEventListener("click", () => applyMoodSuggestion().catch(handleError));
constellationSearchInput.addEventListener("input", () => {
  window.clearTimeout(searchDebounce);
  searchDebounce = window.setTimeout(() => runSearch(constellationSearchInput.value).catch(handleError), 240);
});
fullscreenButton.addEventListener("click", toggleFullscreen);
galleryRefreshButton.addEventListener("click", () => loadGallery().catch(handleError));
inspectorClose.addEventListener("click", () => {
  selectedNode = null;
  selectedStarId = null;
  renderStarCatalog(field?.stars || []);
  updateInspector(null);
  requestAnimationFrame(render);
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
    requestAnimationFrame(render);
  }
  pointer = {
    x: event.clientX / Math.max(width, 1),
    y: event.clientY / Math.max(height, 1),
    active: !sphereDrag,
  };
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});

canvas.addEventListener("pointerup", () => {
  const dragged = sphereDrag?.moved;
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
  selectedNode = node;
  const star = field?.stars?.find((item) => item.id === node?.id);
  selectedStarId = star?.id ?? null;
  renderStarCatalog(field?.stars || []);
  updateInspector(node, star?.name);
  requestAnimationFrame(render);
});

window.addEventListener("resize", resize);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) document.body.classList.remove("fullscreen-ui");
});

window.addEventListener("keydown", (event) => {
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
    if (event.key === "Enter") {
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

  if (event.target.matches("input, textarea, select")) return;
  const key = event.key.toLowerCase();
  if (key === " ") {
    event.preventDefault();
    togglePlayback();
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
  if (reducedMotion) animationTime = 0;
});

buildMoodPicker();
updateSliderLabels();
applyParamsFromUrl();
renderSeedHistory();
registerServiceWorker();
loadSkyCatalog().catch(() => {});
loadPresets().catch(() => {});
loadGallery().catch(() => {});
suggestMoodOnLoad()
  .then(() => loadField({ pushHistory: false }))
  .catch(handleError);
resize();
requestAnimationFrame(render);