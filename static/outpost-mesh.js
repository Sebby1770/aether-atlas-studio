// Software 3-D renderer. Build each surface once from local coordinates.
// A depth buffer keeps struts, window recesses and sloped arrays correct at
// every camera angle, including the near-overhead construction view.
const MoonMesh = (() => {
  const tau = Math.PI * 2;
  const add = (a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub = (a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul = (a,d)=>[a[0]*d,a[1]*d,a[2]*d];
  const cross = (a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const norm = a=>mul(a,1/(Math.hypot(...a)||1));
  const up=[0,1,0], side=[1,0,0], back=[0,0,1];
  const ivory=0xfff5de, snow=0xf1f8ff, metal=0xa4b2c6, brass=0xfe9a33, copper=0xbd552c;
  const ink=0x22293e, glass=0x264561, dark=0x354461, rim=0x6c7990;
  // The high bit flags surfaces with their own light.
  const blue=0x17cffff, amber=0x1ffe084, lime=0x1ceff97, red=0x1ff6346;
  function model(type) {
    const faces=[], lamps=[];
    function face(a,b,c,color) { faces.push({a,b,c,color}); }
    function quad(a,b,c,d,color) { face(a,b,c,color); face(c,d,a,color); }
    function ring(p,r,n,U=side,V=back,phase=0) {
      return Array.from({length:n},(_,i)=>{
        const a = i*tau/n + phase;
        return add(add(p,mul(U,r*Math.cos(a))),mul(V,r*Math.sin(a)));
      });
    }
    function belt(A,B,color) {
      const n=A.length;
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        quad(A[i],A[j],B[j],B[i],typeof color==="function"?color(i):color);
      }
    }
    function solid(a,b,r,R,color,n=12,U=side,V=back) {
      const A=ring(a,r,n,U,V), B=ring(b,R,n,U,V);
      belt(A,B,color);
      for(let i=0;i<n;i++){
        face(a,A[i],A[(i+1)%n],color);
        face(b,B[i],B[(i+1)%n],color);
      }
    }
    function drum(x,z,y,h,r,color,R=r,n=16) {
      solid([x,y,z],[x,y+h,z],r,R,color,n);
    }
    function beam(a,b,w,color,n=5) {
      const dir = norm(sub(b,a));
      const u=norm(cross(dir,Math.abs(dir[1])>.9 ? side : up));
      solid(a,b,w,w,color,n,u,cross(dir,u));
    }
    function box(x,y,z,w,h,d,color,u=side,v=up,k=back) {
      const P=(i,j,l)=>[x+i*w*u[0]+j*h*v[0]+l*d*k[0],y+i*w*u[1]+j*h*v[1]+l*d*k[1],z+i*w*u[2]+j*h*v[2]+l*d*k[2]];
      const A=[],B=[];
      for(const [i,l] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]) {
        A.push(P(i,-.5,l)); B.push(P(i,.5,l));
      }
      belt(A,B,color);
      quad(...B,color); quad(...A,color);
    }
    function beacon(x,y,z,h,color) {
      drum(x,z,y,h,.011,dark,.007,7);
      drum(x,z,y+h,.033,.013,color,.013,7);
      lamps.push([x,y+h+.01,z,color]);
    }
    function hoops(x,z,y,r,h,n) {
      for (let i=0;i<n;i++) {
        const a=i*tau/n;
        drum(x+r*Math.cos(a),z+r*Math.sin(a),y,h,.013,ivory,.012,6);
      }
    }
    // Common bolted footing and four illuminated docking lugs.
    drum(0,0,0,.043,.448,ink,.443,12);
    drum(0,0,.043,.017,.441,metal,.424,12);
    drum(0,0,.06,.012,.406,dark,.398,12);
    for (let i=0; i<12;i++){
      const x=.425*Math.cos(i*tau/12), z=.425*Math.sin(i*tau/12);
      drum(x,z,.03,.043,.021,i%3===0 ? amber : rim,.02,6);
    }
    if(type==="hub") {
      drum(0,0,.072,.164,.349,ivory,.323,12);
      drum(0,0,.12,.067,.349,ink,.341,12);
      drum(0,0,.139,.023,.351,blue,.346,12);
      hoops(0,0,.08,.344,.136,12);
      drum(0,0,.23,.038,.327,brass,.33,12);
      drum(0,0,.268,.045,.352,snow,.33,12);
      drum(0,0,.313,.036,.256,dark,.208,12);
      drum(0,0,.349,.165,.192,ivory,.208,12);
      drum(0,0,.415,.041,.216,copper,.214,12);
      drum(0,0,.508,.048,.214,metal,.292,12);
      drum(0,0,.556,.118,.276,glass,.30,12);
      drum(0,0,.601,.026,.288,blue,.296,12);
      hoops(0,0,.554,.288,.119,12);
      drum(0,0,.674,.035,.32,snow,.309,12);
      drum(0,0,.709,.034,.286,ivory,.24,12);
      drum(0,0,.743,.008,.224,brass,.215,12);
      drum(0,0,.751,.009,.175,rim);
      drum(0,0,.76,.045,.116,metal,.065);
      beacon(0,.805,0,.285,red);
      beacon(-.146,.75,.05,.172,amber);
      box(.048,1.017,0,.092,.056,.009,brass);
      box(0,.156,.33,.16,.175,.108,snow);
      box(0,.142,.389,.119,.135,.018,glass);
      box(0,.183,.399,.088,.018,.009,amber);
      for(let i=0;i<3;i++)box(0,.025+i*.019,.456-i*.021,.157,.024,.044,rim);
    } else if (type==="solar") {
      for (const x of [-.195,.195]) {
        drum(x,0,.065,.205,.045,snow,.031);
        drum(x,0,.11,.052,.052,brass);
        const V=[0,.8,.6], K=[0,-.6,.8];
        box(x,.268,0,.372,.036,.696,snow,side,V,K);
        for(let row=0;row<6;row++)for(let j=0;j<3;j++){
          const k=(row-2.5)*.111;
          box(x+(j-1)*.116,.288-.6*k,.015+.8*k,.108,.015,.106,
            [0x327bd3,0x18439d,0x3468ce,0x224ebd][(j+row*3)%4],side,V,K);
        }
        for(let i=-2;i<=2;i++) {
          const k=i*.111;
          box(x,.293-.6*k,.018+.8*k,.36,.007,.004,0x179b2ff,side,V,K);
        }
        box(x,.066,.29,.34,.05,.02,brass);
      }
    } else if(type==="habitat") {
      for(const z of [-.156,.156]) {
        box(0,.113,z,.54,.082,.22,rim);
        const tube=(a,b,r,color,R=r)=>solid([a,.243,z],[b,.243,z],r,R,color,12,up,back);
        tube(-.31,.31,.15,snow);
        for(const x of [-.273,.273])tube(x-.014,x+.014,.158,brass);
        for(const x of [-.135,0,.135])tube(x-.009,x+.009,.156,metal);
        for(const i of [-1,1]) {
          tube(.31*i,.345*i,.148,ivory,.106);
          tube(.345*i,.353*i,.083,dark);
          tube(.353*i,.356*i,.05,amber);
          box(.01,.265,z+.144*i,.47,.071,.022,ink);
          for(let j=-2;j<=2;j++)box(.01+j*.092,.268,z+.156*i,.061,.036,.007,amber);
        }
        for(let j=-2;j<=2;j++)box(j*.044,.395,z,.034,.008,.085,rim);
      }
      beacon(-.26,.39,0,.16,blue);
    } else if(type==="battery") {
      for (const [x,z] of [[-.177,.093],[.177,.093],[0,-.203]]){
        drum(x,z,.07,.329,.151,ivory,.143,12);
        drum(x,z,.095,.043,.155,brass,.153,12);
        drum(x,z,.158,.172,.157,glass,.151,12);
        for(let j=0;j<3;j++)drum(x,z,.18+.047*j,.023,.158,blue,.158,12);
        hoops(x,z,.15,.155,.18,6);
        drum(x,z,.395,.021,.15,metal,.132,12);
        drum(x,z,.416,.009,.095,ink);
        drum(x,z,.425,.008,.068,brass);
      }
    } else if (type==="greenhouse") {
      drum(0,0,.063,.081,.376,ivory,.39,16);
      drum(0,0,.103,.035,.4,0x38c294,.398,16);
      const n=14;
      for(let j=0;j<5;j++) {
        const dome=(i)=>ring([0,.145+.402*Math.sin(i*.307),0],.381*Math.cos(i*.307),n,side,back,i%2?.5*tau/n:0);
        const a=dome(j), b=dome(j+1);
        for(let i=0;i<n;i++){
          const k=(i+1)%n;
          face(a[i],a[k],b[i],[0x11acae,0x42d1a1,0x78d992,0xaeefbb,0xbafded][j]);
          face(b[i],b[k],a[k],[0x36d382,0x60e886,0x98ffac,0x83f5cb,0x68e2d8][j]);
          beam(a[i],a[k],.006,ivory,4);
          beam(a[i],b[i],.006,snow,4);
          beam(a[k],b[i],.005,metal,4);
        }
      }
      drum(0,0,.54,.02,.058,ivory,.051);
      lamps.push([0,.28,.17,lime]);
    } else if(type==="drill") {
      drum(0,0,.07,.095,.244,brass,.217);
      drum(0,0,.165,.108,.156,ink,.117);
      drum(0,0,.273,.38,.058,metal);
      for(let i=0;i<6;i++)drum(0,0,.295+.052*i,.023,.073,brass);
      for(const x of [-1,1]) for(const z of [-1,1]){
        box(.22*x,.126,.22*z,.137,.133,.144,snow);
        box(.22*x,.179,.22*z,.146,.048,.147,copper);
        beam([x*.23,.183,z*.23],[x*.09,.655,z*.09],.033,brass);
        beam([x*.22,.22,z*.22],[-x*.143,.451,z*.143],.012,metal);
        beam([x*.16,.419,z*.16],[x*.093,.628,-z*.093],.013,snow);
      }
      box(0,.666,0,.263,.087,.263,brass);
      box(0,.715,0,.184,.022,.182,rim);
      beacon(0,.73,0,.067,red);
    } else if(type==="relay") {
      drum(0,0,.07,.081,.302,ivory,.21);
      drum(0,0,.151,.355,.148,metal,.078);
      for(let i=0;i<3;i++)drum(0,0,.214+i*.075,.019,.135,brass);
      const D=norm([.52,.86,.53]), U=norm(cross(D,up)), V=cross(U,D);
      const top=t=>add([0,.51,0],mul(D,t));
      for(let i=0;i<4;i++){
        const p=j=>ring(top(.012*j*j),.101*j,24,U,V);
        belt(p(i),p(i+1),j=>j%6===0 ? metal : snow);
      }
      const edge=ring(top(.192),.404,24,U,V);
      edge.forEach((v,j)=>{
        beam(v,edge[(j+1)%24],.008,brass);
        if(j%6===0)beam(v,top(.376),.008,ink);
      });
      solid(top(.352),top(.411),.044,.038,brass,8,U,V);
      lamps.push([...top(.418),blue]);
    }
    return {faces,lamps};
  }

  const library={};
  const light = [
    [-.75,.53,.35],[-.47,.84,.23],[.78,.38,.39],[-.21,.72,-.68],
  ].map(norm);
  function render(type,angle,tilt,phase,unit=272) {
    const data=library[type] ||= model(type);
    const C=Math.cos(angle), S=Math.sin(angle), h=Math.sin(tilt), k=Math.cos(tilt);
    const camera=[S*k,h,C*k], sun=light[phase], night=phase===3;
    const half=norm(add(camera,sun));
    const project=([x,y,z])=>[(.7+C*x-S*z)*unit,(1.25+(S*x+C*z)*h-y*k)*unit,(S*x+C*z)*k+y*h];
    const canvas=document.createElement("canvas");
    const W=canvas.width=Math.ceil(unit*1.4), H=canvas.height=Math.ceil(unit*1.95);
    const ctx=canvas.getContext("2d");
    const pixels=ctx.createImageData(W,H), depth=new Float32Array(W*H).fill(-10);
    const rgb=pixels.data;
    function triangle(a,b,c,color) {
      const p=project(a), q=project(b), r=project(c);
      const u=sub(q,p), v=sub(r,p);
      const area=u[0]*v[1]-v[0]*u[1];
      if (Math.abs(area)<.005) return;
      const x0=Math.max(0,Math.ceil(Math.min(p[0],q[0],r[0])));
      const x1=Math.min(W-1,Math.floor(Math.max(p[0],q[0],r[0])));
      const y0=Math.max(0,Math.ceil(Math.min(p[1],q[1],r[1])));
      const y1=Math.min(H-1,Math.floor(Math.max(p[1],q[1],r[1])));
      if (x0>x1 || y0>y1) return;
      let n=norm(cross(sub(b,a),sub(c,a)));
      if (dot(n,camera)<0) n=mul(n,-1);
      const specular=65*Math.pow(Math.max(0,dot(n,half)),12);
      const indirect=.48+.14*n[1]+.13*Math.min(.8,a[1]);
      const direct=.64*Math.max(0,dot(n,sun));
      const gain=night?.34:phase===2?.82:1;
      const sideLight=night?24:phase===2?17:7;
      const tone=(base,channel)=>{
        if (color>0xffffff) return base;
        const shade=channel===0?1.05:channel===1?.98:.88;
        return base*(indirect+direct*shade)*gain + specular*.88 + sideLight*channel;
      };
      const red=tone(color>>16&255,0),green=tone(color>>8&255,1),blue=tone(color&255,2);
      const ax=v[1]/area, ay=-v[0]/area, bx=-u[1]/area, by=u[0]/area;
      for(let y=y0;y<=y1;y++){
        let f=(x0-p[0])*ax+(y-p[1])*ay,g=(x0-p[0])*bx+(y-p[1])*by;
        for(let x=x0;x<=x1;x++,f+=ax,g+=bx){
          if (f<-.0001 || g<-.0001 || f+g>1.0001) continue;
          const z=p[2]+f*u[2]+g*v[2];
          const i=x+y*W;
          if (depth[i]>z) continue;
          depth[i]=z;
          const j=i*4;
          rgb[j]=red; rgb[j+1]=green; rgb[j+2]=blue; rgb[j+3]=255;
        }
      }
    }
    for(const {a,b,c,color} of data.faces) triangle(a,b,c,color);
    // Cast the silhouette onto the ground plane. The same world-space
    // light direction drives both the shadow and the surface normals.
    const projected = new Map();
    const shade = document.createElement("canvas");
    shade.width=shade.height=unit*4;
    const shadow=shade.getContext("2d");
    function floor(p) {
      if(!projected.has(p)) {
        const t=p[1]*.69/Math.max(.50,sun[1]);
        const [x,y]=project([p[0]-sun[0]*t,0,p[2]-sun[2]*t]);
        projected.set(p,[x+1.3*unit,y+.75*unit]);
      }
      return projected.get(p);
    }
    shadow.fillStyle=shadow.strokeStyle="#170e26";
    for(const {a,b,c} of data.faces) {
      shadow.beginPath(); shadow.moveTo(...floor(a));
      shadow.lineTo(...floor(b)); shadow.lineTo(...floor(c));
      shadow.closePath(); shadow.fill(); shadow.stroke();
    }
    ctx.putImageData(pixels,0,0);
    return {canvas,shade,unit,lamps:data.lamps.map(p=>[...project(p).slice(0,2),"#"+(p[3]&0xffffff).toString(16).padStart(6,"0")])};
  }
  return {render,light};
})();
