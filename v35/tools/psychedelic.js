let opticalEnergy=0;const opticalNotes=new Set();
function drawPsychedelic(time){
 const rice=buildRice(),v=sourceValues(),spread=(v[0]+100)/200,detune=(v[1]+100)/200,harmony=(v[2]+100)/200;
 let visual=0;for(const [key,t]of noteTrails){if(t.released===null)t.releaseAt=t.start+Math.min(t.duration,trailSettings().hold);if(time>=t.releaseAt&&t.released===null)t.released=t.releaseAt;const d=trailDynamics(t,time);visual=Math.max(visual,d.strength*.65);if(t.released!==null&&d.strength<=0)noteTrails.delete(key);}
 const target=Math.min(1,Math.max(Math.sqrt(Math.max(0,energy))*45,visual));opticalEnergy+=(target-opticalEnergy)*(target>opticalEnergy?.16:.035);
 const e=reduced?0:opticalEnergy,notes=opticalNotes.size?[...opticalNotes]:[...noteTrails.values()].map(t=>t.note),frequencies=(notes.length?notes:[48]).slice(0,6).map((n,i)=>({angle:(n%12)*Math.PI/12+i*.7,k:.045+(n%19)*.003,phase:time*(.7+(n%11)*.055)}));
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;ctx.drawImage(rice.base,0,0);
 if(e>.003){
  const field=(x,y)=>{const X=x-160,Y=y-80,r=Math.hypot(X,Y),theta=Math.atan2(Y,X);let z=0;
   if(animation===20)for(const f of frequencies)z+=Math.sin((X*Math.cos(f.angle)+Y*Math.sin(f.angle))*f.k*(1.5-spread*.65)-f.phase)+.5*Math.sin((X-Y)*.055+f.phase*(1+detune*.09));
   else if(animation===21)z=Math.sin(r*(.14-spread*.06)-time*.9+Math.sin(theta*4+time*.11)*(1+detune*2))+Math.sin((X+Y)*.07+time*.7)+.45*Math.cos((X-Y)*(.08+harmony*.04)-time*.6);
   else z=Math.sin(X*.031+Math.sin(Y*.048+time*.3)*2+time*.44)+Math.sin(Y*.04+Math.sin(X*.035-time*.2)*2-time*.37)+.4*Math.sin(r*.07-time*.7);
   const denom=animation===20?frequencies.length*1.5:2.45;return clamp(.5+.5*z/denom);};
  // Sparse ordered grains: no blur, no full-screen alpha blend or moved dots.
  let background=0;if(q('[data-optical-grain]').checked)for(let y=3;y<157;y+=3)for(let x=3;x<317;x+=3){const a=field(x,y),threshold=noise(x*31+y*97);if(a>.5&&threshold<(a-.5)*e*1.15){ctx.fillStyle=inkColor(Math.round(25+e*a*110));ctx.fillRect(x,y,1,1);background++;}}
  let lit=0;for(const bucket of rice.buckets)for(const p of bucket){const a=field(p.x,p.y),heat=Math.pow(a,2),intensity=Math.round(p.intensity*Math.max(baseInk(),baseInk()+(1-baseInk())*heat*e));ctx.fillStyle=inkColor(intensity);ctx.fillRect(p.x,p.y,1,1);if(heat*e>.15)lit++;}
  Object.assign(root.dataset,{opticalEnergy:e.toFixed(3),opticalMode:ANIMATIONS[animation][0],opticalGrains:background,litGrains:lit});
 }
 ctx.restore();return opticalNotes.size||noteTrails.size||(e>.02?1:0);
}
