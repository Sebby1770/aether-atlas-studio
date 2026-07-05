const canvas = document.querySelector("#atlas");
const ctx = canvas.getContext("2d");
const form = document.querySelector("#field-form");
const seedInput = document.querySelector("#seed");
const moodInput = document.querySelector("#mood");
const moodPicker = document.querySelector("#mood-picker");
const densityInput = document.querySelector("#density");
const turbulenceInput = document.querySelector("#turbulence");
const gravityInput = document.querySelector("#gravity");
const layersInput = document.querySelector("#layers");
const symmetryInput = document.querySelector("#symmetry");
const speedInput = document.querySelector("#speed");
const shuffleButton = document.querySelector("#shuffle");
const regenerateButton = document.querySelector("#regenerate");
const playPauseButton = document.querySelector("#play-pause");
const savePngButton = document.querySelector("#save-png");
const saveSvgButton = document.querySelector("#save-svg");
const saveGalleryButton = document.querySelector("#save-gallery");
const shareUrlButton = document.querySelector("#share-url");
const fullscreenButton = document.querySelector("#fullscreen");
const presetSelect = document.querySelector("#preset-select");
const galleryList = document.querySelector("#gallery-list");
const galleryRefreshButton = document.querySelector("#gallery-refresh");
const seedHistoryEl = document.querySelector("#seed-history");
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
const checksum = document.querySelector("#checksum");
const toast = document.querySelector("#toast");
const densityValue = document.querySelector("#density-value");
const turbulenceValue = document.querySelector("#turbulence-value");
const gravityValue = document.querySelector("#gravity-value");
const layersValue = document.querySelector("#layers-value");
const speedValue = document.querySelector("#speed-value");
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
];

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

let width = 0;
let height = 0;
let dpr = 1;
let field = null;
let running = true;
let animationSpeed = 1;
let animationTime = 0;
let lastFrame = 0;
let selectedNode = null;
let pointer = { x: 0.5, y: 0.5, active: false };
let presets = [];
let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let turbulenceDebounce = null;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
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

function buildMoodPicker() {
  moodInput.replaceChildren(
    ...MOODS.map((mood) => {
      const option = document.createElement("option");
      option.value = mood.id;
      option.textContent = mood.name;
      if (mood.id === "aurora") option.selected = true;
      return option;
    }),
  );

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
  animationSpeed = Number(speedInput.value) / 100;
}

function paramsObject() {
  return {
    seed: seedInput.value,
    mood: moodInput.value,
    density: Number(densityInput.value),
    turbulence: Number(turbulenceInput.value) / 100,
    gravity: Number(gravityInput.value) / 100,
    layers: Number(layersInput.value),
    symmetry: Number(symmetryInput.value),
  };
}

function params() {
  const values = paramsObject();
  return new URLSearchParams({
    seed: values.seed,
    mood: values.mood,
    density: String(values.density),
    turbulence: String(values.turbulence),
    gravity: String(values.gravity),
    layers: String(values.layers),
    symmetry: String(values.symmetry),
  });
}

function applyParamsFromUrl() {
  const query = new URLSearchParams(window.location.search);
  if (!query.size) return;
  if (query.has("seed")) seedInput.value = query.get("seed");
  if (query.has("mood")) moodInput.value = query.get("mood");
  if (query.has("density")) densityInput.value = query.get("density");
  if (query.has("turbulence")) turbulenceInput.value = String(Math.round(Number(query.get("turbulence")) * 100));
  if (query.has("gravity")) gravityInput.value = String(Math.round(Number(query.get("gravity")) * 100));
  if (query.has("layers")) layersInput.value = query.get("layers");
  if (query.has("symmetry")) symmetryInput.value = query.get("symmetry");
  syncMoodPicker();
  updateSliderLabels();
}

function syncShareUrl() {
  const next = `${window.location.pathname}?${params().toString()}`;
  window.history.replaceState({}, "", next);
}

