/* Topology control layer for Kolam Maker. Original modifications GPL-3.0-or-later.
 * Upstream mirror-curve engine: MIT, Copyright 2026 Olivier Giulieri.
 * Every computed loop is rendered in full; crossings never connect strands.
 */
function controlGrid(raw){const u=raw/32767;return u<=.5?Math.round(2+u*10):Math.min(64,Math.round(7*Math.pow(64/7,(u-.5)*2)));}
function makePattern(values){
 const n=controlGrid(values[0]),cols=n,rows=Math.max(2,Math.round(n/2)),g=(()=>{opts.shape='rect';opts.n=cols;opts.rows=rows;return makeGrid();})();grid=g;
 const internal=innerCrossings(g),count=internal.length,u=values[1]/32767,w=(values[2]/16383.5-1),r=values[3]/16383.5-1;
 const budget=Math.round(count*Math.pow(u,.3)),target=1+Math.round((cols*rows-1)*Math.pow(Math.max(0,w),2));
 let s=new Uint8Array((g.W+1)*(g.H+1));
 for(const [x,y] of internal)s[idx(g,x,y)]=x%2===0?V:H;
 const random=rng(91873+n*311),ordered=shuffle(internal.slice(),random);
 // At neutral settings keep the exact user-selected 7x7 starting point.
 if(cols===7&&rows===7){s=decode('bgaaaadcapaalaataahasdaaaagj');}
 let cross=internal.reduce((a,[x,y])=>a+(s[idx(g,x,y)]===CROSS),0);
 for(const [x,y] of ordered){const k=idx(g,x,y);if(cross<budget&&s[k]!==CROSS){s[k]=CROSS;cross++;}else if(cross>budget&&s[k]===CROSS){s[k]=x%2===0?V:H;cross--;}}
 let result=trace(g,s),best=Math.abs(result.length-target),attempts=0;
 // H/V changes alter circuit pairing without changing the crossing count.
 // A bounded search keeps large grids responsive; report actual loop counts.
 const mirrors=ordered.filter(([x,y])=>s[idx(g,x,y)]!==CROSS);
 const maxTests=n>32?16:n>16?36:180;
 const isReference=cols===7&&rows===7&&budget===68&&Math.abs(w)<.001;
 if(!isReference)for(let pass=0;pass<3&&best>0&&attempts<maxTests;pass++){
  let improved=false;
  for(const [x,y] of mirrors){if(attempts++>=maxTests)break;const k=idx(g,x,y),old=s[k];s[k]=old===H?V:H;const candidate=trace(g,s),score=Math.abs(candidate.length-target);
   if(score<best){result=candidate;best=score;improved=true;}else s[k]=old;
   if(best===0)break;
  }
  if(!improved)break;
 }
 const segments=result.reduce((a,l)=>a+l.length,0);if(segments!==4*cols*rows)throw Error('incomplete coverage');
 const spacing=Math.min(304/(2*cols),144/(2*rows)),G={u:spacing,ox:160-cols*spacing,oy:80-rows*spacing},k=Math.max(.08,Math.min(.95,(r<0?.5625+r*.4125:.5625+r*.3375)+w*.12));
 const paths=result.map(l=>loopPath(l,G,k));
 const dots=[];for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)dots.push([G.ox+(2*col+1)*G.u,G.oy+(2*row+1)*G.u]);
 return {n,cols,rows,dots,dotRadius:Math.max(.3,Math.min(1.8,spacing*2*.055)),geometry:G,loops:result.length,crossings:budget,turns:count-budget,segments,paths,width:Math.max(.35,Math.min(1.2,spacing*.15)),key:values.join(',')};
}
self.onmessage=({data})=>{try{self.postMessage({id:data.id,...makePattern(data.values)});}catch(e){self.postMessage({id:data.id,error:String(e)});}};
