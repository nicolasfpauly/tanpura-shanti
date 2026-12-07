/* One continuous wave field over several cells, not one independently moving
 * edge. Projection is a similarity in the world plane plus camera perspective. */
let stringView='mirror',stringGeometry=null;
function effectiveZoom(){return Math.min(frameZoom/100,pattern?.satelliteSize===5?1.015:1.08);}
function applyFraming(){const z=effectiveZoom();ctx.translate(160,80+frameOffset);ctx.scale(z,z);ctx.translate(-160,-80);root.dataset.frameZoom=z.toFixed(3);root.dataset.frameOffset=String(frameOffset);}
function syncFraming(){qAll('[data-zoom]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.zoom===frameZoom)));q('[data-frame-value]').textContent=frameZoom+' %'+(pattern?.satelliteSize===5?' · marge satellites protégée':'');q('[data-offset]').value=frameOffset;q('[data-offset-value]').textContent=frameOffset+' px';}
function prepareStrings(){
 if(stringGeometry?.key===pattern.key)return stringGeometry;
 const groups=paths.map(()=>[]);let count=0;
 for(const s of segments){const list=groups[s.pathIndex],steps=Math.max(1,Math.ceil(s.len/3));if(!list.length)list.push(s.a);for(let i=1;i<=steps;i++){list.push([s.a[0]+(s.b[0]-s.a[0])*i/steps,s.a[1]+(s.b[1]-s.a[1])*i/steps]);count++;}}
 stringGeometry={key:pattern.key,groups,count};root.dataset.stringVertices=count;return stringGeometry;
}
function updateStringEnergy(){
 const target=Math.min(1,Math.max(Math.sqrt(Math.max(0,energy))*45,opticalNotes.size?.55:0));opticalEnergy+=(target-opticalEnergy)*(target>opticalEnergy?.14:.04);if(opticalEnergy<.001)opticalEnergy=0;return reduced?0:opticalEnergy;
}
function stringWave(x,y,time,e){
 const notes=[...opticalNotes],v=sourceValues(),width=(v[0]+100)/200,detune=(v[1]+100)/200;
 const a=(x-160)*.055+(y-80)*.018-time*(1.8+detune*.5),b=(y-80)*.046-(x-160)*.016+time*1.35;
 let z=Math.sin(a)+.48*Math.sin(b);if(notes.length>1)z+=.22*Math.sin((x+y)*.035-time*(1.4+(notes[1]%12)*.07));
 return z*(stringView==='flat'?1.35:5.5)*(e+.12*Math.max(0,(v[3]-65)/35))*(.7+width*.55);
}
function stringProject(x,y,z=0,reflection=false){
 if(stringView==='flat')return [x,y+z,1];
 const X=x-160,Y=y-80,xx=X*.975+Y*.222,depth=-X*.222+Y*.975,factor=420/(420+depth),height=stringView==='mirror'?23:8;
 return [160+xx*factor,80+(depth*.45-(reflection?-(height+z):height+z)*.9)*factor,factor];
}
function drawStringContours(time,e,reflection=false){
 const geometry=prepareStrings(),base=baseInk(),v=sourceValues(),surface=reflection?.23:1;
 ctx.lineWidth=1;ctx.lineCap='round';ctx.lineJoin='round';let drawn=0;
 for(const group of geometry.groups){if(group.length<2)continue;let previous;
  for(const [x,y]of group){const wave=stringWave(x,y,time,e),p=stringProject(x,y,wave,reflection);if(previous){const depth=Math.max(.35,Math.min(1.1,(p[2]+previous[2])*.48)),light=base+(1-base)*e*(.5+.5*Math.sin((x+y)*.06-time*2)),shade=Math.round(255*light*depth*surface);ctx.strokeStyle=inkColor(shade);ctx.globalAlpha=reflection?.5+Math.max(0,(y+80)/160)*.4:1;ctx.beginPath();ctx.moveTo(previous[0],previous[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();drawn++;}previous=p;}
 }
 ctx.globalAlpha=1;return drawn;
}
function drawLongStrings(time){
 const e=updateStringEnergy();ctx.save();if(stringView==='mirror')drawStringContours(time,e,true);const n=drawStringContours(time,e,false);
 ctx.globalAlpha=1;ctx.fillStyle='#fff';if(points.checked)for(const [x,y]of pattern.dots){const p=stringProject(x,y,0,false);ctx.fillRect(Math.floor(p[0]),Math.floor(p[1]),1,1);}ctx.restore();
 root.dataset.view=stringView;root.dataset.waveCells='4–6';root.dataset.stringEnergy=e.toFixed(3);root.dataset.projectedDots=JSON.stringify(pattern.dots.map(([x,y])=>stringProject(x,y,0).slice(0,2).map(n=>+n.toFixed(3))));root.dataset.reflection=String(stringView==='mirror');root.dataset.stringSegments=n;
 return e>.01?1:0;
}
