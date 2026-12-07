(()=>{
__MAPPING__
const root=document.getElementById('tanpura-kolam-v29'),q=s=>root.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),stats=q('.stats'),status=q('[role=status]'),points=q('[data-points]');
const visualNames=['Matrice','Tracé','Évidement','Composition'],audioNames=['Pincement','Jawari','Corps','Kolam'],colors=['#55aafa','#7bce89','#eeeade','#f5a354'];let values=[0,-50,100,50],animation=17,thickness=1,transitionMode="grain",demo=false,family=0,mapping=0,layout=1,pattern=null,serial=0,geometryKey='',pending=false,busy=false;
function restore(s){const p=s?.privateContent;if(p?.version===29&&p.values?.length===4&&p.values.every(v=>Number.isFinite(v)&&v>=-100&&v<=100)&&[0,1,2,3].includes(p.family)){values=p.values.slice();family=p.family;mapping=Number.isInteger(p.mapping)&&p.mapping>=0&&p.mapping<MAPPINGS.length?p.mapping:0;points.checked=p.points!==false;animation=Number.isInteger(p.animation)&&p.animation>=0&&p.animation<20?p.animation:17;thickness=1;transitionMode=["grain","coupe","fondu","poudre","relais","migration"].includes(p.transitionMode)?p.transitionMode:"grain";layout=[0,1,2].includes(p.layout)?p.layout:1;}}
restore(window.openai?.widgetState);
const inputs=visualNames.map((name,i)=>{const box=document.createElement('div');box.className='control';box.style.setProperty('--knob',colors[i]);const label=document.createElement('label');label.htmlFor='tanpura-v29-pot-'+i;label.textContent=visualNames[i];const small=document.createElement('small');small.textContent=name;label.append(small);const knob=document.createElement('span');knob.className='knob cursor-interaction';knob.setAttribute('aria-hidden','true');const out=document.createElement('output'),input=document.createElement('input');Object.assign(input,{type:'range',id:label.htmlFor,min:-100,max:100,step:1,value:values[i]});input.setAttribute('aria-label',visualNames[i]);box.append(label,knob,out,input);q('.controls').append(box);input.oninput=()=>{values[i]=+input.value;sync();save();};knob.onpointerdown=e=>{e.preventDefault();knob.setPointerCapture(e.pointerId);const y=e.clientY,start=values[i];knob.onpointermove=m=>{values[i]=Math.round(Math.max(-100,Math.min(100,start+(y-m.clientY)*1.2)));sync();};};knob.onpointerup=()=>{knob.onpointermove=null;save();};knob.onpointercancel=()=>knob.onpointermove=null;knob.ondblclick=()=>{values[i]=0;sync();save();};return{input,out,box,small};});
function raw(){return values.map(v=>Math.round((v+100)/200*32767));}
function visualTarget(i){return visualNames[i];}
function previousVisualTarget(i){return mapping===4?['Complexité des entrelacs','Matrice','Évidement inversé','Durée + ampleur des vibrations'][i]:visualNames[MAPPINGS[mapping].route.indexOf(i)]+(mapping===0&&i>=2?' inversé':'');}
function save(){window.openai?.setWidgetState?.({modelContent:{version:29,mapping:'Matrice / Tracé / Évidement / Composition',trace:TRACES[choice(values[1],5)],composition:COMPOSITIONS[choice(values[3],COMPOSITIONS.length)],bipolar:values.slice(),animation:ANIMATIONS[animation][0],epaisseur:thickness,transition:transitionMode,labels:visualNames,satellites:satelliteSize(values[0],choice(values[3],COMPOSITIONS.length)),pointsVisibles:points.checked},privateContent:{version:29,values:values.slice(),animation,thickness,transitionMode,family,mapping,layout,points:points.checked}})?.catch(()=>{});}
function sync(sendAudio=true){
 family=choice(values[3],COMPOSITIONS.length);
 inputs.forEach(({input,out,box,small},i)=>{small.textContent=i===0?'Bleu':i===1?'Vert':i===2?'Blanc':'Rouge';input.value=values[i];out.textContent=i===0?matrixLabel(values[0],family):i===1?TRACES[choice(values[1],5)]:i===2?Math.round((100-values[2])*.44)+' %':COMPOSITIONS[family];box.style.setProperty('--angle',(values[i]*1.35)+'deg');});
 root.dataset.mapping='M2';root.dataset.trace=TRACES[choice(values[1],5)];root.dataset.composition=COMPOSITIONS[family];root.dataset.audioControls=raw().join(',');root.dataset.vibrationLifetime='5';
 if(sendAudio)worklet?.port.postMessage({type:'controls',values:[...raw().slice(0,3),16384]});request();
}
function qAll(s){return [...root.querySelectorAll(s)];}
const bytes=Uint8Array.from(atob('__WASM__'),c=>c.charCodeAt(0)),workletCode=__AUDIO__;let ac=null,worklet=null,starting=null,octave=48,pluckCount=0,pulses=[],energy=0;const down=new Map();
async function start(){if(starting)return starting;starting=(async()=>{try{if(!ac){ac=new AudioContext({sampleRate:44100});await ac.resume();const url=URL.createObjectURL(new Blob([workletCode],{type:'text/javascript'}));try{await ac.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}worklet=new AudioWorkletNode(ac,'tanpura',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Chargement audio trop long')),12000);worklet.port.onmessage=({data:m})=>{if(m.type==='ready'){clearTimeout(timer);resolve();}if(m.type==='error'){clearTimeout(timer);reject(Error(m.message));}if(m.type==='pluck')excite(m.note,m.audioTime);if(m.type==='energy'){energy=m.value;root.dataset.energy=String(energy);}};worklet.port.postMessage({type:'init',bytes});});const gain=ac.createGain();gain.gain.value=.6;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=10;worklet.connect(gain).connect(limiter).connect(ac.destination);worklet.port.postMessage({type:'controls',values:[...raw().slice(0,3),16384]});}await ac.resume();root.dataset.audio='running';q('[data-start]').textContent='Son activé';status.textContent='A W S E D F T G Y H U J K · Octave Z / X';return true;}catch(e){status.textContent='Audio indisponible : '+e.message;root.dataset.audio='error';await ac?.close().catch(()=>{});ac=null;worklet=null;return false;}finally{starting=null;}})();return starting;}
function panic(){worklet?.port.postMessage({type:'panic'});energy=0;pulses=[];noteTrails.clear();demo=false;q("[data-demo]").setAttribute("aria-pressed","false");down.clear();qAll('.piano .down').forEach(k=>k.classList.remove('down'));}
qAll('[data-layout]').forEach(b=>b.onclick=()=>{layout=+b.dataset.layout;sync(false);save();});q('[data-start]').onclick=start;q('[data-stop]').onclick=panic;
function noteOn(note,el){worklet?.port.postMessage({type:'note',note});el?.classList.add('down');}function noteOff(note,el){releaseTrail(note);worklet?.port.postMessage({type:'off',note});el?.classList.remove('down');}
const keys=[];let white=0;for(let i=0;i<25;i++){const black=[1,3,6,8,10].includes(i%12),button=document.createElement('button');button.type='button';button.className=black?'black':'';button.style.left=((black?white-.31:white)/15*100)+'%';button.style.width=((black?.62:1)/15*100)+'%';if(!black)white++;button.textContent=i%12===0?'DO':'';button.setAttribute('aria-label','Note MIDI '+(48+i));q('.piano').append(button);keys.push(button);button.onpointerdown=async e=>{e.preventDefault();button.setPointerCapture(e.pointerId);down.set(e.pointerId,48+i);if(await start())if(down.get(e.pointerId)===48+i)noteOn(48+i,button);};const release=e=>{const n=down.get(e.pointerId);if(n!==undefined){noteOff(n,button);down.delete(e.pointerId);}};button.onpointerup=release;button.onpointercancel=release;button.onlostpointercapture=release;button.onkeydown=async e=>{if([' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();down.set('button'+i,48+i);if(await start())if(down.has('button'+i))noteOn(48+i,button);}};button.onkeyup=e=>{if([' ','Enter'].includes(e.key)){noteOff(48+i,button);down.delete('button'+i);}};}
const keymap={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12};window.addEventListener('keydown',async e=>{if((e.target.matches('input,textarea,select')||(e.target.matches('button')&&[' ','Enter'].includes(e.key)))||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(k==='z'){octave=Math.max(24,octave-12);return;}if(k==='x'){octave=Math.min(84,octave+12);return;}if(k==='Escape'){panic();return;}if(k in keymap){e.preventDefault();const note=octave+keymap[k];down.set(k,note);if(await start())if(down.get(k)===note)noteOn(note,keys[note-48]);}});window.addEventListener('keyup',e=>{const k=e.key.toLowerCase(),n=down.get(k);if(n!==undefined){noteOff(n,keys[n-48]);down.delete(k);}});window.addEventListener('blur',panic);document.addEventListener('visibilitychange',()=>{if(document.hidden)panic();});
const tones=[[16384,16384,16384,16384],[22937,2458,6553,20479],[32767,32767,31000,32767],[4000,1600,2400,0]];qAll('[data-tone]').forEach(b=>b.onclick=()=>{values=[...tones[+b.dataset.tone].slice(0,3).map(x=>x/32767*200-100),values[3]];sync();save();});qAll('[data-map]').forEach(b=>b.onclick=()=>{mapping=+b.dataset.map;sync(false);save();});points.onchange=()=>save();
const worker=new Worker(URL.createObjectURL(new Blob([__WORKER__],{type:'text/javascript'})));
function request(){const next=JSON.stringify(visualSettings(values));if(next===geometryKey&&pattern)return;geometryKey=next;pending=true;send();}function send(){if(busy)return;busy=true;pending=false;worker.postMessage({id:++serial,values:JSON.parse(geometryKey)});}
worker.onmessage=({data:p})=>{busy=false;if(p.error){status.textContent=p.error;root.dataset.valid='false';}else if(p.key===JSON.parse(geometryKey).join(',')){if(pattern&&anchors.length)transition={paths:paths.slice(),anchors:anchors.slice(),start:clock(),seed:serial,powder:powderCache?.layers,native:snapshotNative()};pattern=p;prepare(p);stats.textContent=p.traced+' · '+p.layout+' · '+p.cols+' × '+p.rows+' · '+p.dots.length+' points'+(p.wings?' · 2 satellites '+p.satelliteSize+' × '+p.satelliteSize:'');Object.assign(root.dataset,{valid:'true',complete:'true',patternKey:p.key,dots:p.dots.length,looseRings:p.looseRings,tension:'fixed',audioControls:raw().join(','),dotCoordinates:JSON.stringify(p.dots),dotRadius:p.dotRadius,geometry:JSON.stringify(p.geometry),pathData:JSON.stringify(p.paths),waveRuns:p.waveRuns,satellites:p.wings?2:0,satelliteSize:p.satelliteSize});}if(pending||(!p.error&&p.key!==JSON.parse(geometryKey).join(',')))send();};worker.onerror=e=>status.textContent=e.message;
const ANIMATIONS=[
 ['Respiration','Le trait prend doucement de la lumière avec la résonance.'],
 ['Impulsion','Une attaque blanche, puis une extinction douce vers le trait de repos.'],
 ['Onde sur le fil','Une zone lumineuse circule le long des entrelacs.'],
 ['Relais de points','De petits anneaux répondent autour des points fixes.'],
 ['Halo de corde','Quelques passages prennent une aura mate, sans flou.'],
 ['Échos de fil','Deux empreintes fines s’écartent localement puis disparaissent.'],
 ['Poudre soulevée','Du grain de farine, sans halo : quelques grains se soulèvent puis retombent.'],
 ['Poudre déposée','Les grains descendent doucement et se posent sur la ligne.'],
 ['Traînée de farine','Un petit sillage granuleux longe les entrelacs.'],
 ['Bourrasque','Quelques grains s’échappent latéralement à chaque attaque.'],
 ['Granulation','Les bords du trait prennent une matière poudreuse.'],
 ['Grains scintillants','De minuscules grains clairs répondent par petits groupes.'],
 ['Perles mobiles','Trois petites perles suivent les circuits, sans les dévoiler.'],
 ['Ombre de main','Une silhouette de main passe brièvement au-dessus d’une pincée.'],
 ['Pincée de doigts','Deux doigts stylisés libèrent quelques grains sur le trait.'],
 ['Marée lumineuse','Une bande de lumière traverse doucement le dessin de haut en bas.'],
 ['Réponse en quadrants','Les quatre quartiers se répondent en lumière.'],
 ['Harmoniques','Farine à 40 % au repos ; une traînée lumineuse indépendante par note.'],
 ['Empreinte','Les passages touchés gardent une empreinte grise pendant quelques secondes.'],
 ['Calligraphie','L’épaisseur gonfle localement à l’attaque, puis revient au réglage choisi.']
];
const TRANSITIONS=[['grain','Remplacement grain par grain'],['coupe','Coupe franche'],['fondu','Fondu lié'],['poudre','Dispersion de poudre'],['relais','Relais lumineux'],['migration','Migration des grains']];
const animationSelect=q('[data-animation]'),transitionSelect=q('[data-transition]'),thicknessInput=q('[data-thickness]');
ANIMATIONS.forEach(([name],i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;animationSelect.append(o);});
TRANSITIONS.forEach(([value,name])=>{const o=document.createElement('option');o.value=value;o.textContent=name;transitionSelect.append(o);});
function syncAnimationControls(){animationSelect.value=animation;transitionSelect.value=transitionMode;thicknessInput.value=thickness;q('[data-width-value]').textContent=thickness.toFixed(1)+' px';q('[data-animation-detail]').textContent=ANIMATIONS[animation][1];q('[data-demo]').setAttribute('aria-pressed',String(demo));root.dataset.animation=ANIMATIONS[animation][0];root.dataset.thickness=thickness;root.dataset.transition=transitionMode;}
animationSelect.onchange=()=>{animation=+animationSelect.value;pulses=[];if(animation!==17)excite(48,0);syncAnimationControls();save();};
transitionSelect.onchange=()=>{transitionMode=transitionSelect.value;syncAnimationControls();save();};
thicknessInput.oninput=()=>{thickness=+thicknessInput.value;syncAnimationControls();save();};
q('[data-hit]').onclick=()=>{if(animation===17)visualChord(1,demo);else excite(48,0);};qAll('[data-chord]').forEach(b=>b.onclick=()=>visualChord(+b.dataset.chord,demo));
q('[data-demo]').onclick=()=>{demo=!demo;if(demo){if(animation===17)visualChord(demoPolyphony,true);else excite(48,0);}else{pulses=[];for(const [key,t]of noteTrails)if(t.source==='d')noteTrails.delete(key);}syncAnimationControls();};
let paths=[],spans=[],anchors=[],segments=[],transition=null,lastDemo=0,renderTime=0,frameCount=0;
const clock=()=>performance.now()/1000,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,fract=x=>x-Math.floor(x),noise=k=>fract(Math.sin(k*127.1+31.7)*43758.5453),clamp=x=>Math.max(0,Math.min(1,x));
function prepare(p){
 const seg=[];let total=0;
 paths=p.paths.map((d,pathIndex)=>{
  let current,begin;const parts=[];
  const add=(a,b)=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>.001){seg.push({a,b,len,start:total,pathIndex});total+=len;}};
  for(const cmd of d.match(/[MLCZ][^MLCZ]*/g)){
   const op=cmd[0],n=(cmd.slice(1).match(/-?\d*\.?\d+/g)||[]).map(Number);
   if(op==='M'){current=n;begin=n;}
   else if(op==='L'){add(current,n);parts.push({a:current,b:n});current=n;}
   else if(op==='C'){const a=current,b=n.slice(0,2),c=n.slice(2,4),e=n.slice(4,6);let prev=a;for(let k=1;k<=8;k++){const t=k/8,u=1-t,next=[0,1].map(j=>u*u*u*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*e[j]);add(prev,next);prev=next;}current=e;}
   else if(op==='Z'){add(current,begin);current=begin;}
  }
  return {d,parts,cached:new Path2D(d)};
 });
 segments=seg;spans=paths.flatMap(p=>p.parts);
 let j=0;anchors=Array.from({length:Math.min(192,Math.max(48,Math.round(total/4)))},(_,i)=>{
  const arc=total*(i+.5)/Math.min(192,Math.max(48,Math.round(total/4)));while(j<seg.length-1&&seg[j].start+seg[j].len<arc)j++;
  const s=seg[j],t=clamp((arc-s.start)/s.len),tx=(s.b[0]-s.a[0])/s.len,ty=(s.b[1]-s.a[1])/s.len;
  return {x:s.a[0]+t*(s.b[0]-s.a[0]),y:s.a[1]+t*(s.b[1]-s.a[1]),tx,ty,nx:-ty,ny:tx,t:i/Math.min(192,Math.max(48,Math.round(total/4))),pathIndex:s.pathIndex};
 });
 root.dataset.anchorCount=anchors.length;powderCache=null;riceCache=null;
}
// Two native-size grey texture plates; generated only for a new shape/width.
let powderCache=null;
function bakePowder(){
 const key=pattern.key+'|'+thickness;if(powderCache?.key===key)return powderCache;
 const started=performance.now(),total=segments.at(-1).start+segments.at(-1).len,layers=[];
 for(let phase=0;phase<2;phase++){
  const image=document.createElement('canvas');image.width=320;image.height=160;const g=image.getContext('2d');g.lineCap='round';g.lineJoin='round';g.strokeStyle='#fff';
  // Grain positions are deterministic and laid down along arc length.
  const count=Math.min(1800,Math.round(total*1.4));let j=0;
  for(let i=0;i<count;i++){
   const seed=i*7+phase*19001,arc=(i+noise(seed))/count*total;
   while(j<segments.length-1&&segments[j].start+segments[j].len<arc)j++;
   const seg=segments[j],t=clamp((arc-seg.start)/seg.len),tx=(seg.b[0]-seg.a[0])/seg.len,ty=(seg.b[1]-seg.a[1])/seg.len;
   const offset=(noise(seed+1)+noise(seed+2)+noise(seed+3)-1.5)*(thickness+1.0),x=seg.a[0]+(seg.b[0]-seg.a[0])*t-ty*offset,y=seg.a[1]+(seg.b[1]-seg.a[1])*t+tx*offset,
    size=noise(seed+4)>.72?1:.65,alpha=(.35+.55*Math.exp(-Math.abs(offset)*.7))*(.45+.55*noise(seed+5));
   g.globalAlpha=alpha;g.fillStyle='#fff';g.fillRect(Math.round(x)-size/2,Math.round(y)-size/2,size,size);
  }
  layers.push(image);
 }
 powderCache={key,layers};root.dataset.textureBuildCount=String(+(root.dataset.textureBuildCount||0)+1);root.dataset.textureBuildMs=(performance.now()-started).toFixed(2);root.dataset.textureSize='320x160';root.dataset.textureCount='2';return powderCache;
}
function paintPowder(time,envelope,active){
 const cache=bakePowder(),mix=active&&!reduced?(.5+.5*Math.sin(time*5))*.78*envelope:0;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1-mix;ctx.drawImage(cache.layers[0],0,0);if(mix>.001){ctx.globalAlpha=mix;ctx.drawImage(cache.layers[1],0,0);}ctx.restore();
 strokeAll(paths,.7,Math.max(.45,thickness*.6));
}
function paintDetail(){
 const detail=q('[data-powder-detail]'),g=detail.getContext('2d'),a=anchor(Math.floor(anchors.length*.38)),x=Math.max(0,Math.min(240,a.x-40)),y=Math.max(0,Math.min(136,a.y-12));
 g.fillStyle='#000';g.fillRect(0,0,detail.width,detail.height);g.imageSmoothingEnabled=false;g.drawImage(canvas,x*3,y*3,240,72,0,0,detail.width,detail.height);
}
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

function excite(note,time){root.dataset.plucks=String(++pluckCount);if(!pattern||reduced)return;pulses.push({note,start:clock(),seed:pluckCount*19+note});if(pulses.length>8)pulses.shift();if(animation===17)addTrail(note);}
function strokeAll(items,alpha,width,dx=0,dy=0){if(alpha<=.005)return;ctx.save();ctx.translate(dx,dy);ctx.globalAlpha=alpha;ctx.strokeStyle='#fff';ctx.lineWidth=width;for(const p of items)ctx.stroke(p.cached);ctx.restore();}
function lineAt(a,alpha,width,length=2,offset=0){if(alpha<=.01)return;ctx.globalAlpha=clamp(alpha);ctx.strokeStyle='#fff';ctx.lineWidth=width;const x=a.x+a.nx*offset,y=a.y+a.ny*offset;ctx.beginPath();ctx.moveTo(x-a.tx*length/2,y-a.ty*length/2);ctx.lineTo(x+a.tx*length/2,y+a.ty*length/2);ctx.stroke();}
function grain(x,y,alpha,size=.65){ctx.globalAlpha=clamp(alpha);ctx.fillStyle='#fff';ctx.fillRect(x-size/2,y-size/2,size,size);}
function anchor(i){return anchors[((Math.floor(i)%anchors.length)+anchors.length)%anchors.length];}
function handAt(a,phase,pinch){
 ctx.save();ctx.translate(a.x+8,a.y-7-12*(1-phase));ctx.rotate(-.35);ctx.globalAlpha=.45*Math.sin(Math.PI*phase);ctx.strokeStyle='#fff';ctx.lineWidth=.7;
 ctx.beginPath();
 if(pinch){ctx.moveTo(7,-11);ctx.lineTo(1,-3);ctx.quadraticCurveTo(-2,1,0,3);ctx.moveTo(13,-8);ctx.lineTo(7,1);ctx.quadraticCurveTo(4,5,1,4);}
 else{ctx.moveTo(12,17);ctx.lineTo(6,9);ctx.quadraticCurveTo(2,8,0,4);ctx.lineTo(-4,-1);ctx.quadraticCurveTo(-6,-5,-3,-4);ctx.lineTo(2,0);ctx.lineTo(-1,-10);ctx.quadraticCurveTo(-1,-14,1,-11);ctx.lineTo(5,-3);ctx.lineTo(4,-14);ctx.quadraticCurveTo(6,-17,7,-12);ctx.lineTo(9,-3);ctx.lineTo(10,-11);ctx.quadraticCurveTo(12,-13,12,-9);ctx.lineTo(14,0);ctx.quadraticCurveTo(18,6,14,10);ctx.lineTo(20,15);}
 ctx.stroke();ctx.restore();
}
function renderEffect(time,events){
 let count=0;const latest=events.at(-1),age=latest?time-latest.start:99,e=latest?Math.exp(-age/1.5)*Math.min(1,age*12):0;
 if(!latest)return count;
 const seed=latest.seed,centre=fract(seed*.137+age*.19),dist=t=>{const d=Math.abs(t-centre);return Math.min(d,1-d);};
 // Light overlays use a bounded, precomputed set of marks; no screen-wide blur.
 if([2,4,5,10,11,15,16,17,18,19].includes(animation))for(let i=0;i<anchors.length;i++){
  const a=anchors[i],local=Math.exp(-Math.pow(dist(a.t),2)/.008),r=noise(seed+i),bright=animation===15?Math.exp(-Math.pow((a.y/160-fract(age*.35))/.13,2)):animation===16?Math.max(0,Math.sin(age*4+Math.floor((a.x>160?1:0)+(a.y>80?2:0))*Math.PI/2)):animation===17?(Math.sin(a.t*Math.PI*24-age*6)*.5+.5)**5:local;
  if(animation===2||animation===15||animation===16||animation===17)lineAt(a,e*bright,thickness+.35,3.5);
  if(animation===4&&local>.1)lineAt(a,e*local*.22,thickness+2.4,3);
  if(animation===5&&local>.05){lineAt(a,e*local*.36,Math.max(.5,thickness*.65),2.8,1+age*.6);lineAt(a,e*local*.2,Math.max(.5,thickness*.65),2.8,-1-age*.4);}
  if(animation===10&&i%6===0){grain(a.x+a.nx*(r-.5)*(thickness+1.5),a.y+a.ny*(r-.5)*(thickness+1.5),e*(.3+.7*r),.55);count++;}
  if(animation===11&&r>.78&&count<32){grain(a.x+a.nx*1.2,a.y+a.ny*1.2,e*(Math.sin(age*9+r*15)*.5+.5),.7);count++;}
  if(animation===18){const hit=events.reduce((s,p)=>Math.max(s,Math.exp(-(time-p.start)/2.6)*Math.exp(-Math.pow(Math.min(Math.abs(a.t-fract(p.seed*.137)),1-Math.abs(a.t-fract(p.seed*.137))),2)/.006)),0);lineAt(a,hit*.45,thickness+1,3);}
  if(animation===19)lineAt(a,e*local*.95,thickness+e*local*1.25,3.6);
 }
 if(animation===3){for(let j=0;j<4;j++){const d=pattern.dots[(seed+j*13)%pattern.dots.length];ctx.globalAlpha=e*.65;ctx.lineWidth=.6;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(d[0],d[1],pattern.dotRadius+1+age*.65,0,Math.PI*2);ctx.stroke();}}
 if([6,7,8,9,12,13,14].includes(animation)){
  const particles=animation===12?3:32;
  for(let i=0;i<particles;i++){
   const r=noise(seed+i*3),r2=noise(seed+i*3+1),r3=noise(seed+i*3+2),base=anchor((seed*7+i*.28)%anchors.length),phase=clamp(age/2.4);let a=base,x=a.x,y=a.y,alpha=e*(.35+.65*r),size=.75+.7*r2;
   if(animation===6){const local=(i%4)/4,a2=anchor((seed*7+local*20)%anchors.length);x=a2.x+(r-.5)*(5+17*phase);y=a2.y-Math.sin(Math.PI*phase)*(4+10*r2);alpha=Math.sin(Math.PI*phase)*(.4+.6*r);}
   if(animation===7){x+=(r-.5)*5*(1-phase);y-=12*(1-phase)**2;alpha=Math.sin(Math.PI*phase)*.8;}
   if(animation===8){a=anchor((centre-i*.003)*anchors.length);x=a.x+a.nx*(r-.5)*4;y=a.y+a.ny*(r-.5)*4;alpha=e*(1-i/particles);}
   if(animation===9){x+=(r-.5)*25*phase;y+=(r2-.5)*5*phase;}
   if(animation===12){a=anchor((centre+i/3)*anchors.length);x=a.x;y=a.y;size=1.1;alpha=e;}
   if(animation===13||animation===14){x+=(r-.5)*8*phase;y-=6*(1-phase);alpha=e*.8;}
   grain(x,y,alpha,size);count++;
  }
  if(animation===13||animation===14)handAt(anchor(seed*7),clamp(age/2.4),animation===14);
 }
 ctx.globalAlpha=1;return count;
}
function renderTransition(time){
 if(transitionMode==='grain'){if(reduced)transition=null;return 0;}
 if(!transition||transitionMode==='coupe'||reduced){transition=null;return 0;}
 const t=clamp((time-transition.start)/(transitionMode==='poudre'?1.1:.65));if(t>=1){transition=null;return 0;}const fade=1-t;
 if(transitionMode==='poudre'){strokeAll(transition.paths,.28*fade,thickness+.5);if(transition.powder){ctx.save();ctx.globalAlpha=.8*fade;ctx.drawImage(transition.powder[0],0,-4*t);ctx.restore();}}
 if(transitionMode==='fondu')strokeAll(transition.paths,.35*fade,thickness);
 if(transitionMode==='relais')strokeAll(transition.paths,.23*fade*(.5+.5*Math.cos(t*Math.PI)),thickness);
 let count=0;
 if(transitionMode==='poudre'||transitionMode==='migration')for(let i=0;i<16;i++){
  const a=transition.anchors[(i*17)%transition.anchors.length],b=anchor(i*17),r=noise(i+transition.seed);let x,y;
  if(transitionMode==='migration'){x=a.x+(b.x-a.x)*t;y=a.y+(b.y-a.y)*t;}else{x=a.x+(r-.5)*9*t;y=a.y-7*t*r;}
  grain(x,y,fade*.85,transitionMode==='poudre'?1:.6);count++;
 }
 ctx.globalAlpha=1;return count;
}
function draw(stamp=0){
 if(root.isConnected)requestAnimationFrame(draw);else{panic();ac?.close();worker.terminate();return;}
 if(stamp-renderTime<50)return;renderTime=stamp;frameCount++;
 ctx.setTransform(3,0,0,3,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,320,160);
 if(!pattern)return;const time=clock();if(demo&&animation!==17&&!reduced&&time-lastDemo>1.5){lastDemo=time;excite(48+(pluckCount%4)*5,0);}
 pulses=pulses.filter(p=>time-p.start<3.8);const events=reduced?[]:pulses,latest=events.at(-1),age=latest?time-latest.start:99,e=latest?Math.exp(-age/1.5)*Math.min(1,age*12):0;
 ctx.lineCap='round';ctx.lineJoin='round';
 const luminance=!events.length?1:animation===0?.65+.35*e*(.5+.5*Math.sin(age*3)):animation===1?.58+.42*Math.exp(-age*2):[2,15,16,17].includes(animation)?.62:1;
 const transitionAge=transition?clamp((time-transition.start)/.65):1;
 let activeHarmonics=0;if(animation===17)activeHarmonics=drawHarmonicRice(time);else if([6,7,8,9,10].includes(animation))paintPowder(time,e,events.length>0);else strokeAll(paths,transition&&transitionMode==='relais'?.62+.38*transitionAge:luminance,thickness);
 const effectCount=animation===17?0:renderEffect(time,events),transitionCount=renderTransition(time);
 ctx.globalAlpha=1;ctx.fillStyle='#fff';if(points.checked)for(const [x,y]of pattern.dots)ctx.fillRect(Math.floor(x),Math.floor(y),1,1);if(transitionMode==='grain'&&!reduced)replaceByGrain(time);
 Object.assign(root.dataset,{frameCount,playing:animation===17?activeHarmonics>0:events.length>0,vibrating:animation===17?activeHarmonics:events.length,pointsFixed:'true',complete:'true',ambient:'off',particleCount:effectCount+transitionCount,transitionActive:!!transition,renderFps:20});paintDetail();
}
syncAnimationControls();

window.addEventListener('openai:set_globals',e=>{const s=e.detail?.globals?.widgetState;if(s?.privateContent?.version===29){const before=values.join(',');restore(s);sync(before!==values.join(','));syncAnimationControls();}});sync();requestAnimationFrame(draw);
})();
