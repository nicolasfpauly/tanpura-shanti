const names=['PLUCK','JAWARI','BODY','RING'],fr=['Pincement','Jawari','Corps','Résonance'];
const colors=['#55aafa','#7bce89','#eeeade','#f5a354'];let values=[13500,14500,11000,19000];
const cv=document.querySelector('canvas'),ctx=cv.getContext('2d');ctx.scale(3,3);
const status=document.querySelector('#status');let ac,worklet,ui,bytes,energy=0,tick=0,octave=48,starting=false;
const els=[];
for(let i=0;i<4;i++){
 const l=document.createElement('label');l.style.setProperty('--c',colors[i]);l.innerHTML=`<span>${fr[i]}</span><span class="knob"></span><input aria-label="${fr[i]}" type="range" min="0" max="32767" value="${values[i]}"><output></output>`;
 document.querySelector('#controls').append(l);const input=l.querySelector('input');els.push({l,input,out:l.querySelector('output')});input.oninput=()=>{values[i]=+input.value;sync();};
}
function sync(){els.forEach(({l,input,out},i)=>{input.value=values[i];l.style.setProperty('--angle',`${-135+values[i]/32767*270}deg`);out.value=Math.round(values[i]/32767*100);});worklet?.port.postMessage({type:'controls',values});}
sync();
const wasmReady=(async()=>{bytes=await(await fetch('engine.wasm')).arrayBuffer();ui=(await WebAssembly.instantiate(bytes,{})).instance.exports;})();
wasmReady.catch(e=>status.textContent='Erreur de chargement du moteur : '+e.message);
async function start(){
 if(starting)return;starting=true;
 try{await wasmReady;if(!ac){ac=new AudioContext({sampleRate:44100});await ac.audioWorklet.addModule('audio.js');worklet=new AudioWorkletNode(ac,'tanpura',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});
 await new Promise((resolve,reject)=>{worklet.port.onmessage=({data:m})=>{if(m.type==='ready')resolve();if(m.type==='error')reject(Error(m.message));if(m.type==='energy')energy=m.value;};worklet.port.postMessage({type:'init',bytes});});
 const volume=ac.createGain();volume.gain.value=.6;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=10;worklet.connect(volume).connect(limiter).connect(ac.destination);sync();}
 await ac.resume();document.querySelector('#start').textContent='Son activé';status.textContent='Joue au clavier affiché ou avec A W S E D F T G Y H U J K. Octave : Z / X. Résonance libre tant que la touche reste tenue.';
 }catch(e){status.textContent='Audio indisponible : '+e.message;}finally{starting=false;}
}
document.querySelector('#start').onclick=start;
function panic(){worklet?.port.postMessage({type:'panic'});energy=0;for(const el of document.querySelectorAll('.down'))el.classList.remove('down');down.clear();}
document.querySelector('#stop').onclick=panic;
for(const [id,v] of Object.entries({natural:[13500,14500,11000,19000],metal:[27000,29000,30000,26000],drone:[18000,27000,32767,32767]}))document.querySelector('#'+id).onclick=()=>{values=v.slice();sync();};
const down=new Map();
function on(note,el){if(ac?.state!=='running')return;worklet.port.postMessage({type:'note',note});el?.classList.add('down');}
function off(note,el){worklet?.port.postMessage({type:'off',note});el?.classList.remove('down');}
const keys=[];
for(let i=0;i<25;i++){
 const black=[1,3,6,8,10].includes(i%12),el=document.createElement('button');el.className='key'+(black?' black':'');el.textContent=i%12===0?'DO':'';el.setAttribute('aria-label',`Note MIDI ${48+i}`);keys.push(el);document.querySelector('#keyboard').append(el);
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(ac?.state==='running'){on(48+i,el);down.set(e.pointerId,48+i);}else status.textContent='Clique d’abord sur « Activer le son ».';};
 const release=e=>{const note=down.get(e.pointerId);if(note!==undefined){off(note,el);down.delete(e.pointerId);}};el.onpointerup=release;el.onpointercancel=release;el.onlostpointercapture=release;
}
const keymap={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12};
window.onkeydown=e=>{if(e.target.matches('input,textarea')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(k==='z'){octave=Math.max(24,octave-12);return;}if(k==='x'){octave=Math.min(84,octave+12);return;}if(k==='Escape'){panic();return;}if(k in keymap&&ac?.state==='running'){e.preventDefault();const note=octave+keymap[k];down.set(k,note);on(note,keys[note-48]);}};
window.onkeyup=e=>{const k=e.key.toLowerCase(),note=down.get(k);if(note!==undefined){off(note,keys[note-48]);down.delete(k);}};
window.onblur=panic;document.addEventListener('visibilitychange',()=>{if(document.hidden)panic();});
function draw(){
 tick++;energy*=.99;ctx.fillStyle='#030503';ctx.fillRect(0,0,320,160);ctx.font='7px monospace';ctx.textBaseline='top';
 for(let i=0;i<4;i++){ctx.fillStyle=colors[i];ctx.fillText(names[i],12+i*79,7);ctx.fillText(String(Math.round(values[i]/32767*100)).padStart(2,'0'),12+i*79,18);}
 ctx.fillStyle='#adb6a0';for(let y=-2;y<=2;y++)for(let x=-4;x<=4;x++)if(Math.abs(x)+Math.abs(y)<5){ctx.beginPath();ctx.arc(160+x*19,88+y*18,.8,0,Math.PI*2);ctx.fill();}
 if(ui){const p=ui.drawing(...values,Math.round(energy),tick),pts=new Int32Array(ui.memory.buffer,p,4*193*2);
  for(let path=0;path<4;path++){
   ctx.beginPath();for(let i=0;i<=192;i++){const n=(path*193+i)*2,x=pts[n]/1024,y=pts[n+1]/1024;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.strokeStyle='#030503';ctx.lineWidth=2.5;ctx.stroke();ctx.strokeStyle=path===2?'#e4e8d8':colors[path];ctx.lineWidth=.65;ctx.stroke();
  }
 }
 ctx.fillStyle='#a6ae9c';ctx.font='6px monospace';ctx.fillText('TANPURA',12,148);ctx.fillText('RANGOLI / 01',254,148);
 requestAnimationFrame(draw);
}draw();
