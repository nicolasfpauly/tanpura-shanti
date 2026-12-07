// Only one physical span moves per pluck. Its anchors and all grid points stay fixed.
function pointOnSpan(span,t){
 const p=span.p;
 if(span.op==='L')return [p[0][0]+t*(p[1][0]-p[0][0]),p[0][1]+t*(p[1][1]-p[0][1])];
 const u=1-t;return [0,1].map(i=>u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i]);
}
function vibratingPoint(span,t,age,tension,spacing,strength){
 const p=pointOnSpan(span,t),before=pointOnSpan(span,Math.max(0,t-.002)),after=pointOnSpan(span,Math.min(1,t+.002)),dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
 const u=(tension+1)/2,amplitude=Math.min(3.4,spacing*.17)*(1-u*.62)*strength;
 const envelope=Math.sin(Math.PI*t)**2*Math.exp(-age*(2.2+u*4.8));
 const wave=.72*Math.sin(2*Math.PI*((1.5+u*2.5)*t-(7+u*12)*age))+.28*Math.sin(Math.PI*t)*Math.cos(age*11);
 const d=amplitude*envelope*wave;
 return [p[0]-dy/len*d,p[1]+dx/len*d];
}
