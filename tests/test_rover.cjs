const test = require("node:test");
const assert = require("node:assert/strict");
const Survey = require("../static/land-model.js");
const T = require("../static/rover-model.js");

const mission = Survey.create();
const area = T.expedition(mission);
const input = {
  discover:{spectrum:{target:"CH4", gases:["O2","CH4"], exposure:9, confidence:.95}},
  listen:{contact:{reply:"greet",notes:[3,5,2,1,6],answer:"At the ridge."}}
};

test("the chosen molecule, atmospheric data and five-tone call affect the expedition", () => {
  const a = T.expedition(mission,input);
  assert.deepEqual(a,T.expedition(mission,input));
  assert.equal(a.sites[0].name,"Methane prism");
  assert.match(a.sites[3].name,/Welcome/);
  assert.match(a.sites[6].detail,/At the ridge/);
  assert.notEqual(a.seed,area.seed);
  assert.notEqual(a.grain,area.grain);
  assert.notEqual(a.pulse,area.pulse);
  assert.deepEqual(a.notes,[3,5,2,1,6]);
  assert.deepEqual(T.tones.map(hz=>Math.round(12*Math.log2(hz/220))),[0,2,4,7,9,12,14,16]);
});

test("malformed or missing readings use the local defaults", () => {
  const a = T.expedition(mission, {
    discover:{spectrum:{target:"__proto__", gases:[42,"constructor"], exposure:NaN}},
    listen:{contact:{reply:"hello",notes:[1,2,3,-1,9]}}
  });
  assert.deepEqual(a,area);
  for (const gas of ["CH4","O2","CO2","H2O","CO","NH3"]) {
    const b = T.expedition(mission,{discover:{spectrum:{target:gas}}});
    assert.equal(b.gas,gas);
    assert.ok(T.distance(b.sites[0],T.initial()) <= T.reach);
  }
});

test("drive all the sites, reject premature scans, solve the call and export valid samples", () => {
  for (let seed=0; seed<30; seed++) {
    const m = Survey.create({seed});
    const a = T.expedition(m,input);
    const s = T.initial();
    assert.equal(T.collect(s,a.sites[6],a.notes,a.notes),false);
    assert.equal(T.collect(s,a.sites[1]),false);
    for (let n=0;n<7;n++) {
      const site = T.next(s,a.sites);
      for (let i=0;i<800;i++) {
        if (T.advance(s,{forward:0,turn:0},site,1/(15+seed))) break;
        assert.ok(i<799,"guidance should stop");
      }
      assert.ok(T.distance(s,site)<=T.reach);
      if (n===6) {
        assert.equal(site.id,6);
        assert.equal(T.collect(s,site,[5,4,3,2,1],a.notes),false);
      }
      assert.ok(T.collect(s,site,a.notes,a.notes));
      assert.equal(T.collect(s,site,a.notes,a.notes),false);
    }
    assert.equal(T.next(s,a.sites),undefined);
    const samples=T.report(s,a,m.source);
    assert.equal(samples.length,7);
    for(const sample of samples) {
      assert.ok(sample.x>=0 && sample.x<=1 && sample.y>=0 && sample.y<=1);
      assert.ok(sample.name.length<=80 && sample.detail.length<=200);
    }
    assert.equal(samples[6].x,+(m.source.x/1024).toFixed(6));
  }
});

test("manual traversal stays inside the basin and can brake or reverse",()=>{
  const s = T.initial();
  for(let i=0;i<400;i++) T.advance(s,{forward:1,turn:0},null,.05);
  assert.equal(s.z,T.center-T.radius);
  for(let i=0;i<80;i++) T.advance(s,{forward:-1,turn:1},null,.05);
  assert.ok(s.speed<0 && s.x!==512);
  for(let i=0;i<20;i++) T.advance(s,{forward:0,turn:0},null,.05);
  assert.equal(s.speed,0);
  assert.ok(T.distance(s,T.initial())<=T.radius+.001);
});

test("drafts carry a compact resumable course and cannot unlock a skipped finale",()=>{
  const s=T.initial();
  T.collect(s,area.sites[0]);
  const raw=T.snapshot(area,s,true);
  assert.equal(raw.active,true);
  assert.ok(JSON.stringify(raw).length<200);
  assert.deepEqual(T.restore(area,raw),s);
  for(const found of [[6],[0,0],[1,2,6],["0"],[7]]){
    assert.deepEqual(T.restore(area,{...raw,found}),T.initial());
  }
  assert.deepEqual(T.restore(T.expedition(mission,input),raw),T.initial());
});
