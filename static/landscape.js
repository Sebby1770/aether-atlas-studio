// Height-field renderer. Project front-to-back in depth slices. Each newly
// visible span records its terrain cell as well as its colour, so a tap on
// the canvas can recover a precise surface coordinate without a second cast.
const Landscape = (() => {
  const {size, cell, coords, delta, clamp, mix, rgb} = Terrain;
  const tau = Math.PI * 2;
  const rgba = (color, a) => "rgba(" + color.join(",") + "," + a + ")";
  const wrapAngle = theta => Math.atan2(Math.sin(theta), Math.cos(theta));
  const canvas = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };

  // Bake an oblique key light and a soft ambient term. The directional
  // horizon propagates along the light axis and leaves cast shadows on
  // ridges and shores. The palette is continuous over elevation.
  function shade(heights, bio, rand) {
    const [dark, stone, ice] = bio.land.map(rgb);
    const [deep, foam] = bio.water.map(rgb);
    const colors = new Uint8ClampedArray(heights.length * 3);
    const horizon = new Float32Array(size);
    for (let z = -size; z < size; z++) {
      const row = z & 1023;
      for (let x = 0; x < size; x++) {
        const key = row * size + x;
        const h = heights[key];
        const shadow = horizon[(x - row) & 1023] - .96;
        horizon[(x - row) & 1023] = Math.max(h, shadow);
        if (z < 0) continue;
        const shade = clamp((h - shadow + 10) / 11, .12, 1);
        if (h === 0) {
          const glitter = rand() * .24 + .11 * Math.sin(z * 2.67 + x * .125) + .08 * Math.sin(z * .88);
          for (let c = 0; c < 3; c++) colors[key * 3 + c] = mix(deep[c], foam[c], .37 + glitter) * (.6 + .4 * shade);
          continue;
        }
        const gx = (heights[cell(x + 1, z)] - heights[cell(x - 1, z)]) * .5;
        const gz = (heights[cell(x, z + 1)] - heights[cell(x, z - 1)]) * .5;
        const up = 1 / Math.sqrt(1 + gx * gx + gz * gz);
        const cosine = clamp((gx * .64 + gz * .57 + .48) * up);
        const light = (.26 + .36 * up + .76 * cosine * shade) * (.91 + .17 * rand());
        const warmth = Math.pow(cosine, 3) * shade * .45;
        const snow = clamp((h - 56) / 62 + (up - .63) * 1.45);
        const strata = Math.sin(h * 1.15 + .12 * Math.sin(x * .3)) * .065;
        const rock = clamp(.11 + up * .63 + .18 * cosine + strata);
        for (let c = 0; c < 3; c++) {
          const albedo = mix(mix(dark[c], stone[c], rock), ice[c], snow);
          colors[key * 3 + c] = albedo * light + warmth * (c === 0 ? 86 : c === 1 ? 30 : 2);
        }
      }
    }
    return colors;
  }

  function glow(ctx, x, y, radius, color, intensity) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, rgba(color, intensity));
    g.addColorStop(.3, rgba(color, intensity * .32));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function makeSky(scene, bio, rand) {
    const moon = Planet.moon(scene);
    const stars = Array.from({length: 2900}, () => ({
      a: rand() * tau, y: rand() * .66, r: rand() ** 8 * 1.7 + .48, strength: .16 + rand() * .76,
    }));
    const sky = bio.sky.map(rgb);
    // Seeded ribbons of high cloud, folded into a repeating panorama.
    const cloud = canvas(1600, 270);
    const c = cloud.getContext("2d");
    const tint = sky[2];
    for (let i = 0; i < 6500; i++) {
      const x = 1600 * rand();
      const y = 155 + 34 * Math.sin(3 * tau * x / 1600) + 16 * Math.cos(8 * tau * x / 1600) + 14 * Math.sin(x * .11) + (rand() - .5) * 60;
      const length = 3 + 26 * rand();
      c.fillStyle = rgba(tint, .012 + rand() * .04);
      c.beginPath();
      c.ellipse(x, y, length, .32 + rand() ** 4 * 5, .03, 0, tau);
      c.fill();
    }
    return (ctx, w, h, focal, horizon, yaw) => {
      const g = ctx.createLinearGradient(0, horizon - h * .51, 0, horizon);
      [0, .48, .81, 1].forEach((y, i) => g.addColorStop(y, rgba(sky[i], 1)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (const star of stars) {
        const a = wrapAngle(star.a - yaw);
        if (Math.abs(a) > 1.1) continue;
        const x = w / 2 + Math.tan(a) * focal;
        if (x < 0 || x > w) continue;
        const y = horizon - star.y * h;
        ctx.fillStyle = rgba([255, 238, 207], star.strength * clamp(star.y * 4 - .15));
        ctx.fillRect(x, y, star.r, star.r);
        if (star.r > 1.97) glow(ctx, x, y, 6, [255, 222, 174], .42);
      }
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const angle = wrapAngle(.36 - yaw);
      if (Math.abs(angle) < 1.44) {
        const r = Math.min(h * .15, w * .224);
        const x = w * .5 + Math.tan(angle) * Math.min(w * .55, focal);
        const y = horizon - h * .175;
        ctx.drawImage(moon, x - r * 2.5, y - r * 2, 5 * r, 4 * r);
      }
      const cx = -((yaw / tau % 1 + 1) % 1) * w * 2.4;
      ctx.drawImage(cloud, cx, horizon - h * .41, w * 2.4, h * .39);
      ctx.drawImage(cloud, cx + w * 2.4, horizon - h * .41, w * 2.4, h * .39);
      const sun = wrapAngle(-.32 - yaw);
      if (Math.abs(sun) < 1.27) {
        const x = w * .5 + Math.tan(sun) * Math.min(focal, w * .55), y = horizon - h * .089;
        const r = Math.min(h * .026, w * .032);
        glow(ctx, x, y, r * 10, [255, 136, 55], .89);
        glow(ctx, x, y, r * 3, [255, 218, 98], 1);
        ctx.fillStyle = "#fff5ce";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, tau);
        ctx.fill();
        if (scene.id === 1) {
          ctx.beginPath();
          ctx.arc(x + 2.4 * r, y - 1.52 * r, r * .44, 0, tau);
          ctx.fill();
        }
      }
      ctx.restore();
    };
  }

  function create(scene, screen, radar, basin) {
    const bio = Terrain.biomes[scene.id];
    const rand = Terrain.random(141 + scene.id * 7 + (scene.seed || 0));
    const map = basin || Terrain.generate(scene.id, scene.seed);
    const colors = shade(map, bio, rand);
    const sky = makeSky(scene, bio, rand);
    const fog = rgb(bio.sky[3]);
    const mist = rgb(bio.sky[2]);
    const ctx = screen.getContext("2d", {alpha: false});
    const mapCtx = radar.getContext("2d");
    const chart = canvas(256, 256);
    const chartCtx = chart.getContext("2d");
    const atlas = chartCtx.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) {
      const x = (i & 255) * 4, z = Math.floor(i / 256) * 4;
      const k = cell(x, z);
      const contour = map[k] && map[k] % 18 < 1.4 ? 48 : 0;
      for (let c = 0; c < 3; c++) atlas.data[4 * i + c] = colors[3 * k + c] * .73 + contour;
      atlas.data[4 * i + 3] = 255;
    }
    chartCtx.putImageData(atlas, 0, 0);
    let w, h, terrain, overlay, pixels, hits, ceiling, focal, vertical, dpr, camera;
    function resize(cssWidth = screen.clientWidth, cssHeight = screen.clientHeight, ratio) {
      dpr = ratio || Math.min(devicePixelRatio || 1, 2, 1640 / cssWidth, Math.sqrt(1550000 / (cssWidth * cssHeight)));
      screen.width = w = Math.max(1, Math.round(cssWidth * dpr));
      screen.height = h = Math.max(1, Math.round(cssHeight * dpr));
      radar.width = radar.height = 280;
      terrain = canvas(w, h).getContext("2d");
      overlay = canvas(w, h).getContext("2d", {alpha: false});
      pixels = terrain.createImageData(w, h);
      hits = new Int32Array(w * h);
      ceiling = new Int32Array(w);
      focal = Math.min(w * .686, h * 1.25);
      vertical = Math.max(h * .77, focal);
      if (basin) focal = vertical = Math.max(h * .53, focal);
    }

    // Follow a filtered ground height so crossing a narrow spur doesn't
    // throw the camera vertically. The physical floor still prevents dives.
    function meanHeight(x, z) {
      let sum = 0, weight = 0;
      const first = Math.floor(x / 8) * 8, top = Math.floor(z / 8) * 8;
      for (let j = top - 32; j <= top + 40; j += 8) {
        for (let i = first - 32; i <= first + 40; i += 8) {
          const v = Math.max(0, 1 - ((i - x) ** 2 + (j - z) ** 2) / 1296);
          sum += v * map[cell(i, j)];
          weight += v;
        }
      }
      return sum / weight;
    }

    function view(pose) {
      const {x, z, yaw} = pose;
      const target = pose.target || pose;
      const altitude = pose.altitude ?? Math.max(map[cell(x, z)] + 15, pose.lift + meanHeight(target.x, target.z));
      const horizon = Math.round(h * pose.horizon);
      const co = Math.cos(yaw), si = Math.sin(yaw);
      camera = {x, z, yaw, co, si, horizon, altitude};
      sky(overlay, w, h, focal, horizon, yaw);
      ceiling.fill(h);
      hits.fill(-1);
      const data = pixels.data;
      data.fill(0);
      for (let d = 2; d < 790; d += .45 + d * .0027) {
        const inv = focal / d, scale = vertical / d;
        const dx = co / inv, dz = si / inv;
        let sx = x + si * d - dx * w / 2, sz = z - co * d - dz * w / 2;
        const haze = clamp(d / 810);
        const far = haze ** 2.8;
        const cover = .76 * haze ** 1.03;
        const direct = (1 - cover) * (1 - far);
        const red = cover * mist[0] * (1 - far) + fog[0] * far;
        const green = cover * mist[1] * (1 - far) + fog[1] * far;
        const blue = cover * mist[2] * (1 - far) + fog[2] * far;
        for (let j = 0; j < w; j++, sx += dx, sz += dz) {
          const k = cell(sx, sz);
          const elevation = map[k];
          const top = Math.max(0, Math.floor(horizon + (altitude - elevation) * scale));
          const bottom = ceiling[j];
          if (top >= bottom) continue;
          const offset = k * 3;
          const glint = elevation ? 0 : 55 * clamp(1 - Math.abs(j / w - .32 + yaw * .5) * 5);
          const r = colors[offset] * direct + red + glint;
          const g = colors[offset + 1] * direct + green + glint * .72;
          const b = colors[offset + 2] * direct + blue + glint * .34;
          for (let v = j + top * w; v < j + bottom * w; v += w) {
            hits[v] = k;
            data[v * 4] = r;
            data[v * 4 + 1] = g;
            data[v * 4 + 2] = b;
            data[v * 4 + 3] = 255;
          }
          ceiling[j] = top;
        }
      }
      terrain.putImageData(pixels, 0, 0);
      overlay.drawImage(terrain.canvas, 0, 0);
    }

    function project(key) {
      return point(coords(key), map[key]);
    }

    function point(p, elevation) {
      const {x, z, co, si, horizon, altitude} = camera;
      const dx = delta(p.x - x), dz = delta(p.z - z);
      const depth = dx * si - dz * co;
      if (depth < 4) return null;
      const u = w / 2 + (dx * co + dz * si) * focal / depth;
      const v = horizon + (altitude - elevation) * vertical / depth;
      return {x: u, y: v, depth, scale: focal / depth};
    }

    function minimap(path, active) {
      const r = radar.width, scale = r / size;
      const cx = camera.x * scale, cy = camera.z * scale;
      mapCtx.drawImage(chart, 0, 0, r, r);
      mapCtx.fillStyle = "#0c0c2466";
      mapCtx.fillRect(0, 0, r, r);
      mapCtx.beginPath();
      mapCtx.moveTo(cx, cy);
      mapCtx.arc(cx, cy, r * .31, camera.yaw - Math.PI / 2 - .59, camera.yaw - Math.PI / 2 + .59);
      mapCtx.closePath();
      mapCtx.fillStyle = "#fff2b44a";
      mapCtx.fill();
      mapCtx.lineWidth = 2;
      mapCtx.strokeStyle = "#ffe9a4b8";
      mapCtx.stroke();
      const points = path.map(coords);
      mapCtx.beginPath();
      points.forEach((p, i) => {
        const prev = points[i - 1];
        if (prev && Math.max(Math.abs(p.x - prev.x), Math.abs(p.z - prev.z)) > size / 2) {
          mapCtx.moveTo(p.x * scale, p.z * scale);
        } else mapCtx.lineTo(p.x * scale, p.z * scale);
      });
      mapCtx.stroke();
      points.forEach((p, i) => {
        mapCtx.beginPath();
        mapCtx.fillStyle = i === active ? "#ffb052" : "#ffeacc";
        mapCtx.arc(p.x * scale, p.z * scale, i === active ? 7 : 4, 0, tau);
        mapCtx.fill();
      });
      mapCtx.beginPath();
      mapCtx.arc(cx, cy, 8, 0, tau);
      mapCtx.strokeStyle = "#221c30";
      mapCtx.stroke();
      mapCtx.fillStyle = "#fff";
      mapCtx.fill();
    }

    function draw(path, active, progress) {
      ctx.drawImage(overlay.canvas, 0, 0);
      minimap(path, active);
      const points = path.map(project);
      const mast = Math.min(72 * dpr, .07 * h);
      const tip = Math.min(w / 480, dpr);
      ctx.lineWidth = 1.25 * dpr;
      ctx.setLineDash([4 * dpr, 5 * dpr]);
      ctx.strokeStyle = "#ffddaadc";
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (!a || !b || Math.abs(a.x - b.x) > w * 1.5) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - mast);
        ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - mast * 1.55, b.x, b.y - mast);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      points.forEach((point, i) => {
        if (!point) return;
        const {x, y} = point, selected = i === active;
        const radius = (selected ? 16 : 13) * tip;
        const tint = selected ? "#ffcc86" : "#fff3da";
        ctx.strokeStyle = tint;
        ctx.lineWidth = 1.45 * dpr;
        ctx.beginPath();
        ctx.ellipse(x, y, 8 * tip, 2.8 * tip, 0, 0, tau);
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - mast);
        ctx.stroke();
        glow(ctx, x, y, (selected ? 42 : 22) * tip, [255, 194, 127], selected ? .92 : .6);
        if (selected && progress != null) {
          ctx.globalAlpha = 1 - progress;
          ctx.beginPath();
          ctx.ellipse(x, y, (.03 + .07 * progress) * w, (.01 + .02 * progress) * w, 0, 0, tau);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(x, y - mast, radius, 0, tau);
        ctx.fillStyle = selected ? tint : "#110f21d9";
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = selected ? "#171420" : tint;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "600 " + 12 * tip + "px system-ui";
        ctx.fillText(String(i + 1), x, y - mast);
      });
    }

    function pick(u, v) {
      const x = clamp(Math.floor(u * w), 0, w - 1);
      const y = clamp(Math.floor(v * h), 0, h - 1);
      return hits[x + y * w];
    }
    function marker(path, u, v) {
      const mast = Math.min(72 * dpr, .07 * h);
      return path.findIndex(key => {
        const pos = project(key);
        return pos && Math.hypot(pos.x - u * w, pos.y - mast - v * h) < 19 * dpr;
      });
    }
    function center() {
      const u = .5, v = .61;
      const hit = pick(u, v);
      if (hit >= 0) return hit;
      const d = 120;
      return cell(camera.x + camera.si * d, camera.z - camera.co * d);
    }
    function background() {
      ctx.drawImage(overlay.canvas, 0, 0);
    }
    return {map, bio, resize, view, draw, pick, center, marker, chart, project, point, background};
  }
  return {create};
})();
