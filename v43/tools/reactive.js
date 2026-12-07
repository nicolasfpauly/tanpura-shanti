const VISUAL_MOODS={
 moire:{name:'Moiré harmonique',detail:'Les notes croisent leurs vagues de lumière dans le tressage.'},
 waves:{name:'Ondes lumineuses',detail:'Chaque attaque propage une onde sur les fils ; les accords les superposent.'},
 powder:{name:'Poudre vivante',detail:'Des grains fins circulent sur le trait et retombent doucement après les notes.'}
};
const waveTable=Float32Array.from({length:256},(_,i)=>Math.sin(i*Math.PI*2/256));
const sinWave=x=>waveTable[(Math.floor(x*256/(Math.PI*2)))&255];
let moodMorph=null,lightEnergy=0;
function reactiveAttack(note,held=false,source='t'){
 const now=clock(),key=source+note;
 if(reactiveNotes.has(key)&&now-reactiveNotes.get(key).start<.07)return;
 if(reactiveNotes.size>=6&&!reactiveNotes.has(key)){const victim=[...reactiveNotes].sort((a,b)=>(a[1].released===null?1:0)-(b[1].released===null?1:0)||a[1].start-b[1].start)[0];reactiveNotes.delete(victim[0]);}
 reactiveNotes.set(key,{note,source,start:now,released:held?null:now+1.25});
}
function reactiveRelease(note,source='k'){const v=reactiveNotes.get(source+note);if(v)v.released=clock();}
function reactiveVoices(time){
 const out=[];for(const [key,v]of reactiveNotes){const age=Math.max(0,time-v.start),attack=smoothGate(age/.26),release=v.released===null||time<v.released?1:1-smoothGate((time-v.released)/anchored(sourceValues()[3],1.2,3.8,7)),strength=attack*release;
  if(strength<=.001&&v.released!==null&&time>v.released){reactiveNotes.delete(key);continue;}
  if(strength>.001){const angle=(v.note%12)*Math.PI/6+.25,rate=.075+(v.note%7)*.006;out.push({...v,age,strength,c:Math.cos(angle),s:Math.sin(angle),rate,ox:112+((v.note*5)%7)*16,oy:48+((v.note*11)%5)*16});}
 }
 return reduced?[]:out.slice(0,6);
}
function moodField(mode,x,y,arc,index,time,voices){
 let sum=0,weight=0;const X=x-160,Y=y-80;
 for(const v of voices){let f;
  if(mode==='moire'){
   const a=(X*v.c+Y*v.s)*v.rate-time*(.65+(v.note%5)*.07)+v.note*.31;
   const b=(X*v.s-Y*v.c)*(v.rate*.91)-time*.53-v.note*.19;
   f=.5+.5*sinWave(a)*sinWave(b);
  }else if(mode==='waves'){
   // Radial coordinates are evaluated only along the sampled ink, never the screen.
   const radius=Math.hypot(x-v.ox,y-v.oy),phase=radius*.115-v.age*(2.2+(v.note%4)*.12);
   const ring=.5+.5*sinWave(phase);f=ring*ring;
  }else{
   const a=arc*.13-time*(1.3+(v.note%5)*.13)+v.note*.49+index*.7;
   f=.5+.5*sinWave(a);f=f*f;
  }
  sum+=f*v.strength;weight+=v.strength;
 }
 return weight?sum/weight:.5;
}
function syncVisualMood(){
 qAll('[data-mood]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mood===visualMood)));
 q('[data-mood-detail]').textContent=VISUAL_MOODS[visualMood].detail;
 q('[data-visual-chord]').setAttribute('aria-pressed',String(visualDemo));q('[data-visual-chord]').textContent=visualDemo?'Relâcher l’accord visuel':'Voir un accord';
 root.dataset.visualMood=visualMood;root.dataset.animation=VISUAL_MOODS[visualMood].name;q('[data-animation-detail]').textContent=VISUAL_MOODS[visualMood].detail;
}
function drawReactiveThreads(time){
 const geometry=prepareStrings(),voices=reactiveVoices(time),target=voices.length?Math.min(1,voices.reduce((a,v)=>a+v.strength,0)):0;
 lightEnergy+=(target-lightEnergy)*(target>lightEnergy?.18:.08);if(lightEnergy<.001)lightEnergy=0;
 const energy=reduced?0:lightEnergy,red=(sourceValues()[3]+100)/200,amp=(.25+1.65*red)*(visualMood==='powder'?.5:.65),base=baseInk(),levels=32,buckets=Array.from({length:levels},()=>[]),grains=[];
 let maxDisplacement=0,morph=moodMorph?smoothGate((time-moodMorph.start)/.35):1;if(morph>=1)moodMorph=null;
 const pins=[];let pointId=0,minLight=1,maxLight=0,lit=0;
 geometry.groups.forEach((g,index)=>{
  const active=voices.filter(v=>geometry.eligible[(v.note*7)%geometry.eligible.length]===index);let previous;
  for(let j=0;j<g.pinCount;j++)pins.push([index,+(j*g.pinDistance).toFixed(3)]);
  g.points.forEach(p=>{
   const span=Math.min(g.pinCount-1,Math.floor(p.s/g.pinDistance)),u=Math.min(1,(p.s-span*g.pinDistance)/g.pinDistance);let z=0;
   for(const v of active){if((v.note*13+index*3)%g.pinCount!==span)continue;z+=Math.sin(Math.PI*u)*Math.sin((1+v.note%2)*Math.PI*u)*sinWave(time*(9+(v.note%12)*.24)+v.note*.4)*v.strength*amp/Math.sqrt(Math.max(1,active.length));}
   const maxWave=visualMood==='powder'?.9:1.8;z=Math.max(-maxWave,Math.min(maxWave,z));maxDisplacement=Math.max(maxDisplacement,Math.abs(z));const x=p.x+p.nx*z,y=p.y+p.ny*z;
   let f=moodField(visualMood,p.x,p.y,p.s,index,time,voices);if(moodMorph)f=moodField(moodMorph.from,p.x,p.y,p.s,index,time,voices)*(1-morph)+f*morph;
   // Always-visible ink: energy reveals moving bright/dim structure, never erases it.
   const floor=Math.max(.10,base*.22),peak=base+(1-base)*red,activeLight=floor+(peak-floor)*Math.pow(clamp(f),.8),light=base*(1-energy)+activeLight*energy,shade=Math.max(0,Math.min(levels-1,Math.round(light*(levels-1))));
   minLight=Math.min(minLight,light);maxLight=Math.max(maxLight,light);if(light>.75)lit++;
   if(previous)buckets[shade].push([previous[0],previous[1],x,y]);previous=[x,y];
   if(visualMood==='powder'&&grains.length<160&&energy>.01&&pointId%Math.max(1,Math.ceil(geometry.count/160))===0){const phase=.5+.5*sinWave(p.s*.19-time*1.45+index*2.1);if(phase>.7){const offset=(noise(pointId*7)-.5)*1.1;grains.push([x+p.nx*offset,y+p.ny*offset,energy*(phase-.7)/.3]);}}
   pointId++;
  });
 });
 ctx.globalAlpha=1;ctx.lineWidth=threadWidth();ctx.lineJoin='round';ctx.lineCap='round';
 for(let i=0;i<levels;i++){if(!buckets[i].length)continue;ctx.strokeStyle=inkColor(Math.round(i/(levels-1)*255));ctx.beginPath();for(const a of buckets[i]){ctx.moveTo(a[0],a[1]);ctx.lineTo(a[2],a[3]);}ctx.stroke();}
 ctx.fillStyle=inkColor(255);for(const [x,y,a]of grains){ctx.globalAlpha=Math.min(1,.25+a*.75);ctx.fillRect(Math.floor(x),Math.floor(y),1,1);}ctx.globalAlpha=1;
 Object.assign(root.dataset,{visualMood,lightEnergy:energy.toFixed(3),lightRange:(maxLight-minLight).toFixed(4),lightMin:minLight.toFixed(4),lightMax:maxLight.toFixed(4),reactiveVoices:voices.length,grainCount:grains.length,lightBuckets:levels,litSamples:lit,view:'flat',reflection:'false',waveMode:'standing-normal-pinned',waveMax:maxDisplacement.toFixed(4),pins:JSON.stringify(pins),stringEnergy:energy.toFixed(3),stringSegments:geometry.count,strokeWidth:threadWidth().toFixed(3),projectedDots:JSON.stringify(pattern.dots)});
 return voices.length||energy>.01?Math.max(1,voices.length):0;
}
