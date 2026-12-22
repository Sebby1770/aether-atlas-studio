// Moonfall uses a small hex grid. One shift integrates one model hour of
// production and demand. Four shifts make a compressed day in the game.
const Moonfall = (() => {
  const T = typeof module === "undefined" ? Terrain : require("./terrain-model.js");
  const SurveyModel = typeof module === "undefined" ? Survey : require("./land-model.js");
  const types = {
    battery: {title:"Battery", cost:14, effect:"Stores 24 kWh for dusk and night."},
    greenhouse: {title:"Greenhouse", cost:18, effect:"Grows 6 meals per bright shift. Draws 2 kW."},
    relay: {title:"Relay", cost:20, effect:"Transmits at dawn after a healthy night. Draws 2 kW."},
    solar: {title:"Solar array", cost:18, effect:"Generates up to 20 kW. No output at night."},
    habitat: {title:"Habitat", cost:16, effect:"Adds four beds. Draws 2 kW."},
    drill: {title:"Drill", cost:22, effect:"Mines 10 alloy per bright shift. Draws 2 kW in daylight."},
  };
  const shifts = ["Dawn","Noon","Dusk","Night"];
  const richness = {ridge:"solar", ice:"greenhouse", ore:"drill"};
  const bonuses = {solar:"+5 kW peak", greenhouse:"+3 meals", drill:"+5 alloy"};
  const number = (x, fallback, min, max) => Number.isFinite(x) ? T.clamp(x,min,max) : fallback;
  const short = (x, fallback) => typeof x === "string" && x.trim() ? x.trim().slice(0,48) : fallback;
  const dist = (a,b) => Math.max(Math.abs(a.q-b.q), Math.abs(a.r-b.r), Math.abs(a.q+a.r-b.q-b.r));
  const origin = {q:0,r:0};

  function world(mission,input = {}) {
    const m = input.discover?.moon, f = input.listen?.flight;
    const name = short(m?.name,short(f?.destination,["Iona","Tethra","Selene","Vela","Orison"][mission.id]));
    const period = number(m?.period,4.8,.01,10000), phase = number(m?.phase,.3,0,1);
    const radius = number(m?.radius,.21,.001,1), confidence = number(m?.confidence,.8,0,1);
    const window = number(m?.window,4,0,1000);
    const fuel = number(f?.fuel,45,0,100), beacons = Math.floor(number(f?.beacons,1,0,3));
    const time = number(f?.time,120,0,100000);
    const seed = (SurveyModel.hash(name) ^ mission.seed ^ Math.round(phase*10000 + period*107)) >>> 0;
    const rand = T.random(seed);
    const sites = [];
    for (let q=-3;q<=3;q++) {
      for (let r=-3;r<=3;r++) {
        const ring = dist({q,r},origin);
        // The last sector is reserved for the incoming supply shuttle.
        if (ring>3 || (q===0 && r===3)) continue;
        const x = q+r/2, z = r*Math.sqrt(.75);
        sites.push({q,r,x,z,ring,bonus:null});
      }
    }
    sites.sort((a,b)=> a.ring-b.ring || Math.atan2(a.z,a.x)-Math.atan2(b.z,b.x));
    sites.forEach((site,i)=>{
      site.id = i;
      site.neighbors = sites.filter(s=>dist(s,site)===1).map(s=>sites.indexOf(s));
    });
    const at = (q,r) => sites.find(s=>s.q===q&&s.r===r).id;
    const starters = [
      {id:0,type:"hub"}, {id:at(-1,0),type:"solar"},
      {id:at(1,0),type:"habitat"}, {id:at(0,-1),type:"drill"},
    ];
    // Each start has a nearby ice deposit and a choice of ore/solar bonuses.
    sites[at(-1,1)].bonus = "ice";
    const pool = sites.filter(s=>s.ring>=2);
    for (let i=0;i<12+Math.floor(confidence*3);i++) {
      const index = Math.floor(rand()*pool.length);
      pool.splice(index,1)[0].bonus = ["ore","ridge","ice"][i%3];
    }
    const supplies = 34 + Math.floor(fuel/15) + beacons;
    const food = 12 + Math.min(5,Math.floor(window)) + (time<150 ? 2 : 0);
    const reserve = 3 + Math.min(3,beacons) + (f?.assisted === true ? 1 : 0);
    return {seed,name,period,phase,radius,sites,starters,supplies,food,reserve,
      eclipseEvery:3 + (Math.floor(period*3)%3), eclipseOffset:Math.floor(phase*3)};
  }

  function initial(w) {
    return {modules:w.starters.map(m=>({...m})),alloy:w.supplies,food:w.food,charge:w.reserve,crew:2,
      turn:0,nights:0,streak:0,evening:false,stable:false};
  }
  function occupant(s,id) { return s.modules.find(m=>m.id===id); }
  function adjacent(w,s,id) {
    return w.sites[id].neighbors.some(n=>occupant(s,n));
  }
  function connected(w,modules) {
    const seen = new Set([0]);
    for (const id of seen) {
      for (const n of w.sites[id].neighbors) {
        if (modules.some(m=>m.id===n)) seen.add(n);
      }
    }
    return seen.size===modules.length;
  }
  const count = (s,type) => s.modules.filter(m=>m.type===type).length;
  const hasBonus = (site,type) => richness[site.bonus]===type;
  const bonus = (s,w,type) => s.modules.filter(m=>m.type===type && hasBonus(w.sites[m.id],type)).length;
  function metrics(w,s) {
    const shift = s.turn%4, day = Math.floor(s.turn/4);
    const eclipse = day>=2 && (day+w.eclipseOffset)%w.eclipseEvery===0 && shift===1;
    const light = eclipse ? .25 : [.85,1,.2,0][shift];
    const bright = shift<2;
    const generate = Math.round(light*(4+20*count(s,"solar")+5*bonus(s,w,"solar")));
    const load = 2 + 2*(count(s,"habitat")+count(s,"greenhouse")+count(s,"relay")+(bright?count(s,"drill"):0));
    const net = generate-load;
    const storage = 8+24*count(s,"battery");
    const beds = 2+4*count(s,"habitat");
    const powered = s.charge+net>=0;
    const alloy = 2+(bright&&powered ? 10*count(s,"drill")+5*bonus(s,w,"drill") : 0);
    const harvest = bright&&powered ? 6*count(s,"greenhouse")+3*bonus(s,w,"greenhouse") : 0;
    const meals = harvest-Math.ceil(s.crew/3);
    return {day,shift,storage,beds,load,generate,net,powered,alloy,meals,harvest,eclipse};
  }
  function ready(s) {
    return s.crew>=6 && count(s,"relay")>0 && count(s,"greenhouse")>0 && count(s,"battery")>0;
  }
  function advance(w,s) {
    const m = metrics(w,s);
    const hungry = s.food+m.meals<0;
    s.charge = T.clamp(s.charge+m.net,0,m.storage);
    s.alloy = Math.min(9999,s.alloy+m.alloy);
    s.food = T.clamp(s.food+m.meals,0,9999);
    if (!m.powered||hungry) {
      s.crew = Math.max(2,s.crew-2);
      s.stable = false;
      s.streak = 0;
    } else if (m.shift<2 && s.food>=4) s.crew = Math.min(m.beds,s.crew+2);
    const online = ready(s) && m.powered && !hungry;
    if (m.shift===2) s.evening = online;
    let signal = false;
    if (m.shift===3) {
      signal = s.evening && online;
      s.evening = false;
      s.stable = signal;
      s.nights += Number(signal);
      s.streak = signal ? s.streak+1 : 0;
    }
    s.turn++;
    return {signal,hungry,blackout:!m.powered};
  }
  // Estimate the next full day under current orders, including each shift's
  // population changes. No randomness is consumed by a preview or undo.
  function forecast(w,state) {
    const s = {...state};
    return shifts.map(()=>{
      const values = metrics(w,s);
      const result = advance(w,s);
      return {...values,...result,charge:s.charge,food:s.food};
    });
  }
  function problem(w,s,id,type) {
    if (!w.sites[id] || !Object.hasOwn(types,type)) return "Select a site";
    const m = occupant(s,id);
    if (m) {
      if (!id) return "Core module";
      if (!connected(w,s.modules.filter(p=>p!==m))) return "Supports a link";
      if (m.type==="habitat" && metrics(w,s).beds-4<s.crew) return "Beds occupied";
      return "";
    }
    if (!adjacent(w,s,id)) return "Build next to a module";
    if (s.alloy<types[type].cost) return "Need "+(types[type].cost-s.alloy)+" alloy";
    return "";
  }
  function build(w,s,id,type) {
    if (problem(w,s,id,type)) return false;
    const m = occupant(s,id);
    if (m) {
      s.modules.splice(s.modules.indexOf(m),1);
      s.alloy+=types[m.type].cost;
      s.charge=Math.min(metrics(w,s).storage,s.charge);
      if (!ready(s)) { s.stable = s.evening = false; s.streak = 0; }
    } else {
      s.modules.push({type,id});
      s.alloy-=types[type].cost;
    }
    return true;
  }
  function recommend(w,s) {
    for (const type of ["solar","habitat","battery","greenhouse","relay"]) if (!count(s,type)) return type;
    const m = metrics(w,s);
    if (forecast(w,s).some(f=>f.blackout)) return m.storage<m.load*2 ? "battery" : "solar";
    if (count(s,"solar")<2) return "solar";
    if (m.beds<=s.crew) return "habitat";
    return count(s,"greenhouse")*6<m.beds ? "greenhouse" : "drill";
  }
  function suggestSite(w,s,type) {
    const vacant = w.sites.filter(p=>!occupant(s,p.id)&&adjacent(w,s,p.id));
    const score = p=> 4*hasBonus(p,type)-p.ring-(p.bonus?.length ? 1.3 : 0) + (type==="relay"?-.15*p.z:.12*p.z);
    return vacant.sort((a,b)=>score(b)-score(a))[0]?.id ?? 0;
  }
  function snapshot(w,s,active) {
    return {...s,modules:s.modules.map(m=>({...m})),seed:w.seed,active};
  }
  function restore(w,d) {
    const empty = initial(w);
    if (d?.seed!==w.seed || !Array.isArray(d.modules) || d.modules.length>36 || d.modules[0]?.type!=="hub"
      || d.modules[0]?.id!==0) return empty;
    const modules = [];
    for (const m of d.modules) {
      if (!Number.isInteger(m?.id)||!w.sites[m.id]||modules.some(p=>p.id===m.id)
        || (m.id && (typeof m.type!=="string" || !Object.hasOwn(types,m.type)))) return empty;
      modules.push({id:m.id,type:m.type});
    }
    if (!connected(w,modules)) return empty;
    const s={modules};
    for (const key of ["alloy","food","charge","turn","crew","nights","streak"]) {
      if (!Number.isInteger(d[key])||d[key]<0||d[key]>40000) return empty;
      s[key]=d[key];
    }
    const m=metrics(w,s);
    if (s.charge>m.storage||s.crew<2||s.crew>m.beds||s.streak>s.nights||s.nights>m.day) return empty;
    s.stable=!!s.streak && ready(s) && d.stable===true;
    s.evening=m.shift===3 && ready(s) && d.evening===true;
    return s;
  }
  function report(w,s) {
    return {name:w.name+" Station",crew:s.crew,power:metrics(w,s).net,days:Math.min(10000,Math.floor(s.turn/4)),
      stable:s.stable,modules:s.modules.map(({id,type})=>{
        const p=w.sites[id];
        return {type,x:+(.5+p.x/7).toFixed(6),y:+(.5+p.z/7).toFixed(6)};
      })};
  }
  return {types,shifts,richness,bonuses,world,initial,occupant,adjacent,count,metrics,advance,forecast,
    problem,build,recommend,suggestSite,snapshot,restore,report};
})();
if (typeof module!=="undefined") module.exports=Moonfall;
