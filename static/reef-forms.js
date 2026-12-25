/* Procedural organism plates. Every branch is drawn at full maturity on a
   transparent tile. Buds unfurl from the holdfast as the simulation ages. */
const ReefForms = (() => {
  "use strict";
  const tau = Math.PI*2;
  function tile(w,h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  function dot(g,x,y,r,colour,ry=r,rot=0) {
    g.fillStyle=colour;
    g.beginPath();g.ellipse(x,y,r,ry,rot,0,tau);g.fill();
  }
  function glow(g,x,y,r,rgb,strength=1) {
    const h=g.createRadialGradient(x,y,0,x,y,r);
    h.addColorStop(0,`rgba(${rgb},${strength})`);
    h.addColorStop(.42,`rgba(${rgb},${strength*.36})`);
    h.addColorStop(1,`rgba(${rgb},0)`);
    g.fillStyle=h;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function stroke(g,path,width,colour) {
    g.strokeStyle=colour;g.lineWidth=width;g.stroke(path);
  }
  function curve(...points) {
    const path = new Path2D();
    path.moveTo(points[0],points[1]);path.bezierCurveTo(...points.slice(2));
    return path;
  }
  function gradient(g,x,y,xx,yy,...colours) {
    const z=g.createLinearGradient(x,y,xx,yy);
    colours.forEach((c,i) => z.addColorStop(i/(colours.length-1),c));
    return z;
  }
  function branch(g,r,p,tips) {
    const stem = (x,y,a,len,w,i) => {
      const u=x+Math.sin(a)*len, v=y-Math.cos(a)*len;
      const z = curve(x,y,x+Math.sin(a)*len*.8,y-len*.23,u-Math.sin(a)*len*.34,v+len*.14,u,v);
      const tint=gradient(g,x,y,u,v,i>2?"#114c66":p.dark,i>3?p.dark:p.color);
      stroke(g,z,w+3,"#05515a");
      stroke(g,z,w,tint);
      g.save();g.translate(-w*.22,-w*.12);stroke(g,z,w*.23,i>3?"#5bead1ab":"#bdfff3cc");g.restore();
      const side = r()<.5?1:-1;
      for(let k=1;k<=5;k++){
        const f=k/7;
        dot(g,x+(u-x)*f+(r()-.5)*w*.7, y+(v-y)*f, .7+r()*1.6,p.light+"ac");
      }
      if(i>0) {
        stem(u,v,a*.78+(r()-.5)*.45,len*(.7+r()*.19),w*.64,i-1);
        stem(u,v,a*.54+side*(.45+r()*.55),len*(.53+r()*.32),w*.51,i-1);
        if(i>=3)stem(u,v,a*.6-side*(.38+r()*.48),len*(.48+r()*.24),w*.49,i-2);
      }else{
        dot(g,u,v,3+r()*2,p.light,6,a);
        tips.push([u,v]);
      }
    };
    for(let j=-2;j<=2;j++) stem(j*7,0,j*.6+(r()-.5)*.22,(j===0?90:68)+r()*13,20+r()*9,5);
  }
  function fan(g,r,p,tips) {
    // Lateral capillaries join neighbouring ribs into a lace-like fan.
    const ribs=[];
    const span=1.27+r()*.14;
    for(let k=0;k<25;k++){
      const a=(k/12-1)*span;
      const d=(285+Math.sin(k*1.46)*13+r()*20)*(1-.40*Math.abs(a/span)**1.45);
      const rib=[];
      for(let i=0;i<=21;i++){
        const f=i/21;
        const angle=a*(.53+.45*f)+Math.sin(i*.7+k*.3)*.034;
        const x=Math.sin(angle)*d*f+(r()-.5)*8;
        const y=-d*f*Math.cos(angle)-f*38*Math.abs(a)+(r()-.5)*8;
        rib.push([x,y]);
        if(i){
          const [px,py]=rib[i-1];
          const shaft = curve(px,py,px-4,py-8,x+1,y,x,y);
          const width=(1-f)*((k%5)?4:11)+1.6;
          stroke(g,shaft,width+2,p.dark);
          stroke(g,shaft,width,p.color);
          if(k && r()<.9) {
            const [a,b]=ribs[k-1][i-1];
            stroke(g,curve(a,b,a+3,b-9,x-7,y-3,x,y),1+r()*2,p.color);
          }
          if(i>10){
            const u=x+(r()-.5)*22,v=y-r()*18;
            stroke(g,curve(x,y,x+4,y,u,v+5,u,v),1.5,p.color);
            dot(g,u,v,r()*2.6+.6,p.light);
            if(i>16) tips.push([u,v]);
          }
        }
      }
      ribs.push(rib);
    }
  }
  function trumpets(g,r,p,tips) {
    for(let i=0;i<36;i++){
      const row=Math.floor(i/9),j=i%9-4;
      const h=(310-51*row)*(1-.026*j*j)*(.78+.27*r());
      const x=j*(34+2*row)+(r()-.5)*21,y=-h;
      const rad=13+r()*13;
      const stem=curve(x*.35,2,x*.55,-h*.36,x*.98,-h*.65,x,y);
      const color=gradient(g,0,0,0,-h,"#723248",p.dark,p.color);
      stroke(g,stem,rad*1.65,"#8f392d");stroke(g,stem,rad*1.4,color);
      g.save();g.translate(x,y);g.rotate(x/600);
      const bell = new Path2D();
      bell.moveTo(-rad,0);bell.quadraticCurveTo(-rad*.82,14,-rad*.71,25);
      bell.lineTo(rad*.69,25);bell.lineTo(rad,0);
      g.fillStyle=gradient(g,-rad,0,rad,0,p.dark,p.color,p.dark);g.fill(bell);
      dot(g,0,0,rad,p.light,rad*.49);
      dot(g,0,0,rad*.84,"#cd4414",rad*.38);
      dot(g,0,1,rad*.74,"#6c2537",rad*.28);
      dot(g,0,3,rad*.60,p.color,rad*.2);
      for(let b=0;b<9;b++) {
        const t=b/9*tau;
        dot(g,rad*Math.cos(t),rad*.45*Math.sin(t),1.9,p.light);
      }
      g.restore();
      tips.push([x,y]);
    }
  }
  function anemone(g,r,p,tips) {
    for(let n=0;n<72;n++){
      const a=(r()-.5)*2.4;
      const d=(293-135*n/72)*(.82+r()*.28);
      const x=Math.sin(a)*d*.72,y=-d*(.55+.45*Math.cos(a));
      const s=r()*130-65;
      const tip=4+r()*4;
      const path=curve(x*.18,0,x*.43+s,-69,x-s,y+49,x,y);
      stroke(g,path,tip*1.7,"#431978");
      stroke(g,path,tip*1.4,gradient(g,0,0,0,y,"#2b195e",p.dark,p.color));
      g.save();g.translate(-1,-2);stroke(g,path,tip*.35,"#f8c0ff8d");g.restore();
      dot(g,x,y,tip+2,p.color);dot(g,x-2,y-2,tip*.65,p.light);
      tips.push([x,y]);
    }
  }
  function coral(type,seed) {
    const surface=tile(512,400),g=surface.getContext("2d");
    g.translate(256,374);g.lineCap="round";g.lineJoin="round";
    const tips=[], p=Reef.species[type];
    const r=Reef.rand(seed);
    [branch,fan,trumpets,anemone][type](g,r,p,tips);
    const out=tile(512,400),m=out.getContext("2d");
    m.filter="blur(11px)";m.globalAlpha=.68;m.drawImage(surface,0,0);
    m.filter="none";m.globalAlpha=1;m.drawImage(surface,0,0);
    return {image:out,tips};
  }

  // Native illustrations stand in for each visitor in the offline demo.
  // In a mission the dive's actual transparent photographs take precedence.
  function animal(id,seed) {
    const c=tile(400,300),g=c.getContext("2d"),r=Reef.rand(seed);
    g.translate(200,150);g.lineCap="round";g.lineJoin="round";
    const plum=gradient(g,0,-110,0,116,"#f7bdff","#8b63c1","#352871");
    const pearl=gradient(g,0,-64,0,58,"#94f6ff","#3aa9ba","#134373","#84fff0");
    function shape(path,fill,outline="#baf9ff",w=2) {
      const p=new Path2D(path);g.fillStyle=fill;g.fill(p);stroke(g,p,w,outline);
    }
    function eye(x,y,size=10){
      dot(g,x,y,size*1.25,"#bfffea");dot(g,x,y,size,"#100f30");dot(g,x+1,y-3,size*.35,"#fff");
    }
    if(id===0) {
      glow(g,0,-59,139,"189,131,255",.38);
      for(let i=-9;i<=9;i++){
        const x=i*8;
        stroke(g,curve(x,-38,x-35,24,x+38,r()*90,x-32,53+r()*80),r()*4+1,i%2?"#b985ffa6":"#facaff");
      }
      shape("M-105 -35 A105 95 0 0 1 105 -35 Q84 1 53 -17 Q27 4 0 -17 Q-25 4 -53 -17 Q-84 1 -105 -35",plum,"#ffe6ff",5);
      for(let i=-4;i<=4;i++)stroke(g,curve(0,-128,i*15,-123,i*21,-83,i*21,-31),2.2,"#ffebfb99");
      for(let k=0;k<26;k++) dot(g,(r()-.5)*145,-40-r()*60,1+r()*3,"#f9dbffcd");
    } else if(id===1){
      shape("M-81 1 Q-135 -49 -171 -49 Q-136 -6 -171 54 Q-112 45 -81 1",plum);
      shape("M-77 -28 Q36 -128 36 -80 L12 -37 Z","#8b64bc");
      shape("M-108 1 Q0 -108 125 -18 L160 2 Q93 34 56 39 Q-39 69 -108 1",pearl);
      shape("M28 14 Q-61 115 -47 59 L-14 15",plum);
      for(let k=-4;k<5;k++){dot(g,k*16,26-k*k*.78,4,"#fff9b1");glow(g,k*16,26-k*k*.78,18,"255,235,150",.7);}
      eye(100,-7,16);
    } else if(id===2) {
      for(let i=-5;i<=5;i++) {
        const y=i*5;
        stroke(g,curve(-29,0,-87,y*3,-168,-y*4,-178,y*2),5+r()*3,"#77ffe5b3");
      }
      shape("M77 -7 Q-26 -147 18 -18 M70 7 Q-41 135 25 18",plum);
      shape("M-50 -2 Q-41 -94 167 -1 Q-14 81 -50 -2",pearl);
      eye(-13,-2,14);
      for(let n=0;n<6;n++) dot(g,33+n*15,-11,3,"#fff6b4");
    } else if(id===3){
      for(let k=-6;k<=6;k++)stroke(g,curve(44,17,106,-18,k*6+102,k*17,164,k*10+4),5,"#ffc777");
      dot(g,-17,-8,109,"#f5cc91",105);
      const p=new Path2D();
      for(let i=0;i<=360;i++){
        const a=i/360*tau*2.5, d=i/360*109;
        const x=Math.cos(a)*d-17,y=Math.sin(a)*d-8;
        p.lineTo(x,y);
        if(i%7===0)stroke(g,curve(x,y,x+4,y-1,x*.86+15,y*.89,x*.59-7,y*.59),9,"#b65625");
      }
      stroke(g,p,7,"#97482b");eye(67,42,12);
    } else if(id===4) {
      const p=new Path2D();
      for(let i=0;i<100;i++) {
        const x=i*3.1-164,y=-Math.sin(i*.085)*42;
        p.lineTo(x,y);if(i%5===0)dot(g,x,y-8,8,"#a6eda4",23+r()*21,-.7);
      }
      stroke(g,p,17,"#1b696f");stroke(g,p,7,"#b2ffb1");
      dot(g,132,-45,28,"#bcffcc",15);eye(146,-47,7);
    } else {
      shape("M-10 -22 Q-80 -86 -135 -126 Q5 -126 94 -49 L157 -42 L125 -15 Q119 24 158 38 L92 46 Q-25 125 -154 117 Q-52 59 -21 25 L-194 2 Z",pearl);
      for(let k=-8;k<=8;k++) {
        const y=k*11;
        dot(g,57-y*y*.012,y,4,"#84ffe7");
        dot(g,34-y*y*.012,y,3,"#e1ffff");
      }
      eye(96,23,7);eye(96,-23,7);
    }
    return c;
  }
  return {coral,animal,dot,glow,tile,curve,stroke,gradient};
})();
