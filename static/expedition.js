// The expedition owns its camera, per-world editing history and transport.
// The concert owns the AudioContext, URL and portable document.
const Expedition = (() => {
  function create(host) {
    const $ = id => document.getElementById(id);
    const root = $("expedition"), screen = $("terrain"), radar = $("radar");
    const tip = $("surface-tip"), defaultHint = $("hint").textContent;
    const {wrap, clamp, mix, limit} = Terrain;
    const keys = new Set();
    const directions = new Set(["w", "a", "s", "d", "+", "-", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
    const histories = Array.from({length: 5}, () => []);
    let routes = Array(5).fill(null);
    let world = null, scene, renderer, path, pose, selected, drag;
    let source, audition, clock, started, clip, revision = 0;
    let elapsed = 0, pending = false, moveFrame, playFrame, dropFrame, signalTimer;

    function signal(text) {
      clearTimeout(signalTimer);
      $("signal").textContent = text;
      signalTimer = setTimeout(() => { $("signal").textContent = ""; }, 2700);
    }

    function describe(key) {
      return Terrain.describe(renderer.map, key, scene);
    }
    function readout(key) {
      const {type, height, note} = describe(key);
      return type + " · " + Math.round(height * 10) + " m · " + note.label;
    }

    function transport() {
      $("fly").disabled = !path.length || pending;
      root.classList.toggle("flying", !!source);
      if (!source) $("hint").textContent = defaultHint;
      $("fly").querySelector("span").textContent = source ? "Pause" : elapsed > 0 ? "Resume" : "Play route";
    }

    function draw(progress = null) {
      tip.hidden = true;
      renderer.draw(path, selected, progress);
      if (source) {
        $("hint").textContent = "Beacon " + (selected + 1) + " of " + path.length
          + " · " + scene.score.voice + " · " + scene.score.bpm + " BPM";
      }
      $("probe").textContent = readout(source && selected >= 0 ? path[selected] : renderer.center());
      Array.from($("flight-notes").children).forEach((tile, i) => {
        if (i === selected) {
          tile.setAttribute("aria-current", "true");
          tile.style.setProperty("--passed", progress == null ? "0%" : (progress * 100) + "%");
        } else tile.removeAttribute("aria-current");
      });
    }

    function view() {
      renderer.view(pose);
      draw();
    }

    function paintScore() {
      $("count").textContent = path.length + " / " + limit;
      $("undo-point").disabled = !histories[world].length;
      $("remove-point").disabled = selected < 0;
      $("clear-path").disabled = !path.length;
      $("plant").disabled = path.length >= limit;
      const buttons = Array.from({length: limit}, (_, i) => {
        if (i >= path.length) {
          const empty = document.createElement("div");
          empty.textContent = "·";
          empty.setAttribute("aria-hidden", "true");
          return empty;
        }
        const point = describe(path[i]);
        const el = document.createElement("button");
        const n = document.createElement("small"), b = document.createElement("b"), bar = document.createElement("i");
        n.textContent = "0" + (i + 1);
        b.textContent = point.note.label;
        bar.style.height = Math.min(57, 12 + point.height * .44) + "%";
        el.append(n, b, bar);
        el.title = "Visit beacon " + (i + 1) + " · " + readout(path[i]);
        el.setAttribute("aria-label", el.title);
        el.onclick = () => visit(i);
        return el;
      });
      $("flight-notes").replaceChildren(...buttons);
      transport();
      draw();
    }

    function kill(node) {
      if (!node) return;
      node.onended = null;
      node.stop();
      node.disconnect();
    }

    function pause(reset) {
      revision++;
      pending = false;
      cancelAnimationFrame(playFrame);
      if (source) elapsed = Math.max(0, clock.currentTime - started);
      kill(source);
      kill(audition);
      source = audition = null;
      if (reset) elapsed = 0;
      if (path) transport();
    }

    function interrupt() {
      cancelAnimationFrame(dropFrame);
      if (source || audition || pending || elapsed) pause(true);
    }

    function synth(audio, gain, data) {
      const sound = audio.createBuffer(2, data.left.length, data.sampleRate);
      sound.copyToChannel(data.left, 0);
      sound.copyToChannel(data.right, 1);
      const node = audio.createBufferSource();
      node.buffer = sound;
      node.connect(gain);
      return node;
    }

    async function preview(key) {
      const token = ++revision;
      try {
        const {audio, gain} = await host.ready();
        if (token !== revision || world == null) return;
        kill(audition);
        audition = synth(audio, gain, Music.synthesize([describe(key).note], 80, scene.score.voice));
        audition.onended = () => { audition.disconnect(); audition = null; };
        audition.start();
      } catch { signal("Sound unavailable. You can still export the route."); }
    }

    function updateFlight() {
      if (!source) return;
      const progress = Math.min(path.length - .0001, (clock.currentTime - started) * path.length / source.buffer.duration);
      selected = Math.floor(progress);
      if (!host.reduced()) {
        pose = Terrain.flight(path, progress);
        renderer.view(pose);
      }
      draw(host.reduced() ? null : progress % 1);
      const now = performance.now();
      const tick = t => {
        if (t - now >= (host.reduced() ? 80 : 24)) updateFlight();
        else playFrame = requestAnimationFrame(tick);
      };
      playFrame = requestAnimationFrame(tick);
    }

    async function fly() {
      if (!path.length || pending) return;
      if (source) { pause(false); draw(); return; }
      cancelAnimationFrame(dropFrame);
      keys.clear();
      kill(audition);
      audition = null;
      const token = ++revision;
      pending = true;
      transport();
      try {
        const {audio, gain} = await host.ready();
        if (token !== revision || world == null) return;
        clock = audio;
        if (!clip) clip = Terrain.soundtrack(renderer.map, path, scene);
        source = synth(audio, gain, clip);
        if (elapsed >= source.buffer.duration) elapsed = 0;
        started = clock.currentTime - elapsed;
        source.onended = () => {
          pause(true);
          selected = path.length - 1;
          draw();
          signal("Flight complete");
        };
        source.start(0, elapsed);
        pending = false;
        transport();
        updateFlight();
      } catch {
        pause(true);
        signal("Playback unavailable. Save the route as WAV instead.");
      }
    }

    function edit(next, remember = true, active = next.length - 1) {
      interrupt();
      const history = histories[world];
      if (remember) {
        history.push({path, selected});
        if (history.length > 32) history.shift();
      }
      selected = active;
      path = routes[world] = next;
      clip = null;
      paintScore();
      host.changed();
    }

    function add(key) {
      if (key < 0) { signal("Tap the ground or water to add a beacon."); return; }
      if (path.length === limit) { signal("Route full. Remove a beacon before adding another."); return; }
      edit([...path, key]);
      signal("Beacon " + path.length + " · " + readout(key));
      preview(key);
    }

    function visit(i) {
      interrupt();
      selected = i;
      pose = Terrain.flight(path, i);
      view();
      signal("Beacon " + (i + 1) + " · " + readout(path[i]));
      preview(path[i]);
    }

    function reset() {
      interrupt();
      pose = Terrain.home();
      view();
    }

    function descend() {
      const began = performance.now();
      const step = now => {
        const t = clamp((now - began) / 1450);
        const home = Terrain.home(), ease = 1 - (1 - t) ** 3;
        pose = {x: home.x, z: mix(home.z + 115, home.z, ease), yaw: mix(.36, 0, ease),
          lift: mix(323, home.lift, ease), horizon: mix(.17, home.horizon, ease)};
        view();
        if (t < 1) dropFrame = requestAnimationFrame(step);
      };
      step(began);
    }

    function stopMoving() {
      keys.clear();
      drag = null;
      cancelAnimationFrame(moveFrame);
      cancelAnimationFrame(dropFrame);
    }

    function open(id, animate = true) {
      stopMoving();
      pause(true);
      world = id;
      scene = host.scene(id);
      renderer = Landscape.create(scene, screen, radar);
      pose = Terrain.home();
      path = routes[id] || Terrain.example(id);
      clip = null;
      selected = path.length ? 0 : -1;
      $("world-name").textContent = scene.title;
      $("world-number").textContent = "Planet 0" + (id + 1) + " / 05";
      $("biome").textContent = renderer.bio.name;
      $("quiet").setAttribute("aria-pressed", host.muted());
      $("still").setAttribute("aria-pressed", host.reduced());
      $("signal").textContent = "";
      $("concert").hidden = true;
      $("sky").hidden = true;
      root.hidden = false;
      renderer.resize();
      renderer.view(pose);
      paintScore();
      if (animate && !host.reduced()) descend();
      screen.focus({preventScroll: true});
      host.changed();
    }

    function close(restore = true) {
      if (world == null) return;
      const id = world;
      stopMoving();
      pause(true);
      world = renderer = clip = null;
      root.hidden = true;
      $("concert").hidden = false;
      $("sky").hidden = false;
      if (restore) host.exit(id);
    }

    function section() {
      const value = Terrain.encode(world, routes);
      return value === "o" ? "" : "~" + value;
    }
    function restore(value) {
      const state = Terrain.decode(value) || Terrain.decode("o");
      routes = state.routes;
      histories.forEach(list => { list.length = 0; });
      if (state.world != null) open(state.world, false);
    }

    function steer(dt) {
      const direction = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      const distance = direction("w", "s") * dt * 78;
      const strafe = direction("d", "a") * dt * 62;
      const yaw = pose.yaw + direction("arrowright", "arrowleft") * dt * 1.08;
      pose = {
        x: wrap(pose.x + distance * Math.sin(yaw) + strafe * Math.cos(yaw)),
        z: wrap(pose.z - distance * Math.cos(yaw) + strafe * Math.sin(yaw)),
        yaw,
        horizon: clamp(pose.horizon + direction("arrowup", "arrowdown") * dt * .46, .12, .73),
        lift: clamp(pose.lift + direction("+", "-") * dt * 82, 18, 220),
      };
      view();
    }

    function hold(key) {
      if (keys.has(key)) return;
      interrupt();
      keys.add(key);
      if (keys.size > 1) return;
      cancelAnimationFrame(moveFrame);
      steer(.105);
      let last = performance.now();
      const tick = t => {
        if (!keys.size || world == null) return;
        if (t - last > 18) {
          steer(Math.min(.075, (t - last) / 1000));
          last = t;
        }
        moveFrame = requestAnimationFrame(tick);
      };
      moveFrame = requestAnimationFrame(tick);
    }

    function locationOn(el, event) {
      const b = el.getBoundingClientRect();
      return {u: (event.clientX - b.left) / b.width, v: (event.clientY - b.top) / b.height};
    }
    screen.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      interrupt();
      screen.setPointerCapture(e.pointerId);
      tip.hidden = true;
      drag = {x: e.clientX, y: e.clientY, yaw: pose.yaw, horizon: pose.horizon, moved: false};
    };
    screen.onpointerleave = () => { tip.hidden = true; };
    screen.onpointermove = e => {
      if (!e.isPrimary) return;
      if (!drag) {
        if (e.pointerType !== "mouse" || source || world == null) return;
        const {u, v} = locationOn(screen, e);
        const key = renderer.pick(u, v);
        const marker = renderer.marker(path, u, v);
        tip.hidden = marker < 0 && key < 0;
        if (!tip.hidden) {
          tip.textContent = marker >= 0
            ? "Beacon " + (marker + 1) + " · " + readout(path[marker])
            : readout(key);
          tip.style.left = Math.max(8, Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8)) + "px";
          tip.style.top = Math.max(8, e.clientY - 40) + "px";
        }
        return;
      }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      pose.yaw = drag.yaw - dx * 2.1 / screen.clientWidth;
      pose.horizon = clamp(drag.horizon + dy / screen.clientHeight, .12, .73);
      view();
    };
    screen.onpointerup = e => {
      if (!drag || !e.isPrimary) return;
      if (!drag.moved) {
        const {u, v} = locationOn(screen, e);
        const marker = renderer.marker(path, u, v);
        if (marker >= 0) visit(marker);
        else add(renderer.pick(u, v));
      }
      drag = null;
    };
    screen.onpointercancel = () => { drag = null; };
    screen.onwheel = e => {
      if (e.ctrlKey) return;
      e.preventDefault();
      interrupt();
      pose.lift = clamp(pose.lift + e.deltaY * .16, 18, 220);
      view();
    };
    radar.onclick = e => {
      interrupt();
      const {u, v} = locationOn(radar, e);
      pose = {...Terrain.home(), x: u * Terrain.size, z: v * Terrain.size, yaw: pose.yaw};
      view();
    };
    for (const button of root.querySelectorAll("[data-move]")) {
      const key = button.dataset.move;
      button.onpointerdown = e => {
        button.setPointerCapture(e.pointerId);
        hold(key);
      };
      button.onlostpointercapture = () => keys.delete(key);
      button.onclick = e => { if (!e.detail) { hold(key); keys.delete(key); } };
    }

    const inputKey = e => (e.key === "=" ? "+" : e.key.toLowerCase());
    addEventListener("keydown", e => {
      if (world == null || document.querySelector("dialog[open]") || e.metaKey || e.altKey || e.ctrlKey) return;
      const key = inputKey(e);
      if (directions.has(key)) hold(key);
      else if (key === "escape") close();
      else if (key === "home") reset();
      else if (key === "backspace") $("remove-point").click();
      else if (key === "enter" && !e.target.closest("button")) $("plant").click();
      else if (key === " " && !e.target.closest("button")) fly();
      else return;
      e.preventDefault();
    });
    addEventListener("keyup", e => keys.delete(inputKey(e)));
    addEventListener("blur", stopMoving);
    addEventListener("resize", () => {
      if (world == null) return;
      renderer.resize();
      view();
    });

    $("return").onclick = () => close();
    $("prev-world").onclick = () => open((world + 4) % 5);
    $("next-world").onclick = () => open((world + 1) % 5);
    $("home").onclick = reset;
    $("fly").onclick = fly;
    $("quiet").onclick = () => $("quiet").setAttribute("aria-pressed", host.mute());
    $("still").onclick = () => {
      cancelAnimationFrame(dropFrame);
      $("still").setAttribute("aria-pressed", host.motion());
    };
    $("plant").onclick = () => add(renderer.center());
    $("demo").onclick = () => {
      reset();
      edit(Terrain.example(world), true, 0);
      signal("Sample route restored");
    };
    $("undo-point").onclick = () => {
      const last = histories[world].pop();
      if (last) edit(last.path, false, last.selected);
    };
    $("clear-path").onclick = () => edit([]);
    $("remove-point").onclick = () => {
      if (selected < 0) return;
      const next = path.filter((_, i) => i !== selected);
      edit(next, true, Math.min(next.length - 1, selected));
    };
    $("help").onclick = () => { stopMoving(); $("pilot-panel").showModal(); };
    $("keep").onclick = () => {
      stopMoving();
      if (source || pending) pause(false);
      $("route-info").textContent = scene.title + " · " + path.length + " beacons · " + scene.score.bpm + " BPM";
      $("route-wav").disabled = $("route-midi").disabled = !path.length;
      $("route-panel").showModal();
    };
    $("route-share").onclick = () => { $("route-panel").close(); host.share(); };
    function filename() {
      return "atlas-" + scene.title.toLowerCase().replaceAll(" ", "-");
    }
    $("route-html").onclick = () => { $("route-panel").close(); host.portable(filename()); };
    function save(data, mime, ext) {
      $("route-panel").close();
      host.download(data, mime, ext, filename());
    }
    $("route-midi").onclick = () => {
      save(Music.midi(Terrain.score(renderer.map, path, scene), scene.score.bpm, scene.score.voice), "audio/midi", "mid");
    };
    $("route-wav").onclick = () => {
      if (!clip) clip = Terrain.soundtrack(renderer.map, path, scene);
      save(Music.wav(clip), "audio/wav", "wav");
    };
    $("route-png").onclick = () => {
      const image = document.createElement("canvas");
      const w = image.width = screen.width, h = image.height = screen.height;
      const ctx = image.getContext("2d");
      ctx.drawImage(screen, 0, 0);
      const gradient = ctx.createLinearGradient(0, h * .71, 0, h);
      gradient.addColorStop(0, "#06071900");
      gradient.addColorStop(1, "#060719eb");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, h * .71, w, h * .29);
      ctx.fillStyle = "#fff6e4";
      ctx.font = Math.min(w * .078, h * .068) + "px Georgia, serif";
      ctx.fillText(scene.title, w * .045, h * .89);
      ctx.font = Math.min(w * .028, h * .021) + "px monospace";
      ctx.fillStyle = "#ffe3b7";
      ctx.fillText("AETHER ATLAS   /   " + renderer.bio.name.toUpperCase(), w * .045, h * .946);
      image.toBlob(blob => { if (blob) save(blob, "image/png", "png"); });
    };

    return {open, close, section, restore, active: () => world != null};
  }
  return {create};
})();
