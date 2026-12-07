from pathlib import Path
import re
r=Path(__file__).resolve().parents[1];out=r/'preview-rituel-fusion';s=(r/'preview-rituel-reserve/rituel-reserve.html').read_text()
s=s.replace('tanpura-rituel-reserve','tanpura-rituel-fusion').replace('exploration jouable Rituel et Réserve','Rituel et Réserve réunis, clavier jouable')
s=re.sub(r'<div class="topline".*?</div>\n','',s,count=1,flags=re.S)
s=s.replace('Écran animé OP-1 : main et poudre bleue, kolam blanc, points verts et Om rouge','Écran animé OP-1 : bol blanc et poudre bleue, grille bleue avec réserve, kolam ajouré blanc, points actifs verts, Om et fumée rouges')
s=re.sub(r'^const catalogue=.*?;$','const catalogue='+(out/'catalogue.json').read_text()+';',s,flags=re.M)
s=s.replace("const names=['Entrelacs','Croisées','Rubans','Gouttes','Retours','Nœuds','Pétales','Éventails','Tresses','Respirations','Liens','Boucles'];","const names=['Entrelacs','Gouttes','Rubans','Retours','Nœuds','Pétales','Œil central','Quatre creux','Tresses','Respirations','Croix ajourée','Cœur ouvert','Évidement','Passages','Centre ajouré','Cadre ouvert','Anneau','Ornements','Îlots','Couronne','Fenêtres','Portiques','Échancrures','Dentelle'];")
s=s.replace('const controls=[30,0,-40,35]','const controls=[45,100,20,75]').replace("mode='rituel'","mode='fusion'")
s=s.replace("curves=[],dots=[],powder=[]","curves=[],dots=[],powder=[],smoke=[],smokeCredit=0,activeKnob=2,activeTagUntil=0")
s=s.replace("Math.min(11,Math.floor(norm(2)*12))","Math.min(23,Math.floor(norm(2)*24))")
s=s.replace("'rituel-reserve-v1'","'rituel-fusion-v2'")
s=s.replace("if(['rituel','reserve'].includes(s.mode))mode=s.mode;",'')
# A precomputed reserve clears the blue grid only near actual ink and green pins.
s=s.replace('const clamp=(v,a,b)',"const reserveMask=document.createElement('canvas');reserveMask.width=320;reserveMask.height=160;const mc=reserveMask.getContext('2d',{willReadFrequently:true});let gridAlpha=new Uint8ClampedArray(320*160*4);\nconst smokeSprite=document.createElement('canvas');smokeSprite.width=64;smokeSprite.height=64;const sc=smokeSprite.getContext('2d');const sg=sc.createRadialGradient(30,28,1,32,32,31);sg.addColorStop(0,'rgba(238,40,72,.70)');sg.addColorStop(.35,'rgba(206,25,55,.45)');sg.addColorStop(.75,'rgba(154,12,38,.14)');sg.addColorStop(1,'rgba(110,3,24,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);\nconst clamp=(v,a,b)")
def replace_function(start,end,body):
 global s
 a=s.index('function '+start);b=s.index('function '+end,a);s=s[:a]+body+'\n'+s[b:]
