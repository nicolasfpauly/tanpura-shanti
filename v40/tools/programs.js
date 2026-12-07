/* Each entry selects complete paired-return bands from the reference grammar.
 * This is a catalogue of compositions, not a walk through arbitrary gates. */
const DRAWINGS=['Tresse ouverte','Retours centraux','Gouttes jumelles','Entrelacs latéraux','Gouttes · référence','Double tresse','Cœur tressé','Nœuds en miroir','Gouttes extérieures','Éventails','Rotation douce','Référence horizontale','Gouttes horizontales','Éventails horizontaux'];
const DROP_PROGRAMS=[[],[2],[0,1],[0,1,3],[0,1,2,3],[0,1,2],[0,2,3],[1,3],[0,1,2,3,4],[0,1,2,3,5],[],[0,1,2,3],[0,1],[0,1,2,3,5]];
function panel(n,mask,program,detail=0,roundness=0){
 opts.shape='square';opts.n=n;const g=makeGrid();for(let j=0;j<n;j++)for(let i=0;i<n;i++)g.cells[j*n+i]=+mask(i,j);
 const state=new Uint8Array((g.W+1)*(g.H+1)),symmetry=program===10?'rot4':'axes',gates=new Map();
 const put=(x,y)=>{if(x>=0&&x<=g.W&&y>=0&&y<=g.H&&sides(g,x,y).every(Boolean))gates.set(idx(g,x,y),splitState(x));};
 const add=(x,y)=>program>=11?put(y,x):put(x,y);
 for(const band of DROP_PROGRAMS[program]||[]){
  if(band===0)for(const y of [n-2,n+2])for(const x of [n-1,n+1])add(x,y);
  if(band===1)for(const y of [n-2,n+2])for(let x=4;x<=2*n-4;x+=2)if(x!==n-1&&x!==n+1)add(x,y);
  if(band===2)for(const y of [n-1,n+1])add(n,y);
  if(band===3)for(const y of [n-1,n+1])for(const x of [n-4,n+4])add(x,y);
  if(band===4)for(const y of [n-4,n+4])for(const x of [n-1,n+1])add(x,y);
  if(band===5)for(const y of [n-3,n+3])for(const x of [n-2,n+2])add(x,y);
 }
 if(program===10){const p=[[n-3,n-4],[n-3,n-2],[n-4,n+1],[n-2,n+1]];for(const [x,y]of p)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);put(xx,yy);}}
 // White edits only the detached edge ornaments, within their reserved slots.
 if(n===9&&detail){for(const x of [6,12])for(const y of [1,17])put(x,y);for(const x of [1,17])for(const y of [6,12])put(x,y);}
 for(const o of patternOrbits(g,symmetry))if(o.some(([k])=>gates.has(k))){const k=o[0][0],x=k%(g.W+1);setOrbit(state,o,splitState(x));}
 reconnectLooseRings(g,state,symmetry);
 const loops=trace(g,state),G={u:8,ux:8,uy:8,ox:160-n*8,oy:80-n*8},paths=loops.map(l=>polygonToCurvePath(l,G,roundness)),dots=[],missing=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)(g.cells[j*n+i]?dots:missing).push([G.ox+(2*i+1)*8,G.oy+(2*j+1)*8]);
 return {paths,dots,missing,geometry:G,loops:loops.length,segments:loops.reduce((a,l)=>a+l.length,0),signature:Array.from(state).join(''),symmetry,looseRings:looseRings(loops).length};
}
