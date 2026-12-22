(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const screen = $("terrain"), map = $("map");
  const ctx = screen.getContext("2d"), grid = map.getContext("2d");
  const input = window.deepfieldMission;
  const embedded = !!input;
  const {labels, distance, code} = Survey;
  const {clamp, mix, coords, size} = Terrain;
  const gold = "#ffab62", mint = "#8cf4e1", ivory = "#fff7e8";
  const tau = 2 * Math.PI;
  const held = new Set();
  let mission, renderer, stations, choice, landed, planned, selected;
  let camera, drag, toast, sweep, sweepFrame, flight, moving, crystalFrame;
  let sound, output, muted = false, expanded = false;
  let reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const action = $("advance").querySelector("span");
  const km = meters => (meters / 1000).toFixed(2) + " km";
  const elevation = point => Math.round(renderer.map[code(point)] * 10);
  const landing = () => stations.length === 3 && !landed;
  const estimate = () => Survey.locate(stations);
  const source = () => {
    const p = estimate();
    return {x: Math.round(p.x), z: Math.round(p.z)};
  };
  const reading = i => stations[i] ? km(stations[i].range * 10) : "—";
  const active = () => landing() ? choice : stations.length;
  const candidates = () => landing() ? mission.candidates : planned;

  function send(type, value) {
    if (embedded) parent.postMessage({type: "deepfield:" + type, stage: "land", value}, "*");
  }

  function save() {
    send("draft", {...Survey.snapshot(mission, stations, choice, landed), rover: rover.draft(), outpost: outpost.draft()});
  }

  function notice(message) {
    clearTimeout(toast);
    $("notice").textContent = message;
    toast = setTimeout(() => { $("notice").textContent = ""; }, 2750);
  }

  function ping(note, spread = 0) {
    if (muted || !window.AudioContext) return;
    try {
      if (!sound) {
        sound = new AudioContext();
        output = sound.createGain();
        output.connect(sound.destination);
      }
      sound.resume().catch(() => {});
      const t = sound.currentTime;
      for (let i = 0; i < 3; i++) {
        const wave = sound.createOscillator(), gain = sound.createGain();
        const begin = t + .095 * i;
        wave.frequency.value = note * [1, 1.5, 2][i];
        gain.gain.setValueAtTime(.0001, begin);
        gain.gain.exponentialRampToValueAtTime(.091 / (1 + i), begin + .017);
        gain.gain.exponentialRampToValueAtTime(.0001, begin + 1.22);
        wave.connect(gain);
        if (sound.createStereoPanner) {
          const pan = sound.createStereoPanner();
          pan.pan.value = clamp(spread, -1, 1);
          gain.connect(pan).connect(output);
        } else gain.connect(output);
        wave.start(begin);
        wave.stop(begin + 1.25);
      }
    } catch { /* The visual ranging instrument also works without audio. */ }
  }

  function ring(c, x, y, r, color, fill = false) {
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, tau);
    if (fill) { c.fillStyle = color; c.fill(); }
    else { c.strokeStyle = color; c.stroke(); }
  }

  function bounds() {
    // Magnify the candidate field once surveying is complete, keeping
    // custom receivers on the chart even when placed near opposite edges.
    if (!landing()) return {x: 0, z: 0, span: size};
    const focus = [...stations, ...mission.candidates];
    const xs = focus.map(p => p.x), zs = focus.map(p => p.z);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...zs), bottom = Math.max(...zs);
    const span = Math.min(size, Math.max(right - left, bottom - top, 246) + 200);
    return {span, x: clamp((right + left - span) / 2, 0, size - span),
      z: clamp((top + bottom - span) / 2, 0, size - span)};
  }

  function drawChart() {
    const field = bounds();
    const w = map.width, unit = w / field.span;
    $("span").textContent = km(field.span * 10);
    grid.fillStyle = "#090e19";
    grid.fillRect(0, 0, w, w);
    grid.globalAlpha = .6;
    grid.drawImage(renderer.chart, -field.x * unit, -field.z * unit, size * unit, size * unit);
    grid.globalAlpha = 1;
    grid.lineWidth = 1;
    grid.strokeStyle = "#ebfbff47";
    grid.beginPath();
    for (let i = 1; i < 8; i++) {
      const p = i * w / 8;
      grid.moveTo(p, 0); grid.lineTo(p, w);
      grid.moveTo(0, p); grid.lineTo(w, p);
    }
    grid.stroke();

    grid.save();
    grid.translate(-field.x * unit, -field.z * unit);
    const heading = camera.yaw - Math.PI / 2;
    const sx = camera.x * unit, sy = camera.z * unit;
    grid.fillStyle = "#ffffff2b";
    grid.beginPath(); grid.moveTo(sx, sy);
    grid.arc(sx, sy, 105, heading - .6, heading + .6);
    grid.closePath(); grid.fill();
    grid.save();
    grid.translate(sx, sy);
    grid.rotate(camera.yaw);
    grid.fillStyle = ivory;
    grid.beginPath(); grid.moveTo(0, -15); grid.lineTo(10, 12); grid.lineTo(0, 7); grid.lineTo(-10, 12);
    grid.closePath(); grid.fill();
    grid.restore();

    grid.lineWidth = 3.2;
    for (const p of stations) {
      ring(grid, p.x * unit, p.z * unit, p.range * unit, "#a0ffee");
      if (sweep && sweep.point === p) ring(grid, p.x * unit, p.z * unit, sweep.t * p.range * unit, "#ffffff99");
    }
    const path = landed ? [...stations, source()] : stations;
    grid.beginPath();
    path.forEach(p => grid.lineTo(p.x * unit, p.z * unit));
    grid.setLineDash([8, 8]);
    grid.strokeStyle = "#ffe3b8ad";
    grid.stroke();
    grid.setLineDash([]);
    grid.textAlign = "center";
    grid.textBaseline = "middle";
    function marker(p, label, color, radius) {
      const x = p.x * unit, y = p.z * unit;
      ring(grid, x, y, radius + 2, "#070914", true);
      ring(grid, x, y, radius, color, true);
      if (!label) return;
      grid.font = "bold " + Math.round(radius * 1.28) + "px monospace";
      grid.fillStyle = "#0d1320"; grid.fillText(label, x, y);
    }
    if (landing()) {
      stations.forEach(p => marker(p, "", mint, 6));
      mission.candidates.forEach((p, i) => marker(p, String(i + 1), i === choice ? gold : ivory, 17));
    } else {
      planned.forEach((p, i) => marker(p, labels[i], i === active() ? gold : stations[i] ? mint : ivory, 16));
      if (landed) marker(source(), "✦", gold, 20);
    }
    grid.restore();
    grid.textAlign = "left";
    grid.fillStyle = ivory;
    grid.font = "bold 27px monospace";
    grid.fillText("N ↑", 20, 36);
  }

  // The shard is drawn in the same perspective as the beacon location.
  // Its six faces follow a single rotating axis and cast light on the ground.
  function artifact(c, point, scale, time) {
    const {x, y} = point;
    const radius = scale * 24;
    const height = radius * 3.8;
    const pulse = Math.sin(time * .003);
    c.save();
    c.translate(x, y);
    c.globalCompositeOperation = "screen";
    const glow = c.createRadialGradient(0, -height, 0, 0, -height, height * 2.4);
    glow.addColorStop(0, "#adfff4cf");
    glow.addColorStop(.33, "#60ead659");
    glow.addColorStop(1, "#3070de00");
    c.fillStyle = glow;
    c.fillRect(-height * 2.4, -height * 3.4, height * 4.8, height * 4.8);
    c.lineWidth = Math.max(1, scale);
    for (let i = 0; i < 4; i++) {
      const a = 1 + .78 * i + pulse * .12;
      c.strokeStyle = "rgba(144,255,232," + (1 - .19 * i) + ")";
      c.beginPath(); c.ellipse(0, 0, radius * a, radius * a * .24, 0, 0, tau); c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    c.translate(0, -height + 3 * scale * pulse);
    const phase = time * .00041;
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6 + phase, b = a + tau / 6;
      if (Math.sin((a + b) / 2) < 0) continue;
      for (const direction of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, direction * radius * (direction < 0 ? 3 : 2.1));
        c.lineTo(radius * Math.cos(a), radius * .29 * Math.sin(a));
        c.lineTo(radius * Math.cos(b), radius * .29 * Math.sin(b));
        c.closePath();
        c.fillStyle = "hsl(" + (172 + 18 * Math.cos(a)) + " 74% " +
          (54 + 22 * Math.cos(b) - direction * 17) + "%)";
        c.fill(); c.strokeStyle = "#c8fff1bd"; c.stroke();
      }
    }
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 35; i++) {
      const f = (i * .377 + time * .00018) % 1;
      c.globalAlpha = Math.sin(f * Math.PI) * .8;
      const r = radius * (1 + Math.cos(i) * .7 + 1.3 * f);
      ring(c, r * Math.sin(i * 71 + phase), height * (1 - 2 * f), scale * 1.3, mint, true);
    }
    c.restore();
  }

  function updateMarkers() {
    const w = screen.clientWidth, h = screen.clientHeight;
    Array.from($("marks").children).forEach((el, i) => {
      const p = renderer.project(code(candidates()[i]));
      if (!p) { el.hidden = true; return; }
      const x = p.x * w / screen.width, y = p.y * h / screen.height;
      const pole = Math.min(w < 700 ? 20 : 44, h * .045);
      const top = y - pole - (w < 700 ? 16 : 20);
      el.hidden = x < 20 || x > w - 20 || top < 34 || top > h - 40;
      el.style.left = x + "px";
      el.style.top = top + "px";
      el.style.setProperty("--pole", pole + "px");
    });
  }

  function render(now = performance.now()) {
    renderer.background();
    const scale = screen.width / screen.clientWidth;
    if (landed) {
      const p = renderer.project(code(source()));
      if (p) artifact(ctx, p, Math.min(screen.width / 870, screen.height / 700), reduced ? 0 : now);
    } else if (sweep) {
      const p = renderer.project(code(sweep.point));
      if (p) {
        ctx.save();
        ctx.globalAlpha = 1 - sweep.t;
        ctx.lineWidth = 2 * scale;
        ctx.strokeStyle = mint;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, (20 + sweep.t * 200) * scale, (5 + sweep.t * 45) * scale, 0, 0, tau);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function view() {
    renderer.view(camera);
    render();
    drawChart();
    updateMarkers();
    const bearing = Math.round((camera.yaw * 180 / Math.PI % 360 + 360) % 360) % 360;
    $("readout").textContent = "HDG " + String(bearing).padStart(3, "0") + "°  /  " +
      Math.round(camera.lift * 10) + " m  ·  Drag to look around";
  }

  // A newly mounted srcdoc frame can have an empty layout box until its
  // first paint. Window resize is not guaranteed when that box becomes visible.
  let width, height, scale;
  function sizeTerrain() {
    width = screen.clientWidth;
    height = screen.clientHeight;
    scale = devicePixelRatio;
    renderer.resize(width || innerWidth || 390, height || innerHeight || 720);
  }

  function resize() {
    if (!renderer) return;
    sizeTerrain();
    view();
  }

  function onLayout() {
    if (!renderer || !screen.clientWidth || !screen.clientHeight) return;
    if (screen.clientWidth !== width || screen.clientHeight !== height || devicePixelRatio !== scale) resize();
  }

  function home() {
    const pose = Terrain.home();
    if (innerWidth < 700) {
      pose.horizon = innerHeight < 710 ? .385 : .402;
      pose.lift = 71;
    }
    return pose;
  }

  function approach() {
    const p = source();
    return {x: p.x, z: p.z + 221, yaw: 0, horizon: .335, lift: 74, target: p};
  }

  function stopFlight() {
    cancelAnimationFrame(flight);
    cancelAnimationFrame(crystalFrame);
    cancelAnimationFrame(moving);
    held.clear();
  }

  function animateShard() {
    cancelAnimationFrame(crystalFrame);
    if (reduced || !landed) return;
    let last = 0;
    const tick = t => {
      if (t - last >= 40) { render(t); last = t; }
      crystalFrame = requestAnimationFrame(tick);
    };
    crystalFrame = requestAnimationFrame(tick);
  }

  function fly(destination) {
    stopFlight();
    const from = camera, at = performance.now();
    if (reduced) { camera = destination; view(); return; }
    const tick = t => {
      const f = clamp((t - at) / 1250);
      const v = f * f * (3 - 2 * f);
      camera = {...destination, x: mix(from.x, destination.x, v), z: mix(from.z, destination.z, v),
        yaw: mix(from.yaw, destination.yaw, v), horizon: mix(from.horizon, destination.horizon, v),
        lift: mix(from.lift, destination.lift, v) + 26 * Math.sin(f * Math.PI)};
      view();
      if (f < 1) flight = requestAnimationFrame(tick);
      else animateShard();
    };
    flight = requestAnimationFrame(tick);
  }

  function pulse(point) {
    cancelAnimationFrame(sweepFrame);
    if (reduced) return;
    const began = performance.now();
    const tick = now => {
      const t = clamp((now - began) / 850);
      sweep = t < 1 ? {point, t} : null;
      drawChart();
      render();
      if (t < 1) sweepFrame = requestAnimationFrame(tick);
    };
    sweepFrame = requestAnimationFrame(tick);
  }

  function focus(point) {
    camera = {x: point.x, z: clamp(point.z + 260, 0, 1023), yaw: 0, lift: 69, horizon: .355, target: point};
    if (point.z > 760) {
      camera.z = point.z - 260;
      camera.yaw = Math.PI;
    }
    view();
  }

  function resetPlan() {
    planned = [...stations];
    while (planned.length < 3) planned.push(Survey.suggestion(mission, planned));
    selected = false;
  }

  function targetAt(point) {
    if (landed || landing()) return;
    const issue = Survey.issue(stations, point);
    if (issue) { notice(issue); return; }
    planned[stations.length] = point;
    selected = true;
    for (let n = stations.length + 1; n < 3; n++) {
      planned[n] = Survey.suggestion(mission, planned.slice(0, n));
    }
    refresh();
    notice("Site " + labels[stations.length] + " moved · " + elevation(point) + " m");
  }

  function scan() {
    const p = planned[stations.length];
    const issue = Survey.issue(stations, p);
    if (issue) { notice(issue); return; }
    const measure = Survey.sample(mission, stations, p);
    stations.push(measure);
    ping(255 + 194 / (1 + measure.range / 120), (measure.x - 512) / 512);
    resetPlan();
    if (landing()) {
      camera = home();
      choice = 0;
    }
    refresh();
    pulse(measure);
    save();
  }

  function select(i) {
    choice = i;
    refresh();
    save();
  }

  function land() {
    const residual = distance(mission.candidates[choice], estimate());
    if (residual > 1) {
      ping(119);
      notice("Zone " + (choice + 1) + " misses by " + km(residual * 10) + ". Try the intersection of the rings.");
      return;
    }
    ping(523.25);
    landed = true;
    setExpanded(false);
    refresh();
    fly(approach());
    save();
  }

  function activate(i) {
    if (landed) return;
    if (landing()) { select(i); return; }
    if (i < stations.length) { focus(stations[i]); return; }
    if (i !== stations.length) {
      const p = planned[i];
      targetAt(p);
    }
    scan();
  }

  function undo() {
    stopFlight();
    if (landed) landed = false;
    else if (selected) resetPlan();
    else if (stations.length) stations.pop();
    resetPlan();
    camera = home();
    setExpanded(false);
    refresh();
    save();
  }

  function refresh() {
    const count = stations.length;
    $("sites").classList.toggle("choosing", landing());
    $("step").textContent = landed ? "Source recovered" : landing() ? "03 / 03  ·  Ranges locked" : "Ranging  /  0" + count + " of 03";
    $("goal").textContent = landed ? "Signal " + mission.code + " located" : landing() ? "Choose a landing zone" : "Locate the transmitter";
    $("hint").textContent = landed
      ? elevation(source()) + " m elevation · " + mission.message
      : landing()
        ? "Find the zone where all three rings meet. Enlarge the map to inspect the fix."
        : "Scan three sites to trace the signal. Use the markers or tap terrain to move the next receiver.";
    action.textContent = landed ? embedded ? "Create story" : "Save report" : landing()
      ? "Land at " + (choice + 1) : "Scan site " + labels[count];
    $("sites").hidden = landed;
    $("deployments").hidden = !landed;
    $("report").hidden = !landed;
    $("report").textContent = embedded ? "Save report" : "Save photo";
    $("undo").disabled = !count && !selected;
    $("undo").textContent = landed ? "Lift off" : "Undo";
    $("sites").replaceChildren();
    $("marks").replaceChildren();
    for (let i = 0; i < 3; i++) {
      const el = document.createElement("button");
      const label = document.createElement("small"), value = document.createElement("b");
      const name = landing() ? String(i + 1) : labels[i];
      label.textContent = (landing() ? "Zone " : "Site ") + name;
      value.textContent = landing() ? (i === choice ? "Selected" : "Choose") : reading(i);
      el.append(label, value);
      el.className = i === active() ? "active" : stations[i] && !landing() ? "done" : "";
      el.disabled = landed;
      el.setAttribute("aria-label", landing() ? "Select zone " + name : stations[i]
        ? "Inspect site " + name + ", range " + reading(i) : "Scan at marker " + name);
      if (landing()) el.setAttribute("aria-pressed", i === choice);
      el.onclick = () => { activate(i); if (landing()) $("sites").children[i].focus({preventScroll: true}); };
      $("sites").append(el);
      if (landed) continue;
      const mark = document.createElement("button");
      mark.className = "mark " + el.className;
      mark.textContent = name;
      mark.setAttribute("aria-label", el.getAttribute("aria-label"));
      mark.onclick = () => activate(i);
      $("marks").append(mark);
    }
    view();
  }

  function setExpanded(open) {
    expanded = open;
    document.body.classList.toggle("expanded", open);
    $("enlarge").setAttribute("aria-pressed", open);
    const label = open ? "Shrink map" : "Enlarge map";
    $("enlarge").title = label;
    $("enlarge").setAttribute("aria-label", label);
  }

  // Re-render the actual landing camera at print aspect ratio instead of
  // stretching a narrow phone viewport. No labels from the HUD enter the photo.
  function photograph() {
    const old = camera;
    try {
      renderer.resize(1000, 600, 1);
      camera = approach();
      renderer.view(camera);
      render(0);
      for (const quality of [.9, .74, .55, .33, .12]) {
        const photo = screen.toDataURL("image/jpeg", quality);
        if (photo.startsWith("data:image/jpeg;base64,") && photo.length < 590000) return photo;
      }
      throw new Error("Unable to encode landing photograph");
    } finally {
      camera = old;
      resize();
    }
  }

  function download(name, url) {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }

  function exportReport(submit = false) {
    if (!landed) return;
    let record;
    try {
      record = Survey.report(mission, stations, renderer.map, outpost.cover() || rover.cover() || photograph());
      record.samples = rover.samples();
      const station = outpost.report();
      if (station) record.outpost = station;
    } catch {
      notice("Could not save the landscape. Retry in a browser with canvas image export.");
      return;
    }
    if (submit && embedded) { send("complete", record); return; }
    const payload = {version: 1, planet: mission.planet, code: mission.code,
      frequency: mission.frequency, message: mission.message,
      rangesMeters: stations.map(p => Math.round(p.range * 10)), ...record};
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type: "application/json"}));
    download("deepfield-landing.json", url);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function open(data) {
    stopFlight();
    cancelAnimationFrame(sweepFrame);
    sweep = null;
    mission = Survey.create(data);
    renderer = Landscape.create(mission, screen, map);
    ({stations, choice, landed} = Survey.restore(mission, data.draft));
    rover.setup(mission, data);
    outpost.setup(mission, data);
    const demo = !embedded && ["#rover","#outpost"].includes(location.hash) && !data.name;
    if (demo) {
      for (const p of mission.sites) stations.push(Survey.sample(mission, stations, p));
      choice = mission.candidates.indexOf(mission.source);
      landed = true;
    }
    resetPlan();
    camera = landed ? approach() : home();
    $("world").textContent = mission.planet;
    $("title").textContent = mission.title;
    $("code").textContent = mission.code;
    $("frequency").textContent = mission.frequency.toFixed(6) + " MHz";
    $("message").textContent = "Intercept " + mission.code + " — “" + mission.message + "”";
    $("name").value = mission.name;
    $("candidate").value = String(mission.index);
    $("notice").textContent = "";
    setExpanded(false);
    sizeTerrain();
    refresh();
    animateShard();
    if (landed && ((demo && location.hash === "#outpost") || data.draft?.outpost?.active)) outpost.begin();
    else if (landed && (demo || data.draft?.rover?.active)) rover.enter();
  }

  function travel(seconds) {
    const delta = (a, b) => Number(held.has(a)) - Number(held.has(b));
    const yaw = camera.yaw + delta("ArrowRight", "ArrowLeft") * seconds * .87;
    const d = delta("w", "s") * seconds * 96;
    camera = {yaw, x: clamp(camera.x + Math.sin(yaw) * d, 0, 1023),
      z: clamp(camera.z - Math.cos(yaw) * d, 0, 1023),
      horizon: clamp(camera.horizon + delta("ArrowUp", "ArrowDown") * seconds * .42, .14, .72),
      lift: clamp(camera.lift + delta("+", "-") * seconds * 83, 19, 213)};
    view();
  }

  function hold(key) {
    cancelAnimationFrame(flight);
    if (held.has(key)) return;
    held.add(key);
    if (held.size > 1) return;
    cancelAnimationFrame(moving);
    travel(.12);
    let last = performance.now();
    const tick = t => {
      if (!held.size) return;
      if (t - last > 22) { travel(Math.min(.065, (t - last) / 1000)); last = t; }
      moving = requestAnimationFrame(tick);
    };
    moving = requestAnimationFrame(tick);
  }

  function uv(e, el) {
    const b = el.getBoundingClientRect();
    return {u: (e.clientX - b.left) / b.width, v: (e.clientY - b.top) / b.height};
  }
  screen.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    if (expanded) { setExpanded(false); return; }
    cancelAnimationFrame(flight);
    screen.setPointerCapture(e.pointerId);
    $("hover").hidden = true;
    drag = {x: e.clientX, y: e.clientY, yaw: camera.yaw, horizon: camera.horizon, moved: false};
  };
  screen.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!drag) {
      if (e.pointerType !== "mouse" || expanded) return;
      const {u, v} = uv(e, screen);
      const key = renderer.pick(u, v);
      $("hover").hidden = key < 0;
      if (key >= 0) {
        $("hover").textContent = Math.round(renderer.map[key] * 10) + " m · " +
          (renderer.map[key] < .1 ? renderer.bio.sea : renderer.map[key] < 32 ? renderer.bio.mid : renderer.bio.peak);
        $("hover").style.left = Math.min(innerWidth - 203, e.clientX + 12) + "px";
        $("hover").style.top = Math.max(7, e.clientY - 40) + "px";
      }
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    camera.yaw = drag.yaw - dx * 2.2 / screen.clientWidth;
    camera.horizon = clamp(drag.horizon + dy / screen.clientHeight, .14, .72);
    view();
  };
  screen.onpointerleave = () => { $("hover").hidden = true; };
  screen.onpointerup = e => {
    if (!drag || !e.isPrimary) return;
    if (!drag.moved && !landing() && !landed) {
      const {u, v} = uv(e, screen), key = renderer.pick(u, v);
      if (key >= 0) targetAt(coords(key));
      else notice("Choose a point on the ground.");
    }
    drag = null;
  };
  screen.onpointercancel = () => { drag = null; };
  map.onclick = e => {
    const {u, v} = uv(e, map);
    const field = bounds();
    const point = {x: clamp(Math.floor(field.x + u * field.span), 0, 1023),
      z: clamp(Math.floor(field.z + v * field.span), 0, 1023)};
    if (landing()) {
      const d = mission.candidates.map(p => distance(p, point));
      const closest = d.indexOf(Math.min(...d));
      if (d[closest] < 80) { select(closest); setExpanded(false); }
      else setExpanded(!expanded);
    } else if (!landed && expanded) {
      targetAt(point);
      setExpanded(false);
    } else setExpanded(!expanded);
  };
  $("enlarge").onclick = () => setExpanded(!expanded);
  $("undo").onclick = undo;
  $("home").onclick = () => {
    stopFlight();
    camera = landed ? approach() : home();
    view();
    animateShard();
  };
  $("audio").onclick = () => {
    muted = !muted;
    if (output) output.gain.value = muted ? 0 : 1;
    $("audio").setAttribute("aria-pressed", muted);
  };
  $("reduced").checked = reduced;
  $("reduced").onchange = () => {
    reduced = $("reduced").checked;
    if (reduced) { cancelAnimationFrame(sweepFrame); sweep = null; }
    $("home").click();
  };
  $("help").onclick = () => $("guide").showModal();
  $("new").onclick = () => $("mission").showModal();
  $("settings").onsubmit = e => {
    e.preventDefault();
    $("mission").close();
    open({name: $("name").value, discover: {index: +$("candidate").value}});
  };
  document.querySelectorAll(".close").forEach(el => { el.onclick = () => el.closest("dialog").close(); });
  $("advance").onclick = () => {
    setExpanded(false);
    if (landed) exportReport(true);
    else if (landing()) land();
    else scan();
  };
  $("report").onclick = () => embedded ? exportReport() : download("deepfield-surface.jpg", photograph());
  for (const button of document.querySelectorAll("[data-key]")) {
    const k = button.dataset.key;
    button.onpointerdown = e => { button.setPointerCapture(e.pointerId); hold(k); };
    button.onlostpointercapture = () => held.delete(k);
    button.onclick = e => { if (!e.detail) { hold(k); held.delete(k); } };
  }
  const keyName = e => e.key === "=" ? "+" : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  addEventListener("keydown", e => {
    if (rover.active() || outpost.active() || document.querySelector("dialog[open]")) return;
    const key = keyName(e);
    if (key === "Escape" && expanded) setExpanded(false);
    else if ((e.metaKey || e.ctrlKey) && key === "z") $("undo").click();
    else if (e.altKey || e.ctrlKey || e.metaKey) return;
    else if (["w","s","+","-","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) hold(key);
    else if (key === "Home") $("home").click();
    else if (key === "Enter" && !e.repeat && !e.target.closest("button,a")) $("advance").click();
    else if (key === "m" && !e.repeat) setExpanded(!expanded);
    else if (/^[1-3]$/.test(key) && landing()) select(+key - 1);
    else return;
    e.preventDefault();
  });
  addEventListener("keyup", e => held.delete(keyName(e)));
  addEventListener("blur", () => { held.clear(); drag = null; });
  addEventListener("resize", onLayout);
  new ResizeObserver(onLayout).observe(screen);
  if (embedded) {
    document.body.classList.add("embedded");
    $("new").hidden = $("brand").hidden = $("hub").hidden = true;
  }
  const host = {
    onRoverPhoto: () => outpost.clearCover(),
    embedded, save, ping, download, finish: () => exportReport(true),
    enter() { stopFlight(); setExpanded(false); camera = approach(); },
    exit() { sizeTerrain(); refresh(); animateShard(); },
    reduced: () => reduced, muted: () => muted,
    reduce(value) { reduced = $("reduced").checked = value; },
  };
  const rover = Rover.create(host);
  const outpost = Outpost.create(host);
  open(input || {});
})();
