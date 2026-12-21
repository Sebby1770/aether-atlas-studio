// Procedural specimens, rover geometry and the surface camera. Specimen
// plates are cached at full resolution for both the field and the notebook.
const RoverArt = (() => {
  const {clamp, cell, mix, random} = Terrain;
  const tau = Math.PI * 2;
  const canvas = (w, h) => {
    const el = document.createElement("canvas");
    el.width = w; el.height = h;
    return el;
  };
  function circle(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath(); c.arc(x, y, r, 0, tau); c.fill();
  }
  function glow(c, x, y, r, color, alpha = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(.3, color + "66");
    g.addColorStop(1, color + "00");
    c.save(); c.globalAlpha *= alpha;
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function shape(c, points, color, stroke) {
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (stroke) { c.strokeStyle = stroke; c.stroke(); }
  }
  function beam(c, x, y, a, b, width, color) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(a, b);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  function prism(c, x, y, width, height, turn, color) {
    c.save();
    c.translate(x, y); c.rotate(turn); c.scale(width, height);
    const tip = [.12, -1], left = [-.5, -.68], right = [.5, -.73], mid = [-.04, -.61];
    const base = [0, 0];
    const facet = c.createLinearGradient(0, -.92, 0, 0);
    facet.addColorStop(0, "#eeffff");
    facet.addColorStop(.42, color);
    facet.addColorStop(1, "#151537");
    shape(c, [tip, right, [.38, -.08], base, [-.39, -.02], left], facet);
    shape(c, [tip, left, mid], "#ffffff99");
    shape(c, [mid, tip, right], color + "a8");
    shape(c, [mid, right, [.38, -.08], base], "#11152b75");
    shape(c, [left, [-.39, -.02], [-.32, -.32]], "#ffffff59");
    shape(c, [base, right, [.27, -.43]], color + "91");
    beam(c, tip[0], tip[1], left[0], left[1], .015, "#ffffffda");
    beam(c, mid[0], mid[1], base[0], base[1], .008, "#ffffffab");
    for (let i = 0; i < 12; i++) {
      const z = -.16 - .036 * i;
      beam(c, -.41, z - .04, -.03, z, .004, "#ffffff39");
    }
    c.restore();
  }

  function specimen(site) {
    const plate = canvas(600, 600), c = plate.getContext("2d");
    const rand = random(site.seed);
    const color = site.color;
    c.translate(300, 300);
    glow(c, 0, 0, 281, color, .32);
    if (site.id === 0) {
      for (let i = 0; i < 17; i++) {
        const t = (rand() - .5) * 1.86;
        prism(c, (rand() - .5) * 150, 206, 43 + rand() * 66, 157 + rand() * 155, t, color);
      }
      prism(c, 31, 196, 145, 448, -.115, color);
      prism(c, -29, 187, 95, 349, -.57, color);
      prism(c, 26, 215, 103, 277, .46, color);
      for (let i = 0; i < 22; i++) {
        const t = rand() - .5;
        prism(c, t * 278, 208 + 23 * rand(), 33 + 46 * rand(), 42 + 106 * rand(), t * 1.6, color);
      }
      glow(c, -5, -228, 48, color, .65);
    } else if (site.id === 1) {
      c.lineCap = "round";
      const branch = (x, y, rotation, length, depth) => {
        const a = x + Math.sin(rotation) * length, b = y - Math.cos(rotation) * length;
        beam(c, x, y, a, b, depth * 3.4 + 1.7, "#6a2148");
        beam(c, x, y - 1, a, b - 1, depth * 2.1 + 1, depth ? "#ef648c" : "#ffc6ae");
        if (depth) {
          branch(a, b, rotation * .69 + .17 + rand() * .72, length * .79, depth - 1);
          branch(a, b, rotation * .7 - .2 - rand() * .71, length * .81, depth - 1);
        } else {
          glow(c, a, b, 13, color, .67);
          circle(c, a, b, 2 + rand() * 4, "#ffe9c4");
        }
      };
      for (let i = 0; i < 5; i++) branch(0, 212, (i - 2) * .5, 94 + rand() * 31, 5);
    } else if (site.id === 2) {
      for (let i = 0; i < 38; i++) {
        const t = i * tau / 38, a = Math.cos(t), b = Math.sin(t);
        const l = 175 + rand() * 95;
        const q = [a * (l - 40), b * (l - 40)], p = [a * l, b * l];
        const r = [Math.cos(t + .44) * 178, Math.sin(t + .44) * 178];
        const edge = i < 21 ? "#331e30" : "#7d5143";
        shape(c, [q,p,r,[a * 116,b * 116]], edge, "#d39253");
        shape(c, [q,p,r], "#1d192a96");
      }
      const g = c.createRadialGradient(-35, -35, 1, 0, 0, 180);
      g.addColorStop(0, "#fff7be"); g.addColorStop(.5, "#f36a2f"); g.addColorStop(1, "#3d1730");
      circle(c, 0, 0, 162, g);
      for (let i = 0; i < 54; i++) {
        const t = tau * rand();
        prism(c, Math.sin(t) * 177, -Math.cos(t) * 177, 15 + rand() * 37,
          43 + 99 * rand(), Math.PI + t, color);
      }
      glow(c, -28, -35, 104, "#ffeaa8", .64);
    } else if (site.id === 3) {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.rotate(i * Math.PI / 3 + .2);
        c.lineWidth = 16;
        c.beginPath(); c.ellipse(0, 0, 95, 240, 0, 0, tau);
        c.strokeStyle = "#1e4769"; c.stroke();
        c.lineWidth = 3; c.strokeStyle = color; c.stroke();
        for (let j = 0; j < 24; j++) {
          const t = j * tau / 24;
          circle(c, 95 * Math.sin(t), 240 * Math.cos(t), j % 6 ? 4 : 11, "#e2ffff");
        }
        c.restore();
      }
      glow(c, 0, 0, 125, color);
      circle(c, 0, 0, 41, "#e8ffff");
    } else if (site.id === 4) {
      for (let i = 0; i < 135; i++) {
        const x = (rand() - .5) * 433, y = -225 + rand() * 255;
        c.beginPath(); c.moveTo(0, 222);
        c.bezierCurveTo(-46, 188, 47, 25, x, y);
        c.lineWidth = 1 + rand() * 2;
        c.strokeStyle = color + "62"; c.stroke();
        glow(c, x, y, 20, color, .49);
        circle(c, x, y, 1 + rand() * 4.7, "#faffcf");
      }
      for (let i = 0; i < 11; i++) prism(c, 0, 220, 50, 68 + rand() * 73, rand() * 2 - 1, color);
    } else {
      const bloom = site.id === 6;
      for (let j = 0; j < 3; j++) {
        const count = bloom ? 8 : 13, r = 256 - j * 55;
        for (let i = 0; i < count; i++) {
          c.save(); c.rotate(i * tau / count + j * .2);
          const g = c.createLinearGradient(0, 0, 0, -r);
          g.addColorStop(0, "#181730"); g.addColorStop(.73, color + "8e"); g.addColorStop(1, "#fffddb");
          c.beginPath(); c.moveTo(0, 0);
          c.bezierCurveTo(-r * .23, -r * .27, -.29 * r, -.8 * r, 0, -r);
          c.bezierCurveTo(.25 * r, -.78 * r, .23 * r, -.2 * r, 0, 0);
          c.fillStyle = g; c.fill(); c.strokeStyle = color; c.lineWidth = 2; c.stroke();
          beam(c, 0, 0, 0, -r, 2, "#ffeeb3ab");
          c.restore();
        }
      }
      glow(c, 0, 0, 92, color);
      circle(c, 0, 0, 32, "#ffeb9d");
      if (bloom) {
        c.lineWidth = 2; circle(c, 0, 0, 27, "#211631");
        for (let i = 0; i < 3; i++) {
          c.beginPath(); c.arc(0, 0, 94 + 96 * i, 0, tau);
          c.strokeStyle = "#fffddaaa"; c.stroke();
        }
      }
    }
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 80; i++) {
      const t = rand() * tau, r = rand() * 267;
      const x = Math.cos(t) * r, y = Math.sin(t) * r;
      circle(c, x, y, .6 + rand() * 2.4, color + "bd");
      if (i % 17 === 0) {
        beam(c, x - 7, y, x + 7, y, 1, ivory);
        beam(c, x, y - 12, x, y + 12, 1, ivory);
      }
    }
    return plate;
  }

  const ivory = "#fffbed";
  function vehicle(c, state, height, project, t, focus) {
    const cos = Math.cos(state.yaw), sin = Math.sin(state.yaw);
    const pos = (x, z) => ({x: state.x + x * cos + z * sin, z: state.z + x * sin - z * cos});
    const floor = height(state);
    const slopeX = (height(pos(4, 0)) - height(pos(-4, 0))) / 8;
    const slopeZ = (height(pos(0, 4)) - height(pos(0, -4))) / 8;
    const point = ([x, y, z]) => project(pos(x, z), floor + y + slopeX * x + slopeZ * z);
    const faces = [];
    function face(points, fill, stroke, bias = 0) {
      const vertices = points.map(point);
      faces.push({vertices, fill, stroke, depth: vertices.reduce((sum, p) => sum + p.depth, 0) / vertices.length + bias});
    }
    function box(x, y, z, w, h, d, top, rear, side) {
      const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
      const corners = [[l, y, a], [r, y, a], [r, y, b], [l, y, b]];
      const cap = corners.map(([u, v, n]) => [u, v + h, n]);
      face(cap, top, "#1a203450");
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        face([corners[i], corners[j], cap[j], cap[i]], i % 2 ? side : rear);
      }
    }
    const center = point([0, 0, 0]), scale = center.scale;
    c.save();
    c.translate(center.x, center.y);
    c.scale(1, .33);
    glow(c, 0, 0, 8 * scale, "#090618", .9);
    c.restore();
    // Rocker arms, tread belts and anodised hubs.
    for (const sign of [-1, 1]) {
      box(sign * 2.83, .95, 0, .63, .65, 8.4, "#858493", "#262331", "#33313e");
      for (const z of [-3.8, 0, 3.8]) {
        const u = sign * 3.79, floorY = height(pos(u,z)) - floor - slopeX * u - slopeZ * z;
        const y = 1.28 + floorY;
        box(sign * 3, y - .31, z, 1.3, .62, .7, "#93897b", "#222239", "#191d26");
        const rim = (a, width, r) => [u + width, y + Math.cos(a) * r, z + Math.sin(a) * r];
        const angle = state.travel / 1.28;
        for (let n = 0; n < 20; n++) {
          const a = n * tau / 20 + angle, b = a + tau / 20;
          const brightness = Math.round(17 + Math.max(0, Math.cos(a)) * 26);
          face([rim(a,-.84,1.28), rim(a,.84,1.28), rim(b,.84,1.28), rim(b,-.84,1.28)],
            "rgb(" + brightness + "," + (brightness + 2) + "," + (brightness + 12) + ")", "#090b18");
          for (const side of [-.84,.84]) {
            face([rim(a,side,1.28),rim(b,side,1.28),rim(b,side,.68),rim(a,side,.68)], "#181926");
            face([rim(a,side,.68),rim(b,side,.68),rim(b,side,.44),rim(a,side,.44)], "#9494a0");
            face([rim(a,side,.44),rim(b,side,.44),rim(a,side,0)], "#e08e44");
          }
        }
      }
    }
    box(0, 1, 0, 5.25, 1.08, 7.6, "#4b5562", "#252635", "#131726");
    box(0, 1.94, 0, 6.1, 1.6, 8.35, "#fff6e5", "#c3bbc2", "#8b8d9b");
    box(0, 3.47, .18, 5.86, .21, 7.9, "#e89742", "#a65324", "#91452c");
    box(0, 3.67, .1, 4.23, .2, 5.94, "#25304b", "#4e505a", "#66738a");
    for (let j = -2; j <= 2; j++) {
      box(0, 3.88, j * 1.1, 4.02, .02, .054, "#6c84ab", "#52688f", "#52688f");
    }
    box(0, 1.61, -4.28, 5.32, 1.33, .46, "#434451", "#171927", "#292530");
    for (const side of [-1,1]) {
      box(side * 2.09, 2.31, -4.59, .86, .25, .12, "#ffd4a0", "#ff7147", "#ac4122");
      box(side * 2.65, 3.64, 2.72, .57, .52, .86, "#e3e4e6", "#4a5061", "#6b6a74");
    }
    box(0, 2.26, -4.62, 1.88, .21, .1, "#8dffdb", "#5cfbd8", "#295d58");
    box(-.5, 3.9, .84, .36, 2.4, .38, "#dbd8c9", "#777688", "#2b3040");
    box(-.5, 6, .84, 2.3, .85, 1.05, "#fffbea", "#dfd5c5", "#a6a29f");
    box(-.5, 6.16, .26, 1.69, .46, .15, "#273143", "#162038", "#272c37");
    box(-.5, 6.31, .16, .83, .16, .06, "#86ffff", "#5de2fa", "#257a9a");
    box(2.38, 3.57, -2.18, .082, 3.56, .092, "#edeae4", "#4c4f5b", "#3a3d42");
    box(2.38, 7, -2.18, .21, .38, .22, "#ffcb81", "#ff8854", "#dd7656");
    c.lineWidth = Math.max(.65, scale * .037);
    faces.sort((a, b) => b.depth - a.depth);
    for (const f of faces) shape(c, f.vertices.map(p => [p.x, p.y]), f.fill, f.stroke);
    for (const x of [-2.07, 2.07]) {
      const light = point([x, 2.44, -4.69]);
      glow(c, light.x, light.y, scale * .88, "#ff6845", .69);
    }
    const head = point([-.5, 6.49, .13]);
    glow(c, head.x, head.y, .7 * scale, "#8cf4ff", .53);
    if (focus) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const g = c.createLinearGradient(head.x, head.y, focus.x, focus.y);
      g.addColorStop(0, "#74fff691"); g.addColorStop(1, "#98ffea19");
      shape(c, [[head.x,head.y],[focus.x - 2 * scale, focus.y],[focus.x + 2 * scale,focus.y]],g);
      beam(c, head.x, head.y, focus.x + Math.sin(t * 11) * scale, focus.y, scale * .084, "#8fffff");
      c.restore();
    }
  }

  function create(mission, area, screen, map) {
    const local = Traverse.basin(mission, area);
    const stage = Landscape.create(mission, screen, map, local);
    const c = screen.getContext("2d");
    const radar = map.getContext("2d");
    const rand = random(area.seed);
    const plates = area.sites.map(specimen);
    const stones = Array.from({length: 2950}, () => {
      const x = 512 + (rand() - .5) * 632, z = 512 + (rand() - .5) * 632;
      return {x,z,r: .12 + rand() ** 5 * 1.29, quartz: rand() < .057, lean: rand() - .5};
    });
    const flecks = Array.from({length: 132}, () => ({x: rand(), y: rand(), s: rand()}));
    const base = canvas(1,1);
    let width, height, sky, lastView = "", lastMap = "";
    const elevation = p => {
      const u = p.x - Math.floor(p.x), v = p.z - Math.floor(p.z);
      return mix(mix(local[cell(p.x,p.z)],local[cell(p.x + 1,p.z)],u),
        mix(local[cell(p.x,p.z + 1)],local[cell(p.x + 1,p.z + 1)],u),v);
    };
    function resize(w, h, ratio) {
      const dpr = ratio || Math.min(devicePixelRatio || 1, 2, 1450 / w, Math.sqrt(1280000 / (w*h)));
      stage.resize(w,h,dpr);
      width = base.width = screen.width;
      height = base.height = screen.height;
      sky = base.getContext("2d");
      lastView = lastMap = "";
    }
    function drawGround(s) {
      const yaw = s.yaw + s.orbit;
      const horizon = .435;
      const focal = Math.max(height * .53, Math.min(width * .686, height * 1.25));
      const cam = {x:s.x - 35 * Math.sin(yaw), z:s.z + 35 * Math.cos(yaw),
        horizon, yaw, altitude:elevation(s) + 35 * height * .275 / focal};
      stage.view(cam);
      stage.background();
      sky.drawImage(screen, 0, 0);
      // Cast tiny shadows and lay down outcrops in depth order.
      const visible = [];
      for (const rock of stones) {
        const p = stage.point(rock, elevation(rock));
        if (!p || p.x < -50 || p.x > width + 50 || p.y > height + 80 || p.depth < 12) continue;
        visible.push({p,rock});
      }
      visible.sort((a,b) => b.p.depth - a.p.depth);
      for (const {p, rock} of visible) {
        const {x, y} = p, r = rock.r * p.scale;
        sky.fillStyle = "#0f101c77";
        sky.beginPath(); sky.ellipse(x + r * .42, y, r * 1.23, r * .2, .04, 0, tau); sky.fill();
        if (rock.quartz) {
          prism(sky,x,y,r * .72,r * 2.5,rock.lean,area.color);
          prism(sky,x,y,r * .61,r * 1.5,rock.lean - .6,area.color);
        } else {
          shape(sky, [[x-r,y],[x-r*.38,y-r*.83],[x+r*.42,y-r*.71],[x+r,y],[x,y+.12*r]],"#292438ba");
          shape(sky, [[x-r,y],[x-r*.38,y-r*.83],[x+r*.42,y-r*.71],[x-r*.24,y-.52*r]],"#ffdbaf9e");
        }
      }
    }
    function chart(s, trail) {
      const key = [s.x,s.z,s.yaw,s.chosen,s.found.length].join(":");
      if (lastMap === key) return;
      lastMap = key;
      const r = map.width / 2, unit = (r - 14) / Traverse.radius;
      const at = v => r + unit * (v - 512);
      radar.fillStyle = "#07101b"; radar.fillRect(0,0,2*r,2*r);
      radar.save();
      radar.globalAlpha = .28;
      radar.drawImage(stage.chart, r-512*unit,r-512*unit,1024*unit,1024*unit);
      radar.restore();
      radar.strokeStyle = "#dcfbff4a";
      radar.lineWidth = 1.6;
      for (const dist of [75,150,220]) {
        radar.beginPath(); radar.arc(r,r,dist*unit,0,tau); radar.stroke();
      }
      beam(radar,r,0,r,2*r,1,"#dcfbff4a"); beam(radar,0,r,2*r,r,1,"#dcfbff4a");
      radar.beginPath(); trail.forEach(p=>radar.lineTo(at(p.x),at(p.z)));
      radar.strokeStyle = "#e4ffff80"; radar.lineWidth = 3; radar.stroke();
      const current = area.sites[s.chosen];
      radar.setLineDash([5,7]);
      beam(radar,at(s.x),at(s.z),at(current.x),at(current.z),2.5,"#ffb364");
      radar.setLineDash([]);
      for (const site of area.sites) {
        if (!Traverse.unlocked(s,site.id)) continue;
        const x = at(site.x), y = at(site.z);
        if (site.id === s.chosen) {
          radar.strokeStyle="#ffb364"; radar.lineWidth=3;
          radar.beginPath();radar.arc(x,y,16,0,tau);radar.stroke();
        }
        circle(radar,x,y,9,"#081022");
        circle(radar,x,y,s.found.includes(site.id) ? 4 : 7,site.color);
      }
      radar.save();
      radar.translate(at(s.x),at(s.z));radar.rotate(s.yaw);
      shape(radar,[[0,-16],[11,11],[0,7],[-11,11]],"#ffffff","#0c1023");
      radar.restore();
    }

    function draw(s, time, trail, scanning) {
      const key = [s.x, s.z, s.yaw, s.orbit].join(":");
      if (key !== lastView) { drawGround(s); lastView = key; }
      c.drawImage(base, 0, 0);
      const complete = s.found.length === area.sites.length;
      c.save();
      c.globalCompositeOperation = "screen";
      const intensity = (.12 + s.found.length * .05) * area.grain;
      // Spectral ribbons grow brighter as the rover recovers the melody.
      if (s.found.length >= 2) {
        for (let i = 0; i < 64; i++) {
          const f = i/64;
          const a = time * .21 + s.yaw;
          c.beginPath();
          for (let j = 0; j <= 52; j++) {
            const x = j/52;
            const y = .118 + .105*f + .04*Math.sin(9*x+a) + .07*Math.sin(4*x+f*.9-a);
            c.lineTo(x*width, y*height);
          }
          c.globalAlpha = Math.sin(Math.PI * f) * intensity * (complete ? .18 : .07);
          c.lineWidth = height*.006;
          c.strokeStyle = complete && i % 2 ? "#ffae63" : area.color;
          c.stroke();
        }
      }
      for (const particle of flecks) {
        const x = (particle.x + time * (.003 + .009 * particle.s) + 1) % 1 * width;
        const y = (.24 + .65 * particle.y + .016 * Math.sin(particle.x * 84 + time)) * height;
        c.globalAlpha = (.26 + .3*Math.sin(time*area.pulse + particle.y*115)) * area.grain + .14;
        circle(c,x,y,Math.max(.5,particle.s*1.7*width/1000),area.color);
      }
      c.restore();

      for (const p of trail.slice(-85)) {
        for (const side of [-1,1]) {
          const off = side * 3.8;
          const w = {x:p.x + off*Math.cos(p.yaw),z:p.z + off*Math.sin(p.yaw)};
          const a = stage.point(w,elevation(w)+.06);
          if (!a || a.y > height) continue;
          c.fillStyle = "#19112664";
          c.fillRect(a.x - .72*a.scale, a.y, 1.44*a.scale, Math.max(1,.17*a.scale));
        }
      }
      let focus, target;
      const objects = [];
      for (const site of area.sites) {
        if (!Traverse.unlocked(s,site.id)) continue;
        const p = stage.point(site,elevation(site));
        if (!p || p.depth < 10) continue;
        const analyzed = s.found.includes(site.id);
        const size = p.scale * (site.id === 6 ? 18 : 12.5);
        if (site.id === s.chosen) {
          target = {x:p.x/width,y:(p.y-size*.98)/height};
          focus = {x:p.x,y:p.y-size*.48};
        }
        if (p.x < -size || p.x > width+size) continue;
        objects.push({p,site,size,analyzed});
      }
      objects.sort((a,b) => b.p.depth-a.p.depth);
      const drawVehicle = () => vehicle(c,s,elevation,stage.point,time, scanning ? focus : null);
      let vehicleDrawn = false;
      for (const {p,site,size,analyzed} of objects) {
        if (p.depth < 35 && !vehicleDrawn) { drawVehicle(); vehicleDrawn = true; }
        const y = p.y - .91*size - (site.id === 3 || site.id === 6 ? Math.sin(time*2)*size*.035 : 0);
        c.save();
        c.fillStyle = "#17132697";
        c.beginPath();c.ellipse(p.x,p.y,size*.41,size*.06,0,0,tau);c.fill();
        if (site.id === s.chosen || analyzed) {
          const r = size * (.6 + .032 * Math.sin(time*area.pulse));
          c.beginPath(); c.ellipse(p.x,p.y,r,r*.17,0,0,tau);
          c.strokeStyle = analyzed ? "#7beadb" : "#ffe2aa"; c.lineWidth = 1.3; c.stroke();
        }
        c.globalCompositeOperation = "screen";
        glow(c,p.x,p.y,size*.66,site.color,analyzed ? .75 : .44);
        c.restore();
        c.drawImage(plates[site.id],p.x-size*.5,y,size,size);
        if (!analyzed) {
          const r = Math.max(9, size * .14);
          glow(c, p.x, y+size*.48,r,site.color,.32+.22*Math.cos(time*2));
        }
      }
      if (!vehicleDrawn) drawVehicle();
      chart(s,trail);
      return target;
    }
    return {resize, draw, plates, pick: (x,z) => stage.pick(x,z), elevation};
  }

  return {create};
})();
