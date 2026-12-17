// An editable loop lives on the field, so gallery saves, undo and JSON all
// keep the music attached to the same node IDs.
class StarSequencer {
  constructor() {
    this.open = false;
    this.playing = false;
    this.edit = 0;
    this.cursor = 0;
    this.epoch = 0;
    this.back = [];
    this.forward = [];
    this.incoming = new URLSearchParams(location.search).get("score");
    const get = id => document.getElementById(id);
    this.roll = get("note-roll");
    this.head = get("note-head");
    this.sky = get("play-sky");
    this.play = get("score-play");
    this.transport = get("score-transport");
    this.choice = get("star-choice");
    this.key = get("score-key");
    this.scale = get("score-scale");
    this.tempo = get("score-tempo");
    this.bpm = get("score-bpm");
    this.monitor = get("music-monitor");
    this.name = get("note-title");
    this.counter = get("note-counter");
    this.pitch = get("note-pitch");
    this.controls = {
      left: get("step-left"), right: get("step-right"), delete: get("step-delete"),
      reverse: get("score-reverse"), clear: get("score-clear"), add: get("step-add"),
      undo: get("score-back"), redo: get("score-forward"),
      wav: get("score-wav"), midi: get("score-midi"),
    };
    this.voices = [...document.querySelectorAll("[data-voice]")];
    for (let key = 48; key < 60; key++) this.key.add(new Option(Music.name(key).slice(0, -1), key));
    for (const button of [this.sky, this.play, this.transport]) {
      button.addEventListener("click", () => this.toggle());
    }
    const controls = this.controls;
    controls.add.onclick = () => this.add(Number(this.choice.value));
    controls.delete.onclick = () => this.remove();
    controls.left.onclick = () => this.move(-1);
    controls.right.onclick = () => this.move(1);
    controls.clear.onclick = () => this.change({ route: [] }, 0);
    controls.reverse.onclick = () => this.change({ route: [...this.score.route].reverse() }, 0);
    controls.undo.onclick = () => this.travel(this.back, this.forward);
    controls.redo.onclick = () => this.travel(this.forward, this.back);
    controls.wav.onclick = () => this.downloadWav().catch(handleError);
    controls.midi.onclick = () => {
      const data = Music.midi(this.notes, this.score.bpm, this.score.voice);
      download(new Blob([data], { type: "audio/midi" }), field.slug + ".mid");
    };
    get("score-pattern").onchange = event => {
      if (event.target.value) this.change({ route: Music.pattern(field, event.target.value) }, 0);
      event.target.value = "";
    };
    this.key.onchange = () => this.change({ key: Number(this.key.value) });
    this.scale.onchange = () => this.change({ scale: this.scale.value });
    this.tempo.oninput = () => this.updateTempo();
    this.tempo.onchange = () => this.change({ bpm: Number(this.tempo.value) });
    this.voices.forEach(button => {
      button.onclick = () => this.change({ voice: button.dataset.voice });
    });
    get("score-share").onclick = () => copyShareUrl().catch(handleError);
    this.roll.onkeydown = event => {
      if (!this.notes.length) return;
      const current = this.buttons.indexOf(event.target);
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        this.select((current + (event.key === "ArrowRight" ? 1 : -1) + this.notes.length) % this.notes.length);
        this.buttons[this.edit].focus();
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        this.remove();
        this.buttons[this.edit]?.focus();
      }
    };
  }

  load(map) {
    this.stop();
    this.back = [];
    this.forward = [];
    this.cursor = this.edit = 0;
    const count = map.nodes.length;
    const shared = this.incoming && Music.decode(this.incoming, count);
    if (this.incoming && !shared) showToast("Invalid score link. Loaded this map’s default melody.");
    this.incoming = null;
    const fallback = { bpm: 100, key: 48, scale: "pentatonic", voice: "glass", route: Music.pattern(map, "orbit") };
    this.score = shared || (Music.valid(map.score, count) ? map.score : fallback);
    this.names = new Map((map.stars || []).map(star => [star.id, star.name]));
    this.refresh();
    if (shared) showPanel(document.querySelector("#score-tab"));
  }

  setOpen(enabled) {
    if (this.open === enabled) return;
    this.open = enabled;
    this.monitor.hidden = !enabled;
    document.body.classList.toggle("scoring", enabled);
    if (enabled) {
      this.restoreSphere = sphereMode;
      if (sphereMode) toggleSphereMode(false);
      if (compareMode) setCompareMode(false);
      if (scoreEnabled) stopScore();
      if (!inspector.hidden) inspectorClose.click();
    } else {
      this.stop();
      this.context?.close().catch(() => {});
      this.context = null;
      this.recordBus = null;
      if (this.restoreSphere) toggleSphereMode(true);
    }
    this.syncTransport();
    syncShareUrl();
    invalidate();
  }

  updateTempo() {
    this.bpm.textContent = this.tempo.value + " BPM";
    fillRange(this.tempo);
  }

  refresh() {
    field.score = this.score;
    this.pcm = null;
    this.notes = Music.notes(field, this.score);
    this.tempo.value = this.score.bpm;
    this.updateTempo();
    this.key.value = this.score.key;
    this.scale.value = this.score.scale;
    this.voices.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.voice === this.score.voice)));
    document.getElementById("score-duration").textContent = (this.notes.length * 60 / this.score.bpm).toFixed(1) + " s";
    document.getElementById("score-length").textContent = this.notes.length + " / " + Music.maxSteps;
    this.buttons = this.notes.map((note, i) => {
      const button = document.createElement("button");
      button.textContent = i + 1;
      button.style.setProperty("--pitch", 24 + (note.midi - this.score.key) * 2.65 + "%");
      button.title = "Beat " + (i + 1) + " · " + this.starName(note.id) + " · " + note.label;
      button.setAttribute("aria-label", button.title);
      button.onclick = () => this.select(i);
      return button;
    });
    this.roll.replaceChildren(...this.buttons);
    this.roll.classList.toggle("dense", this.notes.length > 12);
    if (!this.notes.length) {
      const empty = document.createElement("p");
      empty.textContent = "Add a star or choose a pattern to begin.";
      this.roll.append(empty);
    }

    const pitches = this.score.key + this.score.scale;
    if (this.choiceField !== field || this.choicePitches !== pitches) {
      const lastStar = this.choice.value;
      const sorted = [...field.nodes].sort((a, b) => Number(this.names.has(b.id)) - Number(this.names.has(a.id)));
      this.choice.replaceChildren(...sorted.map(node =>
        new Option(this.starName(node.id) + " · " + Music.noteFor(node, this.score).label, node.id)));
      if (lastStar && Number(lastStar) < field.nodes.length) this.choice.value = lastStar;
      this.choiceField = field;
      this.choicePitches = pitches;
    }
    for (const btn of [this.play, this.transport, this.controls.midi, this.controls.wav, this.controls.clear]) {
      btn.disabled = !this.notes.length;
    }
    this.sky.disabled = false;
    this.controls.reverse.disabled = this.notes.length < 2;
    this.controls.add.disabled = this.notes.length >= Music.maxSteps;
    this.controls.undo.disabled = !this.back.length;
    this.controls.redo.disabled = !this.forward.length;
    this.select(this.edit, false);
    this.syncTransport();
    syncShareUrl();
    if (this.playing) this.start();
    invalidate();
  }

  starName(id) {
    return this.names.get(id) || "Star " + String(id + 1).padStart(3, "0");
  }

  select(index, preview = true) {
    this.edit = Math.max(0, Math.min(index, this.notes.length - 1));
    this.buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === this.edit));
      button.tabIndex = i === this.edit ? 0 : -1;
    });
    const note = this.notes[this.edit];
    document.getElementById("beat-label").textContent = note ? "Beat " + (this.edit + 1) + " · " + note.label : "No notes";
    this.controls.left.disabled = this.edit === 0;
    this.controls.right.disabled = this.edit >= this.notes.length - 1;
    this.controls.delete.disabled = !note;
    if (preview && note && !this.playing) {
      this.cursor = this.edit;
      this.preview(note);
    }
    this.shown = -1;
    invalidate();
  }

  change(delta, edit = this.edit, history = true) {
    if (!field || !this.score) return;
    const next = { ...this.score, ...delta };
    if (history) {
      if (Music.encode(next) === Music.encode(this.score)) return;
      this.back.push(this.score);
      if (this.back.length > 50) this.back.shift();
      this.forward.length = 0;
    }
    if (this.playing) this.cursor = this.position();
    if (!next.route.length) this.stop();
    this.score = next;
    this.edit = edit;
    this.cursor = this.playing ? this.cursor % next.route.length : Math.max(0, Math.min(edit, next.route.length - 1));
    this.refresh();
  }

  travel(source, target) {
    if (!source.length) return;
    target.push(this.score);
    this.change(source.pop(), 0, false);
  }

  add(id) {
    if (!field || !this.score) return;
    if (this.notes.length >= Music.maxSteps) return showToast("24 beats reached. Remove a beat before adding another.");
    this.change({ route: [...this.score.route, id] }, this.notes.length);
    if (!this.playing) this.select(this.edit);
  }

  move(offset) {
    const route = [...this.score.route];
    const i = this.edit;
    [route[i], route[i + offset]] = [route[i + offset], route[i]];
    this.change({ route }, i + offset);
  }

  remove() {
    this.change({ route: this.score.route.filter((_, i) => i !== this.edit) });
  }

  audio() {
    if (!this.context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error("Audio unavailable. You can still export the score.");
      this.context = new Audio();
    }
    return this.context;
  }

  async preview(note) {
    try {
      const context = this.audio();
      await context.resume();
      if (context !== this.context || this.playing) return;
      const oscillator = context.createOscillator();
      const level = context.createGain();
      const now = context.currentTime;
      oscillator.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(.12, now + .009);
      level.gain.exponentialRampToValueAtTime(.0001, now + .45);
      oscillator.connect(level).connect(context.destination);
      oscillator.start();
      oscillator.stop(now + .47);
    } catch {
      showToast("Note preview unavailable");
    }
  }

  renderAudio() {
    if (this.pcm) return this.pcm;
    const { voice, bpm } = this.score;
    const notes = this.notes;
    this.pcm = new Promise(resolve => {
      // Render on demand, including exports in a browser without Web Audio.
      const fallback = () => resolve(Music.synthesize(notes, bpm, voice));
      if (!window.Worker) return fallback();
      let worker;
      try {
        worker = new Worker("/audio-worker.js");
      } catch {
        fallback();
        return;
      }
      worker.onmessage = ({ data }) => { worker.terminate(); resolve(data.pcm); };
      worker.onerror = () => { worker.terminate(); fallback(); };
      worker.postMessage({ notes, bpm, voice });
    });
    return this.pcm;
  }

  async downloadWav() {
    const slug = field.slug;
    const pcm = await this.renderAudio();
    download(new Blob([Music.wav(pcm)], { type: "audio/wav" }), slug + ".wav");
  }

  toggle() {
    if (!field) return;
    if (!this.open) showPanel(document.querySelector("#score-tab"));
    if (this.playing) this.stop();
    else if (this.notes.length) this.start();
    else showToast("Add a note or choose a pattern to start.");
  }

  async start() {
    const epoch = ++this.epoch;
    this.playing = true;
    this.syncTransport();
    try {
      const context = this.audio();
      const [, pcm] = await Promise.all([context.resume(), this.renderAudio()]);
      if (epoch !== this.epoch || !this.playing) return;
      const buffer = context.createBuffer(2, pcm.left.length, pcm.sampleRate);
      buffer.copyToChannel(pcm.left, 0);
      buffer.copyToChannel(pcm.right, 1);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(.83, now + .022);
      source.connect(gain).connect(context.destination);
      if (context.createMediaStreamDestination) {
        this.recordBus ||= context.createMediaStreamDestination();
        gain.connect(this.recordBus);
      }
      this.detach();
      this.beatSeconds = buffer.duration / this.notes.length;
      this.origin = now - this.cursor * this.beatSeconds;
      source.start(now, this.cursor * this.beatSeconds);
      this.source = source;
      this.gain = gain;
      invalidate();
    } catch (error) {
      if (epoch !== this.epoch) return;
      this.stop();
      showToast(error.message || "Playback unavailable");
    }
  }

  position() {
    if (!this.source || !this.notes.length) return this.cursor;
    return Math.max(0, (this.context.currentTime - this.origin) / this.beatSeconds) % this.notes.length;
  }

  detach() {
    if (!this.source) return;
    const now = this.context.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setTargetAtTime(0, now, .007);
    this.source.stop(now + .05);
    this.source = null;
  }

  stop() {
    if (!this.playing) return;
    this.cursor = this.position();
    this.select(Math.floor(this.cursor), false);
    this.epoch++;
    this.detach();
    this.playing = false;
    this.syncTransport();
    invalidate();
  }

  syncTransport() {
    this.shown = -1;
    const verb = this.playing ? "Pause" : "Play";
    const icon = this.playing ? "pause" : "play";
    this.sky.querySelector("span").textContent = verb + " sky";
    this.sky.title = verb + " sky (P)";
    this.sky.setAttribute("aria-label", this.sky.title);
    this.sky.setAttribute("aria-pressed", String(this.playing));
    this.play.textContent = verb + " loop";
    setIcon(this.play, icon, verb + " loop");
    setIcon(this.transport, icon, verb + " score (P)");
    if (this.open) statusText.textContent = this.playing ? "Playing score" : "Score editor";
    else refreshPlayback();
  }

  draw(context, positions, w, h) {
    if (!this.notes) return;
    const n = this.notes.length;
    const beat = this.position();
    const step = Math.floor(beat);
    const fraction = reducedMotion ? 0 : beat - step;
    const current = this.notes[step];
    if (this.shown !== step) {
      this.shown = step;
      this.name.textContent = current ? this.starName(current.id) : "Tap a star to start";
      this.counter.textContent = (current ? "BEAT " + (step + 1) + " / " + n : "EMPTY") + " · " + this.score.bpm + " BPM";
      this.pitch.textContent = current?.label || "";
      this.buttons.forEach((button, i) => button.classList.toggle("sounding", this.playing && i === step));
    }
    this.head.hidden = !this.playing;
    if (this.playing) this.head.style.left = 100 * (step + fraction) / n + "%";
    if (!current) return;

    const frame = Chart.bounds(w, h);
    const size = Math.max(.44, Math.min(1, frame.diameter / 450));
    const tau = 2 * Math.PI;
    const gold = "#f8d098", mint = "#91ffe4";
    const route = this.notes.map(note => positions[note.id]);
    const start = route[step];
    const end = route[(step + 1) % n];
    const circle = (x, y, radius) => {
      context.beginPath();
      context.arc(x, y, radius, 0, tau);
    };
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    // An outer, segmented dial marks elapsed beats around the compass.
    const radius = frame.diameter / 2 - size * 13;
    if (layerState.guides) for (let i = 0; i < n; i++) {
      const angle = -tau / 4 + tau * i / n;
      context.strokeStyle = i === step ? mint : i < step ? "#f5d093a8" : "#aaabc14f";
      context.lineWidth = (i === step ? 3.4 : 1.6) * size;
      context.beginPath();
      context.arc(frame.x, frame.y, radius, angle + .016, angle + tau / n - .016);
      context.stroke();
    }
    if (layerState.guides) {
      const theta = -tau / 4 + tau * (step + fraction) / n;
      circle(frame.x + Math.cos(theta) * radius, frame.y + Math.sin(theta) * radius, 3.5 * size);
      context.fillStyle = mint;
      context.fill();
    }
    // The score runs through the actual projected stars, even as they drift.
    context.beginPath();
    for (const point of route) context.lineTo(point.x, point.y);
    context.closePath();
    if (layerState.paths) {
      context.strokeStyle = "#ffd58736";
      context.lineWidth = size * 4;
      context.stroke();
      context.strokeStyle = "#ffd390cf";
      context.lineWidth = 1.15 * size;
      context.stroke();
    }
    const seen = new Set();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "500 " + Math.max(9, 11 * size) + "px monospace";
    const selected = route[this.edit];
    for (let i = 0; i < n; i++) {
      const point = route[i];
      if (seen.has(point)) continue;
      seen.add(point);
      circle(point.x, point.y, (selected === point ? 17 : 12) * size);
      context.strokeStyle = selected === point ? gold : "#ffd4927a";
      context.lineWidth = 1;
      context.stroke();
      circle(point.x, point.y, 2.5 * size);
      context.fillStyle = "#fff";
      context.fill();
      if (layerState.labels && (size > .7 || start === point)) {
        const labelX = point.x + 19 * size;
        const labelY = point.y - 19 * size;
        const label = this.notes[i].label;
        context.strokeStyle = "#0e1126";
        context.lineWidth = 4;
        context.strokeText(label, labelX, labelY);
        context.fillStyle = start === point ? mint : "#ffebc8";
        context.fillText(label, labelX, labelY);
      }
    }
    context.globalCompositeOperation = "lighter";
    const t = fraction;
    const x = start.x + (end.x - start.x) * t;
    const y = start.y + (end.y - start.y) * t;
    const glow = context.createRadialGradient(start.x, start.y, 0, start.x, start.y, size * 60);
    glow.addColorStop(0, "#bffffeae");
    glow.addColorStop(.42, "#54ebce64");
    glow.addColorStop(1, "#6bdacf00");
    context.fillStyle = glow;
    circle(start.x, start.y, size * 60);
    context.fill();
    context.strokeStyle = mint;
    context.lineWidth = 1.3;
    context.globalAlpha = 1 - fraction;
    circle(start.x, start.y, size * (23 + fraction * 43));
    context.stroke();
    context.globalAlpha = 1;
    const tail = context.createLinearGradient(start.x, start.y, x, y);
    tail.addColorStop(0, "#41ced747");
    tail.addColorStop(1, mint);
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(x, y);
    context.strokeStyle = tail;
    context.lineWidth = 3 * size;
    context.shadowColor = mint;
    context.shadowBlur = 12;
    context.stroke();
    circle(x, y, 5 * size);
    context.fillStyle = "#efffff";
    context.fill();
    context.restore();
  }
}