function project(node, time) {
  const motionScale = reducedMotion ? 0.15 : 1;
  const centerPull = field.metrics.gravity * 0.018;
  const noise = Math.sin(time * node.drift + node.phase);
  const eddy = Math.cos(time * (node.drift * 0.7) + node.phase * 1.7);
  const pointerPull = pointer.active ? 0.035 : 0.012;
  const px = pointer.x - node.x;
  const py = pointer.y - node.y;
  const dist = Math.hypot(px, py) + 0.001;

  return {
    x:
      (node.x +
        noise * 0.006 * motionScale +
        (0.5 - node.x) * centerPull +
        (px / dist) * pointerPull * node.mass) *
      width,
    y:
      (node.y +
        eddy * 0.006 * motionScale +
        (0.5 - node.y) * centerPull +
        (py / dist) * pointerPull * node.mass) *
      height,
    screenDist: 0,
  };
}

function drawBackground(palette, time) {
  const motion = reducedMotion ? 0 : time;
  const glow = ctx.createRadialGradient(
    width * (0.28 + Math.sin(motion * 0.13) * 0.05),
    height * 0.28,
    10,
    width * 0.48,
    height * 0.45,
    Math.max(width, height) * 0.82,
  );
  glow.addColorStop(0, rgba(palette.primary, 0.2));
  glow.addColorStop(0.42, rgba(palette.accent, 0.09));
  glow.addColorStop(1, palette.ink);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.strokeStyle = rgba(palette.mist, 0.26);
  ctx.lineWidth = 1;
  const gap = Math.max(34, Math.min(width, height) / 18);
  for (let x = (motion * 4) % gap; x < width; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.16, height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRings(time) {
  const motion = reducedMotion ? 0 : time;
  field.rings.forEach((ring, index) => {
    const x = ring.x * width;
    const y = ring.y * height;
    const radius = ring.radius * Math.min(width, height);
    const sweep = Math.PI * (1.1 + Math.sin(motion * 0.35 + ring.phase) * 0.38);
    const layerAlpha = 0.12 + (ring.layer || 0) * 0.03;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ring.tilt + Math.sin(motion * 0.22 + index) * 0.08);
    ctx.scale(1, 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, radius, ring.phase + motion * 0.16, ring.phase + motion * 0.16 + sweep);
    ctx.strokeStyle = rgba(index % 2 ? field.palette.secondary : field.palette.quiet, layerAlpha);
    ctx.lineWidth = ring.width;
    ctx.stroke();
    ctx.restore();
  });
}

function drawLinks(positions) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  field.links.forEach((link) => {
    const a = positions[link.source];
    const b = positions[link.target];
    const alpha = 0.04 + link.weight * 0.19;
    const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    gradient.addColorStop(0, rgba(field.palette.primary, alpha));
    gradient.addColorStop(1, rgba(field.palette.accent, alpha * 0.9));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 0.45 + link.weight * 1.2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });
  ctx.restore();
}

