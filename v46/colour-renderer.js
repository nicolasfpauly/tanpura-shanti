// Browser-only colour and richer powder study. The hardware KNL is untouched.
const colourHistory=document.createElement('canvas'),colourScratch=document.createElement('canvas');
colourHistory.width=colourScratch.width=320;colourHistory.height=colourScratch.height=160;
const ch=colourHistory.getContext('2d'),cs=colourScratch.getContext('2d');
let colourTime=0,colourLastSeed=0,colourFrames=0,colourTail=0,colourSeeded=false,colourFadeCredit=0,colourGrains=[],colourGrainId=0;
let colourPlate=null,colourPlateKey='',colourDotScale=2,colourGreen=true;
const colourGain=()=>Math.pow(clamp((sourceValues()[3]+100)/200),2.3);
function clearColourHistory(){
 for(const g of [ch,cs]){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,320,160);}
 colourGrains=[];colourSeeded=false;colourTail=0;colourFadeCredit=0;
}
function centralColourPlate(){
 const key=pattern.key+'|'+colourGreen;if(key===colourPlateKey&&colourPlate)return colourPlate;
 colourPlateKey=key;colourPlate=document.createElement('canvas');colourPlate.width=960;colourPlate.height=480;
 const g=colourPlate.getContext('2d');g.scale(3,3);g.lineWidth=1;g.lineCap='round';g.lineJoin='round';g.strokeStyle='#fff';
 for(const p of paths)g.stroke(p.cached);
 const ink=g.getImageData(0,0,960,480),a=ink.data;
 const b=pattern.coreBounds,extent=Math.max(b.right-160,160-b.left,b.bottom-80,80-b.top);
 const inner=pattern.centralDots?29:Math.max(9,extent*.62),outer=pattern.centralDots?44:Math.max(24,extent+3);
 for(let y=0;y<480;y++)for(let x=0;x<960;x++){
  const i=(y*960+x)*4;if(!a[i+3])continue;
  const radius=Math.max(Math.abs((x+.5)/3-160),Math.abs((y+.5)/3-80));
  let t=colourGreen?clamp((radius-inner)/(outer-inner)):1;t=t*t*(3-2*t);
  // Saturated green centre; frame and lateral satellites are pure white.
  a[i]=Math.round(64+191*t);a[i+1]=Math.round(238+17*t);a[i+2]=Math.round(108+147*t);
 }
 g.setTransform(1,0,0,1,0,0);g.putImageData(ink,0,0);
 Object.assign(root.dataset,{centreColor:colourGreen?'green-to-white':'white',frameColor:'white',satelliteColor:'white',colourBuilds:String(+(root.dataset.colourBuilds||0)+1)});
 return colourPlate;
}
function colourPowder(time,voices,dt){
 const gain=colourGain();if(gain<.0001){if(colourSeeded||colourGrains.length)clearColourHistory();return;}
 const strength=clamp(voices.reduce((s,v)=>s+v.strength,0)),held=voices.some(v=>v.released===null);
 lightEnergy+=(strength-lightEnergy)*Math.min(1,dt*(strength>lightEnergy?5:1.3));
 if(reduced)return;
 // A continuous history with no age cutoff, no reset on a geometry change.
 // Slow rotation, slight breathing and sideways drift, rather than corner rays.
 if(colourSeeded){
  cs.setTransform(1,0,0,1,0,0);cs.clearRect(0,0,320,160);cs.save();
  const rotation=dt*(.013+.004*Math.sin(time*.17));
  const expansion=Math.exp(dt*(.008+.002*Math.sin(time*.11)));
  cs.translate(160+dt*.75*Math.sin(time*.23),80+dt*.5*Math.cos(time*.19));cs.rotate(rotation);cs.scale(expansion,expansion);cs.translate(-160,-80);
  cs.globalAlpha=1;cs.imageSmoothingEnabled=true;cs.drawImage(colourHistory,0,0);cs.restore();
  colourFadeCredit+=dt;
  if(colourFadeCredit>=.04+gain*.20){
   colourFadeCredit=0;const field=cs.getImageData(0,0,320,160),pixels=field.data;
   for(let i=3;i<pixels.length;i+=4)pixels[i]=Math.max(0,pixels[i]-Math.max(1,pixels[i]>>6));
   cs.putImageData(field,0,0);
  }
  ch.setTransform(1,0,0,1,0,0);ch.clearRect(0,0,320,160);ch.drawImage(colourScratch,0,0);
 }
 if(lightEnergy>.002&&time-colourLastSeed>.045){
  const elapsed=Math.min(.15,time-colourLastSeed);colourLastSeed=time;colourTail=time;colourSeeded=true;
  ch.save();ch.globalCompositeOperation='lighter';ch.globalAlpha=Math.min(.34,gain*(.10+.18*lightEnergy));ch.strokeStyle='#ff3b29';ch.lineWidth=1.05;ch.lineCap='round';ch.lineJoin='round';
  for(const p of paths)ch.stroke(p.cached);ch.restore();
  const count=Math.ceil(elapsed*(38+gain*125)*lightEnergy);
  for(let i=0;i<count&&colourGrains.length<520;i++){
   const id=++colourGrainId,a=anchors[Math.floor(noise(id*3)*anchors.length)],spread=(noise(id*3+1)-.5)*1.4;
   colourGrains.push({x:a.x+a.nx*spread,y:a.y+a.ny*spread,vx:(noise(id*3+2)-.5)*1.1,vy:(noise(id*3+3)-.5)*.85,age:0,life:5+gain*14+noise(id*3+4)*6,id});
  }
 }
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.40+.60*gain;ctx.imageSmoothingEnabled=true;ctx.drawImage(colourHistory,0,0,320,160);ctx.restore();
 const alive=[];
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const p of colourGrains){
  p.age+=dt;if(p.age>=p.life)continue;
  p.x+=dt*(p.vx-(p.y-80)*.006+.22*Math.sin(time*.3+p.id*.11));
  p.y+=dt*(p.vy+(p.x-160)*.003+.18*Math.cos(time*.23+p.id*.13));
  if(p.x<0||p.x>320||p.y<0||p.y>160)continue;alive.push(p);
  const fresh=held?clamp((2.2-p.age)/1.2)*lightEnergy:0;
  ctx.globalAlpha=gain*Math.pow(1-p.age/p.life,.65)*(.35+.5*noise(p.id+17));
  ctx.fillStyle=`rgb(255,${Math.round(48+207*fresh)},${Math.round(30+225*fresh)})`;ctx.fillRect(p.x,p.y,.65,.65);
 }
 ctx.restore();colourGrains=alive;
 Object.assign(root.dataset,{feedbackMode:'dense-continuous-red',feedbackSteps:++colourFrames,persistentHistory:'true',powderGrains:alive.length,trailStrength:gain.toFixed(3),trailLifetime:(5+gain*26).toFixed(1),wind:'slow-curl',freshPowder:held?'white':'red'});
}
function draw(stamp=0){
 if(root.isConnected)requestAnimationFrame(draw);else{panic();ac?.close();worker.terminate();return;}
 if(stamp-renderTime<30)return;renderTime=stamp;
 const now=clock(),dt=colourTime?Math.min(.08,now-colourTime):1/30;colourTime=now;
 ctx.setTransform(3,0,0,3,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#000';ctx.fillRect(0,0,320,160);
 if(!pattern)return;const voices=reactiveVoices(now);colourPowder(now,voices,dt);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(centralColourPlate(),0,0,320,160);
 if(points.checked){ctx.fillStyle='#359eff';for(const [x,y]of pattern.dots){ctx.beginPath();ctx.arc(x,y,.5*colourDotScale,0,Math.PI*2);ctx.fill();}}
 Object.assign(root.dataset,{frameCount:++frameCount,playing:voices.length>0,complete:'true',pointsFixed:'true',dotDiameter:colourDotScale,activeDots:pattern.dots.length,backgroundDots:'black',transitionActive:'false',gridPitch:16,visualOnlyPreview:'true'});
}
q('[data-dot-size]').onchange=e=>{colourDotScale=e.target.checked?2:1;save();};
q('[data-green-centre]').onchange=e=>{colourGreen=e.target.checked;save();};
