const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {Script,runInNewContext} = require("node:vm");
const P = require("../static/ports-model.js");
const world=P.world();
const start=P.initial();
const fly=(w,s)=>P.dispatch(w,P.assist(w,s));

test("Skyferry is a self-contained, injectable player with a short mission payload",()=>{
  const html=readFileSync(__dirname+"/../docs/sky.html","utf8");
  assert.equal(html.match(/<head>/g).length,1);
  assert.equal(html.match(/<script /g).length,2);
  const [,script]=html.match(/<script id="port-code">([\s\S]+?)<\/script>/);
  new Script(script);
  assert.doesNotMatch(script,/localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
  const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,id] of script.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(id),id);
  assert.match(script,/stage:"ports"/);
  assert.ok(!html.includes("{{"));
});

test("the glider and survey change the costs, livery and five-note greeting",()=>{
  const input={seed:4,moon:"Eyre",source:{notes:[2,3,4,5,6]},soar:{visited:[1,1,3,6]},
    design:{color:"#d13c42",glide:44,speed:153,name:"The Harrier"}};
  const w=P.world(input);
  assert.equal(w.name,"Eyre Air Mail");
  assert.deepEqual(w.notes,input.source.notes);
  assert.deepEqual(w.design,input.design);
  assert.deepEqual(w.visited,[1,3]);
  const plan=P.schedule(w,0);
  const empty=P.schedule({...w,visited:[]},0);
  assert.equal(empty.cost[1][4]-plan.cost[1][4],13);
  assert.equal(empty.cost[0][1]-plan.cost[0][1],0);
  const slow=P.schedule({...w,design:{speed:31,glide:3}},0);
  assert.ok(slow.cost[0][3]>plan.cost[0][3]);
  assert.notEqual(empty.cost[1][4],empty.cost[4][1]);
  const noisy=P.world({design:{color:"url(https://invalid.invalid)",glide:Infinity,speed:NaN}});
  assert.deepEqual(noisy.design,world.design);
});

test("routes are undirected, reversible and limited by the fleet",()=>{
  const one=P.toggle(start,2,1);
  assert.deepEqual(one.routes,[[1,2]]);
  assert.equal(P.preview(world,one).network.size,1);
  assert.deepEqual(P.toggle(one,1,2),start);
  for(const id of [0,NaN,-1,6,2.1])assert.equal(P.toggle(start,0,id),start);
  const full=P.assist(world,start);
  assert.equal(full.routes.length,5);
  assert.equal(P.toggle(full,0,3),full);
  assert.equal(P.dispatch(world,one),one);
  const sent=P.dispatch(world,full);
  assert.equal(P.dispatch(world,sent),sent);
  assert.equal(P.toggle(sent,0,1),sent);
  assert.equal(P.prefer(sent,1),sent);
  assert.equal(P.fleet(P.next(sent).day),6);
  assert.throws(()=>P.report(world,full,"jpeg"));
});

test("a reservation only uses slots when its full path meets the deadline",()=>{
  const plan=P.preview(world,P.assist(world,start));
  assert.ok(plan.crates.some(c=>c.status==="Late"));
  assert.deepEqual(plan.load,[1,1,1,1,1]);
  const busy={...P.next(fly(world,start)),routes:[[0,1],[0,2],[1,3],[1,5],[2,5],[4,5]]};
  const first=P.preview(world,busy);
  const second=P.preview(world,P.prefer(busy,6));
  assert.equal(first.crates[6].status,"Full");
  assert.equal(second.crates[6].status,"On time");
  assert.ok(second.delivered>first.delivered);
  assert.ok(second.load.every(n=>n<=2));
  for(const crate of second.crates) {
    if(crate.status!=="On time")continue;
    const {stops,time}=crate.path;
    const seconds=stops.slice(1).reduce((n,id,i)=>n+second.cost[stops[i]][id],0);
    assert.equal(time,seconds);
    assert.ok(time<=crate.due);
  }
});

