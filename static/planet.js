// A small software renderer. Paint cloud belts and orbital dust once per
// movement, then project the catalogue and animate only the live overlays.
const Planet = (() => {
  const tau = 2 * Math.PI;
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = n => n * n * (3 - 2 * n);
  const rgb = hex => hex.match(/../g).slice(-3).map(v => parseInt(v, 16));
  function random(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  function surface(w, h) {
    const layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    return layer.getContext("2d");
  }

  // Periodic value noise with independently seeded octaves.
  function clouds(rand) {
    const lattice = Float32Array.from({length: 256 * 256}, rand);
    function noise(x, y) {
      const i = Math.floor(x), j = Math.floor(y);
      const dx = smooth(x - i), dy = smooth(y - j);
      const a = i & 255, b = (i + 1) & 255;
      const p = (j & 255) * 256, q = ((j + 1) & 255) * 256;
      return mix(mix(lattice[p + a], lattice[p + b], dx), mix(lattice[q + a], lattice[q + b], dx), dy);
    }
    return (x, y) => noise(x, y) * .53 + noise(y * 2 + 17, x * 2) * .26
      + noise(x * 4, y * 4) * .13 + noise(y * 8, x * 8) * .08;
  }

  function halo(ctx, x, y, r, color, strength = 1) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(.28, color + "70");
    glow.addColorStop(1, color + "00");
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function sparkle(ctx, x, y, r, color) {
    halo(ctx, x, y, r * 6, color, .78);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    ctx.beginPath();
    ctx.moveTo(0, -3.7);
    ctx.quadraticCurveTo(.18, -.18, 2.8, 0);
    ctx.quadraticCurveTo(.18, .18, 0, 3.7);
    ctx.quadraticCurveTo(-.18, .18, -2.8, 0);
    ctx.quadraticCurveTo(-.18, -.18, 0, -3.7);
    ctx.fillStyle = "#fff9eb";
    ctx.fill();
    ctx.restore();
  }

  function nebula(scene, rand, noise) {
    const ctx = surface(900, 580);
    const image = ctx.createImageData(900, 580);
    const tint = rgb(scene.color.substring(1));
    for (let y = 0; y < 580; y++) {
      for (let x = 0; x < 900; x++) {
        const u = (x - 450) / 310, v = (y - 290) / 290;
        const gas = noise(u * 3, v * 4);
        const cloud = noise(u * 7 + gas * 5, v * 9 + gas * 3);
        const d = v + .46 * u + (gas - .5) * .8;
        const ridge = Math.exp(-d * d * 6) * Math.max(0, 1 - u * u * .42);
        const density = Math.max(0, cloud + gas * .32 - .29);
        const haze = density * density * (.14 + 1.55 * ridge);
        const grain = rand() * 5;
        const at = (y * 900 + x) * 4;
        image.data[at] = tint[0] * haze + 6 + grain;
        image.data[at + 1] = tint[1] * haze * .82 + 7 + grain;
        image.data[at + 2] = tint[2] * haze + 15 + grain;
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return ctx.canvas;
  }

  function globe(scene, size, rand, noise) {
    const ctx = surface(size, size);
    const image = ctx.createImageData(size, size);
    const tint = rgb(scene.color.substring(1));
    // Rotate the light so it stays above the left limb for each axial tilt.
    const a = -.75 - scene.tilt * Math.PI / 180;
    const lx = -Math.cos(a + 1.5), ly = -Math.sin(a + 1.5);
    for (let py = 0; py < size; py++) {
      const y = 2 * (py + .5) / size - 1;
      for (let px = 0; px < size; px++) {
        const x = 2 * (px + .5) / size - 1;
        const z2 = 1 - x * x - y * y;
        if (z2 < 0) continue;
        const z = Math.sqrt(z2);
        const light = (lx * x + ly * y) * .97 + .26 * z;
        const lit = clamp(.27 + .83 * light);
        const u = Math.atan2(x, z);
        const v = Math.asin(y * .955 - z * .296);
        // Advect stripes in longitude using low frequency storms, then break
        // the edges into finer wisps. The far limb compresses naturally.
        const wind = noise(u * 3, v * 8);
        const curl = noise(8 * u + wind * 5, 19 * v + wind * 6);
        const band = v + (wind - .5) * .083 + (curl - .5) * .036;
        const streak = noise(u * 6 + curl, 92 * band);
        const cover = noise(1 + u * .5, 7 * band);
        const fine = noise(u * 46 + curl, 200 * band);
        const cloud = clamp(.11 + .65 * cover + .57 * streak + .34 * fine - .39
          + Math.sin(57 * band) * .07 + (rand() - .5) * .065);
        const white = clamp((cloud - .52) * 1.5 + .09) * lit * lit;
        const rim = Math.pow(1 - z, 3.6) * (.18 + clamp(.58 + light) * 1.15);
        const day = (cloud * 1.25 + .14) * lit;
        const dusk = (.035 + .1 * cloud) * (.6 + .4 * z);
        const shadow = .37 * Math.exp(-Math.pow((v + .48) * 13, 2)) * clamp(1.1 - x);
        const at = (py * size + px) * 4;
        for (let c = 0; c < 3; c++) {
          image.data[at + c] = (tint[c] * (day + dusk) + (255 - tint[c] * .72) * white) * (1 - shadow)
            + (tint[c] * .58 + 144) * rim + (c === 2 ? 12 : 4);
        }
        image.data[at + 3] = 255 * clamp(z2 * size * .25);
      }
    }
    ctx.putImageData(image, 0, 0);
    return ctx.canvas;
  }

  function rings(ctx, scene, front, rand) {
    ctx.save();
    ctx.scale(1, .295);
    const color = scene.color;
    for (let j = 0; j < 780; j++) {
      const r = 1.13 + j * .0014;
      const zone = r < 1.26 ? .05 : r < 1.48 ? .26 : r < 1.51 ? .04 : r < 1.8 ? .74
        : r < 1.855 ? .01 : r < 1.99 ? .47 : r < 2.06 ? .12 : .025;
      ctx.globalAlpha = zone * (.32 + rand() * .68) * (.78 + .22 * Math.cos(j * .17));
      ctx.lineWidth = .0038;
      ctx.strokeStyle = rand() < .62 ? color : (j > 302 ? "#ffd6ab" : "#fff4ec");
      ctx.beginPath();
      ctx.arc(0, 0, r, front ? 0 : Math.PI, front ? Math.PI : tau);
      ctx.stroke();
    }
    for (const radius of [1.18, 1.34, 1.58, 1.77, 1.88, 2.085, 2.23, 2.4]) {
      ctx.strokeStyle = "#ffe8b9";
      ctx.lineWidth = .004;
      ctx.globalAlpha = radius < 2.1 ? .65 : .29;
      ctx.beginPath();
      ctx.arc(0, 0, radius, front ? 0 : Math.PI, front ? Math.PI : tau);
      ctx.stroke();
    }
    // Pebbles sit outside the main belts.
    for (let i = 0; i < 3200; i++) {
      const a = (front ? 0 : Math.PI) + Math.PI * rand(), r = 1.19 + rand() * 1.2;
      ctx.fillStyle = rand() < .32 ? "#ffedd1" : color;
      ctx.globalAlpha = rand() * .76;
      const w = .001 + rand() ** 5 * .007;
      ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, w, w * 2.6);
    }
    ctx.restore();
  }

  function planet(scene, size, rand, noise) {
    const ctx = surface(size * 5, size * 4);
    ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
    ctx.scale(size, size);
    ctx.rotate(scene.tilt * Math.PI / 180);
    halo(ctx, 0, 0, 1.8, scene.color, .74);
    rings(ctx, scene, false, rand);
    ctx.drawImage(globe(scene, 2 * size, rand, noise), -1, -1, 2, 2);
    rings(ctx, scene, true, rand);
    return ctx.canvas;
  }

  function preview(scene, canvas) {
    const rand = random(299 + scene.id);
    canvas.width = 200;
    canvas.height = 150;
    canvas.getContext("2d").drawImage(planet(scene, 44, rand, clouds(rand)), -10, -13);
  }

  // Screen-space note targets and the canvas share this projection.
  function project(star, r) {
    return { x: (star.x - .5) * r * 3.12, y: (star.y - .5) * r * 2.84 };
  }

  function create(scene) {
    const rand = random(299 + scene.id), noise = clouds(rand);
    const body = planet(scene, 336, rand, noise);
    const mist = nebula(scene, rand, noise);
    const stars = Array.from({length: 2800}, () =>
      ({x: rand(), y: rand(), r: .3 + rand() ** 6 * 1.2, a: .17 + .74 * rand()}));
    let background;
    function sky(w, h, cx, cy) {
      const layer = surface(w, h);
      const radius = Math.max(cy, h - cy, cx / 1.54, (w - cx) / 1.54);
      layer.drawImage(mist, cx - radius * 1.55, cy - radius, radius * 3.1, radius * 2);
      for (const star of stars) {
        layer.fillStyle = star.r > 1 ? "#ffe7c6" : "#e4deff";
        layer.globalAlpha = star.a;
        layer.fillRect(star.x * w, star.y * h, star.r, star.r);
      }
      return layer.canvas;
    }
    return function paint(ctx, position, time, beat, playing) {
      const { w, h, cx, cy, r } = position;
      if (!background || background.width !== w || background.height !== h) background = sky(w, h, cx, cy);
      ctx.drawImage(background, 0, 0);
      const approach = playing ? Math.sin(Math.PI * beat / 24) ** 2 : 0;
      const radius = r * (1 + .012 * Math.sin(time * .38) + approach * .095);
      const dy = Math.sin(time * .22) * 5;
      ctx.save();
      ctx.translate(cx, cy + dy);
      ctx.drawImage(body, -2.5 * radius, -2 * radius, radius * 5, radius * 4);
      // Crossing particles follow the projected plane of the front rings.
      ctx.save();
      ctx.rotate(scene.tilt * Math.PI / 180);
      for (let n = 0; n < 102; n++) {
        const a = (n * 2.43 + time * (.09 + (n % 6) * .015)) % Math.PI;
        const d = radius * (1.2 + (n * .177) % 1.16);
        const x = Math.cos(a) * d, y = Math.sin(a) * d * .295;
        ctx.globalAlpha = Math.sin(a) * (.32 + .62 * Math.cos(time + n) ** 2);
        ctx.fillStyle = "#ffedd3";
        ctx.fillRect(x, y, 1.4, 1.4);
        if (n % 14 === 0) halo(ctx, x, y, 7, "#ffe5bc");
      }
      ctx.restore();
      const points = scene.points.map(star => project(star, r));
      const k = Math.floor(beat) % points.length;
      const p = points[k], q = points[(k + 1) % points.length];
      ctx.beginPath();
      for (const pt of points) ctx.lineTo(pt.x, pt.y);
      ctx.closePath();
      ctx.strokeStyle = "#fff1cb85";
      ctx.lineWidth = .9;
      ctx.stroke();
      points.forEach(({x, y}, i) => {
        const size = Math.min(1, r / 165) * (3.7 + Math.sin(i + time) * .58);
        sparkle(ctx, x, y, size, "#ffd297");
      });
      const phase = playing ? beat % 1 : 0;
      const x = mix(p.x, q.x, phase), y = mix(p.y, q.y, phase);
      if (playing) {
        const before = points[(k + points.length - 1) % points.length];
        for (let i = 1; i <= 16; i++) {
          const t = phase - i * .024;
          const a = t < 0 ? before : p, b = t < 0 ? p : q;
          const v = t < 0 ? t + 1 : t;
          halo(ctx, mix(a.x, b.x, v), mix(a.y, b.y, v), 14 - i * .63, "#ffcc7a", (1 - i / 17) * .6);
        }
      }
      ctx.strokeStyle = "#ffdfab";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(x, y);
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, (r < 140 ? 9 : 14) + phase * 11, 0, tau);
      ctx.lineWidth = 1;
      ctx.globalAlpha = 1 - phase;
      ctx.stroke();
      ctx.globalAlpha = 1;
      sparkle(ctx, x, y, r < 140 ? 4 : 7.5, "#ffd690");
      ctx.restore();
    };
  }
  // The expedition sky uses the same light model at a new axial tilt.
  function moon(scene) {
    const rand = random(853 + scene.id * 19 + (scene.seed || 0));
    return planet({...scene, tilt: [-18, 26, -36, 8, -29][scene.id]}, 208, rand, clouds(rand));
  }
  return {create, preview, project, moon};
})();
