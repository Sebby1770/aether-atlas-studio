// The lunar camera combines a seeded height field at the horizon with an
// orthographic local building grid. Keep the static plate and moving lights
// separate so an idle outpost need only draw a few moving pixels.
const MoonArt = (() => {
  const {clamp,mix,random} = Terrain;
  const tau=Math.PI*2;
  const accent={ridge:"#ffdb7d",ice:"#8ef6ff",ore:"#ff9d68"};
  const palettes=[
    ["#070e2b","#434473","#ec8279","#ffde96",[147,116,116],[210,166,140]],
    ["#080d2a","#1d4075","#8cc7dd","#fce7bd",[116,120,149],[189,190,203]],
    ["#100e29","#63285a","#dd5470","#ffb158",[115,73,101],[175,97,106]],
    ["#05081d","#0c1a46","#254578","#6e9dad",[41,53,93],[61,73,112]],
  ];
  function layer(w,h) {
    const canvas=document.createElement("canvas");
    canvas.width=w;canvas.height=h;
    return canvas;
  }
  function circle(c,x,y,r,color) {
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function halo(c,x,y,r,color,alpha=1) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(.22,color+"80"); g.addColorStop(1,color+"00");
    c.save(); c.globalAlpha*=alpha; c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); c.restore();
  }
  function line(c,a,b,color,width) {
    c.beginPath(); c.moveTo(...a); c.lineTo(...b);
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function path(c,points,fill,stroke,width=1) {
    c.beginPath(); for (const p of points) c.lineTo(...p);
    c.closePath();
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function sky(c,w,h,moon,world,state,phase,dark,yaw) {
    const p=palettes[phase], rand=random(world.seed);
    const g=c.createLinearGradient(0,0,0,.31*h);
    for(let i=0;i<4;i++) g.addColorStop([0,.43,.78,1][i],p[i]);
    c.fillStyle=g; c.fillRect(0,0,w,h);
    for(let i=0;i<w*.65;i++) {
      const x=rand()*w,y=rand()*.29*h,r=.38+rand()**4*w*.0011;
      c.globalAlpha=rand()*(1-y/(.3*h));
      circle(c,x,y,r,"#fff8ea");
      if(r>1.1)halo(c,x,y,r*5,"#f3edff",.42);
    }
    c.globalAlpha=1;
    const disk=Math.min(h*.18,w*.187)*(1+.12*world.radius);
    const dx=w*(.735+.039*Math.sin(yaw+world.phase*tau)),dy=h*.208;
    c.save();
    c.globalCompositeOperation="screen";
    c.drawImage(moon,dx-disk*2.5,dy-disk*2,disk*5,disk*4);
    if(!dark) {
      const x=w*[.287,.465,.82][phase], y=h*[.242,.124,.257][phase];
      const r=Math.min(w,h)*.029;
      halo(c,x,y,r*10,"#ff8344",.96);
      halo(c,x,y,r*4,"#ffb954",.88);
      circle(c,x,y,r,"#fffadc");
      c.fillStyle="#ffce995c"; c.fillRect(x-r*3,y,w*.43,.9);
    }
    if(dark||state.stable){
      for(let i=0;i<64;i++){
        c.beginPath();
        for (let j=0;j<64;j++) {
          const x=j/63,y=.14+.038*Math.sin(x*10+world.phase+i/68)+.03*Math.sin(7*x)+i/1100;
          c.lineTo(w*x,h*y);
        }
        c.lineWidth=h*.006;
        c.strokeStyle= i<32?"#31bbff":"#6cfcc3";
        c.globalAlpha=Math.sin(i*Math.PI/64)*(state.stable?.065:.027);
        c.stroke();
      }
    }
    c.restore();
  }

  function noiseField(seed) {
    const rand=random(seed), lattice=Float32Array.from({length:256*256},rand);
    return (x,y)=>{
      const a=Math.floor(x), b=Math.floor(y);
      const u=x-a,v=y-b;
      const i=a&255,j=(a+1)&255,l=(b&255)*256,k=((b+1)&255)*256;
      return mix(mix(lattice[l+i],lattice[l+j],u),mix(lattice[k+i],lattice[k+j],u),v);
    };
  }

  // Sweep rock strata from the horizon to the foreground. A finite difference
  // in both ground directions gives ridges changing highlights at each shift.
  function relief(c,w,h,world,phase,angle) {
    const rand=random(world.seed+13), noise=noiseField(world.seed);
    const palette=palettes[phase], rim=palette[4], dust=palette[5];
    const sign=phase===2?-1:1;
    const image=c.getImageData(0,0,w,h), pixels=image.data;
    const heights=new Float32Array(w), previous=new Int32Array(w);
    const rows=Math.min(650,Math.round(h*.82));
    const ratio=w/h;
    for (let i=0;i<=rows;i++) {
      const d=i/rows;
      const depth=.217+d*.827;
      const rough=clamp(1-5.6*d);
      const height=rough*.185+.003;
      const fog=clamp((.22-d)*3.8);
      const scale=ratio*7.5/(.66+d*3.4);
      const zz=d*23/(.55+d);
      let last=0;
      for(let x=0;x<w;x++){
        const xx=angle*3.08+((x+.5)/w-.5)*scale;
        const n=noise(xx,zz);
        const t=noise(xx*3.2+n,zz*3.2);
        const v=noise(xx*9.3+t,zz*9.3);
        const f=noise(xx*26.1,zz*26.1);
        const strata=.61*n+.25*t+.095*v+.045*f;
        const value=(strata-.45)*height;
        const y=Math.floor(h*(depth-value));
        const slopeX=(value-last)*w/scale, slopeZ=(value-heights[x])*rows/28;
        const light=clamp(.55+(sign*slopeX*.96+slopeZ*.28)*3.4,.08,1.07);
        last=heights[x]=value;
        const top=previous[x], bottom=i===rows?h:Math.min(h,y+1);
        previous[x]=y;
        const clarity=1-fog, ridge=clamp(rough*2.7);
        const brightness=mix(.5+strata*.46,.34+light*.7,ridge);
        const transition=mix(.065,1,clamp(d/.13));
        const r=mix(rim[0],dust[0],transition)*brightness+fog*(phase===3?10:100);
        const g=mix(rim[1],dust[1],transition)*brightness+fog*(phase===3?25:49);
        const b=mix(rim[2],dust[2],transition)*brightness+fog*52+(1-light)*19;
        for(let j=top;i && j<bottom;j++){
          const at=(j*w+x)*4, grain=(rand()-.5)*(10+25*clarity);
          pixels[at]=r+grain; pixels[at+1]=g+grain; pixels[at+2]=b+grain;
        }
      }
    }
    c.putImageData(image,0,0);
    const haze=c.createLinearGradient(0,.181*h,0,.43*h);
    haze.addColorStop(0,"#ffffff00");
    haze.addColorStop(.41,phase===3?"#546ba855":phase===1?"#ffd9bd8a":"#ffb07973");
    haze.addColorStop(1,"#ffffff00");
    c.fillStyle=haze;c.fillRect(0,0,w,h);
  }

  function craters(c,w,h,world,phase,angle) {
    const rand=random(world.seed+9);
    for(let i=0;i<134;i++){
      const x=((rand()+angle*2/tau+10)%1)*w,y=h*(.332+.71*rand());
      const r=(.004+.085*rand()**5)*(y-.28*h);
      if(r>.023*w && x>w*.2 && x<w*.8 && y<h*.9)continue;
      c.save();
      c.translate(x,y); c.scale(1,.23+(y/h-.32)*.43);
      const g=c.createLinearGradient(-r,-r,r,r);
      g.addColorStop(0,"#161126b0");g.addColorStop(.63,"#180e201d");
      g.addColorStop(.93,"#ffddba56");g.addColorStop(1,"#3d1f3328");
      circle(c,0,0,r,g);
      c.lineWidth=Math.max(1,r*.115);
      c.beginPath(); c.arc(0,0,r,3.55,5.42); c.strokeStyle="#ffe8c637";c.stroke();
      c.restore();
    }
    for(let i=0;i<3100;i++) {
      const x=((rand()+angle/tau+10)%1)*w,y=(.333+rand()*.7)*h;
      const r=(.17+rand()**6*10)*(y/h-.305);
      if(r>2.6&&Math.abs(x/w-.5)<.23)continue;
      const d=phase===2?-1:1, a=rand()*.35+.7;
      c.save();c.translate(x,y);c.scale(d*a,1);
      c.fillStyle="#1b122a77";
      c.beginPath(); c.ellipse(r*.79,0,r*1.9,r*.38,0,0,tau); c.fill();
      path(c,[[-r,0],[-r*.5,-r*.82],[r*.4,-r*.77],[r,0],[0,r*.24]],phase===3?"#24243f":"#574558");
      path(c,[[-r,0],[-r*.5,-r*.82],[r*.4,-r*.77],[r*.09,-r*.36],[0,r*.24]],phase===3?"#77839a":"#ffd2aa97");
      c.restore();
    }
  }

  function create(world,mission,canvas) {
    const c=canvas.getContext("2d",{alpha:false});
    const moon=Planet.moon({id:mission.id,seed:world.seed,color:["#70caff","#edb593","#d882fe","#78edda","#ff9e8c"][mission.id]});
    const cache=new Map();
    let key, scenery, base, u, width, height, angle, tilt, phase;
    let dots=[], links=[], beacons=[], points=[], transmitter, success, black, chosen;
    function sprite(type) {
      if(!cache.has(type))cache.set(type,MoonMesh.render(type,angle,tilt,phase));
      return cache.get(type);
    }

    function layout(state,cam,blank) {
      width=canvas.width; height=canvas.height;
      angle=cam.yaw; tilt=cam.map?1.16:.589;
      phase=state.turn%4;
      const metrics=Moonfall.metrics(world,state);
      if(metrics.eclipse)phase=3;
      const target=cam.zoom && !blank ? world.sites[cam.id] : world.sites[0];
      u=Math.min(width/(cam.zoom&&!blank ? 3.15:7.13),
        height*(cam.zoom&&!blank ? .27:.618)/(cam.zoom&&!blank ? 1 : 6*Math.sin(tilt)));
      const center=cam.map?.591:.608;
      const co=Math.cos(angle),si=Math.sin(angle),k=Math.sin(tilt);
      points=world.sites.map(p=>{
        const x=p.x-target.x,z=p.z-target.z;
        return [width*.5+(x*co-z*si)*u,height*center+(x*si+z*co)*u*k];
      });
      const q=[width,height,angle,tilt,phase,state.stable].join(",");
      if(key!==q){
        key=q;
        cache.clear();
        const ratio=Math.min(1,1300/width,1040/height);
        scenery=layer(Math.round(ratio*width),Math.round(ratio*height));
        const skyCtx=scenery.getContext("2d",{willReadFrequently:true});
        sky(skyCtx,scenery.width,scenery.height,moon,world,state,phase,phase===3,angle);
        relief(skyCtx,scenery.width,scenery.height,world,phase,angle);
        craters(skyCtx,scenery.width,scenery.height,world,phase,angle);
      }
      return metrics;
    }

    function scene(state,cam,blank=false) {
      const metrics=layout(state,cam,blank);
      base=layer(width,height);
      const g=base.getContext("2d");
      g.imageSmoothingQuality="high";
      g.drawImage(scenery,0,0,width,height);
      dots=[];beacons=[];links=[];transmitter=null;
      chosen=blank?null:points[cam.id];
      success=state.stable;
      black=!metrics.powered;
      const slope=Math.sin(tilt), night=phase===3;
      const edge=(x,y,r)=>Array.from({length:6},(_,i)=>{
        const a=tau*(i+.5)/6+angle;
        return [x+Math.cos(a)*r,y+Math.sin(a)*r*slope];
      });
      if(!blank)for(const site of world.sites) {
        const [x,y]=points[site.id];
        if(Moonfall.occupant(state,site.id))continue;
        const selected=cam.id===site.id;
        const available=Moonfall.adjacent(world,state,site.id);
        const contour=edge(x,y,u*.54);
        const tone=selected?"#9cfff4":available?"#f8eed686":"#f8eed639";
        const good=cam.type===Moonfall.richness[site.bonus];
        path(g,contour,selected?"#135d70a8":available?"#1d223c30":"#19132617",tone,
          Math.max(1,u*(selected?.022:.008)));
        if(selected)path(g,edge(x,y,u*.48),"","#b8fdf4a1",Math.max(.8,u*.007));
        if(selected || good || site.bonus) {
          const tint=selected?"#bcfff4":accent[site.bonus];
          const r=u*(selected?.135:.084);
          const cy=y-(selected?u*.035:0);
          circle(g,x,cy,r*1.19,"#101629a3");
          if(selected||good) {
            line(g,[x-r*.6,cy],[x+r*.6,cy],tint,r*.25);
            line(g,[x,cy-r*.6],[x,cy+r*.6],tint,r*.25);
          } else path(g,[[x-r*.59,cy],[x,cy-r*.69],[x+r*.59,cy],[x,cy+r*.69]],tint);
        } else if(available)circle(g,x,y,u*.026,"#fff8d8c2");
      }

      // Contact shadows and low-angle cast shadows use the same light vector
      // as the module shaders. Service conduits run beneath each building.
      for(const m of state.modules) {
        const [x,y]=points[m.id];
        g.save();
        g.globalAlpha=night?.22:.44;
        g.drawImage(sprite(m.type).shade,x-2*u,y-2*u,4*u,4*u);
        g.restore();
        g.save();
        g.translate(x,y);g.scale(1,slope);
        halo(g,0,0,u*.86,"#11091e",.96);
        g.restore();
        for(const n of world.sites[m.id].neighbors){
          if(n>=m.id||!Moonfall.occupant(state,n))continue;
          const a=points[m.id],b=points[n];
          line(g,a,b,"#14162a9f",u*.19);
          line(g,a,b,"#596579",u*.145);
          line(g,a,b,night?"#7895b4":"#eee0c2",u*.095);
          line(g,a,b,"#272f43",u*.042);
          line(g,a,b,black?"#ff7857":"#76e3fc",u*.017);
          links.push([a,b]);
        }
        if(night && !black)halo(g,x,y,u*.82,"#58cbff",.4);
      }

      const sorted=[...state.modules].sort((a,b)=>points[a.id][1]-points[b.id][1]);
      for(const m of sorted) {
        const [x,y]=points[m.id], asset=sprite(m.type);
        const a=x-u*.7, b=y-u*1.25;
        const w=asset.canvas.width*u/asset.unit,h=asset.canvas.height*u/asset.unit;
        g.drawImage(asset.canvas,a,b,w,h);
        if(m.type==="relay")transmitter=[x,y-u*.62];
        if(!blank && m.id===cam.id) {
          path(g,edge(x,y,u*.526),"","#7fffea",Math.max(1.5,u*.019));
        }
        for(const [lx,ly,color] of asset.lamps){
          beacons.push([a+lx*u/asset.unit,b+ly*u/asset.unit,black?"#ff7752":color]);
        }
        if(m.type==="greenhouse") halo(g,x,y-u*.22,u*.43,"#6dffbd",night?.47:.19);
        if(black)halo(g,x,y-u*.2,u*.54,"#e43019",.28);
        dots.push([x,y-u*(m.type==="hub"?.39:.18),m.id]);
      }

      if(!blank) {
        const [x,y]=chosen;
        const occupied=Moonfall.occupant(state,cam.id);
        if(!occupied) {
          // A hologram previews the actual mesh, without touching the model.
          const asset=sprite(cam.type), k=u/asset.unit;
          g.save();
          g.globalAlpha=.5;g.globalCompositeOperation="screen";
          g.drawImage(asset.canvas,x-.7*u,y-u*1.35,asset.canvas.width*k,asset.canvas.height*k);
          g.restore();
          for(let j=0;j<6;j++){
            const [dx,dy]=edge(x,y,.48*u)[j];
            line(g,[dx,dy],[dx,dy-u*.24],"#b9fff8af",u*.008);
            circle(g,dx,dy-u*.24,u*.014,"#cefffa");
          }
        }
      }
      const shade=g.createLinearGradient(0,height*.82,0,height);
      shade.addColorStop(0,"#0a071500"); shade.addColorStop(1,"#080b1985");
      g.fillStyle=shade; g.fillRect(0,0,width,height);
    }

    function display(t) {
      if(!base) return;
      c.drawImage(base,0,0);
      for (let i=0;i<links.length;i++) {
        const [a,b]=links[i],p=(t*.39+.49*i)%1;
        const x=mix(a[0],b[0],p), y=mix(a[1],b[1],p);
        if(!black && p>.36 && p<.62) {
          halo(c,x,y,u*.094,"#9adaff",.7);
          circle(c,x,y,u*.014,"#e2fcff");
        }
      }
      for(let i=0;i<beacons.length;i++) {
        const [x,y,color]=beacons[i];
        const strength=(.68+.29*Math.sin(t*3.2+i));
        halo(c,x,y,u*(phase===3?.205:.126),color,strength);
        circle(c,x,y,Math.max(1,u*.012),color);
      }
      if (success && transmitter){
        const [x,y]=transmitter;
        halo(c,x,y,.6*u,"#6cf9ff",.39);
        const g=c.createLinearGradient(x,y,x,0);
        g.addColorStop(0,"#a1fff6");
        g.addColorStop(1,"#34cdff00");
        line(c,[x,y],[x-u*.53,0],g,u*.03);
        for(let i=0;i<5;i++){
          const f=(t*.34+i/5)%1;
          c.globalAlpha=1-f;
          c.beginPath(); c.ellipse(x-u*.53*f,y*(1-f),u*(.12+.68*f),u*(.045+.2*f),0,0,tau);
          c.lineWidth=Math.max(1,u*.012); c.strokeStyle="#b8ffed"; c.stroke();
        }
        c.globalAlpha=1;
      }
      if(chosen){
        const [x,y]=chosen;
        c.save();
        c.lineWidth=Math.max(1,.012*u);
        c.strokeStyle="#b4fff5";
        c.setLineDash([.134*u,.174*u]); c.lineDashOffset=-u*t*.22;
        c.beginPath(); c.ellipse(x,y,u*.57,u*.57*Math.sin(tilt),0,0,tau); c.stroke();
        c.restore();
      }
    }
    function pick(x,y) {
      const d=([a,b])=>Math.hypot(a-x,(b-y)/Math.sin(tilt));
      const hit=dots.findLast(p=>d(p)<.285*u);
      if (hit) return hit[2];
      const all=points.map(d), best=Math.min(...all);
      return best<u*.57?all.indexOf(best):-1;
    }
    function navigate(id,dx,dy) {
      const [x,y]=points[id];
      const weight=([a,b])=>{
        const dot=(a-x)*dx+(b-y)*dy;
        return dot>u*.08 ? ((a-x)**2+(b-y)**2)/dot : Infinity;
      };
      const all=points.map(weight), best=Math.min(...all);
      return isFinite(best)?all.indexOf(best):id;
    }
    return {scene,display,pick,navigate};
  }
  return {create};
})();
