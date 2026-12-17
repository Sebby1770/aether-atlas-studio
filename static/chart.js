/* Cached, deterministic sky texture and chart engraving. Only the stars,
   their connections and the moving orbits are redrawn on each frame. */
const Chart = (() => {
  const tau = Math.PI * 2;
  const cache = new WeakMap();

  function randomSource(seed) {
    let n = 2166136261;
    for (const ch of seed) n = Math.imul(n ^ ch.codePointAt(0), 16777619);
    return () => {
      n ^= n << 13;
      n ^= n >>> 17;
      n ^= n << 5;
      return (n >>> 0) / 4294967296;
    };
  }

  // Interpolated value noise with a repeat distance longer than the largest octave.
  function cloudNoise(random) {
    const table = Float32Array.from({ length: 256 * 256 }, random);
    return (x, y) => {
      const a = Math.floor(x);
      const b = Math.floor(y);
      const dx = x - a;
      const dy = y - b;
      const u = dx * dx * (3 - 2 * dx);
      const v = dy * dy * (3 - 2 * dy);
      const i = (b & 255) << 8;
      const j = ((b + 1) & 255) << 8;
      const left = a & 255;
      const right = (a + 1) & 255;
      return (1 - v) * ((1 - u) * table[i + left] + u * table[i + right])
        + v * ((1 - u) * table[j + left] + u * table[j + right]);
    };
  }

  function nebula(context, w, h, palette, random) {
    const noise = cloudNoise(random);
    const texture = document.createElement("canvas");
    const scale = Math.min(1, 675 / Math.max(w, h));
    const tw = texture.width = Math.max(1, Math.round(w * scale));
    const th = texture.height = Math.max(1, Math.round(h * scale));
    const pixels = texture.getContext("2d");
    const data = pixels.createImageData(tw, th);
    const blue = hexToRgb(applyCvdHex(palette.secondary));
    const warm = hexToRgb(applyCvdHex(palette.primary));
    const tint = hexToRgb(applyCvdHex(palette.accent));
    const bias = random() - .5;
    const slope = .52 + random() * .32;

    for (let y = 0, i = 0; y < th; y++) {
      for (let x = 0; x < tw; x++, i += 4) {
        const u = x / tw - .5;
        const v = y / th - .5;
        const wx = noise(u * 4, v * 3);
        const wy = noise(u * 3, v * 4 + 92);
        const a = (u + wx * .16) * 5;
        const b = (v + wy * .18) * 6;
        let dust = 0, amplitude = .48;
        for (let k = 1; k <= 64; k *= 2) {
          dust += (noise(a * k, b * k) - .46) * amplitude;
          amplitude *= .63;
        }
        const band = v + u * slope + bias * .23 + (wy - .5) * .3 + dust * .28;
        const mask = Math.exp(-band * band * 12);
        const ridge = Math.exp(-Math.abs(band) * 16);
        const cloud = Math.max(0, dust + .2);
        const edge = Math.max(.22, 1 - 1.65 * (u * u + v * v));
        const cold = (.13 + cloud * .46) * mask * edge;
        const rose = .13 * cloud * mask * wx;
        const gold = Math.max(0, dust + .12) * ridge * .49;
        const grain = (random() - .5) * 6;
        data.data[i] = 5 + grain + cold * (blue.r * .56 + 6) + rose * tint.r + gold * warm.r;
        data.data[i + 1] = 8 + grain + cold * (blue.g * .68 + 13) + rose * tint.g + gold * warm.g;
        data.data[i + 2] = 18 + grain + cold * (blue.b * .9 + 14) + rose * tint.b + gold * warm.b;
        data.data[i + 3] = 255;
      }
    }
    pixels.putImageData(data, 0, 0);
    context.drawImage(texture, 0, 0, w, h);
  }

  function grid(context, frame) {
    const { x, y, diameter } = frame;
    const r = diameter / 2;
    if (r < 48) return;
    context.save();
    context.translate(x, y);
    context.strokeStyle = "#e1c291";
    context.fillStyle = "#efd8ab";
    context.lineWidth = .8;
    context.globalAlpha = .34;
    context.beginPath();
    context.arc(0, 0, r, 0, tau);
    context.stroke();
    context.globalAlpha = .23;
    context.beginPath();
    context.arc(0, 0, r - 6, 0, tau);
    context.stroke();
    context.setLineDash([1, 5]);
    context.globalAlpha = .43;
    for (const fraction of [.32, .64, .89]) {
      context.beginPath();
      context.arc(0, 0, r * fraction, 0, tau);
      context.stroke();
    }
    context.setLineDash([4, 8]);
    context.globalAlpha = .22;
    for (let i = 0; i < 12; i++) {
      context.rotate(tau / 12);
      context.beginPath();
      context.moveTo(8, 0);
      context.lineTo(r - 10, 0);
      context.stroke();
    }
    context.setLineDash([]);
    for (let i = 0; i < 360; i++) {
      context.rotate(tau / 360);
      if (r < 160 && i % 3) continue;
      context.globalAlpha = i % 5 ? .25 : .66;
      context.beginPath();
      context.moveTo(r, 0);
      context.lineTo(r + (i % 15 === 0 ? 10 : i % 5 === 0 ? 6 : 2.5), 0);
      context.stroke();
      if (i % 90 === 89) {
        context.beginPath();
        context.moveTo(r + 7, 0);
        context.lineTo(r - 8, -3);
        context.lineTo(r - 5, 0);
        context.lineTo(r - 8, 3);
        context.fill();
      }
    }
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.globalAlpha = .87;
    context.font = "12px Georgia,serif";
    for (const [i, cardinal] of ["E", "S", "W", "N"].entries()) {
      const angle = i * tau / 4;
      context.fillText(cardinal, (r + 21) * Math.cos(angle), (r + 21) * Math.sin(angle));
    }
    if (r > 200) {
      context.globalAlpha = .62;
      context.font = "9px monospace";
      for (let i = 1; i < 12; i++) {
        if (i % 3 === 0) continue;
        const angle = i * tau / 12;
        context.fillText(i * 30 + "°", (r + 25) * Math.sin(angle), -(r + 25) * Math.cos(angle));
      }
    }
    context.restore();
  }

  function bounds(w, h) {
    const compact = w < 570 || h < 490;
    const narrow = w < 860 || w / h < 1.16;
    const top = h < 240 ? 5 : h < 341 ? 40 : compact ? 91 : narrow ? 122 : 40;
    const bottom = compact ? 60 : 88;
    const diameter = Math.max(60, Math.min(w - (w < 215 ? 38 : 74), h - top - bottom - 52));
    const shift = compact || narrow ? 0 : Math.min(44, w * .035);
    return { x: w / 2 + shift, y: (h + top - bottom) / 2, diameter };
  }

  function sky(context, field, w, h, layers, cvd) {
    const resolution = Math.min(context.getTransform().a, 2);
    const key = [w, h, resolution, layers.guides, layers.nebula, cvd].join(":");
    const stored = cache.get(field);
    if (stored?.key === key) {
      context.drawImage(stored.canvas, 0, 0, w, h);
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * resolution));
    canvas.height = Math.max(1, Math.round(h * resolution));
    const back = canvas.getContext("2d");
    back.scale(resolution, resolution);
    back.fillStyle = "#060912";
    back.fillRect(0, 0, w, h);
    if (layers.nebula) nebula(back, w, h, field.palette, randomSource(field.seed));
    const random = randomSource(field.seed + "stars");
    for (let i = 0; i < Math.min(16000, w * h * .009); i++) {
      const x = random() * w;
      const y = random() * h;
      const size = .36 + random() ** 6 * 1.2;
      back.fillStyle = i % 5 ? "#d8e5ff" : "#f5d9aa";
      back.globalAlpha = (.19 + random() * .7) * (.45 + size * .34);
      back.fillRect(x, y, size, size);
      if (size > 1.45) {
        back.globalAlpha *= .12;
        back.fillRect(x - 1.5, y - 1.5, size + 3, size + 3);
      }
    }
    back.globalAlpha = 1;
    if (layers.guides) grid(back, bounds(w, h));
    // Retain at most one backing canvas per active field.
    cache.set(field, { key, canvas });
    context.drawImage(canvas, 0, 0, w, h);
  }

  function figure(context, field, positions, layers, selected, w, h) {
    const stars = field.stars || [];
    const compact = w < 570 || h < 490;
    context.save();
    if (layers.paths) {
      context.lineWidth = compact ? .95 : 1.25;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = rgba(field.palette.mist, .8);
      context.beginPath();
      for (const path of field.paths || []) {
        let cursor = false;
        for (const id of path) {
          const pos = positions[id];
          if (!pos.visible) { cursor = false; continue; }
          if (cursor) context.lineTo(pos.x, pos.y);
          else context.moveTo(pos.x, pos.y);
          cursor = true;
        }
      }
      context.stroke();
    }
    const boxes = [];
    if (layers.guides) {
      const frame = bounds(w, h);
      const radius = frame.diameter / 2;
      for (let i = 0; i < 12; i++) {
        if (i % 3 && radius <= 200) continue;
        const angle = i * tau / 12;
        const x = frame.x + (radius + 23) * Math.cos(angle);
        const y = frame.y + (radius + 23) * Math.sin(angle);
        boxes.push({ left: x - 12, right: x + 12, center: y });
      }
    }
    const guideCount = boxes.length;
    context.font = compact ? "italic 11px Georgia,serif" : "italic 14px Georgia,serif";
    context.textBaseline = "middle";
    const visible = stars.filter(star => positions[star.id].visible);
    for (const star of visible) {
      const { x, y } = positions[star.id];
      const size = (compact ? Math.min(.62, h / 770) : 1) * (star.rank <= 3 ? 5 : 3.5);
      const color = star.rank % 3 ? field.palette.primary : field.palette.secondary;
      const glow = context.createRadialGradient(x, y, 0, x, y, size * 10);
      glow.addColorStop(0, "#fff");
      glow.addColorStop(.09, rgba(color, .94));
      glow.addColorStop(.27, rgba(color, .32));
      glow.addColorStop(.55, rgba(color, .13));
      glow.addColorStop(1, rgba(color, 0));
      context.save();
      context.globalCompositeOperation = "lighter";
      context.fillStyle = glow;
      context.fillRect(x - size * 10, y - size * 10, size * 20, size * 20);
      context.translate(x, y);
      context.scale(size, size);
      context.fillStyle = "#fff6dd";
      context.beginPath();
      context.arc(0, 0, .9, 0, tau);
      context.fill();
      for (let arm = 0; arm < 4; arm++) {
        context.rotate(tau / 4);
        context.beginPath();
        context.moveTo(-.4, 0);
        context.quadraticCurveTo(-.12, 1, 0, arm % 2 ? 6 : 4.6);
        context.quadraticCurveTo(.12, 1, .4, 0);
        context.fill();
      }
      context.restore();
      if (star.rank <= 3 || selected?.id === star.id) {
        context.strokeStyle = rgba(field.palette.mist, .58);
        context.lineWidth = .7;
        context.beginPath();
        context.arc(x, y, size * 3.3, 0, tau);
        context.stroke();
      }
    }
    if (layers.labels) {
      for (const star of visible) {
        if (boxes.length - guideCount >= (w < 220 ? 0 : h < 340 ? 2 : compact ? 4 : 8)) break;
        const { x, y } = positions[star.id];
        const name = star.name;
        const length = context.measureText(name).width;
        const offset = compact ? 12 : 18;
        for (const [dx, dy] of [[offset, -offset], [-offset - length, -offset], [offset, offset], [-offset - length, offset]]) {
          const left = x + dx;
          const right = left + length;
          const center = y + dy;
          if (left < 8 || right > w - 8 || center < 26 || center > h - 80) continue;
          if (center < (compact ? 82 : 148) && left < Math.min(370, w * .54)) continue;
          if (boxes.some(box => Math.abs(center - box.center) < 22 && right + 9 > box.left && left - 9 < box.right)) continue;
          if (visible.some(other => {
            const p = positions[other.id];
            return other.id !== star.id && Math.abs(center - p.y) < 20 && p.x > left - 18 && p.x < right + 18;
          })) continue;
          context.strokeStyle = "#090e1acc";
          context.lineWidth = 3.5;
          context.strokeText(name, left, center);
          context.fillStyle = "#f2e4ca";
          context.fillText(name, left, center);
          boxes.push({ left, right, center });
          break;
        }
      }
    }
    context.restore();
  }

  return { bounds, sky, figure, forget: field => cache.delete(field) };
})();
