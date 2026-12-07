const {chromium}=require('playwright'),fs=require('fs');
(async()=>{fs.mkdirSync('video',{recursive:true});const out='video/kolam-grille-fixe-320x177.webm';fs.writeFileSync(out,'');const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});try{
 const p=await b.newPage({viewport:{width:1000,height:1800}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.exposeFunction('saveVideoChunk',s=>fs.appendFileSync(out,Buffer.from(s,'base64')));
 await p.addInitScript(()=>{const A=window.AudioContext;window.AudioContext=class extends A{constructor(...args){super(...args);this.__capture=this.createMediaStreamDestination();window.__recordAc=this;}};const connect=AudioNode.prototype.connect;AudioNode.prototype.connect=function(dest,...args){const r=connect.call(this,dest,...args);if(dest===this.context.destination&&this.context.__capture)connect.call(this,this.context.__capture);return r;};const W=window.AudioWorkletNode;window.AudioWorkletNode=class extends W{constructor(...args){super(...args);const send=this.port.postMessage.bind(this.port);this.port.postMessage=(m,...more)=>send(m.type==='controls'?{...m,values:[16384,16384,16384,16384]}:m,...more);}};});
 await p.goto('file:///private/tmp/tanpura-v30-preview.html');const f=p.frameLocator('iframe'),root=f.locator('#tanpura-kolam-v30');await f.locator('[data-valid=true]').waitFor();await f.getByLabel('Matrice',{exact:true}).fill('-100');await f.getByLabel('Tracé',{exact:true}).fill('-100');await f.getByLabel('Évidement',{exact:true}).fill('100');await f.getByLabel('Composition',{exact:true}).fill('-100');await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.locator('[data-audio=running]').waitFor();await p.waitForTimeout(900);const frame=p.frames().find(x=>x!==p.mainFrame());
 await frame.evaluate(()=>{
  const main=document.querySelector('#tanpura-kolam-v30 > canvas'),movie=document.createElement('canvas');movie.width=320;movie.height=177;const g=movie.getContext('2d');window.__scene={};
  const paint=()=>{g.fillStyle='#000';g.fillRect(0,0,320,177);g.imageSmoothingEnabled=false;g.drawImage(main,0,8,320,160);};paint();window.__timer=setInterval(paint,50);
  const stream=movie.captureStream(20);window.__recordAc.__capture.stream.getAudioTracks().forEach(t=>stream.addTrack(t));const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')?'video/webm;codecs=vp9,opus':'video/webm;codecs=vp8,opus',rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000,audioBitsPerSecond:128000});let sink=Promise.resolve();rec.ondataavailable=e=>{if(e.data.size)sink=sink.then(async()=>{const str=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.slice(r.result.indexOf('base64,')+7));r.readAsDataURL(e.data);});await window.saveVideoChunk(str);});};window.__stop=()=>new Promise(resolve=>{rec.onstop=async()=>{clearInterval(window.__timer);await sink;resolve();};rec.stop();});rec.start(1000);
  const target=document.querySelector('[data-start]');window.__note=(key,on)=>target.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key,bubbles:true}));
 });
 const note=(k,on)=>frame.evaluate(({k,on})=>window.__note(k,on),{k,on});
 const cases=[
  [-100,-100,100,-100],[-50,-100,100,-100],[0,-100,100,-100],[33,-100,100,-100],
  [66,-100,100,-100],[100,-100,100,-100],[100,100,75,-25],[100,0,85,25],
  [-100,-100,100,100],[-50,-100,100,100],[0,-100,100,100],[50,-100,100,100],[100,-100,100,100]
 ];
 const lattice=[];
 for(let i=0;i<cases.length;i++){
  await frame.evaluate(values=>{document.querySelectorAll('#tanpura-kolam-v30 .controls input').forEach((input,j)=>{input.value=values[j];input.dispatchEvent(new Event('input',{bubbles:true}));});},cases[i]);
  await p.waitForTimeout(1450);if(await root.getAttribute('data-valid')!=='true')throw Error('Invalid fixed-lattice shape');
  lattice.push({matrix:await f.locator('.stats').innerText(),geometry:await root.getAttribute('data-geometry')});
  if(i===3||i===10){await note('a',true);await p.waitForTimeout(3500);if(+await root.getAttribute('data-trail-count')!==0)throw Error('Trail did not die');await note('a',false);}
 }
 if(new Set(lattice.map(x=>x.geometry)).size!==1)throw Error('Scale changed');fs.writeFileSync('video/fixed-lattice-check.json',JSON.stringify(lattice,null,2));console.log({fixedLatticeScenes:lattice.length,geometryUnchanged:true});
 await frame.evaluate(()=>window.__stop());await f.getByRole('button',{name:'Silence',exact:true}).click();if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({video:out,bytes:fs.statSync(out).size,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
