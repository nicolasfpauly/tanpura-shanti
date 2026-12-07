function drawLocalTension(time){
 const red=sourceValues()[3],amount=Math.max(0,(red-65)/35);if(!amount||reduced||!spans.length)return;
 ctx.save();ctx.globalAlpha=1;ctx.lineCap='round';
 for(let i=0;i<Math.min(6,spans.length);i++){
  const s=spans[(i*17+3)%spans.length],dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],len=Math.hypot(dx,dy);if(len<6)continue;
  const nx=-dy/len,ny=dx/len;ctx.strokeStyle='#000';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(s.a[0]+dx*.2,s.a[1]+dy*.2);ctx.lineTo(s.a[0]+dx*.8,s.a[1]+dy*.8);ctx.stroke();
  ctx.strokeStyle=inkColor(Math.round(255*baseInk()));ctx.lineWidth=1;ctx.beginPath();
  for(let j=0;j<=12;j++){const u=j/12,t=.2+.6*u,v=Math.sin(u*Math.PI)*Math.sin(u*Math.PI*4-time*17+i)*amount*.7,x=s.a[0]+dx*t+nx*v,y=s.a[1]+dy*t+ny*v;if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.stroke();
 }
 ctx.restore();root.dataset.localVibration=amount.toFixed(3);
}
