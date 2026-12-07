(()=>{
const root=document.getElementById('rg-instrument-v5'),q=s=>root.querySelector(s);
const names=['PLUCK','JAWARI','BODY','RING'],fr=['Pincement','Jawari','Corps','Résonance'],visualNames=['Matrice','Croisements','Boucles','Courbure'],colors=['#55aafa','#7bce89','#eeeade','#f5a354'];
const defaults=[16384,16384,16384,16384];let values=defaults.slice();
const saved=window.openai?.widgetState?.modelContent?.controls;if(window.openai?.widgetState?.modelContent?.version===2&&Array.isArray(saved)&&saved.length===4&&saved.every(x=>Number.isInteger(x)&&x>=0&&x<=32767))values=saved.slice();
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
function save(){window.openai?.setWidgetState?.({modelContent:{version:2,controls:values.slice(),bipolar:values.map(x=>Math.round(x/32767*200-100)),labels:fr,visualLabels:visualNames},privateContent:null})?.catch(()=>{});}
function sync(){els.forEach(({l,input,out},i)=>{input.value=Math.round(values[i]/32767*200-100);input.setAttribute('aria-valuetext',String(input.value));l.style.setProperty('--angle',`${-135+values[i]/32767*270}deg`);const n=Math.round(values[i]/32767*200-100);out.value=(n>0?'+':'')+n;});worklet?.port.postMessage({type:'controls',values});requestPattern();}
sync();
const wasmReady=WebAssembly.instantiate(bytes,{}).then(({instance})=>{ui=instance.exports;});
wasmReady.catch(e=>status.textContent='Chargement du moteur impossible : '+e.message);
async function start(){if(starting)return;starting=true;
 try{await wasmReady;if(!ac){ac=new AudioContext({sampleRate:44100});const u=URL.createObjectURL(new Blob([workletCode],{type:'text/javascript'}));try{await ac.audioWorklet.addModule(u);}finally{URL.revokeObjectURL(u);}
 worklet=new AudioWorkletNode(ac,'tanpura',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});await new Promise((resolve,reject)=>{worklet.port.onmessage=({data:m})=>{if(m.type==='ready')resolve();if(m.type==='error')reject(Error(m.message));if(m.type==='energy')energy=m.value;};worklet.port.postMessage({type:'init',bytes});});
 const volume=ac.createGain();volume.gain.value=.6;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=10;worklet.connect(volume).connect(limiter).connect(ac.destination);sync();}
 await ac.resume();q('[data-action=start]').textContent='Son activé';status.textContent='Le kolam reste complet. Les potards changent sa topologie ; le son le fait légèrement vibrer.';
 }catch(e){status.textContent='Audio indisponible : '+e.message;if(ac){await ac.close().catch(()=>{});ac=null;worklet=null;}}finally{starting=false;}}
q('[data-action=start]').onclick=start;const down=new Map();
function panic(){worklet?.port.postMessage({type:'panic'});energy=0;for(const el of root.querySelectorAll('.rg-down'))el.classList.remove('rg-down');down.clear();}
q('[data-action=stop]').onclick=panic;
for(const [id,v] of Object.entries({natural:[16384,16384,16384,16384],metal:[32767,32767,31000,32767],drone:[4000,1600,2400,0]}))q(`[data-action=${id}]`).onclick=()=>{values=v.slice();sync();save();};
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
let serial=0,busy=false,latestKey='',pending=false,pattern=null,lastFrame=0,activity=0;
function sendPattern(){if(busy)return;busy=true;pending=false;patternWorker.postMessage({id:++serial,values:values.slice()});}
requestPattern=()=>{latestKey=values.join(',');pending=true;sendPattern();};
patternWorker.onmessage=({data:m})=>{
 busy=false;if(m.error){status.textContent='Erreur de génération : '+m.error;return;}
 if(m.key===latestKey){
  pattern=m;ink.fillStyle='#000';ink.fillRect(0,0,320,160);ink.strokeStyle='#fff';ink.lineWidth=m.width;ink.lineCap='round';ink.lineJoin='round';
  for(const d of m.paths)ink.stroke(new Path2D(d));
  dotInk.clearRect(0,0,320,160);dotInk.fillStyle='#fff';dotInk.beginPath();for(const [x,y] of m.dots){dotInk.moveTo(x+m.dotRadius,y);dotInk.arc(x,y,m.dotRadius,0,Math.PI*2);}dotInk.fill();
  q('.rg-pattern-stats').textContent=`${m.cols} × ${m.rows} · ${m.dots.length} points · ${m.loops} boucle${m.loops>1?'s':''} · ${m.crossings} croisements`;
  root.dataset.grid=m.n;root.dataset.columns=m.cols;root.dataset.rows=m.rows;root.dataset.dots=m.dots.length;root.dataset.loops=m.loops;root.dataset.crossings=m.crossings;root.dataset.segments=m.segments;root.dataset.complete='true';root.dataset.patternKey=m.key;root.dataset.paths=m.paths.length;
 }
 if(pending||m.key!==latestKey)sendPattern();
};
patternWorker.onerror=e=>{status.textContent='Génération indisponible : '+e.message;};
requestPattern();
function draw(now){
 const dt=Math.min(.05,(now-lastFrame)/1000||.016);lastFrame=now;activity+=(Math.min(1,energy/7000)-activity)*.1;energy*=.995;
 ctx.fillStyle='#000';ctx.fillRect(0,0,320,160);
 if(pattern){
  if(reduced||activity<.005)ctx.drawImage(cache,0,0,320,160);
  else{
   const amplitude=Math.min(.32,activity*.32),t=now*.001;
   // Rigid-width raster bands give a sub-pixel transverse string vibration.
   // The entire finished drawing is always present; no stroke-reveal or tip.
   for(let y=0;y<160;y+=2){const dx=amplitude*Math.sin(y*.13-t*31)*Math.sin(Math.PI*y/160);ctx.drawImage(cache,0,y*3,960,6,dx,y,320,2);}
  }
  ctx.drawImage(dotCache,0,0,320,160);
 }
 if(root.isConnected)requestAnimationFrame(draw);else{panic();ac?.close();patternWorker.terminate();}
}requestAnimationFrame(draw);
window.addEventListener('openai:set_globals',event=>{const m=event.detail?.globals?.widgetState?.modelContent;if(m?.version===2&&Array.isArray(m.controls)&&m.controls.length===4&&m.controls.every(x=>Number.isInteger(x)&&x>=0&&x<=32767)){values=m.controls.slice();sync();}});
})();
