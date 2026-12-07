(()=>{
const root=document.getElementById('rg-instrument-v7'),q=s=>root.querySelector(s);
const names=['PLUCK','JAWARI','BODY','RING'],fr=['Pincement','Jawari','Corps','Résonance'],visualNames=['Matrice','Croisements','Silhouette','Tension'],colors=['#55aafa','#7bce89','#eeeade','#f5a354'];
const defaults=[16384,16384,16384,16384];let values=defaults.slice();
const saved=window.openai?.widgetState?.modelContent?.controls;if(window.openai?.widgetState?.modelContent?.version===4&&Array.isArray(saved)&&saved.length===4&&saved.every(x=>Number.isInteger(x)&&x>=0&&x<=32767))values=saved.slice();
const bytes=Uint8Array.from(atob('__WASM_BASE64__'),c=>c.charCodeAt(0));
const workletCode=__WORKLET_SOURCE__;
let ac,worklet,ui,energy=0,tick=0,octave=48,starting=false;
const status=q('[role=status]'),els=[],cv=q('canvas'),ctx=cv.getContext('2d');ctx.scale(3,3);let requestPattern=()=>{};
for(let i=0;i<4;i++){
 const l=document.createElement('label');l.style.setProperty('--c',colors[i]);
 const name=document.createElement('span');name.textContent=visualNames[i];const audioName=document.createElement('small');audioName.textContent=fr[i];const pot=document.createElement('span');pot.className='rg-knob cursor-interaction';pot.setAttribute('aria-hidden','true');
 const input=document.createElement('input');input.type='range';input.min=-100;input.max=100;input.step=1;input.value=Math.round(values[i]/32767*200-100);input.setAttribute('aria-label',visualNames[i]);input.className='cursor-interaction';const out=document.createElement('output');l.append(name,audioName,pot,out,input);q('.rg-controls').append(l);els.push({l,input,out});
 input.oninput=()=>{values[i]=Math.round((+input.value+100)/200*32767);sync();};input.onchange=save;
 pot.onpointerdown=e=>{e.preventDefault();pot.setPointerCapture(e.pointerId);const y=e.clientY,start=values[i];pot.onpointermove=m=>{values[i]=Math.max(0,Math.min(32767,start+Math.round((y-m.clientY)*180)));sync();};};
 pot.ondblclick=()=>{values[i]=16384;sync();save();};
 pot.onpointerup=()=>{pot.onpointermove=null;save();};pot.onpointercancel=()=>pot.onpointermove=null;
}
function save(){window.openai?.setWidgetState?.({modelContent:{version:4,controls:values.slice(),bipolar:values.map(x=>Math.round(x/32767*200-100)),labels:fr,visualLabels:visualNames},privateContent:null})?.catch(()=>{});}
function sync(){els.forEach(({l,input,out},i)=>{input.value=Math.round(values[i]/32767*200-100);input.setAttribute('aria-valuetext',String(input.value));l.style.setProperty('--angle',`${-135+values[i]/32767*270}deg`);const n=Math.round(values[i]/32767*200-100);out.value=(n>0?'+':'')+n;});worklet?.port.postMessage({type:'controls',values});requestPattern();}
sync();
const wasmReady=WebAssembly.instantiate(bytes,{}).then(({instance})=>{ui=instance.exports;});
wasmReady.catch(e=>status.textContent='Chargement du moteur impossible : '+e.message);
async function start(){if(starting)return;starting=true;
 try{await wasmReady;if(!ac){ac=new AudioContext({sampleRate:44100});const u=URL.createObjectURL(new Blob([workletCode],{type:'text/javascript'}));try{await ac.audioWorklet.addModule(u);}finally{URL.revokeObjectURL(u);}
 worklet=new AudioWorkletNode(ac,'tanpura',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});await new Promise((resolve,reject)=>{worklet.port.onmessage=({data:m})=>{if(m.type==='ready')resolve();if(m.type==='error')reject(Error(m.message));if(m.type==='energy')energy=m.value;if(m.type==='pluck')excite(m.note,m.audioTime);};worklet.port.postMessage({type:'init',bytes});});
 const volume=ac.createGain();volume.gain.value=.6;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=10;worklet.connect(volume).connect(limiter).connect(ac.destination);sync();}
 await ac.resume();q('[data-action=start]').textContent='Son activé';status.textContent='Croisements compose les espaces. Tension −100 : treillis droit. Chaque note pince un tronçon local.';
 }catch(e){status.textContent='Audio indisponible : '+e.message;if(ac){await ac.close().catch(()=>{});ac=null;worklet=null;}}finally{starting=false;}}
q('[data-action=start]').onclick=start;const down=new Map();
function panic(){worklet?.port.postMessage({type:'panic'});energy=0;pulses=[];for(const el of root.querySelectorAll('.rg-down'))el.classList.remove('rg-down');down.clear();}
q('[data-action=stop]').onclick=panic;
for(const [id,v] of Object.entries({natural:[16384,16384,16384,16384],airy:[22937,2458,6553,20479],metal:[32767,32767,31000,32767],drone:[4000,1600,2400,0]}))q(`[data-action=${id}]`).onclick=()=>{values=v.slice();sync();save();};
function on(note,el){if(ac?.state!=='running')return;worklet.port.postMessage({type:'note',note});el?.classList.add('rg-down');}
function off(note,el){worklet?.port.postMessage({type:'off',note});el?.classList.remove('rg-down');}
const keys=[];
for(let i=0;i<25;i++){const black=[1,3,6,8,10].includes(i%12),el=document.createElement('button');el.type='button';el.className='rg-key cursor-interaction'+(black?' rg-black':'');el.textContent=i%12===0?'DO':'';el.setAttribute('aria-label',`Note MIDI ${48+i}`);keys.push(el);q('.rg-keyboard').append(el);
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(ac?.state==='running'){on(48+i,el);down.set(e.pointerId,48+i);}else status.textContent='Active le son avant de jouer.';};
 const release=e=>{const note=down.get(e.pointerId);if(note!==undefined){off(note,el);down.delete(e.pointerId);}};el.onpointerup=release;el.onpointercancel=release;el.onlostpointercapture=release;
 // Keyboard activation of an accessible note button.
 el.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();on(48+i,el);}};el.onkeyup=e=>{if(e.key===' '||e.key==='Enter')off(48+i,el);};
}
const keymap={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12};
window.addEventListener('keydown',e=>{if(e.target.matches('input,textarea')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(k==='z'){octave=Math.max(24,octave-12);return;}if(k==='x'){octave=Math.min(84,octave+12);return;}if(k==='Escape'){panic();return;}if(k in keymap&&ac?.state==='running'){e.preventDefault();const note=octave+keymap[k];down.set(k,note);on(note,keys[note-48]);}});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase(),note=down.get(k);if(note!==undefined){off(note,keys[note-48]);down.delete(k);}});
window.addEventListener('blur',panic);document.addEventListener('visibilitychange',()=>{if(document.hidden)panic();});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cache=document.createElement('canvas');cache.width=960;cache.height=480;const ink=cache.getContext('2d');ink.scale(3,3);const dotCache=document.createElement('canvas');dotCache.width=960;dotCache.height=480;const dotInk=dotCache.getContext('2d');dotInk.scale(3,3);
const workerUrl=URL.createObjectURL(new Blob([__KOLAM_WORKER_SOURCE__],{type:'text/javascript'})),patternWorker=new Worker(workerUrl);URL.revokeObjectURL(workerUrl);
let serial=0,busy=false,latestKey='',pending=false,pattern=null,lastFrame=0,activity=0;let pulses=[],pluckNumber=0;
// Only one physical span moves per pluck. Its anchors and all grid points stay fixed.
function pointOnSpan(span,t){
 const p=span.p;
 if(span.op==='L')return [p[0][0]+t*(p[1][0]-p[0][0]),p[0][1]+t*(p[1][1]-p[0][1])];
 const u=1-t;return [0,1].map(i=>u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i]);
}
function vibratingPoint(span,t,age,tension,spacing,strength){
 const p=pointOnSpan(span,t),before=pointOnSpan(span,Math.max(0,t-.002)),after=pointOnSpan(span,Math.min(1,t+.002)),dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
 const u=(tension+1)/2,a=pointOnSpan(span,0),b=pointOnSpan(span,1),length=Math.hypot(b[0]-a[0],b[1]-a[1]),amplitude=Math.min(3.4,spacing*.17,length*.18)*(1-u*.62)*strength;
 const envelope=Math.sin(Math.PI*t)**2*Math.exp(-age*(2.2+u*4.8));
 const wave=.72*Math.sin(2*Math.PI*((1.5+u*2.5)*t-(7+u*12)*age))+.28*Math.sin(Math.PI*t)*Math.cos(age*11);
 const d=amplitude*envelope*wave;
 return [p[0]-dy/len*d,p[1]+dx/len*d];
}

