(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const stored=JSON.parse($("reef-data").textContent);
  const input=window.deepfieldMission||stored;
  const embedded=!!window.deepfieldMission;
  // Keep only the instrument shell. Never export injected host scripts or
  // photographs belonging to another chapter.
  const pristine=document.documentElement.cloneNode(true);
  pristine.querySelectorAll("script:not(#reef-code):not(#reef-data)").forEach(script=>script.remove());
  pristine.querySelector("#reef-data").textContent="null";
  const w=Reef.world(input);
  let s=Reef.restore(w,input?.draft)||Reef.initial(w);
  let info,choice=1,selected=-1,toastTimer,pulse,redraw=true;
  let reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let tick=0,last=0,playing,ac,scoreStart,muted=true,sounding=-1;
  const canvas=$("ocean");
  const water=ReefWater.create(w,()=>{redraw=true;});
  const history=[], buttons=[], palette=[], sizes=Array(12).fill(1);
  const label=i=>Reef.species[i].name;
  const pairLabel=id=>Reef.pairs[id].map(label).join(" + ");
  const rockName=i=>(i<6?"Back":"Front")+" "+(i%6+1);
  function notify(text) {
    clearTimeout(toastTimer);
    $("reef-message").hidden=false;$("reef-message").textContent=text;
    toastTimer=setTimeout(()=>$("reef-message").hidden=true,2450);
  }
  function saveDraft(){
    if(embedded) parent.postMessage({type:"deepfield:draft",stage:"reef",value:Reef.snapshot(w,s)},"*");
  }
  function download(title,data) {
    const link=document.createElement("a");
    link.href=typeof data==="string" ? data : URL.createObjectURL(data);
    link.download="singing-sea-"+title;link.click();
    if(typeof data!=="string") setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function saveGarden(){
    const data={seed:w.seed,moon:w.moon,echo:{depth:w.depth,x:input?.echo?.x||0,notes:w.notes},
      dive:{song:w.call,finds:w.fauna},draft:Reef.snapshot(w,s)};
    const shell=pristine.cloneNode(true);
    shell.querySelector("#reef-data").textContent=JSON.stringify(data).replace(/</g,"\\u003c");
    download("reef.html",new Blob(["<!doctype html>\n",shell.outerHTML],{type:"text/html;charset=utf-8"}));
  }
  async function photo(compact) {
    await water.ready;
    const c=ReefForms.tile(1680,940);
    water.draw(c,s,Reef.conditions(w,s),compact?1:tick,{album:compact});
    if (!compact) return c.toDataURL("image/jpeg",.94);
    for(const q of [.87,.74,.6,.41,.24]){
      const jpeg=c.toDataURL("image/jpeg",q);
      if(jpeg.length<700000)return jpeg;
    }
    const small=ReefForms.tile(840,470);
    small.getContext("2d").drawImage(c,0,0,840,470);
    return small.toDataURL("image/jpeg",.58);
  }
  function highlight(index) {
    if(index===sounding)return;
    buttons[sounding]?.classList.remove("sounding");
    sounding=index;buttons[sounding]?.classList.add("sounding");
  }
  function sound(on) {
    if(playing){
      const {source,gain}=playing;
      gain.gain.setTargetAtTime(0,ac.currentTime,.02);
      source.stop(ac.currentTime+.1);
      playing=null;highlight(-1);
    }
    try {
      if(on){
        if(!ac)ac=new AudioContext();
        ac.resume().catch(()=>sound(false));
        const [left,right]=ReefScore.signal(w,s);
        const buffer=ac.createBuffer(2,left.length,ReefScore.rate);
        buffer.copyToChannel(left,0);buffer.copyToChannel(right,1);
        const source=ac.createBufferSource(),gain=ac.createGain();
        source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(ac.destination);
        gain.gain.value=.84;
        scoreStart=ac.currentTime;
        source.start();playing={source,gain};
      }
    }catch{on=false;notify("Use Save WAV to hear your garden.");}
    muted=!on;
    $("reef-sound").setAttribute("aria-pressed",String(on));
    $("reef-sound").setAttribute("aria-label",on?"Stop reef music":"Play reef music");
    $("reef-sound").querySelector("span").textContent=on?"Stop":"Listen";
  }
  function chime(i) {
    if(muted||!ac)return;
    const frequency=ReefScore.hz[w.notes[i%5]];
    const source=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime;
    source.frequency.value=frequency;source.connect(gain);gain.connect(ac.destination);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.091,t+.03);
    gain.gain.exponentialRampToValueAtTime(.0001,t+1.5);
    source.start(t);source.stop(t+1.5);
  }
  function resize() {
    const scale=Math.min(devicePixelRatio||1,1.8,2000/Math.max(1,canvas.clientWidth));
    const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
    if(canvas.width===width && canvas.height===height)return;
    canvas.width=width;canvas.height=height;redraw=true;
  }
  function animate(ms) {
    requestAnimationFrame(animate);
    if(document.hidden || (!redraw && ms-last<1000/32))return;
    const dt=Math.min(.064,(ms-last)/1000);last=ms;
    if(playing){
      const beat=Math.floor(((ac.currentTime-scoreStart)%ReefScore.duration)/ReefScore.beat)-5;
      highlight(s.cells[beat] ? beat : -1);
    }
    if(reduced&&!redraw)return;
    if(!reduced)tick+=dt;
    redraw=false;
    for(let i=0;i<sizes.length;i++)sizes[i]=reduced?1:Math.min(1,sizes[i]+dt*.84);
    if(pulse && (reduced || (pulse.phase+=dt*1.4)>=1))pulse=undefined;
    water.draw(canvas,s,info,tick,{pulse,growth:sizes});
  }
  function choose(i) {
    choice=i;
    palette.forEach((button,j)=>button.setAttribute("aria-pressed",String(i===j)));
    if(info)render();
  }
  function inspectLinks(i) {
    const overlay=$("reef-links");
    overlay.replaceChildren();
    for(const b of buttons)b.classList.remove("partner");
    if(i<0)return;
    const type=s.cells[i]?.type??choice;
    for(const [a,b] of Reef.edges) {
      if(a!==i&&b!==i)continue;
      const j=a===i?b:a;
      const link=document.createElementNS("http://www.w3.org/2000/svg","line");
      const start=ReefWater.sites[i],end=ReefWater.sites[j];
      link.setAttribute("x1",100*start.x+"%");link.setAttribute("y1",100*start.y+"%");
      link.setAttribute("x2",100*end.x+"%");link.setAttribute("y2",100*end.y+"%");
      if(s.cells[j]&&s.cells[j].type!==type)link.classList.add("pair");
      buttons[j].classList.add("partner");
      overlay.append(link);
    }
  }
  function plant(i){
    if(s.cells[i]) {
      selected=i;
      const c=s.cells[i], pairs=info.links.filter(l=>l.a===i||l.b===i);
      $("inspect-site").textContent=rockName(i)+" · "+(c.age>=2?"Mature":"Bud");
      $("inspect-title").textContent=label(c.type)+" "+Reef.species[c.type].kind;
      $("inspect-copy").textContent=(c.age>=2?
        "Forms "+pairs.length+" habitat "+(pairs.length===1?"link":"links")+" with mature neighbours. ":
        "Needs "+(c.age===1||Reef.flow(w,s)===c.type?"one more tide":"two more tides")+" to mature. ")+
        "Pruning removes this colony and restores one spore, up to six.";
      $("inspector").showModal();chime(i);return;
    }
    if(!s.spores){notify("Advance the tide to replenish spores.");return;}
    change(Reef.place(s,i,choice),i);
  }
  function change(next,index=-1,undo=false){
    if(next===s)return;
    if(!undo) {
      history.push(s);
      if(history.length>60)history.shift();
    }
    const guests=new Set(info.guests.map(g=>g.id));
    next.cells.forEach((cell,i)=>{
      const old=s.cells[i];
      if(cell && (!old || cell.type!==old.type))sizes[i]=.19;
      else if(cell && cell.age!==old.age)sizes[i]=.68;
    });
    if(index>=0)pulse={site:index,phase:0};
    s=next;render();saveDraft();
    if(!muted){sound(true);chime(index>=0?index:s.cycle);}
    const arrived=info.guests.filter(f=>!guests.has(f.id));
    if(!undo && arrived.length) notify(arrived.map(f=>f.name).join(" · ")+" arrived");
    else if(undo)notify("Last change undone");
    else $("reef-message").hidden=true;
  }
  function render() {
    redraw=true;
    info=Reef.conditions(w,s);
    const next=Reef.suggest(w,s);
    const flow=Reef.flow(w,s);
    const visitor=w.fauna.find(g=>!info.active.has(g.id));
    const absent=Reef.pairs.findIndex((_,i)=>!info.active.has(i));
    const pair=visitor?.id ?? absent;
    const current=Reef.currents[flow];
    $("reef-diversity").textContent=info.diversity+"%";
    $("reef-visitors").textContent=info.guests.length+" / "+w.fauna.length;
    $("reef-cycle").textContent="Tide "+String(s.cycle+1).padStart(2,"0")+" · "+current+" current";
    $("reef-undo").disabled=!history.length;
    $("reef-spores").replaceChildren("Spores ");
    for(let j=0;j<Reef.cap;j++){
      const dot=document.createElement("i");
      if(j<s.spores) dot.className="full";
      $("reef-spores").append(dot);
    }
    $("reef-spores").setAttribute("aria-label",s.spores+" of "+Reef.cap+" spores");
    buttons.forEach((b,i)=>{
      const c=s.cells[i],planting="Plant "+label(choice);
      const action=c?(label(c.type)+(c.age<2?" bud":" coral")):planting;
      b.title=rockName(i)+" · "+action;
      b.setAttribute("aria-label",b.title);
      b.classList.toggle("planted",!!c);b.classList.toggle("bud",!!c&&c.age<2);
      b.classList.toggle("suggest",!c&&next?.site===i);
      b.style.setProperty("--tint",Reef.species[c?.type??choice].color);
      b.textContent=c?"":"+";
    });
    inspectLinks(buttons.indexOf(document.activeElement));
    $("reef-finish").disabled=!info.ready;
    $("reef-finish").classList.toggle("primary",info.ready);
    $("reef-tend").classList.toggle("primary",!info.ready);
    const title=info.diversity===100?"All six pairs in bloom":
      info.ready?"A living reef":info.buds?"Let your buds mature":
      info.types.size>=3?"Attract a visitor":"Grow three coral colours";
    $("reef-status").textContent=title;
    $("reef-hint").textContent=info.buds?
      "Advance the tide. "+label(flow)+" thrives in this current and grows twice as fast.":
      info.diversity===100?"Listen to the chorus or save your garden to play it again.":
      info.ready?"Try "+pairLabel(pair)+" on neighbouring rocks for a new habitat.":
      info.types.size>=3?"Pair "+pairLabel(pair)+" on nearby rocks for "+visitor.name+".":
      "Tap + to plant "+label(choice)+", then advance the tide. Or use Auto tend to guide growth.";
    if(!s.spores&&!info.buds)$("reef-hint").textContent="Advance the tide to restore your spores.";
    $("reef-tend").title=next?
      "Plant "+label(next.type)+" at "+rockName(next.site)+" and advance the tide (A)":
      "Advance the tide (A)";
  }
  function journal(){
    $("guest-list").replaceChildren();$("pair-list").replaceChildren();
    for(const f of w.fauna){
      const row=document.createElement("div"), image=document.createElement("canvas");
      const active=info.active.has(f.id);
      row.className="guest"+(active?" active":"");
      image.width=124;image.height=104;
      const src=water.visitors.get(f.id);
      const scale=Math.min(124/src.width,104/src.height);
      image.getContext("2d").drawImage(src,(124-src.width*scale)/2,(104-src.height*scale)/2,src.width*scale,src.height*scale);
      const name=document.createElement("div"),action=document.createElement("span"),label=document.createElement("i");
      name.textContent=f.name;action.textContent=pairLabel(f.id);name.append(action);
      label.textContent=active?"Visiting":"Absent";
      row.append(image,name,label);$("guest-list").append(row);
    }
    $("pair-title").textContent="Habitat pairs · "+info.active.size+" / 6";
    Reef.pairs.forEach((_,id)=>{
      const p=document.createElement("span"),on=info.active.has(id);
      p.textContent=(on?"✓ ":"○ ")+pairLabel(id);
      p.classList.toggle("active",on);$("pair-list").append(p);
    });
    $("journal").showModal();
  }
  function immersive(on){
    $("reef").classList.toggle("immersive",on);
    $("reef-exit").hidden=!on;
    $("reef-view").setAttribute("aria-pressed",String(on));
    (on?$("reef-exit"):$("reef-view")).focus({preventScroll:true});
  }
  $("reef-title").textContent=w.name;
  $("reef-coords").textContent=w.depth+" m · Under ice";
  $("reef-hub").hidden=embedded;
  $("reef-finish").querySelector("span").textContent=embedded?"Create book":"Save garden";
  Reef.species.forEach((kind,i)=>{
    const button=document.createElement("button"),plate=document.createElement("canvas");
    plate.width=130;plate.height=100;plate.setAttribute("aria-hidden","true");
    plate.getContext("2d").drawImage(water.forms[i].image,0,0,130,100);
    const key=document.createElement("kbd");key.textContent=i+1;
    button.className="seed";button.title=kind.name+" "+kind.kind+" ("+(i+1)+")";
    button.setAttribute("aria-label",kind.name);
    button.style.setProperty("--tint",kind.color);
    button.append(plate,kind.name,key);button.onclick=()=>{choose(i);chime(i);};
    $("reef-palette").append(button);palette.push(button);
  });
  ReefWater.sites.forEach((site,i)=>{
    const button=document.createElement("button");button.className="rock";
    button.style.left=site.x*100+"%";button.style.top=site.y*100+"%";
    button.onclick=()=>plant(i);
    button.onpointerenter=event=>{if(event.pointerType==="mouse")inspectLinks(i);};
    button.onfocus=()=>inspectLinks(i);
    button.onblur=button.onpointerleave=()=>inspectLinks(-1);
    buttons.push(button);$("reef-sites").append(button);
  });
  $("reef-tend").onclick=()=>{
    const plan=Reef.suggest(w,s);
    change(Reef.advance(w,plan?Reef.place(s,plan.site,plan.type):s),plan?.site);
  };
  $("reef-tide").onclick=()=>change(Reef.advance(w,s));
  $("reef-prune").onclick=()=>{
    $("inspector").close();change(Reef.place(s,selected,null),selected);
  };
  $("reef-undo").onclick=()=>{if(history.length)change(history.pop(),-1,true);};
  $("reef-start").onclick=()=>{$("help").close();$("reset").showModal();};
  $("reef-confirm").onclick=()=>{$("reset").close();change(Reef.initial(w));};
  $("reef-help").onclick=()=>$("help").showModal();
  $("reef-life").onclick=journal;
  $("reef-view").onclick=()=>immersive(true);
  $("reef-exit").onclick=()=>immersive(false);
  $("reef-sound").onclick=()=>sound(muted);
  $("reef-reduce").checked=reduced;
  $("reef-reduce").onchange=event=>{reduced=event.target.checked;redraw=true;};
  $("reef-wav").onclick=()=>download("chorus.wav",new Blob([ReefScore.wav(ReefScore.signal(w,s))],{type:"audio/wav"}));
  $("reef-photo").onclick=async()=>download("panorama.jpg",await photo(false));
  $("reef-save").onclick=saveGarden;
  $("reef-finish").onclick=async()=>{
    if(!info.ready)return;
    if(!embedded){saveGarden();return;}
    const image=await photo(true);
    if(!info.ready)return;
    saveDraft();
    parent.postMessage({type:"deepfield:complete",stage:"reef",value:Reef.report(w,s,image)},"*");
  };
  for(const close of document.querySelectorAll(".close,.close-guide"))close.onclick=()=>close.closest("dialog").close();
  addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector("dialog[open]"))return;
    const key=e.key.toLowerCase(), full=$("reef").classList.contains("immersive");
    if(key==="f" || full && key==="escape"){if(!e.repeat)immersive(!full);return;}
    if(full)return;
    if(/^[1-4]$/.test(key)){choose(+key-1);return;}
    if(key.startsWith("arrow")){
      e.preventDefault();
      const delta={arrowleft:-1,arrowright:1,arrowup:-6,arrowdown:6}[key];
      const index=buttons.indexOf(document.activeElement);
      buttons[index<0 ? 0 : (index+delta+12)%12].focus();
      return;
    }
    const commands={a:"tend",t:"tide",z:"undo",m:"sound",p:"photo","?":"help"};
    if(!e.repeat&&commands[key])$("reef-"+commands[key]).click();
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing)sound(false);});
  new ResizeObserver(resize).observe(canvas);
  choose(1);render();resize();requestAnimationFrame(animate);
})();
