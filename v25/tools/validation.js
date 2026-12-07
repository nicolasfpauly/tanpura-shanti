/* Geometric check of the actual drawn polylines/cubics, not just mirror topology.
 * Conservative numerical winding test, per closed orbit and per active dot.
 * Non-contact is tested against the visible dot disc plus half the stroke width.
 */
function flattenedPath(d){
 const cmds=d.match(/[MLCZ][^MLCZ]*/g),points=[];let current,start;
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 function cubic(a,b,c,e,depth=0){
  const chord=Math.hypot(e[0]-a[0],e[1]-a[1]),poly=Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1])+Math.hypot(e[0]-c[0],e[1]-c[1]);
  if(poly-chord<.00001||depth>=13){points.push(e);return;}
  const ab=mid(a,b),bc=mid(b,c),ce=mid(c,e),abc=mid(ab,bc),bce=mid(bc,ce),m=mid(abc,bce);cubic(a,ab,abc,m,depth+1);cubic(m,bce,ce,e,depth+1);
 }
 for(const cmd of cmds){const op=cmd[0],n=(cmd.slice(1).match(/-?\d*\.?\d+/g)||[]).map(Number);
  if(op==='M'){current=n;start=n;points.push(n);}else if(op==='L'){current=n;points.push(n);}else if(op==='C'){cubic(current,n.slice(0,2),n.slice(2,4),n.slice(4,6));current=n.slice(4,6);}else if(op==='Z'){if(Math.hypot(current[0]-start[0],current[1]-start[1])>.001)points.push(start);current=start;}
 }return points;
}
function pointSegmentDistance(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],den=x*x+y*y,t=den?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/den)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);}
function windingNumber(poly,p){let w=0;for(let i=1;i<poly.length;i++){const a=poly[i-1],b=poly[i],cross=(b[0]-a[0])*(p[1]-a[1])-(p[0]-a[0])*(b[1]-a[1]);if(a[1]<=p[1]&&b[1]>p[1]&&cross>0)w++;else if(a[1]>p[1]&&b[1]<=p[1]&&cross<0)w--;}return w;}
function validateDrawing(paths,dots,radius,width){
 const polys=paths.map(flattenedPath);let encircled=0,clear=0,minClearance=Infinity;
 const details=dots.map(p=>{let min=Infinity,wrapped=false;for(const poly of polys){if(windingNumber(poly,p)!==0)wrapped=true;for(let i=1;i<poly.length;i++)min=Math.min(min,pointSegmentDistance(p,poly[i-1],poly[i]));}
  const margin=min-radius-width/2;if(wrapped)encircled++;if(margin>.05)clear++;minClearance=Math.min(minClearance,margin);return {x:p[0],y:p[1],wrapped,clearance:Math.round(margin*1000)/1000};});
 const closed=polys.every(p=>p.length>2&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.001);
 return {ok:closed&&encircled===dots.length&&clear===dots.length,closed,checked:dots.length,encircled,clear,minClearance:Math.round(minClearance*1000)/1000,details,method:'enroulement non nul dans au moins un circuit ; distance au trait aplati adaptativement'};
}
