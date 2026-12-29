(()=>{
  "use strict";
  const $=id=>document.getElementById(id);
  const {islands,clamp,has}=Ports;
  const embedded=!!window.deepfieldMission;
  const input=window.deepfieldMission || JSON.parse($("port-data").textContent);
  // A saved game contains the player and a sanitized ledger. Do not carry
  // shell scripts or photographs from the host into downloaded games.
  const pristine=document.documentElement.cloneNode(true);
  pristine.querySelectorAll("script:not(#port-code):not(#port-data)").forEach(s=>s.remove());
  const w=Ports.world(input);
  const prior=input?.ports?.routes;
  let state=Ports.restore(w,input?.draft) || Ports.initial(Ports.validRoutes(prior,5)?prior:[]);
  let info,selected=-1,cargo=-1,over=-1,pointer=null,tipTimer,centres=[];
  let reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dirty=true,position=true,view=SkyScene.camera(),t=1;
  const canvas=$("sky"),scene=SkyScene.make(canvas,w),history=[];
  const buttons=[],names=["Day","Dusk","Night"];
  const direction=["E","SE","S","SW","W","NW","N","NE"];
  const orderName=i=>islands[i].name;
  const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const showDialog=id=>$(id).showModal();
  const narrow=()=>getComputedStyle($("port-orders")).display!=="none";
  const pad=n=>String(n).padStart(2,"0");

  let audio;
  const listening=()=>$("port-sound").getAttribute("aria-pressed")==="true";
  function chime(indices) {
    if(!audio || !listening())return;
    indices.forEach((i,k)=>{
      const tune=[0,2,4,7,9,12,14,16][w.notes[i%5]]+(i===5?12:0);
      const start=audio.currentTime+k*.13;
      for(const n of [1,2,3]) {
        const tone=audio.createOscillator(),gain=audio.createGain();
        tone.frequency.value=329.63*2**(tune/12)*n;
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(.09/n,start+.014);
        gain.gain.exponentialRampToValueAtTime(.0001,start+1.35/n);
        tone.connect(gain).connect(audio.destination);
        tone.start(start);tone.stop(start+1.4/n);
      }
    });
  }
  $("port-sound").onclick=async()=>{
    try {
      audio??=new AudioContext();
      const on=!listening();
      if(on)await audio.resume();else await audio.suspend();
      $("port-sound").setAttribute("aria-pressed",String(on));
      if(on)chime([0,1,2,3,4]);
    } catch {message("Chimes are unavailable here.");}
  };

  function send(type,value) {
    if(embedded)parent.postMessage({type:"deepfield:"+type,stage:"ports",value},"*");
  }
  function draft(){send("draft",Ports.snapshot(w,state));}
  function download(name,blob) {
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="Skyferry-"+name;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function save() {
    const data={seed:w.seed,moon:w.moon,design:w.design,source:{notes:w.notes},
      soar:{visited:w.visited,track:w.track},draft:Ports.snapshot(w,state)};
    pristine.querySelector("#port-data").textContent=JSON.stringify(data).replaceAll("<","\\u003c");
    download("day-"+(state.day+1)+".html",new Blob(["<!doctype html>\n",pristine.outerHTML],{type:"text/html;charset=utf-8"}));
  }
  function csv() {
    const rows=[["Day","Order","Cargo","From","To","Via","Flight seconds","Due seconds","Status","Wind toward","Wind km/h"]];
    state.priority.forEach((k,i)=>{
      const {a,b,due,status,path}=info.crates[k];
      rows.push([state.day+1,i+1,islands[a].cargo,orderName(a),orderName(b),
        path?.stops.slice(1,-1).map(orderName).join(" > ") || "",path?.time ?? "",due,status,direction[info.wind],info.strength]);
    });
    download("manifest-"+(state.day+1)+".csv",new Blob([rows.map(r=>r.join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  }
  function picture(forFilm=false) {
    const frame=document.createElement("canvas");
    const width=forFilm?1440:2400,height=width*9/16;
    const camera=forFilm?{...SkyScene.camera(),mode:view.mode}:view;
    const portrait=SkyScene.make(frame,w);
    portrait.resize(width,height,{left:0,top:2,width,height:height-12},1);
    portrait.draw(camera,state,info,t,null);
    return frame;
  }
  $("port-photo").onclick=()=>{
    picture().toBlob(blob=>{
      if(blob)download("day-"+(state.day+1)+".jpg",blob);
      else message("Could not create photo.");
    },"image/jpeg",.94);
  };
  $("port-save").onclick=save;
  $("port-log").onclick=csv;
  $("port-finish").onclick=()=>{
    if(!state.landed)return;
    if(!embedded){save();return;}
    const frame=picture(true);
    let quality=.91,image;
    do { image=frame.toDataURL("image/jpeg",quality); quality-=.1; } while(image.length>725000 && quality>.1);
    draft();
    send("complete",Ports.report(w,state,image));
  };

  function resize() {
    const {x:left,y:top,width,height}=$("waterline").getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio || 1,2,Math.sqrt(4000000/(innerWidth*innerHeight)));
    scene.resize(innerWidth,innerHeight,{left,top,width,height},dpr);
    position=dirty=true;
    if(!narrow() && $("orders").open)$("orders").close();
  }
  function locate() {
    const W=$("chart").clientWidth,H=$("chart").clientHeight;
    // A low camera angle can project two distant towns onto overlapping
    // nameplates. Place each label in the nearest open row, preserving the
    // geographic ordering and leaving room for the controls on small screens.
    const placed=[];
    const tags=buttons.map((button,i)=>{
      const pt=centres[i],half=button.offsetWidth/2;
      return {button,half,x:clamp(pt.x,half+5,W-half-5),y:pt.label,h:button.offsetHeight};
    }).sort((a,b)=>b.y-a.y);
    for(const label of tags) {
      const {button,half,x,h}=label;
      let y=clamp(label.y,66,H-73);
      for(const prev of placed) {
        if(Math.abs(x-prev.x)<prev.half+half+3 && Math.abs(y-prev.y)<h+4)
          y=prev.y-h-4;
      }
      button.style.left=x+"px";
      button.style.top=y+"px";
      placed.push({x,y,half});
    }
    const deg=view.yaw*180/Math.PI;
    $("port-home").firstElementChild.style.transform="rotate("+deg+"deg)";
    $("wind").firstElementChild.style.transform="rotate("+(info.wind*45+deg)+"deg)";
  }
  let playing=false,replayAt=null,flightTime=1,elapsed=0;
  function trace(seconds) {
    replayAt=seconds;
    const progress=seconds===null?[]:Ports.timeline(info,seconds);
    const arrived=progress.filter(p=>p.arrived).length;
    $("scrub").value=seconds ?? flightTime;
    $("trace").textContent=seconds===null?"Replay":Math.round(seconds)+"s · "+arrived+"/"+info.delivered;
    $("play-glyph").setAttribute("d",playing?"M8 4v16M16 4v16":"M6 4v16l14-8Z");
    $("port-replay").setAttribute("aria-label",playing?"Pause replay":"Replay parcel deliveries");
    for(const [i,button] of Array.from($("cargo").children).entries()) {
      const piece=progress.find(p=>p.index===state.priority[i]);
      button.classList.toggle("in-flight",!!piece && !piece.arrived);
      button.classList.toggle("arrived",!!piece?.arrived);
      if(piece)button.style.setProperty("--progress",100*seconds/piece.arrival+"%");
    }
    dirty=true;
  }
  function play(enabled,seconds) {
    playing=enabled;
    elapsed=seconds ?? 0;
    trace(seconds);
  }
  $("port-replay").onclick=()=>{
    const from=replayAt===null || replayAt>=flightTime?0:replayAt;
    play(!playing,from);
  };
  $("scrub").oninput=e=>play(false,Number(e.target.value));
  function render() {
    centres=scene.draw(view,state,info,t,{from:selected,to:over<0?undefined:over,cargo,seconds:replayAt});
    if(position)locate();
    dirty=position=false;
  }
  let last;
  function frame(now) {
    if(!last || dirty || ((!reduced || playing) && now-last>29)) {
      if(playing && last) {
        const previous=elapsed;
        elapsed+=Math.min(now-last,100)*flightTime/11500;
        for(const piece of Ports.timeline(info,elapsed)) {
          if(piece.arrived && piece.arrival>previous)chime([piece.b]);
        }
        if(elapsed>=flightTime*1.08)play(false,null);
        else if(Math.floor(elapsed)!==replayAt)trace(Math.min(flightTime,Math.floor(elapsed)));
      }
      if(!reduced && last)t+=Math.min(now-last,90)/1000;
      last=now;render();
    }
    requestAnimationFrame(frame);
  }
  function focus(id) {
    if(playing || replayAt!==null)play(false,null);
    view={...SkyScene.camera(),mode:view.mode,focus:id,survey:view.survey};
    if(id>=0) {
      view.zoom=2.38;
      view.tilt=.56;
      $("place").textContent=orderName(id);
      $("lore").textContent=islands[id].lore;

    }
    $("chart").classList.toggle("visiting",id>=0);
    $("tour").hidden=id<0;
    if(id>=0)$("back").focus();
    selected=over=-1;
    resize();markers();hint();
  }
  const rotate=(dx,dy)=>{
    view.yaw=(view.yaw+dx)%(Math.PI*2);
    view.tilt=clamp(view.tilt+dy,.44,.94);
    position=dirty=true;
  };
  const visit=()=>focus(view.focus<0?Math.max(0,selected):-1);
  $("port-flight").hidden=w.track.length<2;
  $("port-flight").onclick=()=>{
    if(view.focus>=0 || w.track.length<2)return;
    view.survey=!view.survey;
    $("port-flight").setAttribute("aria-pressed",String(view.survey));
    if(view.survey)message("Survey flight · "+w.visited.length+" ports visited");
    else hint();
    dirty=true;
  };
  $("port-visit").onclick=visit;
  $("port-home").onclick=$("back").onclick=()=>focus(-1);
  $("previous").onclick=()=>focus((view.focus+5)%6);
  $("next").onclick=()=>focus((view.focus+1)%6);
  $("port-orbit").onclick=()=>rotate(Math.PI/6,0);
  $("port-light").onclick=()=>{
    view.mode=(view.mode+1)%3;
    $("port-light").lastElementChild.textContent=names[view.mode];
    dirty=true;
  };
  $("port-help").onclick=()=>showDialog("guide");
  $("reduced").checked=reduced;
  $("reduced").onchange=()=>{reduced=$("reduced").checked; if(reduced)play(false,null); dirty=true;};
  if(embedded)$("connected").hidden=true;
  $("save-info").textContent="Save game downloads a playable HTML copy for offline use. "+
    (embedded?"The expedition also keeps a draft automatically.":"Save before closing this tab.");
  $("fleet").textContent=w.design.name+" sets the fleet’s livery and speed. Your glider’s "+Math.round(w.design.speed)+
    " km/h cruise and "+Math.round(w.design.glide)+" glide ratio shape each forecast.";

  const artwork=[
    '<path d="M2 5h20v14H2z" fill="#f6df97"/><path d="m2 5 10 9L22 5M2 19l7-8m13 8-7-8"/><circle cx="12" cy="13" r="2.5" fill="#ec6b37"/>',
    '<path d="M10 5V3h4v2M4 18h16M10 20q2 4 4 0"/><path d="M4 17Q6 15 6 10a6 6 0 0 1 12 0q0 5 2 7Z" fill="#fcb946"/>',
    '<path d="M12 22V5"/><path d="M12 8Q8 5 12 1q4 4 0 7ZM12 14q0-7 6-7 0 7-6 7ZM12 20q0-6 6-6 0 6-6 6ZM12 14Q5 14 5 7q7 0 7 7ZM12 20q-7 0-7-6 7 0 7 6Z" fill="#faca58"/>',
    '<path d="M12 22v-8m0 8Q3 22 3 16q8 0 9 6Z" fill="#7faf69"/><path d="M8 6a4 4 0 0 1 8 0q8 1 3 6 1 7-7 4-8 3-7-4-5-5 3-6Z" fill="#ee858c"/><circle cx="12" cy="10" r="3" fill="#ffdf8a"/>',
    '<path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z" fill="#76cdd8"/><path d="M8 14q0 4 4 4" stroke="white"/>',
    '<path d="M2 14 7 5l8-2 6 7 1 7-8 5-9-3Z" fill="#697986"/><path d="m2 14 7-3 6-8m-6 8 5 11m-5-11 12-1"/>'
  ];
  function populate() {
    $("cargo").replaceChildren();
    state.priority.forEach((k,i)=>{
      const {a,b,status,path}=info.crates[k];
      const button=document.createElement("button");
      button.type="button";
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+artwork[a]+'</svg>';
      const label=status==="On time"?"✓ "+path.time+"s":status;
      button.append(orderName(a),node("i","→"),orderName(b),node("span",label));
      button.setAttribute("aria-label",islands[a].cargo+" from "+orderName(a)+" to "+orderName(b)+", "+label);
      button.setAttribute("aria-haspopup","dialog");
      button.className="order "+(status==="On time"?"good":status==="No link"?"":"warning");
      button.onclick=()=>waybill(k,i);
      button.onmouseenter=button.onfocus=()=>{cargo=k;dirty=true;};
      button.onmouseleave=button.onblur=()=>{cargo=-1;dirty=true;};
      $("cargo").append(button);
    });
  }
  function waybill(k,i) {
    const {a,b,due,path,status}=info.crates[k];
    $("invoice").textContent="Order "+pad(i+1)+" · "+islands[a].cargo;
    $("bill-title").textContent=orderName(a)+" → "+orderName(b);
    const reason={
      "Full":"Earlier orders took the slots on this path. Try sending this crate first.",
      "Late":"A faster connection is needed.",
      "No link":"Build a direct link or use a transfer.",
      "On time":"This order has a seat on every leg."
    };
    $("terms").textContent="Due in "+due+"s. "+(path?"Flight time "+path.time+"s. ":"")+reason[status];
    $("legs").replaceChildren();
    path?.legs.forEach((leg,index)=>{
      const start=path.stops[index],end=path.stops[index+1];
      $("legs").append(node("li",orderName(start)+" → "+orderName(end)+" · "+info.cost[start][end]+"s · "+info.load[leg]+"/2 booked"));
    });
    const linked=has(state.routes,a,b);
    $("direct").disabled=state.landed || (!linked && state.routes.length>=Ports.fleet(state.day));
    $("direct").textContent=linked?"Remove link":$("direct").disabled?"No spare ferry":"Link directly";
    $("prefer").disabled=state.landed || i===0;
    $("prefer").onclick=()=>{change(Ports.prefer(state,k));$("bill").close();};
    $("direct").onclick=()=>{change(Ports.toggle(state,a,b));$("bill").close();};
    showDialog("bill");
  }
  for(const button of document.querySelectorAll(".close"))
    button.onclick=()=>button.closest("dialog").close();
  $("port-orders").onclick=()=>{
    $("mobile-cargo").append($("cargo-box"));showDialog("orders");
  };
  $("orders").onclose=()=>$("dispatch").insertBefore($("cargo-box"),$("actions"));
  $("bill").onclose=()=>{cargo=-1;dirty=true;};

  function hint() {
    clearTimeout(tipTimer);
    $("tip").textContent=state.landed?"Select an island to visit its town.":
      selected>=0?"From "+orderName(selected)+" · Pick a destination":
      info.ready?"Ready to dispatch · "+info.delivered+" on time":
      state.routes.length>=Ports.fleet(state.day)?"Repeat a pair to free a ferry.":
      "Tap two islands to link them.";
  }
  function message(text) {
    clearTimeout(tipTimer);
    $("tip").textContent=text;
    tipTimer=setTimeout(hint,3000);
  }
  function markers() {
    buttons.forEach((button,i)=>{
      button.setAttribute("aria-pressed",String(selected===i));
      button.classList.toggle("over",over===i && selected!==i);
      button.classList.toggle("linked",info.network.has(i));
      button.classList.toggle("selected",selected===i);
    });
    dirty=true;
  }
  function refresh() {
    info=Ports.preview(w,state);
    selected=cargo=over=-1;
    const flown=state.landed,limit=Ports.fleet(state.day);
    $("day").textContent="Day "+pad(state.day+1);
    $("wind").lastElementChild.textContent=direction[info.wind]+" "+info.strength+" km/h";
    $("line-name").textContent=w.name;
    $("goal").textContent=flown?
      (state.streak>=3?"Three perfect days! ":info.delivered===info.orders.length?"Perfect dispatch! ":"Delivered "+info.delivered+" of "+info.orders.length+". ")+
      (state.day===0?"Your sixth ferry arrives tomorrow.":Ports.score(state)+"% on time across all days."):
      info.ready?"Ready to dispatch. Rework your routes to improve the forecast.":"Connect all six islands and deliver at least four orders on time.";
    const stat=(id,n,max)=>{
      const cell=$(id);
      cell.replaceChildren(String(n),node("small"," / "+max));
      cell.style.color=n===max?"var(--sea)":"";
    };
    stat("linked",info.network.size,6);
    stat("ferries",state.routes.length,limit);
    stat("ontime",info.delivered,info.orders.length);
    $("eta").textContent=flown?"Delivered":"On time";
    $("freight-count").textContent=flown?"Flown today":"Arrival forecast";
    $("port-undo").disabled=!history.length;
    $("port-auto").hidden=flown;
    $("port-day").disabled=flown?state.day>=9999:!info.ready;
    $("port-day").querySelector("span").textContent=flown?"Next day":"Dispatch";
    $("port-day").classList.toggle("primary",!flown);
    $("port-finish").disabled=$("port-finish").hidden=!flown;
    $("port-finish").textContent=embedded?"Make film":"Save game";
    $("ledger").textContent=state.booked?state.total+" delivered · "+Ports.score(state)+"% on time · "+state.streak+" perfect in a row":"Two crates per ferry · Tap an order for details";
    markers();hint();populate();
    $("tip").hidden=flown;
    $("replay").hidden=!flown;
    if(flown) {
      flightTime=Math.max(...Ports.timeline(info,0).map(item=>item.arrival));
      $("scrub").max=flightTime;
    }
    play(false,null);
    position=dirty=true;
  }
  function change(next) {
    if(next===state)return;
    if(history.length>=80)history.shift();
    history.push(state);
    state=next;refresh();draft();
  }
  $("port-undo").onclick=()=>{
    if(history.length) {
      state=history.pop();refresh();draft();
      chime([0]);
    }
  };
  $("port-auto").onclick=()=>{
    if(view.focus>=0)focus(-1);
    change(Ports.assist(w,state));chime([0,2,3]);
  };
  $("port-day").onclick=()=>{
    if(view.focus>=0)focus(-1);
    if(state.landed){change(Ports.next(state));chime([3,4]);}
    else if(info.ready) {
      change(Ports.dispatch(w,state));
      if(!reduced)play(true,0);
      else chime(state.priority.filter(k=>info.crates[k].status==="On time").map(k=>info.crates[k].b));
    }
  };
  function connect(a,b) {
    if(a===b){selected=-1;markers();hint();return;}
    const next=Ports.toggle(state,a,b);
    if(next===state) {
      selected=over=-1;markers();message("No ferry left. Repeat a pair to remove it.");
      return;
    }
    change(next);chime([a,b]);
  }
  function choose(i) {
    if(state.landed || view.focus>=0){focus(i);return;}
    if(selected<0){selected=i;chime([i]);markers();hint();}
    else connect(selected,i);
  }
  islands.forEach(({id,name})=>{
    const b=document.createElement("button"),seen=w.visited.includes(id);
    b.className="marker";b.dataset.id=id;
    b.append(node("b",id+1),name);
    b.title=name+(seen?" · Surveyed · 13s faster departure":"");
    b.setAttribute("aria-label",String(id+1)+" "+b.title);
    if(seen)b.append(document.createElement("i"));
    b.onclick=event=>{if(!event.detail)choose(id);};
    buttons.push(b);$("markers").append(b);
  });

  // Native buttons are keyboard alternatives to clicking the terrain.
  // Capture drags centrally so touch and mouse share the same route preview.
  function hit(x,y,target) {
    if(view.focus>=0)return -1;
    const badge=target?.closest(".marker");
    if(badge)return Number(badge.dataset.id);
    return centres.findIndex(p=>Math.hypot(p.x-x,(p.y-y)*1.12)<p.r*1.09);
  }
  $("table").onpointerdown=e=>{
    if(pointer || e.button!==0 || !(e.target===canvas || e.target.closest(".marker")))return;
    const from=hit(e.clientX,e.clientY,e.target);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,from,dragging:false};
    $("table").setPointerCapture(e.pointerId);
  };
  $("table").onpointermove=e=>{
    if(pointer && e.pointerId!==pointer.id)return;
    const x=e.clientX,y=e.clientY,at=hit(x,y,pointer?document.elementFromPoint(x,y):e.target);
    if(pointer) {
      const dx=x-pointer.x,dy=y-pointer.y;
      if(!pointer.dragging && Math.hypot(dx,dy)<5)return;
      pointer.dragging=true;
      if(pointer.from<0 || state.landed) {
        rotate(dx*.007,dy*.002);
        pointer.x=x;pointer.y=y;
        return;
      }
      selected=pointer.from;
    }
    if(over!==at || pointer) {
      over=at;
      canvas.style.cursor=at>=0?"pointer":"grab";
      markers();
    }
  };
  $("table").onpointerup=e=>{
    if(!pointer || e.pointerId!==pointer.id)return;
    const {dragging,from}=pointer;
    pointer=null;
    if(!dragging && from>=0)choose(from);
    else if(dragging && from>=0 && over>=0 && !state.landed)connect(from,over);
    else if(!dragging || from>=0) {
      selected=over=-1;markers();hint();
    }
  };
  $("table").onlostpointercapture=e=>{
    if(pointer?.id===e.pointerId) {
      pointer=null;selected=over=-1;markers();hint();
    }
  };
  const keys={f:"port-flight",a:"port-auto",d:"port-day",z:"port-undo",l:"port-light",m:"port-sound",
    p:"port-photo","?":"port-help",home:"port-home"};
  document.addEventListener("keydown",e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]"))return;
    const key=e.key.toLowerCase();
    if(e.target===$("scrub") && (key.startsWith("arrow") || key==="home"))return;
    if(/^[1-6]$/.test(key))choose(Number(key)-1);
    else if(key==="v")visit();
    else if(key==="escape"){
      if(view.focus>=0)focus(-1);
      else{selected=over=-1;markers();hint();}
    }
    else if(key==="arrowleft" || key==="arrowright")rotate(key==="arrowleft"?-.12:.12,0);
    else if(key==="arrowup" || key==="arrowdown")rotate(0,key==="arrowup"?.04:-.04);
    else if(Object.hasOwn(keys,key)) {
      const button=$(keys[key]);
      if(!button.hidden && !e.repeat)button.click();
    } else return;
    e.preventDefault();
  });
  refresh();resize();render();
  const observer=new ResizeObserver(resize);
  observer.observe($("waterline"));observer.observe($("table"));
  requestAnimationFrame(frame);
})();
