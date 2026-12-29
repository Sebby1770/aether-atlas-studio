const SkyScene=(()=>{
  "use strict";
  const {PI,sin,cos,abs,min,max,sqrt}=Math,tau=PI*2;
  const {islands,random,clamp}=Ports;
  const skies=[
    ["#2176b7","#66bede","#bde6df","#f9deb1","#84b6cb","#fff7db","#ffeb9c"],
    ["#424a90","#ec8880","#ffc47c","#ffceb4","#b37485","#ffe6ad","#fff5be"],
    ["#0d173f","#243e74","#387393","#95c4d4","#293e6f","#8eafc8","#fffbd8"]
  ];
  function path(c,pts) {
    c.beginPath();c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  }
  function fill(c,color,pts) {
    path(c,pts);c.closePath();c.fillStyle=color;c.fill();
  }
  function stroke(c,color,width,pts) {
    path(c,pts);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function disc(c,x,y,r,color,h=r) {
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill();
  }
  function haze(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    disc(c,x,y,r,g);
  }
  function ramp(g,colors) {
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }

  // Nested puffs share the same light direction. Far cloud shelves pick up
  // sky colour through the mist, and the nearest ones frame the table.
  function clouds(c,W,H,w,h,mode,rng) {
    const [,,,mist,shade,snow]=skies[mode];
    function cloud(x,y,r,opacity) {
      c.save();
      c.translate(x,y);c.scale(r,r);c.globalAlpha=opacity;
      const puffs=[];
      for(let k=0;k<23;k++){
        const u=rng()*2-1,v=-rng()*.27*(1-abs(u));
        const a=(.05+.28*rng())*(1-.5*abs(u));
        puffs.push([u,v,a]);
      }
      puffs.sort((a,b)=>b[1]-a[1]);
      const low=mode===2?"#3c5488":"#e3e4d7";
      for(const [u,v,a] of puffs)disc(c,u,v,a,shade+"22",a*.81);
      for(const [u,v,a] of puffs) {
        const g=ramp(c.createLinearGradient(u-a*.48,v-a,u+a*.13,v+a*.77),[snow+"f0",low+"88",shade+"08"]);
        disc(c,u-.02,v-a*.06,a*.95,g,a*.77);
        for(let i=0;i<3;i++) {
          const s=rng()*.23+.17;
          disc(c,u-a*(.12+i*.24),v-a*(.49+rng()*.2),a*s,g,a*s*.9);
        }
      }
      c.restore();
    }
    for(let i=0;i<31;i++)
      cloud(rng()*W,H*(.34+rng()*.52),w*(.08+rng()*.21),.06+rng()*.14);
    for(let i=0;i<=12;i++) {
      const f=i/12;
      cloud(f*W,H*(.97-sin(f*PI)*.05-rng()*.12),w*(.095+rng()*.23),.75);
    }
    for(const f of [0,1])for(let i=0;i<3;i++)
      cloud(f*W,h*(.35+i*.27)+rng()*35,w*(.19+rng()*.15),.56);
    const g=ramp(c.createLinearGradient(0,H*.53,0,H),[mist+"00",mist+"90"]);
    c.fillStyle=g;c.fillRect(0,H*.53,W,H*.47);
  }

  function backdrop(c,W,H,area,mode,seed) {
    const colors=skies[mode],rng=random(seed*4873+1);
    c.fillStyle=ramp(c.createLinearGradient(0,0,0,H),colors.slice(0,4));c.fillRect(0,0,W,H);
    const w=area.width,h=area.height,x=area.left+w*.17,y=area.top+h*.14,r=min(w,h)*.045;
    if(mode===2) {
      for(let i=0;i<410;i++) {
        c.globalAlpha=.1+.84*rng();
        disc(c,rng()*W,rng()*H,rng()*1.6+.25,"#fffcdf");
      }
      c.globalAlpha=1;
    } else {
      for(let i=0;i<13;i++){
        const a=rng()*PI;
        fill(c,"#fffade0b",[[x,y],[x+cos(a)*W*2,y+sin(a)*W*2],[x+cos(a+.04)*W*2,y+sin(a+.04)*W*2]]);
      }
    }
    const light=colors[6];
    haze(c,x,y,r*10,light+"88");haze(c,x,y,r*3,light+"aa");
    disc(c,x,y,r,"#fffde1");
    if(mode===2)for(let i=0;i<12;i++)disc(c,x+(rng()-.5)*r*1.4,y+(rng()-.5)*r*1.4,r*(.05+.16*rng()),"#a9c6bf4d");
    // High wisps and the outlines of other towns on the horizon.
    c.globalAlpha=.36;c.lineCap="round";
    for(let i=0;i<48;i++){
      const sx=rng()*W,sy=rng()*H*.65,length=rng()*w*.24;
      stroke(c,colors[5]+"99",rng()*2.7,[[sx,sy],[sx+length,sy-5]]);
    }
    c.globalAlpha=.23;
    const deep=mode===2?"#1d2555":"#275b80";
    for(let i=0;i<21;i++){
      const u=rng()*W,v=H*(.32+rng()*.52),d=w*(.007+.034*rng());
      fill(c,deep,[[u-d,v],[u-d*.42,v+d*.63],[u-d*.18,v+d*.69],[u,v+d*1.2],[u+d*.19,v+d*.8],[u+d,v],[u+.46*d,v-.17*d],[u,v-d*.47],[u-.35*d,v-d*.28]]);
      for(let k=0;k<6;k++) {
        const tx=u+(rng()-.5)*d*1.43;
        fill(c,deep,[[tx-d*.12,v],[tx,v-d*(.32+rng()*.59)],[tx+d*.1,v]]);
      }
    }
    c.globalAlpha=1;
    clouds(c,W,H,w,h,mode,rng);
  }

  function tint([r,g,b],mode) {
    return mode===0?'rgb('+r+','+g+','+b+')':
      mode===1?'rgb('+(r*1.04+9)+','+(g*.77+7)+','+(b*.76+12)+')':
      'rgb('+(r*.26+9)+','+(g*.45+8)+','+(b*.65+39)+')';
  }
  function project(area,view) {
    const {yaw,tilt,zoom,focus}=view;
    const {width,height}=area;
    const a=cos(yaw),b=sin(yaw),s=tilt,h=sqrt(1-s*s);
    const scale=min(width/990,height/(730*s+295*h+125))*zoom;
    const d=focus<0?{x:0,y:0,z:0}:islands[focus];
    const cx=area.left+width/2+(20*a-d.x*a+d.y*b)*scale;
    const cy=area.top+height*.515+scale*(h*(d.z+(focus<0?18:-21))-s*(b*d.x+a*d.y));
    // A portrait map opens more sky between the towns while preserving the
    // geometry of each miniature. Keep their props attached to local space.
    const stretch=focus>=0?1:clamp((height/scale-320)/(730*s),1,2.12);
    const point=(x,y,z,dx=0,dy=0)=>[
      cx+scale*((x+dx)*a-(y+dy)*b),
      cy+scale*(((x*b+y*a)*stretch+dx*b+dy*a)*s-z*h)
    ];
    const depth=o=>o.x*b+o.y*a;
    return {a,b,s,h,point,depth,scale};
  }
  function drawIsland(c,site,p,mode) {
    const {scale,depth,a,b,s,h}=p;
    const [x,y]=p.point(site.x,site.y,site.z);
    c.save();c.translate(x,y);c.scale(scale,scale);
    // A thin matching stroke covers antialias seams on the stone facets.
    c.lineJoin="round";c.lineWidth=.7/scale;
    site.groups.sort((u,v)=>u.layer-v.layer || depth(u)-depth(v));
    const rank=o=>depth(o)*h+o.z*s+o.top;
    for(const {faces} of site.groups) {
      faces.sort((u,v)=>u.level-v.level || rank(u)-rank(v));
      for(const f of faces) {
        const pts=f.points;
        c.beginPath();
        for(let j=0;j<pts.length;j++) {
          const [u,v,w]=pts[j];
          const dx=u*a-v*b,dy=(u*b+v*a)*s-w*h;
          if(j)c.lineTo(dx,dy);else c.moveTo(dx,dy);
        }
        c.closePath();
        const windowLit=mode===2 && f.top===1 && f.rgb[0]===53;
        c.fillStyle=c.strokeStyle=windowLit?"#ffc96b":tint(f.rgb,mode);
        c.fill();c.stroke();
      }
    }
    c.restore();
    const mist=mode===0?"#9addf235":mode===1?"#ffb39233":"#617daa21";
    haze(c,x,y+scale*118*h,scale*134,mist);
  }
  function prop(c,site,p,mode,t,{kind,p:[x,y,z],a},wind) {
    const [u,v]=p.point(site.x,site.y,site.z+z,x,y);
    c.save();c.translate(u,v);c.scale(p.scale,p.scale);
    switch(kind) {
      case "smoke":
        for(let i=0;i<12;i++) {
          const f=(i/12+t*.17)%1;
          c.globalAlpha=(1-f)*.48;
          disc(c,28*f*wind+6*sin(i+f*3),-84*f,7+f*19,mode===2?"#756985":"#f6e5cb");
        }
        haze(c,0,0,29,"#fc4811a3");
        break;
      case "flag":
        c.scale(wind>=0?1:-1,1);
        fill(c,"#e34425",[[0,0],[13,-2+sin(t*4)],[24,sin(t*4+1)*4],[17,5],[25,10+sin(t*4+1)*4],[8,9],[0,10]]);
        break;
      case "light":
        haze(c,0,0,mode===2?55:18,"#ffee95f5");
        if(mode===2){
          c.rotate(sin(t)*.3);
          c.scale(cos(t),1);
          fill(c,ramp(c.createLinearGradient(0,0,200,0),["#ffd25d91","#ffe19400"]),[[0,0],[204,-34],[204,34]]);
        }
        break;
      case "clock": {
        const side=sin(a)*p.a+cos(a)*p.b;
        if(side<0)break;
        c.transform(side,-(p.a*cos(a)-p.b*sin(a))*p.s,0,p.h,0,0);
        disc(c,0,0,11,"#4e4536");
        disc(c,0,0,9,"#fff1b6");
        stroke(c,"#594337",2,[[0,-7],[0,0],[5,3]]);
        break;
      }
      case "mill":
        if(p.a<0)break;
        c.transform(p.a,p.s*p.b,0,p.h,0,0);
        c.rotate(t*.6);
        for(let j=0;j<4;j++) {
          stroke(c,"#633f2f",2.6,[[0,0],[0,-53]]);
          fill(c,"#ffefbb",[[1,-17],[1,-52],[11,-52],[9,-17]]);
          fill(c,"#ef6036",[[1,-44],[1,-50],[11,-50],[11,-44]]);
          c.rotate(PI*.5);
        }
        disc(c,0,0,6,"#86512d");disc(c,0,0,3,"#ffb138");
        break;
      case "fall": {
        if(p.a<0)break;
        const length=z>10?44:177;
        c.transform(p.a,p.s*p.b,0,p.h,0,0);
        const g=ramp(c.createLinearGradient(0,0,0,length),mode===2?
          ["#36c7d3","#0b98c5","#41cee300"]:["#96e9e8","#6acddd","#e2faff00"]);
        fill(c,g,[[-18,0],[17,0],[21,length],[-27,length]]);
        for(let i=0;i<20;i++) {
          const x=sin(i*7)*16,f=(t*(130+i)/length+i*.137)%1;
          c.globalAlpha=(1-f)*.85;
          stroke(c,"#edffff",1+i%3,[[x,f*length],[x*1.25,(f+.14)*length]]);
        }
        break;
      }
    }
    c.restore();
  }

  function airship(c,x,y,d,heading,color,t,loaded) {
    c.save();c.translate(x,y);c.rotate(heading);
    c.scale(d,cos(heading)<0?-d:d);
    // Gondola, suspension, stacked parcels and striped rudder.
    stroke(c,"#49362c",1.2,[[-12,8],[-8,19],[8,19],[12,8]]);
    fill(c,"#71422e",[[-13,16],[11,16],[8,21],[-9,21]]);
    for(let i=-7;i<=7;i+=5)disc(c,i,18,1.3,"#fff1b8");
    if(loaded) {
      fill(c,"#f19b29",[[-6,21],[6,21],[6,30],[-6,30]]);
      stroke(c,"#804322",1,[[-6,21],[6,30],[-6,30],[6,21],[-6,21],[-6,30]]);
    }
    for(const k of [1,-1]){
      fill(c,color,[[-19,0],[-33,k*16],[-23,k*15],[-12,k*6]]);
      stroke(c,"#fff3d0",2,[[-29,k*11],[-19,k*10]]);
    }
    disc(c,0,0,29,ramp(c.createLinearGradient(0,-12,0,13),["#fffde3","#ffe7a9","#976856"]),12);
    c.save();c.clip();
    for(const shift of [-16,10]){
      c.fillStyle=color;
      c.beginPath();c.moveTo(shift,-13);c.quadraticCurveTo(shift*1.6,0,shift,13);
      c.lineTo(shift+6,13);c.quadraticCurveTo(shift*1.6+6,0,shift+6,-13);c.fill();
    }
    c.fillStyle="#59392925";c.fillRect(-35,4,70,12);
    c.restore();
    disc(c,0,-5,18,"#ffffff5a",2.4);
    disc(c,0,.4,3,color);
    disc(c,-31,0,1.3,"#fff9d9",abs(sin(t*14))*9+1);
    c.restore();
  }
  function glider(c,x,y,r,theta,color) {
    c.save();c.translate(x,y);c.rotate(theta);c.scale(r,r);
    for(const side of [1,-1]){
      c.save();c.scale(1,side);
      fill(c,"#fffae3",[[12,0],[0,36],[-6,39],[-7,35],[-3,0]]);
      fill(c,color,[[4,24],[0,36],[-6,39],[-7,35],[-6,25]]);
      fill(c,color,[[-13,2],[-22,13],[-26,13],[-23,0]]);
      c.restore();
    }
    fill(c,"#ccaa78",[[16,-2],[19,1],[13,5],[-26,1],[-26,-1]]);
    disc(c,3,0,17,"#fff5cf",4.7);disc(c,9,0,6,"#25455c",3.7);
    disc(c,10,-1,3,"#89cfea",1);
    stroke(c,color,2,[[-23,0],[-8,0]]);
    c.restore();
  }
  function birds(c,area,mode,t) {
    for(let i=0;i<3;i++) {
      const q=(t*(i+1)*.011+i*.57)%1;
      const size=clamp(area.width/900,.5,1.3);
      const x=area.left+area.width*(q*1.35-.17),y=area.top+area.height*(.17+i*.27+sin(q*tau)*.08);
      for(let j=0;j<4;j++){
        c.save();c.translate(x-size*j*18,y+cos(j)*17);c.scale(size,size);
        const wing=sin(t*6+j*.84)*5;
        stroke(c,mode===2?"#a7ccca":"#205673",1.8,[[-8,wing],[-3,-2],[0,1],[4,-2],[9,wing]]);
        c.restore();
      }
    }
  }
  function route(a,b,p,f) {
    const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
    const z=a.z+(b.z-a.z)*f+55+sin(f*PI)*Math.hypot(a.x-b.x,a.y-b.y)*.21;
    return p.point(x,y,z);
  }
  function parcels(c,p,info,seconds) {
    const size=clamp(p.scale,.68,1.9);
    for(const piece of Ports.timeline(info,seconds)) {
      const {index,a,b,fraction:f,arrival,arrived}=piece;
      const [x,y]=route(islands[a],islands[b],p,f);
      c.save();c.translate(x,y);c.scale(size,size);
      if(!arrived) {
        for(let i=1;i<=6;i++) {
          const u=f-i*.024;
          if(u<=0)break;
          const [dx,dy]=route(islands[a],islands[b],p,u);
          disc(c,(dx-x)/size,(dy-y)/size,5-i*.63,"#fff09a");
        }
        c.rotate(-.17);
        haze(c,0,0,34,"#ffdd63de");
        const box=[[-11,-10],[11,-10],[11,10],[-11,10],[-11,-10]];
        fill(c,"#ffc15b",box);stroke(c,"#7c451c",2,box);
        stroke(c,"#fff2c4",4,[[0,-9],[0,9]]);
        disc(c,0,0,7,"#9d341e");
        c.fillStyle="#fffbe4";c.textAlign="center";c.font="bold 11px sans-serif";
        c.fillText(info.crates[index].a+1,0,4);
      } else {
        const radius=12+2*(seconds-arrival);
        if(radius<48) {
          c.globalAlpha=(48-radius)/36;
          disc(c,0,0,radius,"#ffdc5977");
          c.lineWidth=2;c.strokeStyle="#ffef99";c.stroke();
        }
        c.globalAlpha=1;
        disc(c,0,0,11,"#087367");
        stroke(c,"#fffde4",2.7,[[-5,0],[-1,4],[6,-4]]);
      }
      c.restore();
    }
  }
  function traffic(c,p,view,w,state,info,t,hover) {
    const {scale}=p,mode=view.mode;
    c.lineCap="round";
    const draft=hover?.to!==undefined && hover.to!==hover.from && hover.from>=0;
    const lines=state.routes.slice();
    if(draft && !Ports.has(lines,hover.from,hover.to))lines.push([hover.from,hover.to]);
    const path=info.crates[hover?.cargo]?.path;
    const markers=[];
    lines.forEach(([i,j],k)=>{
      const a=islands[i],b=islands[j],pts=[];
      for(let f=0;f<=36;f++)pts.push(route(a,b,p,f/36));
      const draw=k===state.routes.length;
      const cut=draft && [i,j].includes(hover.from) && [i,j].includes(hover.to) && !draw;
      const active=path?.legs.includes(k);
      const waiting=draw || info.load[k]===0;
      const line=active?"#ffba37":cut?"#d03429":draw?"#ffffff":mode===2?"#f5c463":"#185874";
      const width=active?4:waiting?2:3;
      stroke(c,"#fffdf2b5",width+3,pts);
      if(waiting)c.setLineDash([5,6]);
      stroke(c,line,width,pts);
      c.setLineDash([]);
      for(const i of [0,36]) {
        disc(c,...pts[i],5,line);disc(c,...pts[i],2.7,"#fff7de");
      }
      if(draw)return;
      const q=((t-1)/(10+Math.hypot(b.x-a.x,b.y-a.y)*.014)+.53*k+.20)%1;
      const f=q<.5?q*2:2-q*2;
      const [x,y]=route(a,b,p,f),[u,v]=route(a,b,p,f+(q<.5?.025:-.025));
      const angle=Math.atan2(v-y,u-x);
      const loaded=info.crates.some(crate=>{
        if(crate.status!=="On time" || !crate.path.legs.includes(k))return false;
        return crate.path.stops[crate.path.legs.indexOf(k)]===(q<.5?i:j);
      });
      markers.push({x,y,angle,loaded,active});
    });
    const size=clamp(scale,.6,1.45);
    if(hover?.seconds!=null)parcels(c,p,info,hover.seconds);
    else for(const {x,y,angle,loaded,active} of markers) {
      if(active)haze(c,x,y,60,"#fff099e0");
      airship(c,x,y+sin(t*3+x*.03)*1.1,size,angle,w.design.color,t,loaded);
    }
    if(view.survey && w.track.length>=2) {
      const points=w.track.map(([x,y,z])=>p.point(1000*(x-.5),1000*(y-.5),44+z*120));
      const q=(t/18)%1*(points.length-1),i=Math.floor(q);
      const [u,v]=points[i],[dx,dy]=points[i+1];
      const x=u+(dx-u)*(q-i),y=v+(dy-v)*(q-i);
      stroke(c,"#713c38bd",4.5,points);
      stroke(c,"#ffbf43",2.5,points);
      stroke(c,"#fff9de",2.6,[...points.slice(0,i+1),[x,y]]);
      for(const point of [points[0],points[points.length-1]]) {
        disc(c,...point,5,"#bc4321");disc(c,...point,2,"#fff4bd");
      }
      for(const id of w.visited) {
        const site=islands[id];
        const [a,b]=p.point(site.x,site.y,site.z+10);
        c.beginPath();c.ellipse(a,b,site.r*p.scale,site.r*p.scale*p.s,0,0,tau);
        c.strokeStyle="#ffdf85";c.lineWidth=2;c.stroke();
      }
      glider(c,x,y,size,Math.atan2(dy-v,dx-u),w.design.color);
      return;
    }
    const orbit=f=>p.point(188*cos(f),148*sin(f),130+sin(f*2)*15);
    const f=t*.26+1.05,[x,y]=orbit(f),[u,v]=orbit(f+.05);
    for(let i=1;i<16;i++)stroke(c,"#fffcf9"+(170-i*10).toString(16).padStart(2,"0"),size*2,[orbit(f-i*.017),orbit(f-(i+1)*.017)]);
    glider(c,x,y,size,Math.atan2(v-y,u-x),w.design.color);
  }
  function make(canvas,w) {
    const c=canvas.getContext("2d",{alpha:false});
    const base=document.createElement("canvas"),back=base.getContext("2d",{alpha:false});
    const terrain=document.createElement("canvas"),land=terrain.getContext("2d",{alpha:false});
    const towns=islands.map(site=>SkyIslands.build(site,w.seed));
    let W,H,dpr,area,backKey="",landKey="";
    function resize(width,height,bounds,density) {
      W=width;H=height;area=bounds;dpr=density;
      for(const layer of [canvas,base,terrain]) {
        layer.width=Math.round(W*dpr);layer.height=Math.round(H*dpr);
        layer.getContext("2d").setTransform(dpr,0,0,dpr,0,0);
      }
      backKey=landKey="";
    }
    function draw(view,state,info,t,hover) {
      const {mode}=view;
      const p=project(area,view);
      if(backKey!==mode) {
        backdrop(back,W,H,area,mode,w.seed);
        backKey=mode;
      }
      const key=[mode,view.yaw,view.tilt,view.focus,view.zoom].join("|");
      if(key!==landKey) {
        land.drawImage(base,0,0,W,H);
        towns.sort((a,b)=>p.depth(a)-p.depth(b));
        for(const town of towns)if(view.focus<0 || town.id===view.focus)drawIsland(land,town,p,mode);
        landKey=key;
      }
      c.drawImage(terrain,0,0,W,H);
      const wind=cos(info.wind*PI*.25)*p.a-sin(info.wind*PI*.25)*p.b;
      for(const town of towns)if(view.focus<0 || town.id===view.focus)
        for(const motion of town.motions)prop(c,town,p,mode,t,motion,wind);
      birds(c,area,mode,t);
      if(view.focus<0)traffic(c,p,view,w,state,info,t,hover);
      if(!state.routes.length && view.focus<0) {
        const [x,y]=p.point(28*cos(t*.28+.8),28*sin(t*.28+.8),22);
        airship(c,x,y+sin(t*.78)*8,p.scale*1.42,.06,w.design.color,t,true);
      }
      return islands.map(({x,y,z,r})=>{
        const [u,v]=p.point(x,y,z);
        return {x:u,y:v,r:r*p.scale,label:v+p.scale*(r*p.s*.77+28)};
      });
    }
    return {draw,resize};
  }
  const camera=()=>({yaw:0,tilt:.662,mode:0,zoom:1,focus:-1});
  return {make,camera};
})();
