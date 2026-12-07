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
