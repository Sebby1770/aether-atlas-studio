// The survey owns transmission, audio and report export. Only small poses and
// site IDs go into drafts. JPEGs stay in the fieldbook until the report is sent.
const Rover = (() => {
  const $ = id => document.getElementById(id);
  const {tones} = Traverse;
  const locationText = p => Math.round(p.x-512) + " m E   /   " + Math.round(512-p.z) + " m N";
  const node = (tag, label) => {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    return el;
  };

  function create(host) {
    const root = $("rover"), view = $("rover-view"), radar = $("rover-map");
    const find = $("r-find"), book = $("r-book"), action = $("rover-action");
    const drive = new Set(), trail = [], photos = [];
    let mission, area, s, art, dest, drag, scan, frame, stamp, status, playing;
    let dirty = true, code = [], selected, reviewing, lastSave = 0;
    const active = () => !root.hidden;
    const site = () => area.sites[s.chosen];
    const near = () => Traverse.distance(s,site()) <= Traverse.reach;
    const locked = () => selected?.id === 6 && !s.found.includes(6);
    const paused = () => document.querySelector("dialog[open]");
    const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    const stop = () => {
      dest = drag = null;
      drive.clear();
      s.speed = 0;
      clearTimeout(scan);
      scan = null;
      dirty = true;
    };
    const notify = text => {
      set($("r-status"), text);
      clearTimeout(status);
      status = setTimeout(() => set($("r-status"),""), 2300);
    };

    function hud() {
      const n = s.found.length;
      set($("r-count"), n + "/7");
      set($("r-brief"), n === 7 ? "Seven finds · Transmission restored"
        : n === 6 ? "Return to the transmitter. Play its call."
        : n === 0 ? "Scan six specimens to wake the transmitter."
        : (6-n) + " more to wake the transmitter · " + area.gas);
      set($("r-site"), site().kind + " · " + Math.round(Traverse.distance(s,site())) + " m");
      set($("r-name"), site().name);
      set($("r-speed"), String(Math.round((s.yaw * 180 / Math.PI + 360) % 360) % 360).padStart(3,"0")
        + "°  /  " + Math.round(Math.abs(s.speed)) + " m/s");
      set(action, scan ? "Scanning…" : dest ? "Stop rover" : !near() ? "Drive to site" :
        s.found.includes(s.chosen) ? "Inspect" : site().id === 6 ? "Play signal" : "Scan sample");
      action.disabled = !!scan;
    }

    function paint(time) {
      const p = art.draw(s, host.reduced() ? 0 : time/1000, trail, !!scan);
      const mark = $("r-mark");
      mark.hidden = !p || p.x < .07 || p.x > .93 || p.y < .26 || p.y > .74;
      if (!mark.hidden) {
        mark.style.left = p.x * 100 + "%";
        mark.style.top = p.y * 100 + "%";
        set(mark, Math.round(Traverse.distance(s,site())) + " m");
      }
      hud();
      dirty = false;
    }

    function tick(time) {
      if (!active()) return;
      frame = requestAnimationFrame(tick);
      if (paused() || !view.clientWidth || !view.clientHeight) { stamp = time; return; }
      const moving = !!(dest || drive.size || s.speed);
      if (!dirty && (host.reduced() && !moving || time - stamp < (moving ? 23 : 54))) return;
      const dt = Terrain.clamp((time - stamp)/1000, .001, .1);
      stamp = time;
      if (moving) {
        const diff = (a,b) => Number(drive.has(a))-Number(drive.has(b));
        const arrived = Traverse.advance(s,{forward:diff("w","s"),turn:diff("d","a")},dest,dt);
        if (!trail.length || Traverse.distance(s,trail.at(-1)) > 1.2) {
          trail.push({x:s.x,z:s.z,yaw:s.yaw});
          if (trail.length > 260) trail.shift();
        }
        if (dest?.id == null && !near()) {
          const nearby = Traverse.next(s,area.sites);
          if (nearby && Traverse.distance(s,nearby) <= Traverse.reach) s.chosen = nearby.id;
        }
        if (arrived) {
          dest = null;
          host.ping(330);
          notify(near() ? "Site in range" : "Waypoint reached");
        }
        if (arrived || time-lastSave > 850 || !(dest || drive.size || s.speed)) {
          lastSave = time;
          host.save();
        }
      }
      paint(time);
    }

    function resize() {
      if (!active() || !art || !view.clientWidth || !view.clientHeight) return;
      art.resize(view.clientWidth, view.clientHeight);
      dirty = true;
    }
    new ResizeObserver(resize).observe(view);
    addEventListener("resize",resize);

    function setup(m, input) {
      mission = m;
      art = null;
      area = Traverse.expedition(m, input);
      s = Traverse.restore(area, input.draft?.rover);
      trail.length = photos.length = 0;
      $("r-world").textContent = mission.planet + "   /   Rover 01";
      $("r-title").textContent = mission.title;
      $("r-place").textContent = mission.planet + " · " + mission.title;
      $("rover-finish").textContent = host.embedded ? "Create story →" : "Save report";
    }

    function enter(event) {
      if (active()) return;
      host.enter();
      $("survey").hidden = true;
      root.hidden = false;
      art ||= RoverArt.create(mission,area,view,radar);
      stamp = performance.now();
      resize();
      hud();
      frame = requestAnimationFrame(tick);
      // A restoring sandboxed instrument has no user activation yet.
      if (event || !host.embedded) view.focus({preventScroll:true});
      host.save();
    }
    $("deploy-rover").onclick = enter;
    $("rover-exit").onclick = () => {
      stop();
      cancelAnimationFrame(frame);
      root.hidden = true;
      $("survey").hidden = false;
      host.exit();
      host.save();
      $("deploy-rover").focus();
    };

    function choose(id) {
      stop();
      s.chosen = id;
      hud();
      host.save();
    }
    function cycle(direction) {
      const count = s.found.length >= 6 ? 7 : 6;
      choose((s.chosen + count + direction) % count);
    }
    $("r-prev").onclick = () => cycle(-1);
    $("r-next").onclick = () => cycle(1);

    function route(target) {
      stop();
      s.orbit = -.17;
      if (host.reduced()) {
        s.yaw = Traverse.angle(s,target);
        const r = target.id == null ? 0 : Traverse.stop;
        Object.assign(s, Traverse.constrain(target.x-r*Math.sin(s.yaw),target.z+r*Math.cos(s.yaw)));
        host.save();
      } else dest = target;
      hud();
    }
    function focus(id, review = false) {
      stop();
      selected = area.sites[id];
      reviewing = review;
      code = [];
      $("r-plate").replaceChildren(art.plates[id]);
      $("r-plate").style.setProperty("--glow",selected.color);
      $("r-kind").textContent = selected.kind + "  /  0" + (id+1);
      $("r-kind").style.color = selected.color;
      $("r-find-name").textContent = selected.name;
      $("r-position").textContent = locationText(selected);
      $("r-detail").textContent = locked() ? "Match the five notes from the receiver. Press the numbers in order."
        : selected.detail;
      $("r-lock").hidden = !locked();
      $("rover-next").hidden = locked();
      $("rover-next").textContent = review ? "Back to journal" : s.found.length === 7 ? "View journal →"
        : s.found.length === 6 ? "Return to signal →" : "Drive to next →";
      if (locked()) match();
      if (!find.open) find.showModal();
    }

    function record() {
      if (!Traverse.collect(s,site(),code,area.notes)) return;
      if (site().id !== 6) host.ping(tones[s.found.length]);
      host.save();
      hud();
      focus(s.chosen);
    }

    action.onclick = () => {
      if (scan) return;
      if (dest) { stop(); hud(); host.save(); return; }
      if (!near()) { route(site()); return; }
      stop();
      if (s.found.includes(s.chosen) || site().id === 6) { focus(s.chosen); return; }
      host.ping(tones[site().id]);
      if (host.reduced()) { record(); return; }
      scan = setTimeout(record, 680);
      hud();
    };
    $("rover-next").onclick = () => {
      find.close();
      const next = Traverse.next(s,area.sites);
      if (!next || reviewing) { journal(); return; }
      choose(next.id);
      route(next);
    };
    find.addEventListener("close", () => {
      clearInterval(playing);
      dirty = true;
      if (!paused()) view.focus({preventScroll:true});
    });

    function match() {
      $("r-score").textContent = area.notes.map(n => n+1).join(" · ");
      $("r-match").textContent = code.length + " of 5 matched";
      for (const [i, el] of [...$("r-notes").children].entries()) {
        el.classList.toggle("r-lit",i === area.notes[code.length]);
      }
    }
    function key(n) {
      if (!locked() || !find.open) return;
      clearInterval(playing);
      host.ping(tones[n]);
      if (area.notes[code.length] === n) {
        code.push(n);
        if (code.length === 5) record();
        else match();
      } else {
        code = [];
        match();
        $("r-match").textContent = "Signal lost. Start with " + (area.notes[0]+1) + ".";
      }
    }
    for (let i=0; i<8; i++) {
      const el = node("button", String(i+1));
      el.onclick = () => key(i);
      $("r-notes").append(el);
    }
    $("r-play").onclick = () => {
      clearInterval(playing);
      let i=0;
      const play = () => {
        if (i === 5) { clearInterval(playing); match(); return; }
        const n = area.notes[i++];
        host.ping(tones[n]);
        [...$("r-notes").children].forEach((el,j) => el.classList.toggle("r-lit", n === j));
      };
      play();
      playing = setInterval(play,450);
    };

    // Take an unlabelled frame with the same aspect and viewpoint as the driver.
    function photo() {
      const plate = node("canvas");
      const scale = Math.min(1,1100 / Math.max(view.width,view.height));
      plate.width = Math.round(view.width*scale);
      plate.height = Math.round(view.height*scale);
      plate.getContext("2d").drawImage(view,0,0,plate.width,plate.height);
      for (const quality of [.92,.76,.5,.3]) {
        const image = plate.toDataURL("image/jpeg",quality);
        if (image.startsWith("data:image/jpeg;base64,") && image.length < 590000) return image;
      }
      return "";
    }
    $("rover-photo").onclick = () => {
      if (photos.length >= 8) { notify("Eight photos saved. Remove one in the journal."); return; }
      if (dirty && view.clientWidth && view.clientHeight) paint(performance.now());
      const image = photo();
      if (!image) { notify("Photo unavailable"); return; }
      photos.push({image, label:locationText(s)});
      host.onRoverPhoto();
      host.ping(740);
      notify("Photo " + photos.length + " in journal · Report cover");
    };
    $("rover-finish").onclick = () => {
      stop();
      host.save();
      host.finish();
    };

    function journal() {
      stop();
      $("r-progress").textContent = s.found.length + " / 7 specimens   ·   " + photos.length +
        " / 8 photos   ·   " + area.gases.join(" + ") + ". Select a specimen to review or set a course.";
      const entries = $("r-entries"), pictures = $("r-pictures");
      entries.replaceChildren();
      pictures.replaceChildren();
      for (const item of area.sites) {
        const el = node("button"), known = s.found.includes(item.id);
        el.disabled = !Traverse.unlocked(s,item.id);
        const img = node("img");
        img.src = art.plates[item.id].toDataURL();
        img.alt = "";
        el.append(img,node("span", known ? item.name : el.disabled ? "Locked" : "↗ " + item.kind));
        el.classList.toggle("r-unknown",!known);
        el.onclick = () => {
          book.close();
          if (known) focus(item.id,true);
          else {
            choose(item.id);
            if (!near()) route(item);
          }
        };
        entries.append(el);
      }
      photos.forEach(({image,label},i) => {
        const item = node("div"), img = node("img");
        img.src = image;
        img.alt = "Surface at " + label;
        const save = node("button","Save JPG"), remove = node("button","Remove");
        save.onclick = () => host.download("rover-"+(i+1)+".jpg",image);
        remove.onclick = () => { photos.splice(i,1); journal(); };
        item.append(img,node("p",(i===photos.length-1 ? "Cover · " : "") + label),save,remove);
        pictures.append(item);
      });
      $("r-book-save").disabled = !s.found.length && !photos.length;
      if (!book.open) book.showModal();
    }
    $("rover-journal").onclick = journal;
    $("r-return").onclick = () => book.close();
    $("r-book-save").onclick = () => {
      const doc = document.implementation.createHTMLDocument("Fieldbook · " + mission.planet);
      const meta = node("meta");
      meta.name = "viewport"; meta.content = "width=device-width, initial-scale=1";
      doc.head.prepend(meta);
      doc.head.append(node("style","body{background:#0c1221;color:#f4f5ef;font:17px/1.6 system-ui;max-width:760px;margin:auto;padding:5%}article{border-top:1px solid #ffffff40;margin-top:30px;padding-top:20px;display:flow-root}small{color:#8cf4e1}article img{width:32%;float:left;margin-right:5%}img{max-width:100%}"));
      doc.body.append(node("small",mission.planet + "   /   " + mission.code),node("h1",mission.title),
        node("p",s.found.length + " specimens · " + area.gases.join(" + ") + " · " + area.notes.map(n=>n+1).join("–")));
      for (const id of s.found) {
        const entry = node("article"), img = node("img"), item = area.sites[id];
        img.src = art.plates[id].toDataURL();
        img.alt = item.kind;
        entry.append(img,node("small",locationText(item)),node("h2",item.name),node("p",item.detail));
        doc.body.append(entry);
      }
      for (const {image,label} of photos) {
        const img = node("img");
        img.src = image; img.alt = "Rover view at " + label;
        doc.body.append(node("p",label),img);
      }
      const charset = node("meta");
      charset.setAttribute("charset", "utf-8");
      doc.head.prepend(charset);
      doc.documentElement.lang = "en";
      const blob = new Blob(["<!doctype html>",doc.documentElement.outerHTML],{type:"text/html"});
      const url = URL.createObjectURL(blob);
      host.download("deepfield-fieldbook.html",url);
      setTimeout(()=> URL.revokeObjectURL(url),30000);
    };
    $("r-help").onclick = () => {
      stop();
      $("r-muted").checked = host.muted();
      $("r-reduce").checked = host.reduced();
      $("r-guide").showModal();
    };
    $("r-muted").onchange = () => $("audio").click();
    $("r-reduce").onchange = e => host.reduce(e.target.checked);

    function steer(k) {
      if (dest || scan) stop();
      drive.add(k);
      s.orbit = -.17;
      dirty = true;
    }
    for (const el of document.querySelectorAll("[data-drive]")) {
      const k = el.dataset.drive;
      el.onpointerdown = e => { el.setPointerCapture(e.pointerId); steer(k); };
      el.onlostpointercapture = () => drive.delete(k);
      el.onclick = e => { if (!e.detail) { steer(k); setTimeout(() => drive.delete(k),200); } };
    }
    const names = {ArrowUp:"w",ArrowLeft:"a",ArrowRight:"d",ArrowDown:"s"};
    const driveKey = e => names[e.key] || e.key.toLowerCase();
    addEventListener("keydown", e => {
      if (!active() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (paused()) {
        if (find.open && /^[1-8]$/.test(e.key) && !e.repeat) key(+e.key-1);
        return;
      }
      const k = driveKey(e);
      if (["w","a","s","d"].includes(k)) steer(k);
      else if (e.repeat) return;
      else if (k === "j") journal();
      else if (k === "p") $("rover-photo").click();
      else if (k === "[" || k === "]") cycle(k === "[" ? -1 : 1);
      else if (k === " " && !e.target.closest("button")) action.click();
      else if (k === "escape") stop();
      else return;
      e.preventDefault();
    });
    addEventListener("keyup", e => drive.delete(driveKey(e)));
    addEventListener("blur", () => { if (active()) stop(); });
    view.onpointerdown = e => {
      if (scan) return;
      view.setPointerCapture(e.pointerId);
      drag = {x:e.clientX,y:e.clientY,orbit:s.orbit};
    };
    view.onpointermove = e => {
      if (!drag) return;
      if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5) drag.moved = true;
      if (drag.moved) {
        s.orbit = drag.orbit - 5*(e.clientX-drag.x)/view.clientWidth;
        dirty = true;
      }
    };
    view.onpointerup = e => {
      if (!drag || drag.moved) return;
      const id = art.pick(e.offsetX/view.clientWidth,e.offsetY/view.clientHeight);
      if (id >= 0) {
        const {x,z} = Terrain.coords(id);
        route(Traverse.constrain(x,z));
      } else notify("Tap the ground to drive");
    };
    view.onlostpointercapture = () => { drag = null; };
    radar.onclick = e => {
      const r = radar.clientWidth/2, unit = Traverse.radius / (r * (1-28/radar.width));
      const p = Traverse.constrain(512+(e.offsetX-r)*unit,512+(e.offsetY-r)*unit);
      const closest = area.sites.filter(item=>Traverse.unlocked(s,item.id))
        .sort((a,b)=>Traverse.distance(a,p)-Traverse.distance(b,p))[0];
      if (Traverse.distance(p,closest)<Math.max(20,unit*10)) choose(closest.id);
      else route(p);
    };
    return {active,enter,setup,cover:()=>photos.at(-1)?.image,
      draft:()=>Traverse.snapshot(area,s,active()),samples:()=>Traverse.report(s,area,mission.source)};
  }
  return {create};
})();
