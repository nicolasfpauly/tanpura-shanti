/* Standing waves in the normal of a route. Pinned nodes are 3–5 cells apart.
 * The envelope changes displacement, never the camera, dots or lattice. */
let stringView='flat',stringGeometry=null;
function applyFraming(){root.dataset.frameZoom='1.000';root.dataset.frameOffset='0';}
function prepareStrings(){
 if(stringGeometry?.key===pattern.key)return stringGeometry;
 const groups=paths.map(()=>({points:[],length:0}));let count=0;
 for(const seg of segments){const g=groups[seg.pathIndex],steps=Math.max(1,Math.ceil(seg.len/2)),nx=-(seg.b[1]-seg.a[1])/seg.len,ny=(seg.b[0]-seg.a[0])/seg.len;
  if(!g.points.length)g.points.push({x:seg.a[0],y:seg.a[1],s:0,nx,ny});
  for(let i=1;i<=steps;i++){g.points.push({x:seg.a[0]+(seg.b[0]-seg.a[0])*i/steps,y:seg.a[1]+(seg.b[1]-seg.a[1])*i/steps,s:g.length+seg.len*i/steps,nx,ny});count++;}g.length+=seg.len;
 }
 groups.forEach(g=>{g.pinCount=Math.max(2,Math.round(g.length/64));g.pinDistance=g.length/g.pinCount;});
 const longest=Math.max(...groups.map(g=>g.length)),eligible=groups.map((g,i)=>g.length>=Math.min(48,longest)?i:-1).filter(i=>i>=0);
 stringGeometry={key:pattern.key,groups,eligible,count};root.dataset.stringVertices=count;return stringGeometry;
}
function stringVoices(time){
 if(reduced)return [];const map=new Map();for(const n of opticalNotes)map.set(n,{note:n,strength:.7});
 for(const p of pulses){const age=time-p.start,strength=Math.min(1,Math.max(0,age/.09))*Math.exp(-age/1.25);if(strength>(map.get(p.note)?.strength||0))map.set(p.note,{note:p.note,strength});}
 return [...map.values()].filter(v=>v.strength>.01).slice(0,6);
}
function threadWidth(){return anchored(sourceValues()[3],1,1.05,1.8);}
function drawLattice(){
 if(!points.checked)return;ctx.globalAlpha=1;ctx.fillStyle='rgb(66,70,65)';
 for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++)ctx.fillRect(160+col*16,80+row*16,1,1);
 if(pattern){ctx.fillStyle='#f0f0e8';for(const [x,y]of pattern.dots)ctx.fillRect(x,y,1,1);}
 root.dataset.latticeDots='81';root.dataset.latticeCoordinates=JSON.stringify(Array.from({length:9},(_,r)=>Array.from({length:9},(_,c)=>[96+c*16,16+r*16])).flat());
}
function drawLongStrings(time){
 const geometry=prepareStrings(),voices=stringVoices(time),red=(sourceValues()[3]+100)/200,amp=.25+1.65*red,light=Math.round(baseInk()*255);
 ctx.globalAlpha=1;ctx.lineWidth=threadWidth();ctx.strokeStyle=inkColor(light);ctx.lineJoin='round';ctx.lineCap='round';
 let displacement=0;const pins=[];
 geometry.groups.forEach((g,index)=>{
  const active=voices.filter(v=>geometry.eligible[(v.note*7)%geometry.eligible.length]===index);
  for(let i=0;i<g.pinCount;i++)pins.push([index,+(i*g.pinDistance).toFixed(3)]);
  ctx.beginPath();g.points.forEach((p,i)=>{
   const span=Math.min(g.pinCount-1,Math.floor(p.s/g.pinDistance)),u=Math.min(1,(p.s-span*g.pinDistance)/g.pinDistance);let z=0;
   for(const v of active){if((v.note*13+index*3)%g.pinCount!==span)continue;
    // Zero displacement at both anchors. Slow enough to read at OP-1 rates.
    const mode=1+v.note%2,standing=Math.sin(Math.PI*u)*Math.sin(mode*Math.PI*u),oscillation=Math.cos(time*(9+(v.note%12)*.24)+v.note*.4);
    z+=standing*oscillation*v.strength*amp/Math.sqrt(Math.max(1,active.length));}
   z=Math.max(-1.8,Math.min(1.8,z));displacement=Math.max(displacement,Math.abs(z));const x=p.x+p.nx*z,y=p.y+p.ny*z;i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  });ctx.closePath();ctx.stroke();
 });
 Object.assign(root.dataset,{view:'flat',reflection:'false',waveMode:'standing-normal-pinned',waveMax:displacement.toFixed(4),pins:JSON.stringify(pins),stringEnergy:voices.length?'1':'0',stringSegments:geometry.count,strokeWidth:threadWidth().toFixed(3),projectedDots:JSON.stringify(pattern.dots)});
 return voices.length;
}
