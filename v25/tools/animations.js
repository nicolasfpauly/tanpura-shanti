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
 ['Harmoniques','Des accents lumineux régulièrement espacés ondulent sur la ligne.'],
 ['Empreinte','Les passages touchés gardent une empreinte grise pendant quelques secondes.'],
 ['Calligraphie','L’épaisseur gonfle localement à l’attaque, puis revient au réglage choisi.']
];
const TRANSITIONS=[['coupe','Coupe franche'],['fondu','Fondu lié'],['poudre','Dispersion de poudre'],['relais','Relais lumineux'],['migration','Migration des grains']];
const animationSelect=q('[data-animation]'),transitionSelect=q('[data-transition]'),thicknessInput=q('[data-thickness]');
ANIMATIONS.forEach(([name],i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;animationSelect.append(o);});
TRANSITIONS.forEach(([value,name])=>{const o=document.createElement('option');o.value=value;o.textContent=name;transitionSelect.append(o);});
function syncAnimationControls(){animationSelect.value=animation;transitionSelect.value=transitionMode;thicknessInput.value=thickness;q('[data-width-value]').textContent=thickness.toFixed(1)+' px';q('[data-animation-detail]').textContent=ANIMATIONS[animation][1];q('[data-demo]').setAttribute('aria-pressed',String(demo));root.dataset.animation=ANIMATIONS[animation][0];root.dataset.thickness=thickness;root.dataset.transition=transitionMode;}
animationSelect.onchange=()=>{animation=+animationSelect.value;pulses=[];excite(48,0);syncAnimationControls();save();};
transitionSelect.onchange=()=>{transitionMode=transitionSelect.value;syncAnimationControls();save();};
thicknessInput.oninput=()=>{thickness=+thicknessInput.value;syncAnimationControls();save();};
q('[data-hit]').onclick=()=>excite(48+(pluckCount%4)*5,0);
q('[data-demo]').onclick=()=>{demo=!demo;if(demo)excite(48,0);else pulses=[];syncAnimationControls();};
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
 root.dataset.anchorCount=anchors.length;powderCache=null;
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
function excite(note,time){root.dataset.plucks=String(++pluckCount);if(!pattern||reduced)return;pulses.push({note,start:clock(),seed:pluckCount*19+note});if(pulses.length>4)pulses.shift();}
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
 if(!pattern)return;const time=clock();if(demo&&!reduced&&time-lastDemo>1.5){lastDemo=time;excite(48+(pluckCount%4)*5,0);}
 pulses=pulses.filter(p=>time-p.start<3.8);const events=reduced?[]:pulses,latest=events.at(-1),age=latest?time-latest.start:99,e=latest?Math.exp(-age/1.5)*Math.min(1,age*12):0;
 ctx.lineCap='round';ctx.lineJoin='round';
 const luminance=!events.length?1:animation===0?.65+.35*e*(.5+.5*Math.sin(age*3)):animation===1?.58+.42*Math.exp(-age*2):[2,15,16,17].includes(animation)?.62:1;
 const transitionAge=transition?clamp((time-transition.start)/.65):1;
 if([6,7,8,9,10].includes(animation))paintPowder(time,e,events.length>0);else strokeAll(paths,transition&&transitionMode==='relais'?.62+.38*transitionAge:luminance,thickness);
 const effectCount=renderEffect(time,events),transitionCount=renderTransition(time);
 ctx.globalAlpha=1;ctx.fillStyle='#fff';if(points.checked)for(const [x,y]of pattern.dots){ctx.beginPath();ctx.arc(x,y,pattern.dotRadius,0,Math.PI*2);ctx.fill();}
 Object.assign(root.dataset,{frameCount,playing:events.length>0,vibrating:events.length,pointsFixed:'true',complete:'true',ambient:'off',particleCount:effectCount+transitionCount,transitionActive:!!transition,renderFps:20});paintDetail();
}
syncAnimationControls();
