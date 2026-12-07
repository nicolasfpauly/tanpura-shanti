// Orthogonal grammar: four corner knots, four crosses and a central four-leaf loop.
// A separate family is necessary: diagonal mirror gates cannot rotate only some arms.
function makeClover(v){
 const tension=v[5]/100,variation=v[7],u=17.2,ox=160,oy=80,paths=[],dots=[];
 const P=p=>[+(ox+p[0]*u).toFixed(3),+(oy+p[1]*u).toFixed(3)];
 function path(cmds){if(tension<=-1)cmds=cmds.map(c=>c[0]==='C'?['L',c.at(-1)]:c);return cmds.map(([op,...coords])=>op+coords.flatMap(P).join(' ')).join('');}
 const round=Math.max(0,Math.min(1,(tension+1)/1.5)),radius=.42+.06*Math.sin(variation*Math.PI/8);
 function capsule(cx,cy,vertical){
  const tr=(x,y)=>vertical?[cx+y,cy+x]:[cx+x,cy+y],a=1.2,r=radius,k=.5523;
  const cmds=[['M',tr(-a,-r)],['L',tr(a,-r)],['C',tr(a+r*k,-r),tr(a+r,-r*k),tr(a+r,0)],['C',tr(a+r,r*k),tr(a+r*k,r),tr(a,r)],['L',tr(-a,r)],['C',tr(-a-r*k,r),tr(-a-r,r*k),tr(-a-r,0)],['C',tr(-a-r,-r*k),tr(-a-r*k,-r),tr(-a,-r)],['Z']];
  paths.push(path(cmds));
 }
 for(const [cx,cy] of [[0,-2.5],[2.5,0],[0,2.5],[-2.5,0]]){
  capsule(cx,cy,false);capsule(cx,cy,true);
  for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]])dots.push(P([cx+x,cy+y]));
 }
 function knot(cx,cy){
  const a=.5,b=1.05,c=1.48,k=.5*round;let cmds=[['M',[cx-a,cy-a]],['L',[cx+c-k,cy-a]]];
  // One circuit visits four outward lobes; crossings at the four inner corners.
  for(let q=0;q<4;q++){
   const tr=(x,y)=>{for(let n=0;n<q;n++)[x,y]=[-y,x];return [cx+x,cy+y];};
   if(q>0)cmds.push(['L',tr(c-k,-a)]);
   cmds.push(['C',tr(c,-a),tr(c,-a-k),tr(c,-a-k)],['L',tr(c,-c+k)],['C',tr(c,-c),tr(c-k,-c),tr(c-k,-c)],['L',tr(a+k,-c)],['C',tr(a,-c),tr(a,-c+k),tr(a,-c+k)],['L',tr(a,c-k)]);
  }
  cmds.push(['Z']);paths.push(path(cmds));for(const x of [-1,1])for(const y of [-1,1])dots.push(P([cx+x,cy+y]));
 }
 for(const x of [-2.5,2.5])for(const y of [-2.5,2.5])knot(x,y);
 // Four diagonal petals, each returns to the central crossing with a distinct tangent.
 const petal=.8+.08*Math.sin(variation*Math.PI/8);let flower=[['M',[0,0]]];
 for(let q=0;q<4;q++){
  const tr=(x,y)=>{for(let n=0;n<q;n++)[x,y]=[-y,x];return [x,y];};
  flower.push(['C',tr(-petal*.9,petal*.25),tr(-petal*1.25,-petal*.6),tr(-petal,-petal)],['C',tr(-petal*.6,-petal*1.25),tr(petal*.25,-petal*.9),tr(0,0)]);
 }
 flower.push(['Z']);paths.push(path(flower));
 const width=1.05,dotRadius=1.1,validation=validateDrawing(paths,dots,dotRadius,width);
 if(!validation.ok)throw Error('Trèfle : contrôle géométrique échoué '+validation.encircled+'/'+dots.length+' '+validation.clear);
 return {cols:9,rows:9,total:dots.length,dots,missing:[],removed:0,paths,width,dotRadius,loops:paths.length,islands:9,avoided:null,opportunities:null,crossings:null,waveRuns:0,symmetry:'d4',segments:null,validation,key:v.join(','),study:true,composition:'Trèfle · étude'};
}
