// Native pixel material. All distances and grain membership are baked once.
let riceCache=null;const noteTrails=new Map();let demoPolyphony=1;
const BAYER4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const grainRanks=Uint8Array.from({length:320*160},(_,i)=>BAYER4[((Math.floor(i/320)&3)<<2)+(i&3)]);
const pixelPalette=Array.from({length:256},(_,v)=>'rgb('+v+','+v+','+v+')');
function nativeCanvas(){const c=document.createElement('canvas');c.width=320;c.height=160;return c;}
function snapshotNative(){const image=nativeCanvas(),g=image.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(canvas,0,0,320,160);const data=g.getImageData(0,0,320,160);return {image,pixels:new Uint32Array(data.data.buffer)};}
function buildRice(){
 const key=pattern.key+'|aa1';if(riceCache?.key===key)return riceCache;
 const mask=nativeCanvas(),mg=mask.getContext('2d');mg.strokeStyle='#fff';mg.lineWidth=1;mg.lineCap='round';mg.lineJoin='round';for(const p of paths)mg.stroke(p.cached);const coverage=mg.getImageData(0,0,320,160).data;
 const started=performance.now(),N=51200,best=new Float32Array(N).fill(Infinity),arcs=new Float32Array(N),ids=new Int16Array(N).fill(-1),ranges=paths.map(()=>({start:Infinity,end:0}));
 for(const s of segments){const r=ranges[s.pathIndex];r.start=Math.min(r.start,s.start);r.end=Math.max(r.end,s.start+s.len);}
 const spread=thickness/2+2.1;
 for(const s of segments){
  const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],den=s.len*s.len;
  const x0=Math.max(0,Math.floor(Math.min(s.a[0],s.b[0])-spread)),x1=Math.min(319,Math.ceil(Math.max(s.a[0],s.b[0])+spread)),y0=Math.max(0,Math.floor(Math.min(s.a[1],s.b[1])-spread)),y1=Math.min(159,Math.ceil(Math.max(s.a[1],s.b[1])+spread));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const t=clamp(((x+.5-s.a[0])*dx+(y+.5-s.a[1])*dy)/den),ex=x+.5-s.a[0]-t*dx,ey=y+.5-s.a[1]-t*dy,d=ex*ex+ey*ey,k=y*320+x;
   if(d<best[k]){best[k]=d;arcs[k]=s.start-ranges[s.pathIndex].start+t*s.len;ids[k]=s.pathIndex;}
  }
 }
 const image=nativeCanvas(),base=nativeCanvas(),g=image.getContext('2d'),data=g.createImageData(320,160),baseData=g.createImageData(320,160),buckets=paths.map(()=>[]);
 for(let k=0;k<N;k++){
  const d=Math.sqrt(best[k]),amount=coverage[k*4+3]/255,inside=amount>0,probability=inside?1:d<1.5?.12:0;
  if(ids[k]<0||noise(k*3+5)>probability)continue;
  const intensity=inside?Math.round(amount*(195+60*noise(k*7+11))):Math.round(48+40*noise(k*7+11)),j=k*4,quiet=Math.round(intensity*.4);
  data.data[j]=data.data[j+1]=data.data[j+2]=intensity;data.data[j+3]=255;
  baseData.data[j]=baseData.data[j+1]=baseData.data[j+2]=quiet;baseData.data[j+3]=255;
  buckets[ids[k]].push({x:k%320,y:Math.floor(k/320),arc:arcs[k],intensity,k});
 }
 for(const b of buckets)b.sort((a,b)=>a.arc-b.arc);
 g.putImageData(data,0,0);base.getContext('2d').putImageData(baseData,0,0);
 riceCache={key,image,base,buckets,ranges};
 Object.assign(root.dataset,{riceBuildCount:String(+(root.dataset.riceBuildCount||0)+1),riceBuildMs:(performance.now()-started).toFixed(2),grainPixels:buckets.reduce((n,b)=>n+b.length,0),baseIntensity:'.4',dotSize:'1',nativeResolution:'320x160',strokeWidth:'1',antialias:'coverage'});return riceCache;
}
const TRAIL_ATTACK=.22,TRAIL_RELEASE=1.8,TRAIL_SPEED=48,TRAIL_HOLD=1.4;
function smoothGate(x){const u=clamp(x);return u*u*(3-2*u);}
function attackDistance(age){const u=clamp(age/TRAIL_ATTACK);return TRAIL_ATTACK*(u*u*u-.5*u*u*u*u)+Math.max(0,age-TRAIL_ATTACK);}
function trailDynamics(t,now){
 const age=Math.max(0,now-t.start),held=t.released===null?age:Math.max(0,t.released-t.start),attack=smoothGate(held/TRAIL_ATTACK);
 if(t.released===null)return {distance:TRAIL_SPEED*attackDistance(age),strength:attack,speed:TRAIL_SPEED*attack};
 const u=clamp((now-t.released)/TRAIL_RELEASE),release=1-smoothGate(u),coast=TRAIL_RELEASE*(u-u*u*u+.5*u*u*u*u);
 return {distance:TRAIL_SPEED*(attackDistance(held)+attack*coast),strength:attack*release,speed:TRAIL_SPEED*attack*release};
}
function addTrail(note,source='m',duration=Infinity){
 if(reduced||!pattern)return;const key=source+note,now=clock();
 if(noteTrails.size>=8&&!noteTrails.has(key)){const old=[...noteTrails.entries()].find(([,t])=>t.released!==null)||noteTrails.entries().next().value;noteTrails.delete(old[0]);}
 noteTrails.set(key,{note,source,start:now,offset:fract(note*.61803398875),released:null,releaseAt:now+Math.min(duration,TRAIL_HOLD)});
}
function releaseTrail(note){const t=noteTrails.get('m'+note);if(t&&t.released===null)t.released=clock();}
function visualChord(count,held=false){demoPolyphony=count;for(const [key,t]of noteTrails)if(t.source==='d')noteTrails.delete(key);[48,52,55,59,62].slice(0,count).forEach(note=>addTrail(note,'d',held?Infinity:3));qAll('[data-chord]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.chord===count)));}
function drawHarmonicRice(time){
 const rice=buildRice();ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;ctx.drawImage(rice.base,0,0);ctx.restore();
 const lit=new Map(),starts=[];let active=0;
 for(const [key,t]of noteTrails){
  if(time>=t.releaseAt&&t.released===null)t.released=t.releaseAt;
  const dynamics=trailDynamics(t,time),fade=dynamics.strength;if(t.released!==null&&fade<=0){noteTrails.delete(key);continue;}
  if(t.released===null)active++;
  const pathIndex=(t.note*7)%rice.buckets.length,bucket=rice.buckets[pathIndex],range=rice.ranges[pathIndex],len=range.end-range.start;
  if(!bucket.length||!len)continue;const start=t.offset*len,head=(start+dynamics.distance)%len,tail=Math.max(.5,Math.min(52,len*.45)*(t.released===null?1:Math.sqrt(fade)));
  starts.push({note:t.note,path:pathIndex,start:+t.offset.toFixed(4),head:+(head/len).toFixed(4),held:t.released===null,speed:+dynamics.speed.toFixed(3),strength:+fade.toFixed(3)});
  // Sorted arc buckets keep the per-note overlay local, never a full-screen blend.
  const lower=value=>{let lo=0,hi=bucket.length;while(lo<hi){const m=(lo+hi)>>1;if(bucket[m].arc<value)lo=m+1;else hi=m;}return lo;};
  const visit=(a,b)=>{const end=lower(b);for(let i=lower(a);i<end;i++){
   const p=bucket[i],behind=(head-p.arc+len)%len,heat=(1-behind/tail),strength=Math.round(clamp(heat)*15)/15;
   const intensity=Math.round(p.intensity*(.4+.6*strength*fade));if(intensity>(lit.get(p.k)||0))lit.set(p.k,intensity);
  }};
  if(head>=tail)visit(head-tail,head);else{visit(0,head);visit(len+head-tail,len);}
 }
 ctx.globalAlpha=1;for(const [k,v]of lit){ctx.fillStyle=pixelPalette[v];ctx.fillRect(k%320,Math.floor(k/320),1,1);}
 Object.assign(root.dataset,{heldTrails:active,activeTrails:starts.length,trailCount:noteTrails.size,trailHeads:JSON.stringify(starts),litGrains:lit.size,baseIntensity:'.4',motionEnvelope:'visual-ease-decay',attackMs:220,maxTrailLifeMs:3200});
 return starts.length;
}
const grainSurface=nativeCanvas(),grainContext=grainSurface.getContext('2d');
function replaceByGrain(time){
 if(!transition?.native)return;
 const phase=Math.min(16,Math.floor((time-transition.start)/.045));if(phase>=16){transition=null;return;}
 grainContext.imageSmoothingEnabled=false;grainContext.drawImage(canvas,0,0,320,160);const current=grainContext.getImageData(0,0,320,160),pixels=new Uint32Array(current.data.buffer),old=transition.native.pixels;
 for(let i=0;i<pixels.length;i++)if(grainRanks[i]>=phase)pixels[i]=old[i];
 grainContext.putImageData(current,0,0);ctx.save();ctx.globalAlpha=1;ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,320,160);ctx.drawImage(grainSurface,0,0);ctx.restore();
 root.dataset.transitionPhase=phase;root.dataset.transitionBlend='binary-pixels';
}