replace_function('updateShape()','controlsUI()',r'''function updateShape(){
 const key=stage()+':'+variant();if(key===drawKey)return;drawKey=key;
 const id=catalogue.lookup[stage()][variant()];shape=catalogue.shapes[id];paths=shape.paths.map(d=>new Path2D(d));
 curves=shape.samples.map(points=>{let lengths=[0],total=0;for(let i=1;i<points.length;i++){total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);lengths.push(total);}return {points,lengths,total};});dots=shape.points;
 mc.clearRect(0,0,320,160);mc.strokeStyle='#fff';mc.lineWidth=13;mc.lineCap='round';mc.lineJoin='round';for(const p of paths)mc.stroke(p);mc.fillStyle='#fff';for(const [x,y]of dots){mc.beginPath();mc.arc(x,y,7,0,Math.PI*2);mc.fill();}gridAlpha=mc.getImageData(0,0,320,160).data;
 root.dataset.matrix=String(2*stage()+1);root.dataset.variant=String(variant());root.dataset.shapeId=String(id);root.dataset.pointCount=String(dots.length);root.dataset.voids=String((2*stage()+1)**2-dots.length);
}''')
s=s.replace("`${mode==='rituel'?'Rituel':'Réserve'} · ${names[variant()]} · ${2*stage()+1} × ${2*stage()+1} · ${held.size?", "`${names[variant()]} · ${2*stage()+1} × ${2*stage()+1} · ${dots.length} points · ${held.size?")
s=s.replace("controls[+input.dataset.knob]=+input.value;controlsUI();save();","activeKnob=+input.dataset.knob;activeTagUntil=time+3;controls[activeKnob]=+input.value;controlsUI();save();")
replace_function('advance(dt)','omDraw(',r'''function advance(dt){
 time+=dt;pluck*=Math.exp(-dt*5);let sum=0;for(const [n,v]of visual){const age=time-v.born;v.env=v.off===null?Math.min(1,age/.12):Math.exp(-(time-v.off)/(1.2+norm(3)*5));if(v.env<.005){visual.delete(n);continue;}sum+=v.env;}const target=Math.min(1,sum*.32);energy+=(target-energy)*(1-Math.exp(-dt*(target>energy?7:1.5)));
 const flow=norm(0);powderCredit+=dt*(8+energy*100+pluck*50)*flow;
 while(powderCredit>=1&&powder.length<180){powderCredit--;powder.push({x:51+(Math.random()-.5)*5,y:68,vx:(Math.random()-.5)*(4+flow*8),vy:13+flow*24,life:2.6,age:0,r:.5+Math.random()*.45});}powderCredit=Math.min(powderCredit,3);
 for(const p of powder){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*7;}powder=powder.filter(p=>p.age<p.life&&p.y<112);
 const red=norm(3),haze=clamp((red-.62)/.38,0,1);smokeCredit+=dt*haze*(6+energy*9+pluck*3);
 while(smokeCredit>=1&&smoke.length<110){smokeCredit--;smoke.push({x:276+(Math.random()-.5)*7,y:109+(Math.random()-.5)*4,vx:-1.3-Math.random()*1.5,vy:-4.5-Math.random()*3,age:0,life:6+red*4,phase:Math.random()*6.283,r:3+Math.random()*2});}smokeCredit=Math.min(smokeCredit,3);
 for(const p of smoke){p.age+=dt;p.x+=(p.vx+Math.sin(time*.45+p.phase+p.age*.55)*2.5)*dt;p.y+=(p.vy+Math.cos(p.phase+p.age*.3)*1.5)*dt;}smoke=smoke.filter(p=>p.age<p.life&&red>.01);
 historyCredit+=dt;if(red>.01&&historyCredit>.11){historyCredit=0;omHistory.unshift({age:0,strength:.25+energy*.7});if(omHistory.length>60)omHistory.length=60;}for(const h of omHistory)h.age+=dt;omHistory=omHistory.filter(h=>h.age<.2+red*7);
 root.dataset.particles=String(powder.length);root.dataset.echoes=String(omHistory.length);root.dataset.smoke=String(smoke.length);root.dataset.smokeStrength=haze.toFixed(3);
}''')
replace_function('drawOm()','render()',r'''function drawOm(){
 const red=norm(3);if(red<.005)return;const haze=clamp((red-.62)/.38,0,1);ctx.save();
 // Broad, continuous soft billows. No red grains; the white foreground is drawn later.
 for(const p of smoke){const u=p.age/p.life,r=p.r+u*(18+red*10);ctx.globalAlpha=Math.sin(Math.PI*u)*haze*(.075+energy*.09);ctx.drawImage(smokeSprite,p.x-r,p.y-r*.85,r*2,r*1.7);}
 ctx.lineCap='round';
 if(haze>.05){for(let i=0;i<7;i++){
  const phase=time*.22+i*.47;ctx.strokeStyle=C.red;ctx.globalAlpha=haze*(.025+energy*.025)*(1-i*.07);ctx.lineWidth=7+i*.5;ctx.beginPath();ctx.moveTo(276,111);ctx.bezierCurveTo(267+Math.sin(phase)*13,86,289+Math.cos(phase*.8)*15,73,270+Math.sin(phase+.8)*15,52);ctx.bezierCurveTo(247+Math.cos(phase)*15,39,266+Math.sin(phase*.7)*14,19,250-i*2,7);ctx.stroke();
 }}
 const x=267,y=13,size=30,diffuse=red*red;for(let i=omHistory.length-1;i>=0;i-=2){const h=omHistory[i],life=.2+red*7,u=h.age/life,d=h.age*(2+diffuse*5);omDraw(x+d*.45,y+Math.sin(time*.35-h.age)*d*.3,size*(1+u*diffuse*.28),Math.max(0,(1-u)*diffuse*h.strength*.06),Math.sin(h.age*.8)*.06*diffuse);}omDraw(x,y+.35*Math.sin(time*1.7),size,red*(.7+.1*Math.sin(time*1.4)+.17*energy));
 ctx.strokeStyle=C.red;ctx.lineWidth=1.05;ctx.globalAlpha=red*(.6+.3*energy);ctx.beginPath();ctx.moveTo(276,112);ctx.bezierCurveTo(276+Math.sin(time*.5)*3,94,251,90,269,72);ctx.bezierCurveTo(289,57,289,51,282,45);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=C.white;ctx.beginPath();ctx.moveTo(267,118);ctx.lineTo(286,118);ctx.quadraticCurveTo(283,125,276,125);ctx.quadraticCurveTo(270,125,267,118);ctx.moveTo(276,112);ctx.lineTo(276,118);ctx.stroke();ctx.restore();
}
function drawReadout(){
 const i=activeKnob,color=[C.blue,C.green,C.white,C.red][i],tags=['POUDRE','POINTS',names[variant()].split(' ')[0].toUpperCase(),norm(3)>.8?'FUMÉE':'OM'];
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.globalAlpha=.88;ctx.lineWidth=.8;ctx.strokeRect(8.5,5.5,57,12);ctx.font='7px "Arial Narrow",Arial,sans-serif';ctx.textAlign='center';ctx.fillText(tags[i],37,14);
 const cx=27,cy=30,r=7;for(let n=0;n<7;n++){const a=(150+n*30)*Math.PI/180;ctx.globalAlpha=.28;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(a)*(r+2),cy+Math.sin(a)*(r+2));ctx.stroke();}
 const a=(150+norm(i)*180)*Math.PI/180;ctx.globalAlpha=1;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,1,0,6.283);ctx.fill();ctx.font='10px "Arial Narrow",Arial,sans-serif';ctx.textAlign='left';ctx.fillText(i===1?String(2*stage()+1):i===2?String(variant()+1).padStart(2,'0'):String(Math.round(norm(i)*100)),45,33);ctx.restore();root.dataset.readout=tags[i];
}''')
replace_function('render()','loop(',r'''function render(){
 ctx.fillStyle='#000';ctx.fillRect(0,0,320,160);ctx.lineCap='round';ctx.lineJoin='round';drawOm();
 // Blue fixed lattice lives in the middle only; the reserve follows the true ink.
 ctx.fillStyle=C.blue;for(let y=16;y<=144;y+=16)for(let x=80;x<=240;x+=16){const fade=1-gridAlpha[(y*320+x)*4+3]/255;if(fade<.08)continue;ctx.globalAlpha=fade*.65;ctx.beginPath();ctx.arc(x,y,1.1,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 ctx.fillStyle=C.blue;for(const p of powder){ctx.globalAlpha=(1-p.age/p.life)*(.6+energy*.35);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 ctx.save();ctx.translate(0,4-pluck*1.5+Math.sin(time*.45)*.2*energy);ctx.strokeStyle=C.white;ctx.lineWidth=1.4;ctx.stroke(baseHand);ctx.restore();ctx.strokeStyle=C.white;ctx.lineWidth=1.4;ctx.stroke(bowl);ctx.fillStyle=C.blue;const n=Math.floor(norm(0)*35);for(let i=0;i<n;i++){const row=Math.floor(i/7),x=29+(i%7)*3.8+(row%2)*1.5,y=110-row*2.3;ctx.beginPath();ctx.arc(x,y,.7,0,Math.PI*2);ctx.fill();}
 ctx.strokeStyle=C.white;ctx.lineWidth=2.05;for(const p of paths)ctx.stroke(p);
 for(const v of visual.values()){const c=curves[(v.order+v.note)%curves.length],age=time-v.born,ease=1-Math.exp(-age*3),speed=9+(v.note-36)*.25,head=(v.phase*c.total+age*speed*ease)%c.total;ctx.strokeStyle=C.white;ctx.lineWidth=3.2;ctx.globalAlpha=v.env*.28;ctx.beginPath();for(let j=0;j<14;j++){const p=pointAt(c,head-j*.9);if(!j)ctx.moveTo(...p);else ctx.lineTo(...p);}ctx.stroke();}ctx.globalAlpha=1;
 ctx.fillStyle=C.green;for(const p of dots){ctx.beginPath();ctx.arc(p[0],p[1],1.5+energy*.18,0,Math.PI*2);ctx.fill();}drawReadout();root.dataset.frames=String(++frames);
}''')
s=s.replace('Rouge · Om / diffusion','Rouge · Om / fumée')
s=s.replace('Rituel · Gouttes · 3 × 3 · au repos','Centre ajouré · 9 × 9 · au repos')
s=s.replace('main et poudre bleue, kolam blanc, points verts et Om rouge','main et bol blancs, poudre et grille bleues, kolam ajouré blanc, points actifs verts, Om et fumée rouges')
(out/'rituel-fusion.html').write_text(s);assert len(s.encode())<1000000;print('Fusion preview',len(s.encode()),'bytes')
