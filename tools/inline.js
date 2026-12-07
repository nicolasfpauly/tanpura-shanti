(()=>{
const root=document.getElementById('rg-instrument'),q=s=>root.querySelector(s);
const names=['PLUCK','JAWARI','BODY','RING'],fr=['Pincement','Jawari','Corps','Résonance'],colors=['#55aafa','#7bce89','#eeeade','#f5a354'];
const defaults=[13500,14500,11000,19000];let values=defaults.slice();
const saved=window.openai?.widgetState?.modelContent?.controls;if(Array.isArray(saved)&&saved.length===4&&saved.every(x=>Number.isInteger(x)&&x>=0&&x<=32767))values=saved.slice();
const bytes=Uint8Array.from(atob('__WASM_BASE64__'),c=>c.charCodeAt(0));
const workletCode=__WORKLET_SOURCE__;
let ac,worklet,ui,energy=0,tick=0,octave=48,starting=false;
const status=q('[role=status]'),els=[],cv=q('canvas'),ctx=cv.getContext('2d');ctx.scale(3,3);
for(let i=0;i<4;i++){
 const l=document.createElement('label');l.style.setProperty('--c',colors[i]);
 const name=document.createElement('span');name.textContent=fr[i];const pot=document.createElement('span');pot.className='rg-knob cursor-interaction';pot.setAttribute('aria-hidden','true');
 const input=document.createElement('input');input.type='range';input.min=0;input.max=32767;input.value=values[i];input.setAttribute('aria-label',fr[i]);input.className='cursor-interaction';const out=document.createElement('output');l.append(name,pot,out,input);q('.rg-controls').append(l);els.push({l,input,out});
 input.oninput=()=>{values[i]=+input.value;sync();};input.onchange=save;
 pot.onpointerdown=e=>{e.preventDefault();pot.setPointerCapture(e.pointerId);const y=e.clientY,start=values[i];pot.onpointermove=m=>{values[i]=Math.max(0,Math.min(32767,start+Math.round((y-m.clientY)*180)));sync();};};
 pot.onpointerup=()=>{pot.onpointermove=null;save();};pot.onpointercancel=()=>pot.onpointermove=null;
}
function save(){window.openai?.setWidgetState?.({modelContent:{controls:values.slice(),labels:fr},privateContent:null})?.catch(()=>{});}
function sync(){els.forEach(({l,input,out},i)=>{input.value=values[i];l.style.setProperty('--angle',`${-135+values[i]/32767*270}deg`);out.value=Math.round(values[i]/32767*100);});worklet?.port.postMessage({type:'controls',values});}
sync();
const wasmReady=WebAssembly.instantiate(bytes,{}).then(({instance})=>{ui=instance.exports;});
wasmReady.catch(e=>status.textContent='Chargement du moteur impossible : '+e.message);
async function start(){if(starting)return;starting=true;
 try{await wasmReady;if(!ac){ac=new AudioContext({sampleRate:44100});const u=URL.createObjectURL(new Blob([workletCode],{type:'text/javascript'}));try{await ac.audioWorklet.addModule(u);}finally{URL.revokeObjectURL(u);}
 worklet=new AudioWorkletNode(ac,'tanpura',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});await new Promise((resolve,reject)=>{worklet.port.onmessage=({data:m})=>{if(m.type==='ready')resolve();if(m.type==='error')reject(Error(m.message));if(m.type==='energy')energy=m.value;};worklet.port.postMessage({type:'init',bytes});});
 const volume=ac.createGain();volume.gain.value=.6;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=10;worklet.connect(volume).connect(limiter).connect(ac.destination);sync();}
 await ac.resume();q('[data-action=start]').textContent='Son activé';status.textContent='Chaque touche pince une corde. Maintiens-la pour laisser résonner ; tourne les quatre réglages.';
 }catch(e){status.textContent='Audio indisponible : '+e.message;if(ac){await ac.close().catch(()=>{});ac=null;worklet=null;}}finally{starting=false;}}
q('[data-action=start]').onclick=start;const down=new Map();
function panic(){worklet?.port.postMessage({type:'panic'});energy=0;for(const el of root.querySelectorAll('.rg-down'))el.classList.remove('rg-down');down.clear();}
q('[data-action=stop]').onclick=panic;
for(const [id,v] of Object.entries({natural:[13500,14500,11000,19000],metal:[27000,29000,30000,26000],drone:[18000,27000,32767,32767]}))q(`[data-action=${id}]`).onclick=()=>{values=v.slice();sync();save();};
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
function draw(){tick++;energy*=.99;ctx.fillStyle='#030503';ctx.fillRect(0,0,320,160);ctx.font='7px monospace';ctx.textBaseline='top';
 for(let i=0;i<4;i++){ctx.fillStyle=colors[i];ctx.fillText(names[i],12+i*79,7);ctx.fillText(String(Math.round(values[i]/32767*100)).padStart(2,'0'),12+i*79,18);}
 ctx.fillStyle='#adb6a0';for(let y=-2;y<=2;y++)for(let x=-4;x<=4;x++)if(Math.abs(x)+Math.abs(y)<5){ctx.beginPath();ctx.arc(160+x*19,88+y*18,.8,0,Math.PI*2);ctx.fill();}
 if(ui){const ptr=ui.drawing(...values,reduced?0:Math.round(energy),reduced?0:tick),pts=new Int32Array(ui.memory.buffer,ptr,4*193*2);
 for(let p=0;p<4;p++){ctx.beginPath();for(let i=0;i<=192;i++){const n=(p*193+i)*2,x=pts[n]/1024,y=pts[n+1]/1024;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.strokeStyle='#030503';ctx.lineWidth=2.3;ctx.stroke();ctx.strokeStyle=colors[p];ctx.lineWidth=.65;ctx.stroke();}}
 ctx.fillStyle='#a6ae9c';ctx.font='6px monospace';ctx.fillText('TANPURA',12,148);ctx.fillText('RANGOLI / 01',254,148);
 if(root.isConnected)requestAnimationFrame(draw);else{panic();ac?.close();}
}draw();
})();