function excite(note,time){if(!pattern||reduced||!pattern.spans.length)return;const i=((note-24)*17+pluckNumber++*7+pattern.spans.length*10)%pattern.spans.length;pulses.push({span:pattern.spans[i],start:time,strength:1});if(pulses.length>6)pulses.shift();}

function sendPattern(){if(busy)return;busy=true;pending=false;patternWorker.postMessage({id:++serial,values:values.slice()});}
requestPattern=()=>{latestKey=values.join(',');pending=true;sendPattern();};
patternWorker.onmessage=({data:m})=>{
 busy=false;if(m.error){status.textContent='Erreur de génération : '+m.error;return;}
 if(m.key===latestKey){
  pattern=m;pulses=[];ink.fillStyle='#000';ink.fillRect(0,0,320,160);ink.strokeStyle='#fff';ink.lineWidth=m.width;ink.lineCap=m.rectilinear?'butt':'round';ink.lineJoin=m.rectilinear?'miter':'round';
  for(const d of m.paths)ink.stroke(new Path2D(d));
  dotInk.clearRect(0,0,320,160);dotInk.fillStyle='#fff';dotInk.beginPath();for(const [x,y] of m.dots){dotInk.moveTo(x+m.dotRadius,y);dotInk.arc(x,y,m.dotRadius,0,Math.PI*2);}dotInk.fill();
  q('.rg-pattern-stats').textContent=`${m.cols} × ${m.rows} · ${m.arrangement} · ${m.loops} boucle${m.loops>1?'s':''} · ${m.crossings} croisements`;
  root.dataset.arrangement=m.arrangement;root.dataset.rectilinear=String(m.rectilinear);root.dataset.symmetric=String(m.symmetric);root.dataset.symmetry=m.symmetry;root.dataset.silhouette=m.silhouette;root.dataset.grid=m.n;root.dataset.columns=m.cols;root.dataset.rows=m.rows;root.dataset.dots=m.dots.length;root.dataset.loops=m.loops;root.dataset.crossings=m.crossings;root.dataset.segments=m.segments;root.dataset.complete='true';root.dataset.patternKey=m.key;root.dataset.paths=m.paths.length;
 }
 if(pending||m.key!==latestKey)sendPattern();
};
patternWorker.onerror=e=>{status.textContent='Génération indisponible : '+e.message;};
requestPattern();
function draw(now){
 ctx.fillStyle='#000';ctx.fillRect(0,0,320,160);
 if(pattern){
  ctx.drawImage(cache,0,0,320,160);
  const time=ac?.currentTime||0,tension=values[3]/16383.5-1;
  pulses=pulses.filter(p=>time-p.start<1.8);
  for(const pulse of pulses){const age=Math.max(0,time-pulse.start);if(age>1.7)continue;
   const span=pulse.span;
   // Clear only the middle of this span; do not erase its anchored junctions.
   ctx.strokeStyle='#000';ctx.lineWidth=pattern.width+1.3;ctx.lineCap='round';ctx.beginPath();
   for(let i=1;i<32;i++){const p=pointOnSpan(span,i/32);i===1?ctx.moveTo(...p):ctx.lineTo(...p);}ctx.stroke();
   ctx.strokeStyle='#fff';ctx.lineWidth=pattern.width;ctx.beginPath();
   for(let i=0;i<=48;i++){const p=vibratingPoint(span,i/48,age,tension,pattern.geometry.u,pulse.strength);i?ctx.lineTo(...p):ctx.moveTo(...p);}ctx.stroke();
  }
  ctx.drawImage(dotCache,0,0,320,160);root.dataset.vibrating=pulses.length;root.dataset.locality='anchored-spans';
 }
 if(root.isConnected)requestAnimationFrame(draw);else{panic();ac?.close();patternWorker.terminate();}
}requestAnimationFrame(draw);
window.addEventListener('openai:set_globals',event=>{const m=event.detail?.globals?.widgetState?.modelContent;if(m?.version===4&&Array.isArray(m.controls)&&m.controls.length===4&&m.controls.every(x=>Number.isInteger(x)&&x>=0&&x<=32767)){values=m.controls.slice();sync();}});
})();
