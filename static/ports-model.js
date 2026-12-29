// Skyferry's clock is turn-based. Rendering and replay never mutate the ledger.
const Ports = (() => {
  "use strict";
  const islands = [
    ["Port Sol",    .50,.84,  0,118,"Post",    "The lighthouse keeps a flame for the last post."],
    ["Bellspire",   .32,.62, 12, 95,"Bells",   "Brass bells from the foundry mark the changing wind."],
    ["Windmill Cay",.16,.30, 17,107,"Grain",   "Millers sift flour while the trade winds hold."],
    ["Highgarden",  .50,.14, 40,100,"Blooms",  "Orchids survive one night in a silk-lined crate."],
    ["Glass Falls", .81,.31, 24,110,"Water",   "The falls spill fresh rain over the cloud shelf."],
    ["Ember Rock",  .70,.66, 20,102,"Coal",    "Prospectors collect warm cinders at the crater rim."],
  ].map(([name,x,y,z,r,cargo,lore],id) => ({name,x:(x-.5)*1000,y:(y-.5)*1000,z,r,cargo,lore,id}));
  const valid = id => Number.isInteger(id) && id>=0 && id<6;
  const bounded = (n,min,max) => Number.isFinite(n) && min<=n && n<=max;
  const clamp = (n,min,max) => Math.max(min,Math.min(n,max));
  const label = (v,f) => typeof v==="string" && v.trim() ? v.trim().slice(0,40) : f;
  const random = seed => () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const edge = (a,b) => a<b ? [a,b] : [b,a];
  const same = ([i,j],a,b) => (i===a && j===b) || (i===b && j===a);
  const has = (routes,a,b) => routes.some(route=>same(route,a,b));
  function world(input) {
    const seed=(input?.seed ?? 539383)>>>0;
    const moon=label(input?.moon,"Vesper");
    const notes=[0,3,5,2,7].map((n,i)=>{
      const value=input?.source?.notes?.[i];
      return Number.isInteger(value) && bounded(value,0,7) ? value : n;
    });
    const seen=input?.soar?.visited;
    const visited=Array.isArray(seen)?[...new Set(seen.slice(0,6).filter(valid))]:[0,2,4];
    const d=input?.design;
    const design={name:label(d?.name,"Peregrine"),
      color:typeof d?.color==="string" && /^#[\da-f]{6}$/i.test(d.color)?d.color:"#d94c2e",
      speed:bounded(d?.speed,30,240)?d.speed:108,glide:bounded(d?.glide,2,100)?d.glide:24};
    // Keep only coordinates from the preceding flight. Sample long tracks
    // evenly, including the landing, so a save remains small.
    const track=[];
    const positions=input?.soar?.track;
    if(Array.isArray(positions) && positions.length>=2) {
      const count=Math.min(512,positions.length);
      for(let i=0;i<count;i++) {
        const point=positions[Math.round(i*(positions.length-1)/(count-1))];
        if(Array.isArray(point) && point.length===3 && point.every(v=>bounded(v,0,1)))
          track.push(point.slice());
      }
    } else if(!input) {
      // Standalone training circuit through its three surveyed ports.
      for(let i=0;i<=100;i++){
        const a=i*Math.PI*2/100;
        track.push([.49-.36*Math.sin(a),.47+.37*Math.cos(a),.43+.29*Math.sin(a*2)]);
      }
    }
    return {seed,moon,notes,design,visited,track,name:moon+" Air Mail"};
  }

  // Each day's six main orders form a cycle. At least five direct deliveries
  // are always possible on a five-link tree. Later days add return freight.
  function schedule(w,day) {
    const rng=random(w.seed^Math.imul(day+1,0x9e3779b1));
    const cycle=[0,1,2,3,4,5];
    for(let i=5;i>1;i--) {
      const j=1+Math.floor(rng()*i);
      [cycle[i],cycle[j]]=[cycle[j],cycle[i]];
    }
    const wind=Math.floor(rng()*8), angle=wind*Math.PI/4;
    const strength=day===0?12:Math.round(15+10*rng());
    const cost=islands.map(a=>islands.map(b=>{
      if(a===b)return 0;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      const tail=(dx*Math.cos(angle)+dy*Math.sin(angle))*strength/d;
      const kmh=73+Math.min(12,w.design.speed/12)+Math.min(8,w.design.glide/5)+tail;
      return Math.ceil(d*6*3.6/kmh)+(w.visited.includes(a.id)?5:18);
    }));
    const orders=cycle.map((a,i)=>[a,cycle[(i+1)%6]]);
    // Build one feasible hub and spoke network into every puzzle. At the
    // bonus stop the sixth ferry connects adjacent spokes directly, freeing
    // one slot on each spoke for the new orders. Deadlines allow this plan
    // even if a strong headwind makes the transfer particularly long.
    const hubIndex=Math.floor(rng()*6);
    const hub=cycle[hubIndex],left=cycle[(hubIndex+3)%6],right=cycle[(hubIndex+4)%6];
    if(day>=1)orders.push([left,hub]);
    if(day>=2)orders.push([hub,right]);
    return {wind,strength,cost,orders:orders.map(([a,b])=>{
      const viaHub=day>=1 && a===left && b===right ? cost[a][b] : cost[a][hub]+cost[hub][b];
      const deadline=cost[a][b]+Math.round((day===0?123:85)+rng()*58);
      return {a,b,due:Math.max(viaHub,deadline)};
    })};
  }

  // Dijkstra over residual bidirectional capacity. One crate reserves a slot
  // on every leg, but only if the entire journey meets its deadline.
  function flight(cost,adj,load,start,end,ignoreFull=false) {
    const times=Array(6).fill(Infinity),pred=[],done=[];
    times[start]=0;
    for(let i=0;i<6;i++) {
      let u=-1;
      for(let id=0;id<6;id++)
        if(!done[id] && (u===-1 || times[id]<times[u]))u=id;
      if(!Number.isFinite(times[u]))return null;
      if(u===end)break;
      done[u]=true;
      for(const {id,link} of adj[u]) {
        const time=times[u]+cost[u][id];
        if((ignoreFull || load[link]<2) && time<times[id]) {
          times[id]=time;
          pred[id]={u,link};
        }
      }
    }
    const stops=[end],legs=[];
    for(let at=end;at!==start;) {
      const {u,link}=pred[at];
      stops.unshift(u);
      legs.unshift(link);
      at=u;
    }
    return {stops,legs,time:times[end]};
  }
  function evaluate({orders,cost},routes,priority) {
    const adj=islands.map(()=>[]),load=routes.map(()=>0);
    routes.forEach(([a,b],link)=>{
      adj[a].push({id:b,link});
      adj[b].push({id:a,link});
    });
    const network=new Set([0]);
    for(const origin of network)for(const {id} of adj[origin])network.add(id);
    const crates=orders.slice();
    let delivered=0,seconds=0;
    for(const index of priority) {
      const {a,b,due}=orders[index];
      let path=flight(cost,adj,load,a,b),status;
      if(!path || path.time>due) {
        path=flight(cost,adj,load,a,b,true);
        status=!path?"No link":path.time>due?"Late":"Full";
      } else {
        path.legs.forEach(link=>load[link]++);
        seconds+=path.time;
        delivered++;
        status="On time";
      }
      crates[index]={a,b,due,path,status};
    }
    return {network,load,crates,delivered,seconds,ready:network.size===6 && delivered>=4};
  }
  const fleet = day => day===0?5:6;
  const order = day => Array.from({length:Math.min(8,day+6)},(_,i)=>i);
  const initial = (routes=[]) => ({routes,day:0,total:0,booked:0,streak:0,priority:order(0),landed:false});
  const preview = (w,s) => {
    const plan=schedule(w,s.day);
    return {...plan,...evaluate(plan,s.routes,s.priority)};
  };
  // Trace actual accepted parcels on the same clock as their waybills.
  // A failed delivery leaves no ghost legs in the replay.
  function timeline(info,seconds) {
    const result=[];
    for(const [index,crate] of info.crates.entries()) {
      if(crate.status!=="On time")continue;
      const {stops,time}=crate.path;
      let elapsed=0;
      for(let i=0;i<stops.length-1;i++) {
        const a=stops[i],b=stops[i+1],duration=info.cost[a][b];
        if(seconds<elapsed+duration || i===stops.length-2) {
          result.push({index,a,b,fraction:clamp((seconds-elapsed)/duration,0,1),
            arrival:time,arrived:seconds>=time});
          break;
        }
        elapsed+=duration;
      }
    }
    return result;
  }
  function toggle(s,a,b) {
    if(s.landed || !valid(a) || !valid(b) || a===b)return s;
    if(has(s.routes,a,b))return {...s,routes:s.routes.filter(route=>!same(route,a,b))};
    if(s.routes.length>=fleet(s.day))return s;
    return {...s,routes:[...s.routes,edge(a,b)]};
  }
  function prefer(s,index) {
    if(s.landed || !s.priority.includes(index) || index===s.priority[0])return s;
    return {...s,priority:[index,...s.priority.filter(i=>i!==index)]};
  }
  // Compare the six trees obtained by dropping one edge from the order
  // cycle. With a sixth aircraft also try all possible extra links.
  function assist(w,s) {
    if(s.landed)return s;
    const plan=schedule(w,s.day);
    const cycle=plan.orders.slice(0,6).map(({a,b})=>edge(a,b));
    let best=s,score=-Infinity;
    const consider=routes=>{
      const {delivered,seconds}=evaluate(plan,routes,s.priority);
      const value=delivered*10000-seconds;
      if(value>score) {
        best={...s,routes};
        score=value;
      }
    };
    for(let i=0;i<6;i++) {
      const tree=cycle.filter((_,j)=>i!==j);
      if(fleet(s.day)===5)consider(tree);
      else for(let a=0;a<6;a++)for(let b=a+1;b<6;b++)if(!has(tree,a,b))consider([...tree,[a,b]]);
    }
    return best;
  }
  function dispatch(w,s) {
    if(s.landed)return s;
    const {ready,delivered,orders}=preview(w,s);
    if(!ready)return s;
    return {...s,landed:true,total:s.total+delivered,booked:s.booked+orders.length,
      streak:delivered===orders.length?s.streak+1:0};
  }
  function next(s) {
    if(!s.landed || s.day>=9999)return s;
    return {...s,day:s.day+1,priority:order(s.day+1),landed:false};
  }
  const score = s => s.booked ? Math.round(100*s.total/s.booked) : 0;
  function validRoutes(list,max) {
    return Array.isArray(list) && list.length<=max && list.every((route,i)=>
      Array.isArray(route) && route.length===2 && route.every(valid) && route[0]!==route[1] &&
      !has(list.slice(0,i),...route));
  }
  function snapshot(w,s) {
    return {v:1,key:w.seed,...s};
  }
  function restore(w,d) {
    if(d?.v!==1 || d.key!==w.seed || !Number.isInteger(d.day) || !bounded(d.day,0,9999) ||
       typeof d.landed!=="boolean" || !validRoutes(d.routes,fleet(d.day)))return null;
    const {day,total,booked,streak,landed,priority}=d,ids=order(day),days=day+Number(landed);
    const expected=days*8-Math.min(2,days)-Math.min(1,days);
    if(!Number.isInteger(total) || !bounded(total,4*days,expected) || booked!==expected ||
       !Number.isInteger(streak) || !bounded(streak,0,days) ||
       !Array.isArray(priority) || priority.length!==ids.length ||
       !ids.every(i=>priority.includes(i)))return null;
    const s={routes:d.routes.map(([a,b])=>edge(a,b)),day,total,booked,streak,landed,priority:priority.slice()};
    if(landed) {
      const info=preview(w,s);
      if(!info.ready || total-info.delivered<day*4 || total-info.delivered>booked-ids.length ||
         (streak>0)!==(info.delivered===ids.length))return null;
    }
    return s;
  }
  function report(w,s,image) {
    if(!s.landed || !preview(w,s).ready)throw Error("Dispatch a connected route first.");
    return {name:w.name,routes:s.routes,delivered:s.total,days:s.day+1,score:score(s),image};
  }
  return {islands,random,world,clamp,fleet,schedule,initial,preview,timeline,has,toggle,prefer,assist,
    dispatch,next,score,snapshot,restore,report,validRoutes};
})();
if(typeof module!=="undefined")module.exports=Ports;
