const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {Script} = require("node:vm");
const R = require("../static/reef-model.js");
const Score = require("../static/reef-score.js");
const world = R.world();
const start = R.initial(world);
const assist = (w,s) => {
  const plan=R.suggest(w,s);
  return R.advance(w,plan ? R.place(s,plan.site,plan.type) : s);
};

test("the reef player compiles offline with a single head and a single executable script",()=>{
  const html=readFileSync(__dirname+"/../docs/ocean.html","utf8");
  assert.equal(html.match(/<head>/g).length,1);
  const [,script]=html.match(/<script id="reef-code">([\s\S]+?)<\/script>/);
  new Script(script);
  assert.doesNotMatch(script,/localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
  const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,id] of script.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(id),id);
  assert.match(script,/deepfield:complete/);
});

test("the survey changes habitat, melody and starting supply",()=>{
  const input={moon:"Iona",seed:38244,echo:{notes:[1,0,4,5,7],depth:1512,x:.8},dive:{song:true,
    finds:[{id:3,name:"Sea coil",sprite:"data:image/png;base64,AAAA"},{id:3},{id:91},{id:5,sprite:"https://invalid.example/"}]}};
  const w=R.world(input);
  assert.equal(w.name,"Iona Reef");
  assert.deepEqual(w.notes,input.echo.notes);
  assert.equal(w.depth,1512);
  assert.deepEqual(w.fauna,[{id:3,name:"Sea coil",sprite:"data:image/png;base64,AAAA"},{id:5,name:"Choir ray",sprite:""}]);
  assert.ok(R.initial(w).spores>start.spores);
  assert.notEqual(w.salt,world.salt);
  assert.deepEqual(R.world(input),w);
});

test("tides accelerate the matching current, then rotate",()=>{
  const current=R.flow(world,start);
  const buds=R.place(R.place(start,2,current),3,(current+1)%4);
  const grown=R.advance(world,buds);
  assert.equal(grown.cells[2].age,2);
  assert.equal(grown.cells[3].age,1);
  assert.equal(buds.cells[2].age,0);
  assert.equal(R.conditions(world,grown).buds,1);
  assert.equal(R.conditions(world,R.advance(world,grown)).buds,0);
  assert.equal(R.flow(world,grown),(current+1)%4);
  let mature=grown;
  for(let i=0;i<16;i++)mature=R.advance(world,mature);
  assert.equal(mature.cells[3].age,5);
  assert.equal(mature.spores,R.cap);
});

test("spores limit planting, pruning recovers one, updates never mutate history",()=>{
  let s=start;
  for(const id of [3,8,10])s=R.place(s,id,0);
  assert.equal(s.spores,0);
  assert.equal(R.place(s,11,1),s);
  for(const [index,type] of [[-1,0],[14,1],[.5,1],[2,8],[2,NaN],[4,2]])assert.equal(R.place(s,index,type),s);
  const next=R.place(s,3,null);
  assert.equal(next.spores,1);
  assert.equal(next.cells[3],null);
  assert.deepEqual(s.cells[3],{type:0,age:0});
  assert.deepEqual(start,R.initial(world));
});

test("each neighbouring pair attracts one species and pruning retires its habitat",()=>{
  assert.equal(new Set(R.edges.map(([a,b])=>a+"-"+b)).size,21);
  R.pairs.forEach(([a,b],id)=>{
    for(const [u,v] of R.edges){
      const cells=Array(12).fill(null);
      cells[u]={type:a,age:2};cells[v]={type:b,age:4};
      const s={cycle:2,spores:3,cells};
      const info=R.conditions(world,s);
      assert.equal(info.guests.length,1);
      assert.equal(info.guests[0].id,id);
      assert.equal(info.diversity,30);
      assert.equal(R.conditions(world,R.place(s,u,null)).guests.length,0);
    }
  });
  const separate={...start,cells:start.cells.slice()};
  assert.equal(R.conditions(world,separate).guests.length,0);
});

test("the assistant can reach 100% with any single find, and with all six",()=>{
  for(let seed=0;seed<65;seed++)for(let id=0;id<=6;id++){
    const w=R.world({seed,dive:{finds:id===6?[]:[{id}]}});
    let s=R.initial(w);
    for(let i=0;i<8;i++)s=assist(w,s);
    const info=R.conditions(w,s);
    assert.ok(info.ready);
    assert.equal(info.diversity,100);
    assert.equal(info.guests.length,w.fauna.length);
  }
});

test("an overcrowded monoculture can be recovered without a reset",()=>{
  let s={...start,cells:Array.from({length:12},()=>({type:2,age:5}))};
  for(let i=0;i<12;i++)s=assist(world,s);
  const info=R.conditions(world,s);
  assert.ok(info.ready);
  assert.equal(info.diversity,100);
});

test("portable drafts are small, validated against the mission and recompute their score",()=>{
  let s=start;
  for(let i=0;i<4;i++)s=assist(world,s);
  const draft=R.snapshot(world,s);
  const json=JSON.stringify(draft);
  assert.ok(json.length<200);
  assert.deepEqual(R.restore(world,JSON.parse(json)),s);
  assert.equal(R.restore(R.world({seed:4}),draft),null);
  for(const edits of [{cells:[]},{cycle:-1},{cycle:2.5},{spores:15},{v:2},{cells:Array(12).fill([4,1])},
    {cells:Array(12).fill([3,6])},{cells:Array(12).fill({})}]){
    assert.equal(R.restore(world,{...draft,...edits}),null);
  }
  assert.deepEqual(R.restore(world,{...draft,diversity:100,ready:true}),s);
});

test("a mission only publishes after a visitor arrives and three colours mature",()=>{
  assert.throws(()=>R.report(world,start,"image"),/visitor/);
  let s=start;
  for(let i=0;i<8;i++)s=assist(world,s);
  const result=R.report(world,s,"image");
  assert.deepEqual(result,{name:"Vesper Reef",diversity:100,visitors:6,corals:s.cells.filter(Boolean).length,cycles:8,image:"image"});
});

test("garden audio follows the survey call and changes with the garden",()=>{
  const events=Score.notes(world,start);
  assert.deepEqual(events.slice(0,5).map(e=>e.pitch*2),world.notes.map(n=>Score.hz[n]));
  assert.notDeepEqual(events,Score.notes(world,assist(world,start)));
  const channels=Score.signal(world,start);
  assert.equal(channels.length,2);
  assert.equal(channels[0].length,12*22050);
  for(const c of channels){
    assert.ok(c.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
    assert.ok(c.some(v=>Math.abs(v)>.05));
  }
  assert.notDeepEqual(channels[0],channels[1]);
  const wav=Buffer.from(Score.wav(channels));
  assert.equal(wav.subarray(0,4).toString(),"RIFF");
  assert.equal(wav.readUInt32LE(4),wav.length-8);
  assert.equal(wav.readUInt16LE(22),2);
  assert.equal(wav.readUInt32LE(24),22050);
  assert.equal(wav.readUInt32LE(40),channels[0].length*4);
});
