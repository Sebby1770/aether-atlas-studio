const canvas = document.querySelector("#atlas");
const ctx = canvas.getContext("2d");
const form = document.querySelector("#field-form");
const seedInput = document.querySelector("#seed");
const moodInput = document.querySelector("#mood");
const densityInput = document.querySelector("#density");
const turbulenceInput = document.querySelector("#turbulence");
const gravityInput = document.querySelector("#gravity");
const shuffleButton = document.querySelector("#shuffle");
const saveButton = document.querySelector("#save");
const title = document.querySelector("#field-title");
const statusText = document.querySelector("#status");
const statusDot = document.querySelector("#status-dot");
const glyphCount = document.querySelector("#glyph-count");
const arcCount = document.querySelector("#arc-count");
const stability = document.querySelector("#stability");
const notes = document.querySelector("#notes");
const checksum = document.querySelector("#checksum");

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

let width = 0;
let height = 0;
let dpr = 1;
let field = null;
let running = true;
let pointer = { x: 0.5, y: 0.5, active: false };

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

function mix(a, b, t) {
  return a + (b - a) * t;
}

function project(node, time) {
  const centerPull = field.metrics.gravity * 0.018;
  const noise = Math.sin(time * node.drift + node.phase);
  const eddy = Math.cos(time * (node.drift * 0.7) + node.phase * 1.7);
  const pointerPull = pointer.active ? 0.035 : 0.012;
  const px = pointer.x - node.x;
  const py = pointer.y - node.y;
  const dist = Math.hypot(px, py) + 0.001;

  return {
    x:
      (node.x + noise * 0.006 + (0.5 - node.x) * centerPull + (px / dist) * pointerPull * node.mass) *
      width,
    y:
      (node.y + eddy * 0.006 + (0.5 - node.y) * centerPull + (py / dist) * pointerPull * node.mass) *
      height,
  };
}

function drawBackground(palette, time) {
  const glow = ctx.createRadialGradient(
    width * (0.28 + Math.sin(time * 0.13) * 0.05),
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
  for (let x = (time * 4) % gap; x < width; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.16, height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRings(time) {
  field.rings.forEach((ring, index) => {
    const x = ring.x * width;
    const y = ring.y * height;
    const radius = ring.radius * Math.min(width, height);
    const sweep = Math.PI * (1.1 + Math.sin(time * 0.35 + ring.phase) * 0.38);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ring.tilt + Math.sin(time * 0.22 + index) * 0.08);
    ctx.scale(1, 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, radius, ring.phase + time * 0.16, ring.phase + time * 0.16 + sweep);
    ctx.strokeStyle = rgba(index % 2 ? field.palette.secondary : field.palette.quiet, 0.19);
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
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  field.nodes.forEach((node, index) => {
    const pos = positions[index];
    const pulse = 0.76 + Math.sin(time * 1.6 + node.phase) * 0.24;
    const color = [field.palette.primary, field.palette.secondary, field.palette.accent, field.palette.quiet][
      node.family % 4
    ];

    ctx.beginPath();
    ctx.fillStyle = rgba(color, 0.17);
    ctx.arc(pos.x, pos.y, node.r * 3.8 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = rgba(color, 0.86);
    ctx.arc(pos.x, pos.y, node.r * pulse, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawComets(time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i += 1) {
    const angle = time * (0.11 + i * 0.006) + i * 0.76;
    const radius = Math.min(width, height) * (0.12 + (i % 5) * 0.07);
    const x = width * 0.5 + Math.cos(angle) * radius;
    const y = height * 0.5 + Math.sin(angle * 1.17) * radius * 0.72;
    ctx.strokeStyle = rgba(i % 2 ? field.palette.gold || field.palette.secondary : field.palette.primary, 0.22);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(angle) * 34, y - Math.sin(angle * 1.17) * 24);
    ctx.stroke();
  }
  ctx.restore();
}

function render(now) {
  const time = now / 1000;
  if (field) {
    drawBackground(field.palette, time);
    drawRings(time);
    const positions = field.nodes.map((node) => project(node, time));
    drawLinks(positions);
    drawComets(time);
    drawNodes(positions, time);
  }
  if (running) requestAnimationFrame(render);
}

function params() {
  return new URLSearchParams({
    seed: seedInput.value,
    mood: moodInput.value,
    density: densityInput.value,
    turbulence: String(Number(turbulenceInput.value) / 100),
    gravity: String(Number(gravityInput.value) / 100),
  });
}

function updateReadout(payload) {
  title.textContent = payload.title;
  glyphCount.textContent = payload.metrics.glyphs;
  arcCount.textContent = payload.metrics.arcs;
  stability.textContent = `${payload.metrics.stability}%`;
  checksum.textContent = `signature ${payload.checksum}`;
  notes.replaceChildren(
    ...payload.notes.map((note) => {
      const item = document.createElement("p");
      item.textContent = note;
      return item;
    }),
  );
  statusText.textContent = "Live field";
  statusDot.style.background = payload.palette.secondary;
  statusDot.style.boxShadow = `0 0 22px ${payload.palette.secondary}`;
  document.documentElement.style.setProperty("--hot", payload.palette.accent);
  document.documentElement.style.setProperty("--leaf", payload.palette.primary);
  document.documentElement.style.setProperty("--gold", payload.palette.secondary);
  document.documentElement.style.setProperty("--blue", payload.palette.quiet);
}

async function loadField() {
  statusText.textContent = "Generating";
  const response = await fetch(`/api/field?${params().toString()}`);
  if (!response.ok) throw new Error("Field generation failed");
  field = await response.json();
  updateReadout(field);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadField().catch((error) => {
    statusText.textContent = error.message;
  });
});

[moodInput, densityInput, turbulenceInput, gravityInput].forEach((control) => {
  control.addEventListener("input", () => {
    loadField().catch((error) => {
      statusText.textContent = error.message;
    });
  });
});

shuffleButton.addEventListener("click", () => {
  const base = seeds[Math.floor(Math.random() * seeds.length)];
  seedInput.value = `${base} ${Math.floor(100 + Math.random() * 900)}`;
  loadField().catch((error) => {
    statusText.textContent = error.message;
  });
});

saveButton.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `${field?.slug || "aether-atlas"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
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

window.addEventListener("resize", resize);
window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === " ") {
    running = !running;
    if (running) requestAnimationFrame(render);
  }
});

resize();
loadField().catch((error) => {
  statusText.textContent = error.message;
});
requestAnimationFrame(render);