test("replay crosses a transfer at the waybill time and leaves rejected orders behind",()=>{
  const busy={...P.next(fly(world,start)),routes:[[0,1],[0,2],[1,3],[1,5],[2,5],[4,5]]};
  const plan=P.preview(world,busy);
  const trace=t=>P.timeline(plan,t);
  assert.equal(trace(0).length,plan.delivered);
  assert.ok(trace(0).every(item=>item.fraction===0 && !item.arrived));
  assert.ok(trace(1e5).every(item=>item.fraction===1 && item.arrived));
  const k=plan.crates.findIndex(c=>c.status==="On time" && c.path.legs.length>1);
  const [a,b,c]=plan.crates[k].path.stops;
  const piece=t=>trace(t).find(item=>item.index===k);
  assert.equal(piece(plan.cost[a][b]-1).b,b);
  assert.equal(piece(plan.cost[a][b]).b,c);
  assert.equal(piece(plan.cost[a][b]).fraction,0);
  assert.ok(piece(plan.crates[k].path.time).arrived);
});

test("changing winds keep perfect service possible even for a slow glider and a single survey",()=>{
  for(let i=0;i<70;i++){
    const w=P.world({seed:i*3039,design:{glide:2,speed:30},soar:{visited:[i%6]}});
    let s=P.initial();
    for(let d=0;d<6;d++){
      const plan=P.preview(w,s);
      // Try all hub choices. Link the two opposite spokes on busy days.
      const cycle=plan.orders.slice(0,6).map(c=>c.a);
      assert.ok(cycle.some((hub,index)=>{
        const routes=cycle.filter(j=>j!==hub).map(j=>[hub,j]);
        if(d>0)routes.push([cycle[(index+3)%6],cycle[(index+4)%6]]);
        return P.preview(w,{...s,routes}).delivered===plan.orders.length;
      }));
      const sent=fly(w,s);
      assert.ok(sent.landed);
      assert.ok(sent.total>=s.total+4);
      const draft=P.snapshot(w,sent);
      assert.deepEqual(P.restore(w,draft),sent);
      assert.ok(JSON.stringify(draft).length<1000);
      const report=P.report(w,sent,"data:image/jpeg;base64,AAAA");
      assert.equal(report.days,d+1);
      assert.ok(report.score>0 && report.score<=100);
      assert.equal(report.delivered,sent.total);
      assert.deepEqual(report.routes,sent.routes);
      s=P.next(sent);
      assert.deepEqual(P.restore(w,P.snapshot(w,s)),s);
    }
  }
});

test("saved ledgers reject foreign worlds, extra links, broken priorities and implausible totals",()=>{
  const d=P.snapshot(world,fly(world,start));
  for(const patch of [{v:2},{key:1234},{day:10000},{routes:[[1,1]]},{routes:[[0,2],[2,0]]},
    {routes:[[1,6]]},{routes:[...d.routes,[0,3]]},{priority:[1,1,2,3,4,5]},{total:3},
    {total:9},{booked:200},{landed:1},{routes:[]},{streak:2}]) {
    assert.equal(P.restore(world,{...d,...patch}),null);
  }
  const restored=P.restore(world,d);
  restored.routes[0][0]=11;
  assert.notEqual(d.routes[0][0],11);
});

test("the six miniature islands are finite, distinct and reproducible",()=>{
  const src=readFileSync(__dirname+"/../static/ports-islands.js","utf8");
  const build=runInNewContext(src+"\nSkyIslands.build;",{Ports:P});
  const props=new Set();
  for(const site of P.islands) {
    const model=build(site,42);
    const faces=model.groups.flatMap(g=>g.faces);
    assert.ok(faces.length>600);
    assert.ok(faces.every(f=>f.points.length>=3 && f.points.flat().every(Number.isFinite)));
    model.motions.forEach(m=>props.add(m.kind));
    assert.equal(JSON.stringify(model),JSON.stringify(build(site,42)));
  }
  for(const landmark of ["clock","mill","light","smoke","fall","flag"])assert.ok(props.has(landmark));
});

test("survey overlays retain the flight endpoints, ignore invalid points and omit host imagery",()=>{
  const track=Array.from({length:4001},(_,i)=>[.2,i/4000,.33]);
  const w=P.world({soar:{visited:[4],track,image:"secret"},design:{image:"secret"}});
  assert.equal(w.track.length,512);
  assert.deepEqual(w.track[0],track[0]);
  assert.deepEqual(w.track.at(-1),track.at(-1));
  assert.ok(!JSON.stringify(w).includes("secret"));
  assert.deepEqual(P.world({soar:{track:[[1,2,0],null,[.3,.2,.1],[1,NaN,0]]}}).track,[[.3,.2,.1]]);
});
