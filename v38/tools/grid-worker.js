/* One fixed 16 px square lattice. Green edits pairings, never the dot mask.
 * White removes complete D4 cell orbits; the faint lattice remains displayed. */
function buildFrame(g,control){
 const t=Math.max(0,Math.min(1,(control+100)/200)),r=(g.cw-1)/2;
 if(g.cw>=5){
  const orbit=cellOrbits(g).filter(o=>o.every(k=>{const x=Math.abs(k%g.cw-r),y=Math.abs(Math.floor(k/g.cw)-r);return Math.max(x,y)===r-1;}));
  orbit.sort((a,b)=>{const score=o=>Math.min(...o.map(k=>Math.min(Math.abs(k%g.cw-r),Math.abs(Math.floor(k/g.cw)-r))));return score(b)-score(a);});
  // The inner moat opens in symmetric groups; the outer frame never moves.
  const budget=Math.floor(Math.max(0,t-.18)/.82*orbit.length+.0001);
  for(let i=0;i<budget;i++)orbit[i].forEach(k=>g.cells[k]=0);
  tidyMask(g);
 }
 return t<.18?'Plein':t<.5?'Ouvertures':t<.8?'Cadre ajouré':'Centre + cadre';
}
function makePattern(v){
 const core=makeSinglePattern(v),n=core.cols,m=v[13]||0,unit=8;
 const placed=[placeComponent(core,160,80,unit)],parts=[core];
 if(m){
  const sideValues=v.slice();sideValues[0]=m===5?2:1;sideValues[8]=0;sideValues[4]=0;
  // Satellite vocabulary follows white, independent of the green core drawing.
  sideValues[12]=Math.min(4,Math.floor((v[15]+100)/40));sideValues[14]=Math.max(0,Math.round((v[15]+100)%40));sideValues[15]=undefined;
  const side=makeSinglePattern(sideValues);
  for(const x of [48,272]){placed.push(placeComponent(side,x,80,unit));parts.push(side);}
 }
 const paths=placed.flatMap(p=>p.paths),dots=placed.flatMap(p=>p.dots),missing=placed.flatMap(p=>p.missing);
 const validation=validateDrawing(paths,dots,.65,1.8);if(!validation.ok)throw Error('Contours invalides : '+validation.encircled+'/'+dots.length);
 return {...core,paths,dots,missing,width:1,dotRadius:.65,validation,total:parts.reduce((a,p)=>a+p.total,0),removed:parts.reduce((a,p)=>a+p.removed,0),loops:parts.reduce((a,p)=>a+p.loops,0),segments:parts.reduce((a,p)=>a+p.segments,0),
 geometry:{u:8,ux:8,uy:8,cell:16,angle:0,stable:true,latticeOrigin:[160,80],fixedScale:true},wings:!!m,satelliteSize:m,traced:TRACES[v[12]??0],key:v.join(',')};
}
