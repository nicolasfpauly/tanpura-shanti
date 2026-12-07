/* Curated drop-and-braid compositions. No routeBank random walk is used.
 * Masks are a function of blue/white only. Every component owns its space. */
const DRAWINGS=['Tresse','Gouttes verticales','Gouttes horizontales','Rotation'];
const SIDES=['Triangle','Carré','Rosace','Couronne'];
function coreCell(n,i,j,white){
 const r=(n-1)/2,x=i-r,y=j-r,ax=Math.abs(x),ay=Math.abs(y);
 if(n<5||white<-35)return true;
 if(n===9&&white>=60){
  const core=ax<=1&&ay<=1;
  const top=(y===-4&&ax<=2)||(y===-3&&ax===2),bottom=(y===4&&ax<=2)||(y===3&&ax===2);
  const left=(x===-4&&ay<=2)||(x===-3&&ay===2),right=(x===4&&ay<=2)||(x===3&&ay===2);
  return core||top||bottom||left||right;
 }
 // The reference lattice: a woven square with one drop at each cardinal tip.
 return (ax<r&&ay<r)||(ax===r&&y===0)||(ay===r&&x===0);
}
function panel(n,mask,style,variation=0){
 opts.shape='square';opts.n=n;const g=makeGrid();for(let j=0;j<n;j++)for(let i=0;i<n;i++)g.cells[j*n+i]=+mask(i,j);
 const state=new Uint8Array((g.W+1)*(g.H+1)),symmetry=style===3?'rot4':'axes',gates=new Map();
 const put=(x,y)=>{if(x>=0&&x<=g.W&&y>=0&&y<=g.H&&sides(g,x,y).every(Boolean))gates.set(idx(g,x,y),splitState(x));};
 if(style===1||style===2){
  const putDrop=(x,y)=>style===2?put(y,x):put(x,y);
  // Exact n=7 transcription of the approved drop/reference route.
  for(const y of [n-2,n+2])for(let x=4;x<=2*n-4;x+=2)putDrop(x,y);
  for(const y of [n-1,n+1])for(let x=n-4;x<=n+4;x+=4)putDrop(x,y);
  // Two curated alternatives extend paired returns, never reroll the interior.
  if(variation>=2)for(const y of [n-4,n+4])for(const x of [n-1,n+1])putDrop(x,y);
 }else if(style===3){
  const p=[[n-3,n-4],[n-3,n-2],[n-4,n+1],[n-2,n+1]];
  for(const [x,y]of p)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);put(xx,yy);}
 }
 for(const o of patternOrbits(g,symmetry))if(o.some(([k])=>gates.has(k))){const k=o[0][0],x=k%(g.W+1);setOrbit(state,o,splitState(x));}
 reconnectLooseRings(g,state,symmetry);
 const loops=trace(g,state),G={u:8,ux:8,uy:8,ox:160-n*8,oy:80-n*8},paths=loops.map(l=>polygonToCurvePath(l,G,0)),dots=[],missing=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)(g.cells[j*n+i]?dots:missing).push([G.ox+(2*i+1)*8,G.oy+(2*j+1)*8]);
 return {paths,dots,missing,geometry:G,loops:loops.length,segments:loops.reduce((a,l)=>a+l.length,0),signature:Array.from(state).join(''),symmetry};
}
function pathBounds(paths){const p=paths.flatMap(flattenedPath);return {left:Math.min(...p.map(q=>q[0])),right:Math.max(...p.map(q=>q[0])),top:Math.min(...p.map(q=>q[1])),bottom:Math.max(...p.map(q=>q[1]))};}
function makePattern(v){
 const n=1+v[0]*2,style=v[12],white=v[15],variation=v[14],core=panel(n,(i,j)=>coreCell(n,i,j,white),style,variation),corePlaced=placeComponent(core,160,80,8),placed=[corePlaced],parts=[core];
 const satellite=white>20&&n>=5,satelliteKind=Math.min(3,Math.floor((white-20)/20)),coreBounds=pathBounds(corePlaced.paths),sideBounds=[];
 if(satellite){
  const mask=(i,j)=>satelliteKind===0?i+j<=2:satelliteKind===2?i===1||j===1:satelliteKind===3?!(i===1&&j===1):true;
  const side=panel(3,mask,0),left=placeComponent(side,48,80,8),right=placeComponent(side,272,80,8);
  if(satelliteKind===0){right.paths=right.paths.map(d=>d.replace(/[MLC][^MLCZ]*/g,cmd=>{const a=cmd.slice(1).match(/-?\d*\.?\d+/g).map(Number);for(let i=0;i<a.length;i+=2)a[i]=544-a[i];return cmd[0]+a.join(' ');}));right.dots=right.dots.map(([x,y])=>[544-x,y]);}
  placed.push(left,right);parts.push(side,side);sideBounds.push(pathBounds(left.paths),pathBounds(right.paths));
 }
 const paths=placed.flatMap(p=>p.paths),dots=placed.flatMap(p=>p.dots),missing=placed.flatMap(p=>p.missing),validation=validateDrawing(paths,dots,.5,1.8);
 if(!validation.ok)throw Error('Vérification : '+validation.encircled+'/'+dots.length+' points entourés ; '+validation.clear+' sans contact');
 // Bound the rendered ink, including 1.8 px motion and 1.8 px stroke, both sides.
 const inkAllowance=2*(1.8+.9),gap=sideBounds.length?Math.min(coreBounds.left-sideBounds[0].right,sideBounds[1].left-coreBounds.right)-inkAllowance:Infinity;
 if(gap<12)throw Error('Marge satellites insuffisante : '+gap);
 let frameGap=null;if(n===9&&white>=60){
  const central=panel(3,()=>true,0),centralB=pathBounds(central.paths),frameMin=40;frameGap=frameMin-centralB.right+160-inkAllowance;
  if(frameGap<10)throw Error('Marge centre/cadre insuffisante');
 }
 return {paths,dots,missing,width:1,dotRadius:.5,cols:n,rows:n,total:n*n+(satellite?18:0),removed:n*n-core.dots.length,geometry:{u:8,ux:8,uy:8,cell:16,angle:0,stable:true,fixedScale:true,latticeOrigin:[160,80]},
 validation,loops:parts.reduce((a,p)=>a+p.loops,0),segments:parts.reduce((a,p)=>a+p.segments,0),variant:variation,variantOrdinal:variation+1,variantCount:3,variantSignature:core.signature,traced:DRAWINGS[style],frameLabel:n===9&&white>=60?'Ornements séparés':white<-35?'Entrelacs pleins':'Pointes et gouttes',
 wings:satellite,satelliteSize:satellite?3:0,satelliteKind:satellite?SIDES[satelliteKind]:'Aucun',clearance:satellite?+gap.toFixed(3):null,frameGap:frameGap===null?null:+frameGap.toFixed(3),coreBounds,sideBounds,waveRuns:0,looseRings:0,symmetry:core.symmetry,key:v.join(',')};
}
