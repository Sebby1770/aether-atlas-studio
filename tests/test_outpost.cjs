const test=require("node:test");
const assert=require("node:assert/strict");
const Survey=require("../static/land-model.js");
const M=require("../static/outpost-model.js");

const mission=Survey.create();
const world=M.world(mission);
const oneNight=(w,s)=>{
  for(const action of "bbssbss") {
    const type=M.recommend(w,s);
    if (action==="b") assert.ok(M.build(w,s,M.suggestSite(w,s,type),type));
    else M.advance(w,s);
  }
};

test("Moonfall generates 36 reproducible connected sectors and carries survey and flight data",()=>{
  assert.deepEqual(M.world(mission),world);
  assert.equal(world.sites.length,36);
  for(const p of world.sites) {
    assert.ok(p.neighbors.length>=2);
    assert.ok(p.neighbors.every(i=>world.sites[i].neighbors.includes(p.id)));
  }
  const w=M.world(mission,{
    discover:{moon:{name:"Leto",phase:.8,radius:.19,confidence:.93,period:6.21,window:2}},
    listen:{flight:{fuel:100,beacons:3,time:10,assisted:true}}
  });
  assert.equal(w.name,"Leto");
  assert.notEqual(w.seed,world.seed);
  assert.ok(w.supplies>world.supplies);
  assert.ok(w.reserve>world.reserve);
  assert.ok(w.food<world.food);
  const bad=M.world(mission,{discover:{moon:{radius:NaN,name:{},period:Infinity}},listen:{flight:{fuel:"invalid"}}});
  assert.deepEqual(bad,world);
});

test("the recommended first night always works even on arrivals with no fuel or beacons",()=>{
  for(let seed=0;seed<50;seed++){
    const w=M.world(Survey.create({seed}),{
      discover:{moon:{name:"T".repeat(100),confidence:seed/50,period:seed/2,window:0,phase:seed/50}},
      listen:{flight:{fuel:0,beacons:0,time:200}}
    });
    const s=M.initial(w);
    oneNight(w,s);
    const result=M.report(w,s);
    assert.equal(result.stable,true);
    assert.equal(result.crew,6);
    assert.equal(result.days,1);
    assert.equal(result.modules.length,7);
    assert.ok(result.name.length<=64);
    assert.deepEqual(result.modules[0],{type:"hub",x:.5,y:.5});
    for (const m of result.modules) {
      assert.ok(m.x>=0&&m.x<=1&&m.y>=0&&m.y<=1);
    }
    for(let i=0;i<8;i++)M.advance(w,s);
    assert.equal(s.streak,3);
  }
});

test("the forecast matches actual demand, production, storage and eclipses without spending resources",()=>{
  const s=M.initial(world);
  oneNight(world,s);
  let eclipses=0;
  for(let i=0;i<28;i++){
    const before=structuredClone(s);
    const f=M.forecast(world,s)[0];
    assert.deepEqual(s,before);
    assert.equal(f.net,M.metrics(world,s).generate-f.load);
    const result=M.advance(world,s);
    assert.equal(f.charge,s.charge);
    assert.equal(f.food,s.food);
    assert.equal(f.signal,result.signal);
    if(f.eclipse)eclipses++;
  }
  assert.ok(eclipses>0);
});

test("connected layout, adjacency bonuses, recycling and protected modules",()=>{
  const s=M.initial(world);
  const remote=world.sites.find(p=>p.ring===3);
  assert.equal(M.build(world,s,remote.id,"solar"),false);
  assert.equal(M.build(world,s,0,"battery"),false);
  assert.equal(M.build(world,s,3,"__proto__"),false);
  const ice=M.suggestSite(world,s,"greenhouse");
  assert.equal(world.sites[ice].bonus,"ice");
  const initial=s.alloy;
  assert.ok(M.build(world,s,ice,"greenhouse"));
  assert.equal(M.metrics(world,s).harvest,9);
  assert.ok(M.build(world,s,ice,"greenhouse"));
  assert.equal(s.alloy,initial);
  const drill=s.modules.find(m=>m.type==="drill");
  const p=world.sites.find(site=>site.q===0&&site.r===-2);
  assert.ok(M.build(world,s,p.id,"battery"));
  assert.equal(M.problem(world,s,drill.id,"drill"),"Supports a link");
  M.advance(world,s);
  const habitat=s.modules.find(m=>m.type==="habitat");
  assert.equal(M.problem(world,s,habitat.id,"habitat"),"Beds occupied");
});

test("a blackout costs crew and breaks a streak but salvage still works",()=>{
  const s=M.initial(world);
  oneNight(world,s);
  s.turn=7;s.charge=0;
  const before=s.alloy;
  assert.ok(M.advance(world,s).blackout);
  assert.equal(s.crew,4);
  assert.equal(s.stable,false);
  assert.equal(s.streak,0);
  assert.equal(s.alloy,before+2);
});

test("draft validation rejects foreign grids, impossible charge, duplicate and disconnected sites",()=>{
  const s=M.initial(world);
  oneNight(world,s);
  const save=M.snapshot(world,s,true);
  assert.deepEqual(M.restore(world,save),s);
  assert.ok(JSON.stringify(save).length<800);
  for(const d of [{seed:world.seed+1},{crew:10000},{charge:200},{modules:[...s.modules,s.modules[0]]},
    {modules:[s.modules[0],{id:30,type:"battery"}]},{modules:[s.modules[0],{id:2,type:"constructor"}]}]) {
    assert.deepEqual(M.restore(world,{...save,...d}),M.initial(world));
  }
});
