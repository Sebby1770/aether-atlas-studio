// Six tabletop dioramas, built from closed rings and planar faces in (east, south, up).
// Groups retain their footprints so a tall tower sorts with its base as the map turns.
const SkyIslands = (() => {
  "use strict";
  const {cos,sin,PI}=Math, tau=2*PI;
  const ring = (x,y,z,r,n,turn=0,depth=1) => Array.from({length:n},(_,i)=>{
    const a=i*tau/n+turn;
    return [x+cos(a)*r,y+sin(a)*r*depth,z];
  });
  const shade = (color,light=1) => {
    const rgb=parseInt(color.slice(1),16);
    return [rgb>>>16,rgb>>>8&255,rgb&255].map(c=>Math.min(255,Math.round(c*light)));
  };
  function build(site,seed) {
    const {id,r}=site,rng=Ports.random(seed^(id*353697+13));
    const range=(a,b)=>a+(b-a)*rng(),pick=opts=>opts[Math.floor(rng()*opts.length)];
    const groups=[],motions=[];
    let faces,level;
    function group(x,y,layer=2) {
      faces=[];level=0;
      groups.push({x,y,layer,faces});
    }
    function face(points,color,light=1,top=0) {
      let x=0,y=0,z=0;
      for(const p of points){x+=p[0]; y+=p[1]; z+=p[2];}
      const n=points.length;
      faces.push({points,level,rgb:shade(color,light),x:x/n,y:y/n,z:z/n,top});
    }
    function sides(bottom,top,color) {
      bottom.forEach((p,i)=>{
        const j=(i+1)%bottom.length,q=bottom[j];
        const light=.90+.16*(q[0]-p[0]-(q[1]-p[1]))/Math.hypot(q[0]-p[0],q[1]-p[1]);
        face([p,q,top[j],top[i]],color,light);
      });
    }
    function tapered(x,y,z,w,h,end,color,n=10,turn=0) {
      const a=ring(x,y,z,w,n,turn),b=ring(x,y,z+h,end,n,turn);
      sides(a,b,color);
      level++;
      if(end)face(b,color,1.09,w+.1);
      level++;
    }
    const box=(x,y,z,w,d,h,color)=>{
      const a=[[x-w,y-d,z],[x+w,y-d,z],[x+w,y+d,z],[x-w,y+d,z]];
      const b=a.map(([u,v])=>[u,v,z+h]);
      sides(a,b,color);
      level++;
      face(b,color,1.06,w+d);
      level++;
    };
    const shadow=(x,y,d)=>{group(x,y,1);face(ring(x+4,y+3,1,d*1.24,9,.43,.7),"#709249");};
    const cream="#ffe9bd",red="#dc4e31",slate="#355364",blue="#2c8196",sun="#ffc942";
    const turf=id===5?"#b9b260":id===3?"#aecf53":"#b6ce55";
    // Split basalt and shale faces into triangles with a consistent rock grain.
    group(0,0,-3);
    const n=24;
    const rim=ring(0,0,0,r,n,0,.9).map(([x,y])=>{
      const v=range(.92,1.08);
      return [x*v,y*v,0];
    });
    function strip(bottom,top,colors,gain) {
      bottom.forEach((p,i)=>{
        const j=(i+1)%n,q=bottom[j];
        const shade=gain*(.9-.19*p[0]/r+.05*p[1]/r);
        const color=pick(colors);
        face([p,q,top[j]],color,shade);
        face([p,top[j],top[i]],color,shade*range(.72,1.14));
      });
    }
    const cliffs=["#698087","#656479","#849490","#796972","#62566a"];
    const root=rim.map(([x,y])=>[x*.27+6,y*.27,range(-185,-134)]);
    const slag=rim.map(([x,y])=>{
      const f=range(.59,.89);
      return [x*f,y*f,range(-110,-60)];
    });
    const ledge=rim.map(([x,y])=>[x*1.01,y*1.01,range(-32,-13)]);
    const soil=rim.map(([x,y])=>[x*1.01,y*1.01,range(-11,-6)]);
    strip(Array(n).fill([9,3,-213]),root,cliffs,.82);
    strip(root,slag,cliffs,.94);
    strip(slag,ledge,["#a68872","#998376","#78727d","#877788"],1);
    strip(ledge,soil,["#e6b375","#d9945c","#bea06e"],1);
    strip(soil,rim,["#87ad42","#80a84b","#92bc39"],1);
    for(let i=0;i<38;i++) {
      const [x,y]=pick(rim);
      group(0,0,-2);
      tapered(x*.99,y*.99,range(-24,-6),0,16,range(3,8),pick(["#527f44","#588d49","#96ae3c"]),5);
    }
    for(let i=0;i<8;i++) {
      const x=range(-1.26,1.26)*r,y=range(-.75,.75)*r,z=range(-201,-103);
      group(0,0,-2);
      tapered(x,y,z,0,range(7,17),range(3,9),pick(cliffs),5);
    }
    group(0,0,-1);
    face(rim,turf);
    for(let i=0;i<28;i++) {
      const a=range(0,tau),d=range(0,.78)*r;
      face(ring(cos(a)*d,sin(a)*d*.85,.1,range(5,16),6,a,.7),turf,range(.93,1.05));
    }
    group(0,0,0);
    face(ring(0,0,.5,26,12),"#f2d782");
    for(const a of [-2.73,-.76,.55,2.11]) {
      const d=r*.88;
      face([[0,4,.4],[0,-4,.4],[cos(a)*d,sin(a)*d-4,.4],[cos(a)*d,sin(a)*d+4,.4]],"#f6dc84");
    }
    // Little wooden landing pier for the mail.
    const pier=-r*.26;
    for(let i=0;i<11;i++)
      face([[pier-11,r*.61+i*5,1],[pier+11,r*.61+i*5,1],[pier+11,r*.65+i*5,1],[pier-11,r*.65+i*5,1]],i%2?"#9e7046":"#b57d42");
    for(const x of [pier-10,pier+10])for(const y of [r*.87,r*1.06]){
      group(x,y);
      tapered(x,y,-11,2.35,17,2,"#734833",6);
    }
    function house(x,y,size) {
      const w=size,d=size*.72,h=size*1.59;
      shadow(x,y,w*1.3);
      group(x,y);
      box(x,y,1,w,d,h,pick([cream,"#fff8da","#ffe090"]));
      const roof=pick([red,red,red,"#eb7738",blue]);
      const f=h+1,g=h+w*.91;
      for(const sign of [-1,1]) {
        level=3;
        const a=y+(d+2)*sign;
        face([[x-w-2,a,f],[x+w+2,a,f],[x+w+2,y,g],[x-w-2,y,g]],roof,sign===1?1.1:.87,w*.58);
        const b=x+w*sign;
        face([[b,y-d,f],[b,y+d,f],[b,y,g]],cream,.75);
        level=2;
        const yy=y+sign*d;
        for(const xx of [x-w*.6,x+w*.6])face([[xx-1.7,yy,h*.36],[xx+1.7,yy,h*.36],[xx+1.7,yy,h*.77],[xx-1.7,yy,h*.77]],slate,1,1);
        face([[x-2,yy,1],[x+2,yy,1],[x+2,yy,h*.65],[x-2,yy,h*.65]],"#6c4738",1,1);
      }
      level=4;
      box(x+w*.56,y-2,g-4,1.7,1.8,10,"#f8d494");
      const a=range(-.52,.52);
      for(const f of faces) {
        f.points=f.points.map(([u,v,z])=>[x+cos(a)*(u-x)-sin(a)*(v-y),y+sin(a)*(u-x)+cos(a)*(v-y),z]);
        const dx=f.x-x,dy=f.y-y;
        f.x=x+cos(a)*dx-sin(a)*dy;
        f.y=y+sin(a)*dx+cos(a)*dy;
      }
    }
    const trees=["#247258","#42955c","#298575","#74aa3d","#148572","#80af43"];
    const blossom=["#e87780","#fa9294","#ffb798","#fc7781"];
    function tree(x,y,h,flower=false) {
      shadow(x,y,h*.28);
      group(x,y);
      tapered(x,y,1,1.8,h*.46,1.6,"#774d30",5);
      const leaf=pick(flower?blossom:trees);
      if(flower) {
        tapered(x,y,h*.35,h*.2,h*.28,h*.48,leaf,8);
        tapered(x,y,h*.63,h*.48,h*.28,h*.32,leaf,8);
        tapered(x,y,h*.91,h*.32,h*.1,.1,leaf,8);
      } else {
        tapered(x,y,h*.18,h*.29,h*.67,.12,leaf,7);
        tapered(x,y,h*.49,h*.24,h*.61,.12,leaf,7,.3);
      }
    }
    for(let i=0;i<29;i++){
      const a=i*2.4,d=r*range(.59,.87),x=d*cos(a),y=d*sin(a)*.87;
      if((id===4 && Math.abs(x)<28) || (y>30 && x>-49 && x<-7))continue;
      tree(x,y,range(14,47),id===3 || (id===1 && i%6===1));
    }
    for(const [x,y] of [[-51,-13],[46,2],[-43,20],[35,29],[54,-25],[-24,-41]])house(x,y,range(8,13));
    for(let i=0;i<17;i++){
      const a=i*2.56,d=r*range(.27,.68);
      group(d*cos(a),d*sin(a));
      tapered(d*cos(a),d*sin(a),.5,range(1.3,3.2),3,1,pick([sun,"#fff9d8","#ee5d43"]),4);
    }
    const flag=(x,y,z)=>{
      tapered(x,y,z,1,23,.7,slate,5);
      motions.push({kind:"flag",p:[x,y,z+23]});
    };
    switch(id) {
      case 0:
        shadow(0,0,26);
        group(0,0);
        tapered(0,0,1,20,12,18,slate);
        for(let i=0;i<4;i++)
          tapered(0,0,13+14*i,17-i*1.75,14,17-(i+1)*1.75,i%2===0?cream:red,12);
        tapered(0,0,69,15,5,15,slate,12);
        tapered(0,0,74,10,15,10,sun,12);
        for(const [x,y] of ring(0,0,74,10,6))tapered(x,y,74,1,15,1,slate,4);
        tapered(0,0,89,14,13,.2,red);
        flag(0,0,102);
        motions.push({kind:"light",p:[0,0,82]});
        break;
      case 1:
        shadow(0,0,23);
        group(0,0);
        box(0,0,1,15,15,61,"#f4c782");
        box(0,0,60,18,18,5,slate);
        box(0,0,67,12,12,13,"#854538");
        for(let s of [-1,1])for(let t of [-1,1])box(14*s,14*t,65,2.4,2.4,16,cream);
        tapered(0,0,81,28,33,5,blue,4,PI/4);
        tapered(0,0,114,6,13,.1,sun,6);
        for(let side=0;side<4;side++) {
          const a=side*PI/2;
          motions.push({kind:"clock",p:[15*cos(a),15*sin(a),46],a});
        }
        break;
      case 2:
        shadow(0,0,31);
        group(0,0);
        tapered(0,0,0,24,57,17,cream,12);
        tapered(0,0,57,23,24,2,red,10);
        tapered(0,0,27,25,5,25,"#9c5732");
        flag(0,0,81);
        motions.push({kind:"mill",p:[0,20,55]});
        break;
      case 3:
        shadow(0,0,32);
        group(0,0);
        tapered(0,0,1,29,7,29,cream,8);
        tapered(0,0,9,24,28,24,"#4cb6b2",12);
        for(const [x,y] of ring(0,0,9,24,12))tapered(x,y,8,1.6,29,1.6,cream,5);
        tapered(0,0,37,29,4,29,sun);
        tapered(0,0,41,26,14,21,"#85dfcb",12);
        tapered(0,0,55,21,14,7,"#47c3bd",12);
        tapered(0,0,69,7,9,.1,sun);
        flag(0,0,78);
        for(const x of [-38,38])tree(x,-38,55,true);
        break;
      case 4:
        group(0,0,1);
        face(ring(0,8,2,29,15,.35,1.25),"#49b8c7");
        face([[-10,14,2],[13,14,2],[20,.89*r,2],[-18,.89*r,2]],"#75dce0");
        group(0,-30);
        for(let i=-2;i<=2;i++) {
          const h=range(45,85);
          tapered(i*15,-30,0,18,h,9,"#5d8c9a",6);
          tapered(i*15,-30,h,10,8,1,cream,6);
        }
        motions.push({kind:"fall",p:[0,.89*r,1]},{kind:"fall",p:[0,-17,43]});
        break;
      case 5:
        shadow(0,0,38);
        group(0,0);
        tapered(0,0,1,45,29,28,"#7b5353",11);
        tapered(0,0,30,28,31,17,"#544957",11);
        tapered(0,0,61,17,3,14,"#ff7337",11);
        for(const [x,y] of ring(0,0,61,17,8)) {
          face([[x,y,62],[x+3,y+2,62],[x*1.65,y*1.65,31]],"#ff9933",1,4);
        }
        motions.push({kind:"smoke",p:[0,0,64]});
    }
    return {...site,groups,motions};
  }
  return {build};
})();
