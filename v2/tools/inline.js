(()=>{
const root=document.getElementById('rg-instrument-v2'),q=s=>root.querySelector(s);
const names=['PLUCK','JAWARI','BODY','RING'],fr=['Pincement','Jawari','Corps','Résonance'],colors=['#55aafa','#7bce89','#eeeade','#f5a354'];
const defaults=[16384,16384,16384,16384];let values=defaults.slice();
const saved=window.openai?.widgetState?.modelContent?.controls;if(window.openai?.widgetState?.modelContent?.version===2&&Array.isArray(saved)&&saved.length===4&&saved.every(x=>Number.isInteger(x)&&x>=0&&x<=32767))values=saved.slice();
const bytes=Uint8Array.from(atob('__WASM_BASE64__'),c=>c.charCodeAt(0));
const workletCode=__WORKLET_SOURCE__;
let ac,worklet,ui,energy=0,tick=0,octave=48,starting=false;
const status=q('[role=status]'),els=[],cv=q('canvas'),ctx=cv.getContext('2d');ctx.scale(3,3);
for(let i=0;i<4;i++){
 const l=document.createElement('label');l.style.setProperty('--c',colors[i]);
 const name=document.createElement('span');name.textContent=fr[i];const pot=document.createElement('span');pot.className='rg-knob cursor-interaction';pot.setAttribute('aria-hidden','true');
 const input=document.createElement('input');input.type='range';input.min=-100;input.max=100;input.step=1;input.value=Math.round(values[i]/32767*200-100);input.setAttribute('aria-label',fr[i]);input.className='cursor-interaction';const out=document.createElement('output');l.append(name,pot,out,input);q('.rg-controls').append(l);els.push({l,input,out});
 input.oninput=()=>{values[i]=Math.round((+input.value+100)/200*32767);sync();};input.onchange=save;
 pot.onpointerdown=e=>{e.preventDefault();pot.setPointerCapture(e.pointerId);const y=e.clientY,start=values[i];pot.onpointermove=m=>{values[i]=Math.max(0,Math.min(32767,start+Math.round((y-m.clientY)*180)));sync();};};
 pot.ondblclick=()=>{values[i]=16384;sync();save();};
 pot.onpointerup=()=>{pot.onpointermove=null;save();};pot.onpointercancel=()=>pot.onpointermove=null;
}
function save(){window.openai?.setWidgetState?.({modelContent:{version:2,controls:values.slice(),bipolar:values.map(x=>Math.round(x/32767*200-100)),labels:fr},privateContent:null})?.catch(()=>{});}
function sync(){els.forEach(({l,input,out},i)=>{input.value=Math.round(values[i]/32767*200-100);input.setAttribute('aria-valuetext',String(input.value));l.style.setProperty('--angle',`${-135+values[i]/32767*270}deg`);const n=Math.round(values[i]/32767*200-100);out.value=(n>0?'+':'')+n;});worklet?.port.postMessage({type:'controls',values});}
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
// Four closed roulettes, explicit alternating over/under crossings.
function knotGeometry(v,en,time){
 const k=v.map(x=>x/16383.5-1),paths=[],steps=112;
 const activity=Math.min(1,en/7000),breath=reduced?0:Math.sin(time*.035)*activity;
 for(let p=0;p<8;p++){
  const strand=p%4,inner=p>=4;
  const pts=[],rotation=strand*.13+k[2]*.19,co=Math.cos(rotation),si=Math.sin(rotation);
  const R=inner?13+strand*1.4+k[3]*2:29+strand*2.2+k[3]*3,small=inner?9+strand*.9+Math.abs(k[0])*2:18+strand*.5+Math.abs(k[1])*4;
  for(let i=0;i<=steps;i++){
   const t=i/steps*Math.PI*2,phase=strand*.38+k[0]*.8+(inner?.5:0);
   const ripple=k[1]*1.6*Math.sin(8*t+phase)+breath*.7*Math.sin(4*t+time*.1);
   const x=(R+ripple)*Math.cos(t)+small*Math.cos(3*t+phase);
   const y=(R+ripple)*Math.sin(t)-small*Math.sin(3*t+phase);
   pts.push([160+(x*co-y*si)*1.65,87+(x*si+y*co)*.95]);
  }
  paths.push(pts);
 }
 const crosses=[];
 // Geometry intersections are recomputed only when controls or sound motion change.
 for(let a=0;a<paths.length;a++)for(let b=a;b<paths.length;b++)for(let i=0;i<steps;i++)for(let j=b===a?i+3:0;j<steps;j++){
  if(a===b&&i===0&&j>steps-3)continue;
  const A=paths[a][i],B=paths[a][i+1],C=paths[b][j],D=paths[b][j+1];
  const ux=B[0]-A[0],uy=B[1]-A[1],vx=D[0]-C[0],vy=D[1]-C[1],den=ux*vy-uy*vx;
  if(Math.abs(den)<.001)continue;
  const dx=C[0]-A[0],dy=C[1]-A[1],s=(dx*vy-dy*vx)/den,t=(dx*uy-dy*ux)/den;
  if(s<=0||s>=1||t<=0||t>=1)continue;
  const x=A[0]+s*ux,y=A[1]+s*uy;
  if(crosses.some(c=>(c.x-x)**2+(c.y-y)**2<12))continue;
  const over=((i+j+a+b)&1)?a:b,seg=over===a?[ux,uy]:[vx,vy],len=Math.hypot(...seg);
  crosses.push({x,y,over,dx:seg[0]/len,dy:seg[1]/len});
 }
 return {paths,crosses};
}

let cached=null,lastKey='',lastTick=0,lastEnergy=0;
function draw(){
 tick++;energy*=.995;ctx.fillStyle='#030503';ctx.fillRect(0,0,320,160);ctx.font='7px monospace';ctx.textBaseline='top';
 for(let i=0;i<4;i++){ctx.fillStyle=colors[i];ctx.fillText(names[i],12+i*79,7);const n=Math.round(values[i]/32767*200-100);ctx.fillText((n>0?'+':'')+n,12+i*79,18);}
 ctx.fillStyle='#77816d';for(let y=-2;y<=2;y++)for(let x=-4;x<=4;x++)if(Math.abs(x)+Math.abs(y)<5){ctx.beginPath();ctx.arc(160+x*18,87+y*17,.7,0,Math.PI*2);ctx.fill();}
 const key=values.join(',');
 if(!cached||key!==lastKey||(!reduced&&(energy>30||lastEnergy>30)&&tick-lastTick>3)){
  cached=knotGeometry(values,energy,tick);lastKey=key;lastTick=tick;lastEnergy=energy;
 }
 cached.paths.forEach((pts,p)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=colors[p%4];ctx.lineWidth=.7;ctx.lineJoin='round';ctx.stroke();});
 for(const c of cached.crosses){ctx.beginPath();ctx.moveTo(c.x-c.dx*2.2,c.y-c.dy*2.2);ctx.lineTo(c.x+c.dx*2.2,c.y+c.dy*2.2);ctx.strokeStyle='#030503';ctx.lineWidth=2.5;ctx.stroke();ctx.strokeStyle=colors[c.over%4];ctx.lineWidth=.7;ctx.stroke();}
 ctx.fillStyle='#a6ae9c';ctx.font='6px monospace';ctx.fillText('TANPURA',12,148);ctx.fillText('RANGOLI / 02',254,148);
 if(root.isConnected)requestAnimationFrame(draw);else{panic();ac?.close();}
}draw();
window.addEventListener('openai:set_globals',event=>{const m=event.detail?.globals?.widgetState?.modelContent;if(m?.version===2&&Array.isArray(m.controls)&&m.controls.length===4&&m.controls.every(x=>Number.isInteger(x)&&x>=0&&x<=32767)){values=m.controls.slice();sync();}});
})();
