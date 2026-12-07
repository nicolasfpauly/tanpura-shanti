
// Three cached optical silhouettes. The foreground, dot lattice and routing
// remain at their native scale. No blur, framebuffer feedback or screen zoom.
let echoCache=null;
function drawDepthEchoes(geometry,time,energy,mode){
 root.dataset.echoLayers='0';root.dataset.echoSamples='0';
 if(reduced||energy<.005||!['echo','tunnel'].includes(mode))return;
 if(echoCache?.key!==pattern.key){
  const zones=[{cx:48,cy:80,x0:8,x1:72},{cx:160,cy:80,x0:88,x1:232},{cx:272,cy:80,x0:248,x1:312}];
  if(pattern.centralDots){const d=pattern.dots.filter(([x,y])=>Math.max(Math.abs(x-160),Math.abs(y-80))<=32);zones[1].bounds=[Math.min(...d.map(p=>p[0]))-9,Math.min(...d.map(p=>p[1]))-9,Math.max(...d.map(p=>p[0]))+9,Math.max(...d.map(p=>p[1]))+9];}
  const routes=geometry.groups.filter(g=>g.points.length>2).map(g=>{
   const mean=g.points.reduce((a,p)=>a+p.x,0)/g.points.length,zone=zones[mean<80?0:mean>240?2:1];
   // Frame ornaments retain their quiet spacing; depth belongs to the centre.
   if(pattern.centralDots&&zone===zones[1]&&g.points.some(p=>p.x<zone.bounds[0]||p.x>zone.bounds[2]||p.y<zone.bounds[1]||p.y>zone.bounds[3]))return null;
   const stride=Math.max(1,Math.ceil(g.points.length/100));return {zone,points:g.points.filter((_,i)=>i%stride===0)};
  }).filter(Boolean);
  echoCache={key:pattern.key,routes};
 }
 let samples=0;ctx.save();ctx.lineWidth=.65;ctx.lineJoin='round';
 for(let layer=0;layer<3;layer++){
  const phase=(time*.035+layer/3)%1,scale=.32+.63*(1-phase),angle=.055*sinWave(time*.14+layer*1.8),c=Math.cos(angle),s=Math.sin(angle),fade=Math.sin(Math.PI*phase),level=Math.round(energy*fade*(mode==='tunnel'?66:90));
  ctx.strokeStyle=inkColor(level);ctx.fillStyle=inkColor(level+18);
  for(const route of echoCache.routes){const z=route.zone;ctx.save();ctx.beginPath();if(z.bounds)ctx.rect(z.bounds[0],z.bounds[1],z.bounds[2]-z.bounds[0],z.bounds[3]-z.bounds[1]);else ctx.rect(z.x0,8,z.x1-z.x0,144);ctx.clip();ctx.beginPath();
   route.points.forEach((p,i)=>{const X=(p.x-z.cx)*scale,Y=(p.y-z.cy)*scale,x=z.cx+X*c-Y*s,y=z.cy+X*s+Y*c;if(mode==='tunnel'){if(i%2===0&&noise(i*13+layer*71)>.25){ctx.fillRect(Math.floor(x),Math.floor(y),1,1);samples++;}}else{if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);samples++;}});
   if(mode==='echo'){ctx.closePath();ctx.stroke();}ctx.restore();
  }
 }
 ctx.restore();root.dataset.echoLayers='3';root.dataset.echoSamples=String(samples);
}
