/* Named, deterministic motif grammars. The flower families deliberately use
 * a floral vocabulary as well as mirror curves; no random reroll, no raster
 * stretching. Every visible dot is checked against the actual closed curves. */
const GRAMMARS=['Tressage','Gouttes','Rotation','Nœuds croisés','Fleurs','Cœur & pétales','Ornements','Rubans'];
function knotModule(n=2,style=0,variant=0){
 opts.shape='square';opts.n=n;const g=makeGrid(),s=new Uint8Array((g.W+1)*(g.H+1));
 if(style===1)for(const [x,y]of innerCrossings(g))if(x%2===0)s[idx(g,x,y)]=V;
 if(style===2&&n===3)for(const [x,y]of innerCrossings(g))if((x===2||x===4)&&y===3)s[idx(g,x,y)]=V;
 const G={u:8,ux:8,uy:8,ox:160-n*8,oy:80-n*8},loops=trace(g,s),dots=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)dots.push([G.ox+(i*2+1)*8,G.oy+(j*2+1)*8]);
 return {paths:loops.map(l=>polygonToCurvePath(l,G,Math.min(.45,variant/24*.45))),dots,missing:[],geometry:G,segments:loops.reduce((a,l)=>a+l.length,0)};
}
function flowerModule(variant=0,lotus=false,compact=false){
 const paths=[],dots=[],p=z=>Math.round(z*1000)/1000;
 // Four drops meet at an empty lattice vertex; their enclosed dots are the
 // corners of a 16 px square. Tangents, not amplitude jitter, vary the petals.
 const f=variant/24,spread=lotus?.93:1.05,reach=compact?17.5+f:lotus?22+f*2:23+f*3;
 for(const [sx,sy]of [[1,1],[-1,1],[-1,-1],[1,-1]]){
  const ux=sx/Math.SQRT2,uy=sy/Math.SQRT2,nx=-uy,ny=ux,w=compact?4.2:(lotus?6.8:8.5)+(1-f)*1.5;
  const P=(along,across)=>[p(160+ux*along+nx*across),p(80+uy*along+ny*across)].join(' ');
  paths.push('M160 80C'+P(7,w*spread)+' '+P(reach,w)+' '+P(reach,0)+'C'+P(reach,-w)+' '+P(7,-w*spread)+' 160 80Z');
  dots.push([160+sx*8,80+sy*8]);
 }
 return {paths,dots,missing:[],geometry:{u:8},segments:32};
}
function grammarCore(v,id,variant){
 const n=MATRIX_STEPS[v[0]][0],parts=[],t=(v[15]+100)/200,phase=variant/24,add=(p,x,y,a=0)=>{parts.push({...placeComponent(p,x,y,8,a),segments:p.segments});};
 const knot=knotModule(2,0,variant),flower=flowerModule(variant),lotus=flowerModule(variant,true),centre=160,mid=80;
 if(id===3){
  // Four-fold interlaced knots: rotate a square lattice, never stretch it.
  const count=n<5?1:n<9?2:3,stride=32,angle=Math.PI/4;
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
   if(count===3&&t<.24&&i!==1&&j!==1)continue;
   if(count===2&&t<.14){if(i===0&&j===0)add(knot,160,80,angle);continue;}
   const x=(i-(count-1)/2)*stride,y=(j-(count-1)/2)*stride,c=Math.cos(angle),s=Math.sin(angle);
   const outer=Math.max(Math.abs(i-(count-1)/2),Math.abs(j-(count-1)/2));
   add(variant>=8&&outer>0&&((variant>=16)||i===j||i+j===count-1)?flower:knot,160+c*x-s*y,80+s*x+c*y,angle);
  }
 }else if(id===4){
  if(n===9&&variant>=12){
   // Seven four-petal flowers on the same rotated square lattice: 1–2–1–2–1.
   const u=16*Math.SQRT2;
   for(const [x,y]of [[0,-2],[-1,-1],[1,-1],[0,0],[-1,1],[1,1],[0,2]])add(flowerModule(variant,false,true),160+x*u,80+y*u,Math.PI/4);
  }else{
  const count=n<5?1:n<9?2:3,stride=n===7?64:48;
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
   if(count===3&&t<.3&&i!==1&&j!==1)continue;
   if(count===2&&t<.14){if(i===0&&j===0)add(flower,160,80);continue;}
   
   // Rotate the complete constellation so dots retain one square lattice.
   const x=(i-(count-1)/2)*stride,y=(j-(count-1)/2)*stride;
   add(flower,160+x,80+y,0);
  }
  }
 }else if(id===5){
  // A woven core, four leaf ornaments, and (at the rich end) corner knots.
  const coreN=n<7?2:3,arm=n<5?0:n<7?40:48;
  add(knotModule(coreN,variant>12?2:0),160,80,Math.PI/4);
  if(arm){for(const [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0]])add(lotus,160+dx*arm,80+dy*arm,Math.PI/4);}
  if(n===9&&t>.82)for(const [dx,dy]of [[-1,-1],[1,-1],[1,1],[-1,1]])add(knot,160+dx*48,80+dy*48,Math.PI/4);
 }
 return {parts,n};
}
function finalGrammar(v,id,variant,parts,n){
 const m=v[13]||0;if(m){const side=knotModule(m,variant<12?0:2);for(const x of [48,272])parts.push({...placeComponent(side,x,80,8),segments:side.segments});}
 const paths=parts.flatMap(p=>p.paths),dots=parts.flatMap(p=>p.dots),validation=validateDrawing(paths,dots,.65,1);
 if(!validation.ok)throw Error(GRAMMARS[id]+' : '+validation.encircled+'/'+dots.length+' points entourés ; '+validation.clear+' sans contact');
 return {paths,dots,missing:[],width:1,dotRadius:.65,cols:n,rows:n,total:dots.length,removed:0,loops:paths.length,segments:parts.reduce((a,p)=>a+p.segments,0),crossings:null,opportunities:null,avoided:null,waveRuns:0,looseRings:0,symmetry:id===4?'axes':'d4',validation,
 geometry:{u:8,ux:8,uy:8,cell:16,stable:true,latticeOrigin:[160,80],fixedScale:true},wings:!!m,satelliteSize:m,traced:GRAMMARS[id],frameLabel:id===5?'Centre + feuilles':tLabel(v[15]),variant,variantOrdinal:variant+1,variantCount:25,variantSignature:paths.join('|'),key:v.join(','),grammar:id};
}
function tLabel(v){return v< -40?'Motifs aérés':v<50?'Composition ouverte':'Composition pleine';}
function makePattern(v){
 const id=v[16]??0,variant=v[17]??0;
 if(id>=3&&id<=5){const {parts,n}=grammarCore(v,id,variant);return finalGrammar(v,id,variant,parts,n);}
 const w=v.slice();w[12]=[0,1,4,0,0,0,3,2][id];w[14]=Math.round(variant/24*40);
 if(id===6){w[8]=7;w[15]=undefined;w[4]=0;}
 const p=makeLegacyPattern(w);p.traced=GRAMMARS[id];p.key=v.join(',');p.grammar=id;return p;
}
