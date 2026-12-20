(() => {
  "use strict";
  // Capture the pristine document before the player creates any controls,
  // changes layout, or handles a visitor's input. Only a validated plan is
  // stamped onto a saved edition, including when re-exported from file://.
  const source = "<!doctype html>\n" + document.documentElement.outerHTML;
  const $ = id => document.getElementById(id);
  const catalogue = JSON.parse($("catalogue").textContent);
  function readFragment(raw) {
    if (/^surface=[0-4]$/.test(raw)) return {plan: Concert.original(), section: raw.slice(-1)};
    const [main, section] = raw.split("~", 2);
    const plan = Concert.decode(main);
    return plan && {plan, section};
  }
  const initial = readFragment(document.documentElement.dataset.plan) || {plan: Concert.original()};
  const opening = readFragment(location.hash.slice(1)) || initial;
  let plan = opening.plan, resumeConcert = false;
  let scenes, seconds, movement, index = -1;
  let samples, audio, gain, buffer, player, startedAt, offset = 0;
  let dimensions, frame, previous, transition, ticker, draft, messageTimeout;
  let reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = $("sky"), ctx = canvas.getContext("2d", {alpha: false});
  const headline = $("play").querySelector("span");
  const clock = value => Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
  const number = n => String(n).padStart(2, "0");
  const capitalize = word => word[0].toUpperCase() + word.slice(1);
  const localStudio = location.protocol.startsWith("http") && location.pathname === "/concert";
  const rendered = new Map();
  function world(scene) {
    if (!rendered.has(scene.id)) rendered.set(scene.id, Planet.create(scene));
    return rendered.get(scene.id);
  }

  function progress(input) {
    const portion = (+input.value - +input.min) / (+input.max - +input.min);
    input.style.setProperty("--progress", portion * 100 + "%");
  }

  function message(text) {
    clearTimeout(messageTimeout);
    $("message").textContent = text;
    messageTimeout = setTimeout(() => { $("message").textContent = ""; }, 4300);
  }

  function measure() {
    if (expedition.active()) return;
    const b = $("orbit").getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dimensions = {
      w, h, cx: b.left + b.width / 2 + scrollX, cy: b.top + b.height / 2 + scrollY,
      r: Math.min(b.width / (w > 700 ? 3.77 : 3.98), b.height / 2.84),
    };
    if (index >= 0) positionStars();
    render();
  }

  function positionStars() {
    const {r} = dimensions;
    Array.from($("orbit").children).forEach((el, k) => {
      const p = Planet.project(scenes[index].points[k], r);
      el.style.left = "calc(50% + " + p.x + "px)";
      el.style.top = "calc(50% + " + p.y + "px)";
      el.classList.toggle("align-right", dimensions.cx + p.x > dimensions.w / 2 && dimensions.w - dimensions.cx - p.x < 245);
    });
  }

  function starButtons(scene) {
    const buttons = scene.points.map((point, k) => {
      const el = document.createElement("button");
      const detail = document.createElement("span");
      detail.textContent = point.name + " · " + scene.notes[k].label;
      el.setAttribute("aria-label", "Play from " + detail.textContent);
      el.append(detail);
      el.tabIndex = k ? -1 : 0;
      el.onclick = () => {
        const repeat = position() - index * movement >= movement / 2 ? 12 : 0;
        seek((index + (repeat + k) / Concert.beats) * movement);
        if (!player && !$("play").disabled) toggle();
      };
      el.onkeydown = event => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        el.tabIndex = -1;
        const next = buttons[(k + (event.key === "ArrowLeft" ? -1 : 1) + buttons.length) % buttons.length];
        next.tabIndex = 0;
        next.focus({preventScroll: true});
      };
      return el;
    });
    $("orbit").replaceChildren(...buttons);
    positionStars();
  }

  function changeScene(i) {
    index = i;
    const scene = scenes[i];
    previous = reduced ? null : frame;
    frame = world(scene);
    starButtons(scene);
    transition = performance.now();
    $("movement").textContent = "Movement " + number(i + 1) + " / 05";
    $("key").textContent = Music.name(scene.score.key).slice(0, -1) + " " + scene.score.scale;
    $("instrument").textContent = scene.score.voice + "  ·  " + plan.bpm + " BPM";
    [$("first").textContent, $("second").textContent] = scene.title.split(" ");
    $("story").textContent = scene.description;
    for (const [pos, button] of Array.from($("chapters").children).entries()) {
      if (pos === i) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    if (localStudio) {
      const query = new URLSearchParams(scene.recipe);
      query.set("score", Music.encode(scene.score));
      $("studio").href = "/?" + query;
      $("studio").hidden = false;
    }
    // Prepare the next scene during quiet time. Keep the working set small
    // even on high-DPI displays with a separate compositing layer per world.
    setTimeout(() => {
      if (index !== i) return;
      const upcoming = scenes[(i + 1) % scenes.length];
      for (const id of rendered.keys()) {
        if (id !== scene.id && id !== upcoming.id) rendered.delete(id);
      }
      world(upcoming);
    }, 900);
  }

  function position() {
    return player ? Math.min(seconds, Math.max(0, audio.currentTime - startedAt)) : offset;
  }

  function render() {
    if (!dimensions || expedition.active()) return;
    cancelAnimationFrame(ticker);
    const at = position();
    const current = Math.min(scenes.length - 1, Math.floor(at / movement + 1e-8));
    if (current !== index) changeScene(current);
    const now = performance.now();
    const beat = Math.max(0, Math.min(Concert.beats - .001, (at - movement * current) * Concert.beats / movement + 1e-7));
    const step = Math.floor(beat);
    const scene = scenes[current];
    const k = step % scene.notes.length;
    const note = scene.notes[k];
    if ($("star").textContent !== scene.points[k].name || $("note").textContent !== note.label) {
      $("note").textContent = note.label;
      $("star").textContent = scene.points[k].name;
    }
    $("current").textContent = clock(at);
    $("seek").value = (current * Concert.beats + beat).toFixed(1);
    $("seek").setAttribute("aria-valuetext", clock(at) + " of " + clock(seconds));
    progress($("seek"));
    const time = reduced ? 0 : now / 1000;
    const alpha = Math.min(1, (now - transition) / 680);
    if (previous && alpha < 1 && !reduced) {
      previous(ctx, dimensions, time, 0, false);
      ctx.globalAlpha = alpha;
    } else previous = null;
    frame(ctx, dimensions, time, beat, player && !reduced);
    ctx.globalAlpha = 1;
    if (player || !reduced) {
      const delay = reduced ? 100 : player || previous ? 25 : 50;
      const tick = t => {
        if (t - now >= delay) render();
        else ticker = requestAnimationFrame(tick);
      };
      ticker = requestAnimationFrame(tick);
    }
  }

  function soundtrack() {
    if (!samples) samples = Concert.render(scenes);
    return samples;
  }

  function volume() {
    const muted = $("mute").getAttribute("aria-pressed") === "true";
    if (gain) gain.gain.setTargetAtTime(muted ? 0 : +$("volume").value / 100, audio.currentTime, .015);
    $("waves").toggleAttribute("hidden", muted || !$("volume").valueAsNumber);
    $("cross").toggleAttribute("hidden", !muted && !!$("volume").valueAsNumber);
    progress($("volume"));
  }

  function updatePlay() {
    $("pause").toggleAttribute("hidden", !player);
    $("triangle").toggleAttribute("hidden", !!player);
    headline.textContent = player ? "Pause" : offset === seconds ? "Play again" : offset ? "Resume" : "Play concert";
  }

  function stop() {
    if (player) {
      offset = position();
      player.onended = null;
      player.stop();
      player.disconnect();
      player = null;
    }
    updatePlay();
  }

  function start() {
    if (!buffer) {
      const pcm = soundtrack();
      buffer = audio.createBuffer(2, pcm.left.length, pcm.sampleRate);
      buffer.copyToChannel(pcm.left, 0);
      buffer.copyToChannel(pcm.right, 1);
    }
    if (offset >= seconds) offset = 0;
    player = audio.createBufferSource();
    player.buffer = buffer;
    player.connect(gain);
    startedAt = audio.currentTime - offset;
    player.onended = () => {
      player.disconnect();
      player = null;
      offset = seconds;
      updatePlay();
      render();
    };
    player.start(0, offset);
    updatePlay();
    render();
  }

  async function ready() {
    if (!audio) {
      audio = new AudioContext();
      gain = audio.createGain();
      gain.connect(audio.destination);
      volume();
    }
    await audio.resume();
    return {audio, gain};
  }

  async function toggle() {
    if (player) { stop(); render(); return; }
    $("play").disabled = true;
    try {
      await ready();
      if (!expedition.active()) start();
    } catch {
      message("Playback needs Web Audio. You can still save the WAV soundtrack.");
    } finally {
      $("play").disabled = false;
    }
  }

  function seek(at) {
    const resume = !!player;
    stop();
    offset = Math.min(seconds, Math.max(0, at));
    if (resume && offset < seconds) start();
    else { updatePlay(); render(); }
  }

  function load(arrangement) {
    stop();
    plan = arrangement;
    scenes = Concert.arrange(catalogue, plan);
    movement = 2 * Math.round(32000 * 60 / plan.bpm * 12) / 32000;
    seconds = scenes.length * movement;
    samples = buffer = previous = frame = null;
    offset = 0;
    index = -1;
    $("duration").textContent = clock(seconds);
    $("chapters").replaceChildren(...scenes.map((scene, i) => {
      const el = document.createElement("button"), art = document.createElement("canvas");
      const text = document.createElement("span"), title = document.createElement("strong");
      const label = document.createElement("span");
      label.className = "caps";
      label.textContent = number(i + 1) + "  /  " + scene.score.voice;
      title.textContent = scene.title;
      text.append(label, title);
      el.append(art, text);
      el.setAttribute("aria-label", "Movement " + (i + 1) + ", " + scene.title + ", " + scene.score.voice);
      el.style.setProperty("--tint", scene.color + "24");
      el.onclick = () => seek(i * movement);
      Planet.preview(scene, art);
      return el;
    }));
    updatePlay();
    measure();
    // Avoid doing heavy work on the first press of Play.
    setTimeout(() => { if (plan === arrangement) soundtrack(); }, 260);
  }

  // Editing works on a draft. Escape and close never alter the performance.
  function edit() {
    $("bpm").value = draft.bpm;
    $("bpm").oninput();
    $("mix-rows").replaceChildren(...draft.order.map((id, i) => {
      const row = document.createElement("div"), title = document.createElement("strong");
      row.className = "mix-row";
      const name = catalogue[id].title;
      title.textContent = number(i + 1) + "   " + name;
      row.append(title);
      function picker(values, key, label) {
        const control = document.createElement("select");
        control.setAttribute("aria-label", name + " " + label);
        values.forEach((value, n) => control.add(new Option(capitalize(value), n)));
        control.value = draft[key][id];
        control.onchange = () => { draft[key][id] = +control.value; };
        row.append(control);
      }
      picker(Concert.voices, "sounds", "instrument");
      picker(Concert.paths, "paths", "star path");
      for (const d of [-1, 1]) {
        const move = document.createElement("button");
        const dest = i + d;
        move.textContent = d > 0 ? "↓" : "↑";
        move.setAttribute("aria-label", "Move " + name + (d > 0 ? " down" : " up"));
        move.disabled = dest < 0 || dest >= draft.order.length;
        move.onclick = () => {
          [draft.order[i], draft.order[dest]] = [draft.order[dest], id];
          edit();
          const target = $("mix-rows").children[dest];
          const next = target.children[d > 0 ? 4 : 3];
          (next.disabled ? target.querySelector("button:enabled") : next).focus();
        };
        row.append(move);
      }
      return row;
    }));
  }

  function download(data, type, name, stem = "aether-sky-concert") {
    const a = document.createElement("a");
    const url = URL.createObjectURL(new Blob([data], {type}));
    a.href = url;
    a.download = stem + "." + name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if ($("save-panel").open) $("save-panel").close();
  }

  $("remix").onclick = () => {
    if (player) stop();
    draft = Concert.decode(Concert.encode(plan));
    edit();
    $("mix-panel").showModal();
  };
  $("bpm").oninput = () => {
    draft.bpm = +$("bpm").value;
    document.querySelector("output").textContent = draft.bpm + " BPM";
    progress($("bpm"));
  };
  $("reset").onclick = () => { draft = Concert.original(); edit(); };
  $("shuffle").onclick = () => {
    for (let i = draft.order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [draft.order[i], draft.order[j]] = [draft.order[j], draft.order[i]];
    }
    edit();
  };
  $("apply").onclick = () => {
    $("mix-panel").close();
    load(draft);
    syncFragment();
    $("play").focus({preventScroll: true});
  };
  addEventListener("hashchange", () => {
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    const next = readFragment(location.hash.slice(1)) || initial;
    resumeConcert = false;
    expedition.close(false);
    load(next.plan);
    expedition.restore(next.section);
  });
  for (const button of document.querySelectorAll(".close")) button.onclick = () => button.closest("dialog").close();
  $("save").onclick = () => $("save-panel").showModal();
  function portable(stem) {
    const html = source.replace(/data-plan="[^"]*"/, 'data-plan="' + fragment() + '"');
    download(html, "text/html;charset=utf-8", "html", stem);
  }
  $("html").onclick = () => portable();
  $("wav").onclick = () => download(Music.wav(soundtrack()), "audio/wav", "wav");
  $("share").onclick = () => {
    const local = location.protocol === "file:";
    $("explain").textContent = local
      ? "Share your offline HTML file with a friend. This link only works on your device."
      : location.hostname === "127.0.0.1" || location.hostname === "localhost"
        ? "This link uses your local server. Save the offline HTML to share the concert with others."
        : "This link restores your arrangement and flight routes. Playback starts when your listener presses Play.";
    $("link").value = location.href.split("#")[0] + "#" + fragment();
    $("copy").textContent = "Copy link";
    $("share-panel").showModal();
  };
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("link").value);
      $("copy").textContent = "Copied";
    } catch {
      $("link").select();
      $("copy").textContent = "Select Copy on your device";
    }
  };
  $("link").onclick = () => $("link").select();
  $("mute").onclick = () => {
    $("mute").setAttribute("aria-pressed", $("mute").getAttribute("aria-pressed") !== "true");
    if (+$("volume").value === 0) {
      $("volume").value = 74;
      $("mute").setAttribute("aria-pressed", "false");
    }
    volume();
  };
  $("volume").oninput = () => { $("mute").setAttribute("aria-pressed", "false"); volume(); };
  $("seek").oninput = () => seek(+$("seek").value / Concert.beats * movement);
  $("play").onclick = toggle;
  $("next").onclick = () => seek(((index + 1) % scenes.length) * movement);
  $("prev").onclick = () => seek(((index + scenes.length - 1) % scenes.length) * movement);
  $("motion").setAttribute("aria-pressed", reduced);
  $("motion").onclick = () => {
    reduced = !reduced;
    $("motion").setAttribute("aria-pressed", reduced);
    render();
  };
  if (document.fullscreenEnabled) {
    $("full").hidden = false;
    $("full").onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { message("Full screen is unavailable here."); }
    };
    document.onfullscreenchange = () => $("full").setAttribute("aria-pressed", !!document.fullscreenElement);
  }
  addEventListener("keydown", event => {
    if (expedition.active() || document.querySelector("dialog[open]") || event.target.closest("input,select")
      || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === "Space" && !event.target.closest("button,a")) $("play").click();
    else if (event.key === "ArrowRight") $("next").click();
    else if (event.key === "ArrowLeft") $("prev").click();
    else return;
    event.preventDefault();
  });
  const muted = () => $("mute").getAttribute("aria-pressed") === "true" || +$("volume").value === 0;
  const expedition = Expedition.create({
    scene: id => scenes.find(scene => scene.id === id),
    ready, download, muted, reduced: () => reduced,
    mute: () => { $("mute").click(); return muted(); },
    motion: () => { $("motion").click(); return reduced; },
    changed: syncFragment,
    portable,
    share: () => $("share").click(),
    exit: id => {
      const target = scenes.findIndex(scene => scene.id === id);
      if (target !== index) seek(target * movement);
      measure();
      syncFragment();
      $("explore").focus({preventScroll: true});
      if (resumeConcert) toggle();
      resumeConcert = false;
    },
  });
  function fragment() {
    return Concert.encode(plan) + expedition.section();
  }
  function syncFragment() {
    try { history.replaceState(null, "", "#" + fragment()); }
    catch { /* Some local file viewers restrict history changes. */ }
  }
  $("explore").onclick = () => {
    resumeConcert = !!player;
    stop();
    cancelAnimationFrame(ticker);
    expedition.open(scenes[index].id);
  };
  volume();
  load(plan);
  expedition.restore(opening.section);
  new ResizeObserver(measure).observe($("orbit"));
})();
