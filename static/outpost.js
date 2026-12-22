const Outpost = (() => {
  const $=id=>document.getElementById(id);
  const node=(tag,text)=>{
    const element=document.createElement(tag);
    if(text!==undefined) element.textContent=text;
    return element;
  };
  const M=Moonfall;
  const signed=value=>(value>0?"+":"")+value;
  const order=Object.keys(M.types);
  function create(host) {
    const root=$("outpost"), view=$("base-view"), build=$("base-build");
    const active=()=>!root.hidden;
    const history=[];
    let world,mission,state,art,cam,visited,frame,last=0,toast,drag,saved,coverSelected;
    function notify(text) {
      clearTimeout(toast);
      $("base-message").textContent=text;
      toast=setTimeout(()=>{ $("base-message").textContent=""; },2500);
    }
    function target(type) {
      cam.type=type;
      cam.id=M.suggestSite(world,state,type);
    }
    function setup(m,data) {
      const stored=data.draft?.outpost;
      mission=m;
      world=M.world(m,data);
      state=M.restore(world,stored);
      visited=!!stored && stored.seed===world.seed;
      history.length=0;
      art=null;
      saved=null;
      coverSelected=false;
      cam={yaw:-.22,zoom:false,map:false};
      target(M.recommend(world,state));
      $("base-world").textContent=mission.planet+"  /  Moonfall";
      $("base-name").textContent=world.name+" Station";
      $("base-day").textContent="";
      $("base-download").hidden=true;
      $("base-finish").textContent=host.embedded?"Create story →":"Save report";
      $("base-origin").textContent="Orbit of "+world.name+" · "+world.period.toFixed(2)+
        " days. The landing delivered "+world.supplies+" alloy, "+world.reserve+" kWh and "+
        world.food+" meals. After day two, eclipses return every "+world.eclipseEvery+" days.";
    }

    function draw() {
      if (!active() || !art || !view.clientWidth || !view.clientHeight) return;
      art.scene(state,cam);
      art.display(host.reduced()?0:performance.now()/1000);
    }
    function resize() {
      if (!active() || !art || !view.clientWidth || !view.clientHeight) return;
      const w=view.clientWidth,h=view.clientHeight;
      const ratio=Math.min(devicePixelRatio||1,2.5,1750/w,Math.sqrt(1880000/(w*h)));
      const width=Math.round(w*ratio),height=Math.round(h*ratio);
      if (view.width===width&&view.height===height) return;
      view.width=width;view.height=height;
      draw();
    }
    new ResizeObserver(resize).observe(view);
    addEventListener("resize",resize);
    function tick(t) {
      if(!active()) return;
      frame=requestAnimationFrame(tick);
      if(host.reduced() || document.querySelector("dialog[open]") || !view.clientWidth || t-last<65) return;
      last=t;
      art.display(t/1000);
    }
    function begin(event) {
      if(active())return;
      host.enter();
      visited=true;
      $("survey").hidden=true;
      root.hidden=false;
      if (!$("base-modules").childElementCount) modules();
      art ||= MoonArt.create(world,mission,view);
      resize();
      refresh();
      frame=requestAnimationFrame(tick);
      if(event||!host.embedded)view.focus({preventScroll:true});
    }
    function leave(event) {
      root.hidden=true;
      drag=null;
      cancelAnimationFrame(frame);
      $("survey").hidden=false;
      host.exit();
      host.save();
      if(event)$("deploy-outpost").focus();
    }
    $("deploy-outpost").onclick=begin;
    $("rover-outpost").onclick=e=>{
      $("rover-exit").click();
      begin(e);
    };
    $("base-landing").onclick=leave;
    $("base-rover").onclick=()=>{
      leave();
      $("deploy-rover").click();
    };

    function resource(id,value,delta) {
      const target=$(id);
      target.textContent=value;
      if(delta!==undefined) {
        const small=node("small",signed(delta));
        if(delta<0)small.className="loss";
        target.append(small);
      }
    }

    function objective(m,forecast) {
      const expanded=state.stable;
      const flags=[M.count(state,"battery"),M.count(state,"greenhouse"),state.crew>=6,M.count(state,"relay"),state.stable];
      const fine=expanded && state.streak>=3;
      $("base-checks").replaceChildren(...flags.map(done=>{
        const p=node("i"); if(done)p.className="ready";
        return p;
      }));
      $("base-mission").textContent=expanded?"Signal received":"First transmission";
      const type=M.recommend(world,state);
      const shortage=forecast.find(f=>f.blackout||f.hungry);
      let advice;
      if (!m.powered) advice="Blackout ahead. Add solar power or undo and charge before night.";
      else if(m.meals+state.food<0) advice="Food shortage. Grow more meals or undo to avoid an evacuation.";
      else if(!flags[0] || !flags[1] || !M.count(state,"solar") || !M.count(state,"habitat"))
        advice="Build a "+M.types[type].title.toLowerCase()+". Tap a connected hex or use the suggested site.";
      else if(!flags[3]) advice=state.alloy<M.types.relay.cost?"Advance time to mine alloy and welcome crew. Build the relay by dusk.":"Add a relay and keep six crew supplied through dusk and night.";
      else if(shortage)advice=(shortage.hungry?"Food shortage":"Power loss")+" forecast at "+M.shifts[shortage.shift].toLowerCase()+". Check Details.";
      else if(!expanded)advice="Keep six crew, food and power through dusk and night. The dish calls at dawn.";
      else advice=fine?"Three nights secured. Expand the station or capture the signal.":"Keep the signal alive for three nights. Watch the eclipse forecast.";
      $("base-status").textContent=expanded?(fine?"Station established":("On air · "+state.streak+" / 3 nights")):
        (m.shift===3 && state.evening?"Transmit at dawn":"Survive the night");
      $("base-advice").textContent=advice;
    }
    function forecastTable(m,forecast) {
      const current=$("base-forecast");
      const rows=$("base-rows");
      rows.replaceChildren();current.replaceChildren();
      let warning="";
      for (const f of forecast) {
        const label=f.eclipse?"Eclipse":M.shifts[f.shift];
        const box=node("div",label);
        const net=node("b",signed(f.net));
        net.className=f.blackout||f.hungry?"fault":f.net<0?"loss":"";
        box.append(net);
        current.append(box);
        const row=node("tr");
        if(f.blackout||f.hungry){
          row.className="fault";
          if(!warning)warning=(f.blackout?"Blackout":"Meal shortage")+" at "+label.toLowerCase()+". Two settlers may need to evacuate.";
        }
        for(const x of [label,signed(f.net),f.charge,f.food])row.append(node("td",x));
        rows.append(row);
      }
      $("base-grid").textContent="Generation "+m.generate+" kW · Load "+m.load+" kW · Stored "+state.charge+" / "+m.storage+" kWh.";
      $("base-log").textContent=state.modules.length+" / 36 sites in use. "+state.nights+" successful transmissions. The next shift yields "+m.alloy+" alloy and "+m.harvest+" meals before consumption.";
      $("base-warning").textContent=warning||"No shortages forecast with the current layout.";
    }

    function selection() {
      const site=world.sites[cam.id], built=M.occupant(state,site.id);
      const spec=M.types[cam.type];
      const bonus=M.richness[site.bonus];
      const k="Site "+String(1+site.id).padStart(2,"0")+" · ";
      for(const button of $("base-modules").children) {
        button.setAttribute("aria-pressed",!built && cam.type===button.dataset.module);
      }
      const blocked=M.problem(world,state,site.id,cam.type);
      const plot=$("base-plot"), effect=$("base-effect");
      if(built) {
        const info=M.types[built.type];
        plot.textContent=k+(info?.title||"Command hub");
        effect.textContent=info?.effect || "Two beds, 8 kWh storage, 4 kW peak and 2 alloy per shift.";
        if (bonus===built.type) effect.textContent+=" "+M.bonuses[bonus]+".";
        build.textContent=blocked||("Recycle · +"+info.cost+" alloy");
      } else {
        const name=site.bonus?({ice:"Ice field",ore:"Ore seam",ridge:"Sun ridge"})[site.bonus]:"Plain";
        plot.textContent=k+name;
        const benefit=bonus===cam.type?M.bonuses[bonus]+". ":"";
        effect.textContent=benefit+spec.effect;
        build.textContent=blocked||("Build "+spec.title.toLowerCase()+" · "+spec.cost);
      }
      build.disabled=!!blocked;
      $("base-map").setAttribute("aria-pressed",cam.map);
      $("base-zoom").setAttribute("aria-pressed",cam.zoom);
    }
    function refresh() {
      const m=M.metrics(world,state);
      $("base-day").textContent="Day "+String(m.day+1).padStart(2,"0")+"  /  "+(m.eclipse?"Eclipse":M.shifts[m.shift]);
      resource("base-crew",state.crew+" / "+m.beds);
      resource("base-alloy",state.alloy,m.alloy);
      resource("base-food",state.food,m.meals);
      resource("base-power",signed(m.net)+" kW");
      $("base-power").className=!m.powered?"fault":m.net<0?"loss":"";
      resource("base-charge",state.charge+"/"+m.storage);
      $("base-charge").title="Stored energy in kWh";
      $("base-step").textContent="Advance to "+M.shifts[(state.turn+1)%4].toLowerCase()+" →";
      $("base-step").disabled=state.turn>=40000;
      $("base-undo").disabled=!history.length;
      const next=M.forecast(world,state);
      forecastTable(m,next);
      objective(m,next);
      selection();
      draw();
      host.save();
    }

    function remember() {
      history.push({save:M.snapshot(world,state,true),id:cam.id,type:cam.type});
      if (history.length>24) history.shift();
    }
    $("base-undo").onclick=()=>{
      if (!history.length)return;
      const last=history.pop();
      state=M.restore(world,last.save);
      cam.id=last.id; cam.type=last.type;
      notify("Last action undone");
      host.ping(294);
      refresh();
    };
    build.onclick=()=>{
      const built=M.occupant(state,cam.id);
      if(M.problem(world,state,cam.id,cam.type))return;
      remember();
      M.build(world,state,cam.id,cam.type);
      host.ping(built?294:523);
      notify(built?"Alloy recovered":M.types[cam.type].title+" online");
      cam.zoom=false;
      target(M.recommend(world,state));
      refresh();
    };
    $("base-step").onclick=()=>{
      remember();
      const before=state.crew;
      const result=M.advance(world,state);
      host.ping(result.blackout||result.hungry?146:result.signal?784:392);
      if (result.signal)notify(state.streak===3?"Colony established · Three nights online":"Signal received · Dawn transmission "+state.nights);
      else if (result.hungry||result.blackout)notify((result.hungry?"Food shortage":"Blackout")+(before>state.crew?" · Two crew evacuated":" · Emergency shelter"));
      else if (before<state.crew)notify((state.crew-before)+" crew arrived");
      else notify("");
      refresh();
    };
    function modules() {
      order.forEach((type,i)=>{
        const spec=M.types[type];
        const button=node("button");
        button.dataset.module=type;
        button.setAttribute("aria-label",spec.title+", "+spec.cost+" alloy");
        button.title=(i+1)+" · "+spec.title+" · "+spec.effect;
        const art=node("canvas");
        art.width=136;art.height=104;
        const unit=type==="relay" ? 84 : type==="drill" ? 94 : 117;
        const mesh=MoonMesh.render(type,-.47,.57,0,unit);
        art.getContext("2d").drawImage(mesh.canvas,68-.7*unit,76-1.25*unit);
        button.append(art,node("span",spec.title),node("small",spec.cost));
        button.onclick=()=>{
          target(type);
          selection();draw();
        };
        $("base-modules").append(button);
      });
    }
    function yaw(d) {
      cam.yaw=(cam.yaw+d*Math.PI/6+2*Math.PI)%(2*Math.PI);
      draw();
    }
    $("base-left").onclick=()=>yaw(-1);
    $("base-right").onclick=()=>yaw(1);
    $("base-map").onclick=()=>{cam.map=!cam.map;selection();draw();};
    $("base-zoom").onclick=()=>{cam.zoom=!cam.zoom;selection();draw();};
    $("base-ledger").onclick=()=>$("base-stats").showModal();
    $("base-help").onclick=()=>{
      $("base-muted").checked=host.muted();
      $("base-reduced").checked=host.reduced();
      $("base-guide").showModal();
    };
    $("base-muted").onchange=()=>$("audio").click();
    $("base-reduced").onchange=e=>{host.reduce(e.target.checked);draw();};

    function capture() {
      const w=view.width,h=view.height;
      try {
        view.width=1300;view.height=840;
        art.scene(state,cam,true);
        art.display(1);
        for(const q of [.93,.82,.66,.49,.28]){
          const image=view.toDataURL("image/jpeg",q);
          if(image.startsWith("data:image/jpeg;base64,")&&image.length<815000)return image;
        }
      } finally {
        view.width=w;view.height=h;
        draw();
      }
    }
    $("base-photo").onclick=()=>{
      const photo=capture();
      if(!photo){notify("Unable to capture photo");return;}
      saved=photo;
      coverSelected=true;
      $("base-download").hidden=false;
      notify("Report cover set · Save JPEG to keep a copy");
      host.ping(659);
    };
    $("base-download").onclick=()=>host.download("moonfall-station.jpg",saved);
    $("base-finish").onclick=()=>host.finish();

    view.onpointerdown=e=>{
      view.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY};
    };
    view.onpointerup=e=>{
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag=null;
      if(Math.abs(dx)>26){yaw(Math.sign(dx));return;}
      if(Math.abs(dy)>18)return;
      const id=art.pick(view.width*e.offsetX/view.clientWidth,view.height*e.offsetY/view.clientHeight);
      if(id<0) { notify("Choose an outlined hex");return; }
      cam.id=id;
      selection();draw();
    };
    view.onlostpointercapture=()=>{drag=null;};
    const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
    addEventListener("keydown",e=>{
      if(!active()||e.altKey||e.metaKey||e.ctrlKey||document.querySelector("dialog[open]"))return;
      if(Object.hasOwn(arrows,e.key)){
        cam.id=art.navigate(cam.id,...arrows[e.key]);
        selection();draw();
      } else if (e.repeat) return;
      else if (/^[1-6]$/.test(e.key)) $("base-modules").children[Number(e.key)-1].click();
      else {
        const action={q:"left",e:"right",p:"photo",u:"undo",m:"map",z:"zoom"," ":"step",enter:"build"}[e.key.toLowerCase()];
        if(!action||(["enter"," "].includes(e.key.toLowerCase())&&e.target.closest("button")))return;
        $("base-"+action).click();
      }
      e.preventDefault();
    });
    return {setup,active,begin,clearCover:()=>{coverSelected=false;},
      cover:()=>coverSelected?saved:active()?capture():undefined,
      draft:()=>visited?M.snapshot(world,state,active()):undefined,
      report:()=>visited?M.report(world,state):undefined};
  }
  return {create};
})();
