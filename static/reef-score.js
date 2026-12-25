/* One stereo score powers both the live garden and the downloadable loop.
   Synthesis wraps across the bar so even long bell tails meet at the seam. */
const ReefScore = (Reef => {
  "use strict";
  const hz = [220,247,262,294,330,392,440,494];
  const rate = 22050, beat = .5, duration = 12;
  function notes(w,s) {
    const events = [];
    const add=(time,pitch,level,pan,tone,length=1.65)=>events.push({time,pitch,level,pan,tone,length});
    w.notes.forEach((key,i)=>add(i*beat,hz[key]/2,.108,0,1,3.8));
    const current = Reef.flow(w,s);
    for(let i=0;i<12;i++) {
      const cell=s.cells[i];if(!cell)continue;
      const pitch = hz[w.notes[(i+cell.type)%5]]*[1,1.5,.5,2][cell.type];
      const pan = (i%6)/3-.83, t=(5+i)*beat;
      const amplitude = (.07+.012*cell.age)*(current===cell.type?1.12:1);
      add(t,pitch,amplitude,pan,cell.type);
      if(cell.age>=2) add(t+.25,pitch*1.5,amplitude*.48,pan,cell.type,1.28);
    }
    Reef.conditions(w,s).guests.forEach((guest,i)=>{
      const root = hz[w.notes[guest.id%5]]*.5;
      add(9+i*beat,root,.15,(i%3-1)*.65,guest.id%4,3.5);
      add(9+i*beat+.125,root*2,.06,(i%3-1)*.35,guest.id%4,2.6);
    });
    return events;
  }
  function signal(w,s) {
    const length=duration*rate;
    const left=new Float32Array(length),right=new Float32Array(length);
    const tau=2*Math.PI;
    for(const e of notes(w,s)) {
      const n=Math.round(e.length*rate);
      const start=Math.round(e.time*rate);
      const L=Math.sqrt((1-e.pan)*.5),R=Math.sqrt((1+e.pan)*.5);
      for(let i=0;i<n;i++) {
        const f=i/n,t=i/rate;
        const env=Math.min(1,t*48)*((1-f)**3)*e.level;
        const phase=e.pitch*t*tau+(.11*e.tone)*Math.sin(12*t);
        const a=env*(Math.sin(phase)+.27*Math.sin(phase*[2,3,4,2.01][e.tone])+.13*Math.sin(phase*1.5));
        const idx=(start+i)%length,delay=(idx+Math.round(.375*rate))%length;
        left[idx]+=a*L;right[idx]+=a*R;
        left[delay]+=a*R*.29;right[delay]+=a*L*.29;
      }
    }
    return [left,right];
  }
  function wav([left,right]) {
    const samples=left.length, bytes=samples*4;
    const view=new DataView(new ArrayBuffer(44+bytes));
    const label=(i,s)=>{for(let j=0;j<s.length;j++)view.setUint8(i+j,s.charCodeAt(j));};
    label(0,"RIFF");view.setUint32(4,36+bytes,true);label(8,"WAVEfmt ");
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);
    view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);
    view.setUint16(32,4,true);view.setUint16(34,16,true);
    label(36,"data");view.setUint32(40,bytes,true);
    const clip=x=>Math.round(32767*Math.min(1,Math.max(-1,x)));
    for(let i=0;i<samples;i++){
      view.setInt16(44+i*4,clip(left[i]),true);
      view.setInt16(46+i*4,clip(right[i]),true);
    }
    return view.buffer;
  }
  return {hz, rate, beat, duration, notes, signal, wav};
})(typeof module !== "undefined" ? require("./reef-model.js") : Reef);
if(typeof module !== "undefined") module.exports=ReefScore;
