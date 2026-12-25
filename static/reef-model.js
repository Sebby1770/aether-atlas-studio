/* The reef only ages on a tide. Time spent admiring it has no cost. */
const Reef = (() => {
  "use strict";
  const species = [
    {name:"Glacier", kind:"Staghorn", color:"#65f7e0", dark:"#057a8a", light:"#dafff3"},
    {name:"Ember", kind:"Sea fan", color:"#ff826a", dark:"#c43154", light:"#ffe191"},
    {name:"Honey", kind:"Organ pipe", color:"#ffca69", dark:"#e4511e", light:"#fff6c2"},
    {name:"Iris", kind:"Anemone", color:"#cb95ff", dark:"#7539c1", light:"#ffe1ff"},
  ];
  const animals = ["Crown jelly", "Lanternfish", "Glass squid", "Tide nautilus", "Leaf dragon", "Choir ray"];
  const pairs = [[0,3],[1,2],[0,1],[2,3],[1,3],[0,2]];
  const currents = ["Glacial", "Thermal", "Sunlit", "Twilight"];
  const maxAge = 5, cap = 6, sites = 12;
  const number = (n, min, max, fallback) => Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  const word = (s, fallback) => typeof s === "string" && s.trim() ? s.trim().slice(0,48) : fallback;
  const rand = seed => () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function world(input) {
    const seed = number(input?.seed,0,0xffffffff,1569020492);
    const echo = input?.echo;
    const moon = word(input?.moon,"Vesper");
    const notes = Array.from({length:5}, (_,i) => number(echo?.notes?.[i],0,7,[0,3,4,6,5][i]));
    const depth = number(echo?.depth,150,1800,742);
    const fauna = [];
    if (Array.isArray(input?.dive?.finds)) {
      for (const item of input.dive.finds.slice(0,6)) {
        if (number(item?.id,0,5,-1) < 0 || fauna.some(f => f.id === item.id)) continue;
        const sprite = typeof item.sprite === "string" && item.sprite.length < 1500000 &&
          /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(item.sprite) ? item.sprite : "";
        fauna.push({id:item.id,name:word(item.name,animals[item.id]),sprite});
      }
    }
    if (!fauna.length) animals.forEach((name,id) => fauna.push({id,name,sprite:""}));
    const salt = (seed ^ Math.imul(depth,157) ^ Math.round((echo?.x || 0)*4000)) >>> 0;
    return {seed, salt, moon, name:moon+" Reef", depth, notes, fauna,
      call:input?.dive?.song === true, shift:(salt + notes[0]) % 4};
  }
  // Staggered rows. A back site touches its two neighbours and the two
  // foreground sites between them, except at the edges of the panorama.
  const edges = [];
  for (let i=0;i<sites;i++) {
    if (i%6<5) edges.push([i,i+1]);
    if (i<6) {
      edges.push([i,i+6]);
      if (i) edges.push([i,i+5]);
    }
  }
  function initial(w) {
    const cells = Array(sites).fill(null);
    cells[1] = {type:0, age:4};
    cells[4] = {type:2, age:4};
    return {cycle:0, cells, spores:w.call ? 5 : 3};
  }
  const flow = (w,s) => (s.cycle + w.shift) % 4;
  function conditions(w,s) {
    const types = new Set();
    let corals = 0, buds = 0;
    for (const c of s.cells) {
      if (!c) continue;
      corals++;
      if (c.age >= 2) types.add(c.type); else buds++;
    }
    const links = [];
    const active = new Set();
    for (const [a,b] of edges) {
      const p = s.cells[a], q = s.cells[b];
      if (!p || !q || p.age < 2 || q.age < 2 || p.type===q.type) continue;
      const id = pairs.findIndex(pair => pair.includes(p.type) && pair.includes(q.type));
      links.push({id,a,b});
      active.add(id);
    }
    const guests = w.fauna.filter(f => active.has(f.id));
    const ready = types.size>=3 && guests.length>0 && s.cycle>0;
    return {types,buds,corals,active,links,guests,ready,
      diversity:(types.size + active.size)*10};
  }
  function place(s,site,type) {
    if (number(site,0,sites-1,-1)<0 || (type!==null && number(type,0,3,-1)<0)) return s;
    const old = s.cells[site];
    if (old?.type === type || (!old && (!s.spores || type===null))) return s;
    const cells = s.cells.slice();
    cells[site] = type===null ? null : {type,age:0};
    return {...s, cells, spores:Math.min(cap,s.spores + Number(!!old) - Number(type!==null))};
  }
  function advance(w,s) {
    const current = flow(w,s);
    const cells = s.cells.map(c => c && {type:c.type,age:Math.min(maxAge,c.age+(c.type===current ? 2 : 1))});
    const {guests} = conditions(w,{...s,cells});
    const spores = Math.min(cap,s.spores+1+Math.min(2,guests.length));
    return {cells, spores, cycle:Math.min(9999,s.cycle+1)};
  }
  // Prioritize animal matches, then missing pairs and new colours. Value
  // mature layouts two tides ahead so an existing bud always gets its turn.
  function suggest(w,s) {
    const now = conditions(w,s);
    const rank = info => info.guests.length*12 + info.active.size*6 + info.types.size*4 + info.links.length*.1;
    if (now.buds || (!s.spores && now.corals<sites)) return null;
    let best = null, quality = -Infinity;
    for (let i=0;i<sites;i++) {
      if (s.cells[i] && now.corals<sites) continue;
      for (let type=0;type<species.length;type++) {
        const proposed = place(s,i,type);
        if (proposed===s) continue;
        const future = conditions(w,advance(w,advance(w,proposed)));
        const score = rank(future) + (flow(w,s)===type ? .5 : 0) - Math.abs(2.5-i%6)*.04;
        if (score > quality && (!s.cells[i] || rank(future)>rank(now))) {
          best = {site:i, type};
          quality = score;
        }
      }
    }
    return best;
  }
  function snapshot(w,s) {
    return {v:1,key:w.salt, cycle:s.cycle, spores:s.spores,
      cells:s.cells.map(c => c ? [c.type,c.age] : null)};
  }
  function restore(w,d) {
    const valid = d?.v===1 && d.key===w.salt && number(d.cycle,0,9999,-1)>=0 &&
      number(d.spores,0,cap,-1)>=0 && Array.isArray(d.cells) && d.cells.length===sites &&
      d.cells.every(c => c===null || (Array.isArray(c) && c.length===2 &&
        number(c[0],0,3,-1)>=0 && number(c[1],0,maxAge,-1)>=0));
    return valid ? {cycle:d.cycle,spores:d.spores,cells:d.cells.map(c=>c && {type:c[0],age:c[1]})} : null;
  }
  function report(w,s,image) {
    const info=conditions(w,s);
    if (!info.ready) throw new Error("Grow three coral colours and welcome a visitor first.");
    return {name:w.name,diversity:info.diversity,cycles:s.cycle,visitors:info.guests.length,corals:info.corals,image};
  }
  return {rand,species,animals,pairs,currents,edges,cap,sites,world,initial,flow,conditions,place,advance,suggest,snapshot,restore,report};
})();
if (typeof module !== "undefined") module.exports = Reef;
