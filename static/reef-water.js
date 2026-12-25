/* Layered ocean panorama. Terrain and caustics are generated once per
   viewport. Currents, colonies and schools are animated in separate passes. */
const ReefWater = (() => {
  "use strict";
  const {tile,coral,dot,glow,gradient,curve,stroke,animal}=ReefForms;
  const tau=2*Math.PI;
  const sites=Array.from({length:12},(_,i) => ({
    x:.095+.15*(i%6)+(i>=6?.061:0), y:(i<6?.674:.864)+Math.sin(i*1.82)*.033,
  }));
  const path = (g, points, shade) => {
    g.beginPath();for(const [x,y] of points) g.lineTo(x,y);
    g.fillStyle=shade;g.fill();
  };
  function reefRock(g,r,x,y,s,tone) {
    const pts=[];
    for(let i=0;i<11;i++){
      const a=i/11*tau,rr=s*(.78+.24*r());
      pts.push([x+rr*Math.cos(a),y+rr*.58*Math.sin(a)]);
    }
    const light = tone?["#11454d","#12606a","#31838a"]:["#062d40","#0b3e50","#185061"];
    path(g,pts,tone?"#092636":"#041727");
    for(let i=5;i<11;i++){
      path(g,[pts[i],pts[(i+1)%11],[x+s*.21,y-s*.19]],light[Math.floor(r()*3)]);
    }
  }
  function fern(g,r,x,y,s,color) {
    for(let i=0;i<9;i++){
      const sway=(r()-.5)*s*.81;
      const endX=x+sway,endY=y-s*(.26+.74*r());
      const shape=curve(x,y,x+sway*.69,y-s*.4,endX+s*.12,endY+s*.26,endX,endY);
      shape.bezierCurveTo(endX+s*.05,endY+s*.06,x+sway*.37,y-s*.33,x,y);
      g.fillStyle=color;g.fill(shape);
    }
  }
  function sea(w,width,height,forms) {
    const c=tile(width,height),g=c.getContext("2d",{alpha:false});
    const r=Reef.rand(w.salt+146),u=width,h=height;
    const px=Math.min(h,u*.64);
    g.fillStyle=gradient(g,0,0,0,h,"#10508a","#0c6b91","#0c4567","#082446","#021122");
    g.fillRect(0,0,u,h);
    const sun=u*(.51+r()*.13);
    g.save();g.translate(sun,0);g.scale(1,.87);
    glow(g,0,0,u*.57,"37,208,204",.86);
    glow(g,0,0,u*.21,"156,255,246",.95);g.restore();
    for(let i=0;i<90;i++) {
      const x=sun+(r()-.5)*u*.63, width=px*(.007+r()**5*.2);
      const offset=(x-sun)*.87-u*.11;
      const a=.015+r()*.07;
      const b=gradient(g,x,0,x+offset,h*.72,`rgba(189,255,246,${a})`,"#baecf500");
      path(g,[[x,0],[x+width,0],[x+offset+width*2,h],[x+offset,h]],b);
    }
    // A receding ice ceiling with meandering fissures.
    for(let j=0;j<2300;j++){
      const d=r()**2, x=r()*u,y=d*h*.17;
      const len=u*(.009+r()*.087)*(1-.8*d);
      const alpha=(.22+r()*.57)*(1-d)**1.8*(1-Math.abs(x-sun)/u);
      stroke(g,curve(x,y,x-len*.21,y+2,x-len*.51,y-4,x-len,y+px*.008),
        1+r()*px*.005,`rgba(182,255,250,${alpha})`);
    }
    g.fillStyle=gradient(g,0,0,0,u*.7,"#04132f07","#021328a5");g.fillRect(0,0,u,h);
    glow(g,sun,h*.02,h*.58,"124,255,254",.61);
    for(let j=0;j<5;j++){
      const outline=[[0,h]], base=.54+j*.06;
      const fill=["#075674","#0e4d68","#0a405b","#082e48","#062339"][j];
      const shift=r()*17;
      for(let i=0;i<=113;i++){
        const p=i/113,edge=Math.abs(p-.52)*2;
        const y=h*(base+.06*Math.sin(shift+p*7)+.023*Math.cos(p*27+shift)-edge**3*.32+.024*r());
        outline.push([p*u,y]);
        if(r()>.38) fern(g,r,p*u,y+6,px*(.019+.08*r()**3),fill);
      }
      outline.push([u,h]);g.globalAlpha=.41+j*.124;
      path(g,outline,gradient(g,0,base*h,0,h,fill,"#00152e"));g.globalAlpha=1;
    }
    for(let i=0;i<600;i++){
      const x=u*r(),y=h*r();
      if(r()>.93)glow(g,x,y,3+r()*10,"74,229,235",.25);
      dot(g,x,y,.7+r()*1.1,"#75eaff53");
    }
    for(let k=0;k<80;k++){
      const x=u*r(),y=h*(.71-.105*Math.abs(x/u-.52)+r()*.2);
      fern(g,r,x,y,px*(.05+.2*r()),r()>.4?"#0a3c4b":"#115565");
    }
    for(let i=0;i<85;i++) {
      const x=r()*u,y=h*(.76+Math.cos(x/u*11)*.056+r()*.17);
      const f=forms[Math.floor(r()*4)],s=(.07+r()*.19)*px;
      g.globalAlpha=.15+r()*.31;g.drawImage(f.image,x-s*.48,y-s,s,s);g.globalAlpha=1;
    }
    g.fillStyle=gradient(g,0,h*.57,0,h,"#113b4800","#114454","#0d2d44","#03152a");g.fillRect(0,h*.57,u,h*.43);
    for(let k=0;k<900;k++) {
      const x=u*r(),y=h*(.76+.3*r()),a=r()*px;
      dot(g,x,y,.4+a*.011,r()<.5?"#0024397e":"#30a7b24e",a*.003);
    }
    for(let k=0;k<70;k++) {
      const edge=r()>.5 ? 1:0,p=r()**2*.115,x=u*(edge?1-p:p);
      const z=h*(.45+2.7*p+.59*r());
      reefRock(g,r,x,z,px*(.055+r()*.126),r()>.45);
      fern(g,r,x,z,px*(.08+.37*r()),r()>.75?"#116361":"#022d3c");
    }
    for (let k=0;k<2;k++) {
      const x=k?u*.999:u*.006,y=h*(k?.81:.77),s=px*(k?.405:.39);
      g.drawImage(forms[k?0:1].image,x-s*.62,y-s,s*1.25,s);
    }
    return c;
  }
  function foreground(w,width,height,forms) {
    const c=tile(width,height),g=c.getContext("2d"),r=Reef.rand(w.salt+62);
    const px=Math.min(height,width*.74);
    for(let i=0;i<140;i++) {
      const x=r()*width,y=height*(1.064-r()*.083);
      reefRock(g,r,x,y,px*(.018+r()*.082),false);
      if(i%2===0)fern(g,r,x,y,px*(.04+r()*.091),"#021725");
    }
    for(let i=0;i<9;i++){
      const s=px*(.13+.17*r());
      const x=width*r(),y=height*1.09;
      g.globalAlpha=.32+r()*.5;
      g.drawImage(forms[i%4].image,x-s*.64,y-s,1.28*s,s);
    }
    g.globalAlpha=1;
    const edge=gradient(g,0,.9*height,0,height,"#03101e00","#03101ee9");
    g.fillStyle=edge;g.fillRect(0,height*.9,width,height*.1);
    return c;
  }
  function create(world,onLoad) {
    const forms=Array.from({length:12},(_,i)=>coral(i%4,world.salt+i+610));
    const rng=Reef.rand(world.salt+173);
    const visitors=new Map();
    const loading=[];
    for(const guest of world.fauna){
      visitors.set(guest.id,animal(guest.id,world.salt+guest.id));
      if(guest.sprite) {
        const image=new Image();
        loading.push(new Promise(resolve => {
          image.onload=()=>{visitors.set(guest.id,image);onLoad();resolve();};
          image.onerror=()=>resolve();
          image.src=guest.sprite;
        }));
      }
    }
    const dust=Array.from({length:185},()=>({x:rng(),y:rng(),a:rng(),r:rng()**2}));
    const flock=Array.from({length:51},()=>
      ({x:(rng()-.5)*.29,y:(rng()-.5)*.116,size:.38+rng(),z:rng()}));
    let bg,fg;
    const siteRock=sites.map((site,i)=>{
      const r=Reef.rand(world.salt+i+98),c=tile(230,130),g=c.getContext("2d");
      reefRock(g,r,115,76,76,true);
      for(let k=0;k<18;k++){
        const x=115+(r()-.5)*175,y=87+r()*20;
        fern(g,r,x,y,30*r(),"#218482");
        reefRock(g,r,x,y,10+r()*19,false);
      }
      return c;
    });
    function backdrop(u,h){
      if(!bg||bg.width!==u||bg.height!==h){
        bg=sea(world,u,h,forms);fg=foreground(world,u,h,forms);
      }
    }
    function shoal(g,t,u,h,s,back) {
      const phase=.5+.35*Math.sin(.15*t+back*3.1);
      const dir=Math.cos(.15*t+back*3.1)<0?-1:1;
      g.fillStyle=back?"#08384da1":"#041e35ce";
      for(const f of flock){
        const z=f.x*u, y=((back?.26:.428)+f.y+Math.sin(f.x*19+t*.83)*.016+z/u*.13)*h;
        const scale=s*f.size*(back?.006:.011);
        g.save();g.translate(z+phase*u,y);g.scale(dir*scale,scale);
        dot(g,0,0,1.28,g.fillStyle,.39);
        const tail=.25+Math.sin(t*9+f.z*12)*.21;
        path(g,[[-.9,0],[-1.72,-tail],[-1.62,tail]],g.fillStyle);g.restore();
      }
    }
    function swimmer(g,v,t,i,u,h,s,group){
      const photo=visitors.get(v.id);
      const portrait=u/h<1.4;
      const clock=t*(.14+i*.018)+[1.7,-.42,.29,-1.21,.85,3.15][v.id];
      const dx=v.id===0?.10:.363;
      // Frame every species separately for the book plate. The live
      // photograph follows the free-swimming school and its real positions.
      const x=u*(group ? .5+(i-(group-1)*.5)*.156 : .5+Math.sin(clock)*dx+(v.id===0?-.17:0));
      const arc=portrait?.36:.288;
      const y=h*(group ? .25+(i%2)*.086 : arc+Math.sin(clock*1.2+i)*.05+.043*(i%3));
      const width=Math.min(u*(v.id===5?.34:.19),s*[.164,.172,.195,.159,.217,.323][v.id]);
      const height=width*Math.min(2,photo.height/photo.width);
      g.save();g.translate(x,y);
      const dir = v.id===0 ? 1 : group ? (x>u/2?-1:1) : Math.cos(clock);
      g.scale(dir===1?1:Math.tanh(dir*30)*(.78+.22*Math.abs(dir)),1+.025*Math.sin(4*t+i));
      g.rotate(Math.sin(t*1.4+i)*.073);
      glow(g,0,0,width*.72,"76,220,241",.48);
      g.drawImage(photo,-width*.5,-height*.5,width,height);
      g.restore();
    }
    function draw(canvas,s,info,time,animation={}) {
      const u=canvas.width,h=canvas.height;
      if(!u || !h)return;
      const g=canvas.getContext("2d",{alpha:false}),size=Math.min(h,u*.65);
      backdrop(u,h);
      g.drawImage(bg,0,0);
      shoal(g,time,u,h,size,1);
      for(let i=0;i<7;i++){
        const x=u*(.4+.075*i+.085*Math.sin(time*.25+i*1.3));
        const end=x+u*(.15*Math.sin(i*3)-.17);
        const a=.05+.02*Math.sin(time*.55+i);
        const rays=gradient(g,x,0,end,h*.62,`rgba(184,255,243,${a})`,"#9cfbea00");
        path(g,[[x,0],[x+.008*u,0],[end+.085*u,h],[end,h]],rays);
      }
      shoal(g,time,u,h,size,0);
      for (let i=0;i<12;i++) {
        const {x,y}=sites[i], X=x*u,Y=y*h;
        const rock=Math.min(u*.168,h*.32);
        dot(g,X,Y+.215*rock,rock*.55,"#02131e80",.079*rock);
        g.drawImage(siteRock[i],X-.5*rock,Y-.19*rock,rock,rock*.57);
        const c=s.cells[i];if(!c)continue;
        const form=forms[c.type+4*(i%3)],p=Reef.species[c.type];
        let age=c.age;
        const amp=animation.growth?.[i] ?? 1;
        const dims=Math.min(size*(i>=6?.288:.335),u*.259)*[.3,.52,.78,.9,.99,1.06][age]*amp;
        const scale=dims/374;
        g.save();g.translate(X,Y);g.scale(scale,scale);
        g.transform(.82,0,.035*Math.sin(time*1.6+i),1,0,0);
        g.drawImage(form.image,-256,-374);
        g.globalCompositeOperation="lighter";
        for(let k=0;k<form.tips.length;k+=3){
          const [tx,ty]=form.tips[k],q=Math.max(0,Math.sin(k*2.7+time*2+i));
          if(q<.22)continue;
          dot(g,tx,ty,3.3*q,p.light);
          const phase=(time*.3+k*.318)%1;
          g.globalAlpha=(1-phase)*q;
          dot(g,tx+8*Math.sin(time+k),ty-phase*58,2.6,p.color);
          g.globalAlpha=1;
        }
        g.restore();
      }
      for(let i=0;i<info.guests.length;i++){
        const v=info.guests[i];
        swimmer(g,v,time,i,u,h,size,animation.album?info.guests.length:0);
      }
      g.drawImage(fg,0,0);
      for(const p of dust){
        const x=(((p.x+time*.005+.024*Math.cos(p.a*16+time*.38))%1+1)%1)*u;
        const y=((p.y-time*(.005+.024*p.a))%1+1)%1*h;
        const d=.65+p.r*size*.004;
        g.globalAlpha=.16+.25*(1+Math.sin(p.a*345+time*1.3));
        if(p.r>.75)glow(g,x,y,4*d,"109,255,240",.52);
        dot(g,x,y,d,p.r>.75?"#c0fff6":"#baf4ff");g.globalAlpha=1;
      }
      if(animation.pulse!==undefined) {
        const {site,phase}=animation.pulse;
        const x=sites[site].x*u,y=sites[site].y*h;
        g.save();g.translate(x,y);g.scale(1,.53);
        glow(g,0,0,size*(.02+phase*.4),"120,255,230",.52*(1-phase));
        g.strokeStyle=`rgba(220,255,244,${(1-phase)*.96})`;g.lineWidth=2;
        g.beginPath();g.arc(0,0,size*(.03+phase*.38),0,tau);g.stroke();g.restore();
      }
    }
    return {forms,visitors,ready:Promise.all(loading),draw};
  }
  return {sites,create};
})();