function drawNodes(positions, time) {
  const motion = reducedMotion ? 0 : time;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  field.nodes.forEach((node, index) => {
    const pos = positions[index];
    const pulse = reducedMotion ? 1 : 0.76 + Math.sin(motion * 1.6 + node.phase) * 0.24;
    const color = [field.palette.primary, field.palette.secondary, field.palette.accent, field.palette.quiet][
      node.family % 4
    ];
    const selected = selectedNode && selectedNode.id === node.id;

    ctx.beginPath();
    ctx.fillStyle = rgba(color, selected ? 0.28 : 0.17);
    ctx.arc(pos.x, pos.y, node.r * 3.8 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = rgba(color, selected ? 1 : 0.86);
    ctx.arc(pos.x, pos.y, node.r * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (selected) {
      ctx.strokeStyle = rgba(field.palette.mist, 0.9);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, node.r * 5.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawComets(time) {
  if (reducedMotion) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i += 1) {
    const angle = time * (0.11 + i * 0.006) + i * 0.76;
    const radius = Math.min(width, height) * (0.12 + (i % 5) * 0.07);
    const x = width * 0.5 + Math.cos(angle) * radius;
    const y = height * 0.5 + Math.sin(angle * 1.17) * radius * 0.72;
    ctx.strokeStyle = rgba(i % 2 ? field.palette.secondary : field.palette.primary, 0.22);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(angle) * 34, y - Math.sin(angle * 1.17) * 24);
    ctx.stroke();
  }
  ctx.restore();
}

function render(now) {
  if (!lastFrame) lastFrame = now;
  const delta = (now - lastFrame) / 1000;
  lastFrame = now;
  if (running && !reducedMotion) {
    animationTime += delta * animationSpeed;
  }

  if (field) {
    drawBackground(field.palette, animationTime);
    drawRings(animationTime);
    const positions = field.nodes.map((node) => project(node, animationTime));
    drawLinks(positions);
    drawComets(animationTime);
    drawNodes(positions, animationTime);
    canvas.__positions = positions;
  }

  if (running) requestAnimationFrame(render);
}

function updateReadout(payload) {
  title.textContent = payload.title;
  glyphCount.textContent = payload.metrics.glyphs;
  arcCount.textContent = payload.metrics.arcs;
  stability.textContent = `${payload.metrics.stability}%`;
  ringCount.textContent = payload.metrics.rings ?? payload.rings.length;
  checksum.textContent = `signature ${payload.checksum}`;
  notes.replaceChildren(
    ...payload.notes.map((note) => {
      const item = document.createElement("p");
      item.textContent = note;
      return item;
    }),
  );
  statusText.textContent = running ? "Live field" : "Paused";
  statusDot.style.background = payload.palette.secondary;
  statusDot.style.boxShadow = `0 0 22px ${payload.palette.secondary}`;
  document.documentElement.style.setProperty("--hot", payload.palette.accent);
  document.documentElement.style.setProperty("--leaf", payload.palette.primary);
  document.documentElement.style.setProperty("--gold", payload.palette.secondary);
  document.documentElement.style.setProperty("--blue", payload.palette.quiet);
}

function updateInspector(node) {
  if (!node) {
    inspector.hidden = true;
    inspectorBody.replaceChildren();
    return;
  }
  inspector.hidden = false;
  const rows = [
    ["ID", String(node.id)],
    ["Family", String(node.family)],
    ["Radius", String(node.r)],
    ["Mass", String(node.mass)],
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
  updateInspector(null);
  updateReadout(field);
  syncShareUrl();
  if (pushHistory) pushSeedHistory(field.seed);
  resize();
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
          meta.innerHTML = `<strong>${item.title}</strong><span>${item.seed}</span>`;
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

function togglePlayback() {
  running = !running;
  playPauseButton.textContent = running ? "⏸" : "▶";
  statusText.textContent = running ? "Live field" : "Paused";
  if (running) {
    lastFrame = 0;
    requestAnimationFrame(render);
  }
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

[moodInput, densityInput, gravityInput, layersInput, symmetryInput].forEach((control) => {
  control.addEventListener("input", () => {
    updateSliderLabels();
    if (control === moodInput) syncMoodPicker();
    loadField().catch(handleError);
  });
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

shuffleButton.addEventListener("click", () => {
  const base = seeds[Math.floor(Math.random() * seeds.length)];
  seedInput.value = `${base} ${Math.floor(100 + Math.random() * 900)}`;
  loadField().catch(handleError);
});

regenerateButton.addEventListener("click", () => loadField().catch(handleError));
playPauseButton.addEventListener("click", togglePlayback);
savePngButton.addEventListener("click", exportPng);
saveSvgButton.addEventListener("click", exportSvg);
saveGalleryButton.addEventListener("click", () => saveToGallery().catch(handleError));
shareUrlButton.addEventListener("click", () => copyShareUrl().catch(handleError));
fullscreenButton.addEventListener("click", toggleFullscreen);
galleryRefreshButton.addEventListener("click", () => loadGallery().catch(handleError));
inspectorClose.addEventListener("click", () => {
  selectedNode = null;
  updateInspector(null);
});

presetSelect.addEventListener("change", () => {
  if (!presetSelect.value) return;
  applyPreset(presetSelect.value);
  presetSelect.value = "";
});

canvas.addEventListener("pointermove", (event) => {
  pointer = {
    x: event.clientX / width,
    y: event.clientY / height,
    active: true,
  };
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});

canvas.addEventListener("click", (event) => {
  const node = findNodeAt(event.clientX, event.clientY);
  selectedNode = node;
  updateInspector(node);
});

window.addEventListener("resize", resize);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) document.body.classList.remove("fullscreen-ui");
});

window.addEventListener("keydown", (event) => {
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
loadPresets().catch(() => {});
loadGallery().catch(() => {});
loadField({ pushHistory: false }).catch(handleError);
resize();
requestAnimationFrame(render);