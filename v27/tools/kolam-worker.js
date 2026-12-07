/* Symmetric mirror-curve controls; Kolam Maker upstream is MIT, Olivier Giulieri.
 * All topology edits are complete symmetry orbits, never isolated random gates. */
function controlGrid(raw){return 2+Math.round(raw/32767*10);}
function cornerGeometry(from,q,to,tension){
 const amount=Math.min(1,Math.max(0,tension+1)),k=.5625+Math.max(0,tension)*.3375;
 const a=q.map((x,j)=>f1(x+amount*(from[j]-x))),b=q.map((x,j)=>f1(x+amount*(to[j]-x)));
 const c1=a.map((x,j)=>f1(x+k*(q[j]-x))),c2=b.map((x,j)=>f1(x+k*(q[j]-x)));
 return {a,b,c1,c2,amount};
}
function polygonToCurvePath(loop,G,tension){
 const P=p=>[f1(G.ox+p[0]*(G.ux||G.u)),f1(G.oy+p[1]*(G.uy||G.u))],mid=(a,b)=>[f1((a[0]+b[0])/2),f1((a[1]+b[1])/2)];
 let m=mid(P(loop.at(-1)),P(loop[0])),d='M'+m.join(' ');
 for(let i=0;i<loop.length;i++){
  const q=P(loop[i]),to=mid(q,P(loop[(i+1)%loop.length]));
  if(loop[i][2]===CROSS)d+='L'+to.join(' ');
  else if(tension<=-1)d+='L'+q.join(' ')+'L'+to.join(' ');
  else{const c=cornerGeometry(m,q,to,tension);d+='L'+c.a.join(' ')+'C'+c.c1.join(' ')+' '+c.c2.join(' ')+' '+c.b.join(' ')+'L'+to.join(' ');}
  m=to;
 }
 return d+'Z';
}
function cellOrbits(g){
 const done=new Set(),out=[];
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++){
  const id=j*g.cw+i;if(done.has(id))continue;
  const set=new Set();for(const tr of symmetries(g,'d4')){const [X,Y]=tr(2*i+1,2*j+1);set.add(((Y-1)/2)*g.cw+(X-1)/2);}
  const group=[...set];group.forEach(k=>done.add(k));out.push(group);
 }return out;
}
function compositionScore(i,j,g,mode){
 const x=Math.abs((2*i+1-g.cw)/Math.max(1,g.cw-1)),y=Math.abs((2*j+1-g.ch)/Math.max(1,g.ch-1));
 if(mode===0)return Math.max(x,y)+.12*(x+y);
 if(mode===2)return x+y;
 if(mode===3){const ribbon=y<.18||(y>.7&&x<.65);return (ribbon?0:4)+Math.max(x,y)*.1;}
 const core=x<=.32&&y<=.32,arms=(y>=.72&&x<=.55)||(x>=.72&&y<=.55);
 return core?-3:arms?-.5+.1*Math.max(x,y):4+Math.max(x,y)*.1;
}
function countIslands(g){let n=0;const seen=new Set();for(let q=0;q<g.cells.length;q++)if(g.cells[q]&&!seen.has(q)){n++;const stack=[q];seen.add(q);while(stack.length){let k=stack.pop(),x=k%g.cw,y=Math.floor(k/g.cw);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,id=yy*g.cw+xx;if(xx>=0&&xx<g.cw&&yy>=0&&yy<g.ch&&g.cells[id]&&!seen.has(id)){seen.add(id);stack.push(id);}}}}return n;}
function patternSymmetries(g,sym){return sym==='axes'?[(x,y)=>[x,y,false],(x,y)=>[g.W-x,y,false],(x,y)=>[x,g.H-y,false],(x,y)=>[g.W-x,g.H-y,false]]:symmetries(g,sym);}
function patternOrbits(g,sym){
 if(sym!=='axes')return orbits(g,sym);
 const seen=new Set(),out=[];
 for(const [x,y] of innerCrossings(g)){const k=idx(g,x,y);if(seen.has(k))continue;const group=new Map();for(const t of patternSymmetries(g,sym)){const [xx,yy,sw]=t(x,y);const kk=idx(g,xx,yy);group.set(kk,sw);seen.add(kk);}out.push([...group]);}return out;
}
function makeSinglePattern(v){
 const [size,format,avoidControl,removal,detachment,tensionControl,arrangement=4,variation=0,composition=0]=v,[cols,rows]=MATRIX_STEPS[Math.max(0,Math.min(7,Math.round(size)))];
 opts.shape='rect';opts.n=cols;opts.rows=rows;const g=makeGrid();grid=g;
 const groups=cellOrbits(g).map(group=>({group,score:group.reduce((a,k)=>a+compositionScore(k%cols,Math.floor(k/cols),g,composition),0)/group.length})).sort((a,b)=>b.score-a.score||a.group[0]-b.group[0]);
 const total=cols*rows,removeBudget=Math.round(total*removal/100);let removed=0;
 for(const {group} of groups){
  // Keep the central symmetry orbit so an extreme never yields an empty canvas.
  const central=group.some(k=>Math.abs(k%cols-(cols-1)/2)<=.51&&Math.abs(Math.floor(k/cols)-(rows-1)/2)<=.51);
  if(central||removed+group.length>removeBudget)continue;
  for(const k of group)g.cells[k]=0;removed+=group.length;
 }
 if(composition===9){
  // A frame and a separate centre on the same square lattice.
  if(cols>=6)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)g.cells[j*cols+i]=(i===0||j===0||i===cols-1||j===rows-1||(i>=2&&j>=2&&i<cols-2&&j<rows-2))?1:0;
 }else if(composition>=4){referenceMask(g,composition);removed=total-g.cells.reduce((a,b)=>a+b,0);}
 if(!v[10])applyDensity(g,v[9]||0);
 openDetachmentSpaces(g,detachment);if(v[10])applyDensity(g,v[9]||0);tidyMask(g);removed=total-g.cells.reduce((a,b)=>a+b,0);
 const points=total-removed,internal=innerCrossings(g),s=new Uint8Array((g.W+1)*(g.H+1));
 const traced=v[12]??0,strict=true,symmetry=traced===4?'rot4':'axes';
 const coordinate=k=>[k%(g.W+1),Math.floor(k/(g.W+1))],passageOrbits=patternOrbits(g,symmetry);
 const joinState=x=>x%2===0?H:V;
 function wavePenalty(state){let n=0;for(const [x,y]of internal){if(state[idx(g,x,y)]!==joinState(x))continue;const nx=x+(x%2?0:2),ny=y+(x%2?2:0);if(nx<=g.W&&ny<=g.H&&state[idx(g,nx,ny)]===joinState(nx))n++;}return n;}
 function priority(x,y){
  const dx=(x-cols)/cols,dy=(y-rows)/rows,ax=Math.abs(dx),ay=Math.abs(dy);
  if(traced===1){
   // Scaled reference: three vertical drop lanes and two horizontal returns.
   const vertical=x%2===0;
   return vertical?Math.abs(ay-2/7)+.3*Math.abs(ax-3/7):Math.abs(ay-1/7)+.35*Math.min(ax,Math.abs(ax-4/7));
  }
  if(traced===2)return Math.abs(ay-.42)+.28*ax;
  if(traced===3){const centres=[-.5,0,.5],d=a=>Math.min(...centres.map(c=>Math.abs(a-c)));return d(dx)+d(dy)+.06*Math.abs(ax-ay);}
  // Quarter-turn pattern with handedness; do not mirror each quadrant.
  let X=dx,Y=dy;for(let k=0;k<4&&(X<0||Y<0);k++)[X,Y]=[-Y,X];
  return Math.abs(X-.28)+Math.abs(Y-.58)+(x%2===0?.015:0);
 }
 const fraction=[0,.32,.38,.5,.42][traced],target=Math.round(internal.length*fraction),ranked=passageOrbits.map(orb=>({orb,score:Math.min(...orb.map(([k])=>priority(...coordinate(k))))})).sort((a,b)=>a.score-b.score||a.orb[0][0]-b.orb[0][0]);
 let changed=0;
 for(const {orb}of ranked){
  if(changed>=target)break;
  const [x]=coordinate(orb[0][0]);setOrbit(s,orb,splitState(x));
  if(!keepsBraids(g,s)||wavePenalty(s)>0||looseRings(trace(g,s)).length){setOrbit(s,orb,CROSS);continue;}
  changed+=orb.length;
 }
 const ringsReconnected=reconnectLooseRings(g,s,symmetry),cross=internal.filter(([x,y])=>s[idx(g,x,y)]===CROSS).length;
 for(const [x,y]of internal)for(const tr of patternSymmetries(g,symmetry)){const [xx,yy,swap]=tr(x,y),a=s[idx(g,x,y)],b=s[idx(g,xx,yy)];if(b!==(swap?flipHV(a):a))throw Error('asymmetric pairing');}
 if(wavePenalty(s)!==0)throw Error('consecutive joining mirrors');
 const loops=trace(g,s),segments=loops.reduce((a,l)=>a+l.length,0);if(segments!==4*points)throw Error('incomplete coverage');
 // The full square lattice owns the framing; masks never refit it.
 const spacing=72/cols,ux=spacing,uy=spacing,G={u:spacing,ux,uy,ox:160-cols*spacing,oy:80-rows*spacing},tension=tensionControl/100;
 const paths=loops.map(l=>polygonToCurvePath(l,G,tension)),dots=[],missing=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)(g.cells[row*cols+col]?dots:missing).push([G.ox+(2*col+1)*ux,G.oy+(2*row+1)*uy]);
 const width=Math.max(.65,Math.min(1.2,spacing*.15)),dotRadius=Math.max(.55,Math.min(1.5,spacing*.095));
 const validation=validateDrawing(paths,dots,dotRadius,width);
 if(!validation.ok)throw Error('Vérification géométrique échouée : '+validation.encircled+'/'+points+' points entourés ; '+validation.clear+'/'+points+' sans contact');
 return {cols,rows,dots,missing,removed,total,dotRadius,geometry:G,paths,width,loops:loops.length,detachment,ringsReconnected,looseRings:looseRings(loops).length,islands:countIslands(g),avoided:internal.length-cross,opportunities:internal.length,crossings:cross,waveRuns:wavePenalty(s),symmetry,dropSafe:strict?internal.every(([x,y])=>s[idx(g,x,y)]===CROSS||s[idx(g,x,y)]===splitState(x)):null,segments,rectilinear:tension<=-1,validation,key:v.join(','),composition:['Continu','Cadre','Losange','Rubans','Gouttes','Rotation','Trèfle','Ornements'][composition]};
}
// Similarity transforms only: equal scale on both axes, optional 45° rotation.
function placeComponent(p,x,y,unit,angle=0){
 const factor=unit/p.geometry.u,c=Math.cos(angle),s=Math.sin(angle),round=z=>Math.round(z*1000)/1000;
 const P=([px,py])=>{const a=(px-160)*factor,b=(py-80)*factor;return [round(x+c*a-s*b),round(y+s*a+c*b)];};
 const paths=p.paths.map(d=>d.replace(/[MLC][^MLCZ]*/g,cmd=>{
  const nums=cmd.slice(1).match(/-?\d*\.?\d+/g).map(Number),out=[];
  for(let i=0;i<nums.length;i+=2)out.push(...P(nums.slice(i,i+2)));
  return cmd[0]+out.join(' ');
 }));
 return {paths,dots:p.dots.map(P),missing:p.missing.map(P)};
}
function makePattern(v){
 const core=makeSinglePattern(v),mode=v[11]??0,n=core.cols,m=v[13]||0,angle=mode===3?Math.PI/4:0,
  extent=angle?Math.SQRT2:1,wings=m>0,gap=.55,
  // Reserve the final side width once the central matrix reaches its limit.
  // Adding 3x3 and 5x5 satellites then preserves every central coordinate.
  span=n*extent+(n===matrixLimit(mode)?2*(5+gap):0),cell=Math.min(304/span,144/(n*extent)),unit=cell/2,
  placed=[placeComponent(core,160,80,unit,angle)];
 const parts=[core];
 if(wings){
  const sideValues=v.slice();sideValues[0]=m-3;sideValues[8]=4;sideValues[4]=0;sideValues[12]=0;
  const side=makeSinglePattern(sideValues),dx=(n*extent/2+gap+m/2)*cell;
  placed.push(placeComponent(side,160-dx,80,unit),placeComponent(side,160+dx,80,unit));parts.push(side,side);
 }
 const paths=placed.flatMap(p=>p.paths),dots=placed.flatMap(p=>p.dots),missing=placed.flatMap(p=>p.missing),
  width=Math.max(.65,Math.min(1.05,unit*.15)),dotRadius=Math.max(.55,Math.min(1.25,unit*.12)),validation=validateDrawing(paths,dots,dotRadius,width);
 if(!validation.ok)throw Error('Vérification de la composition : '+validation.encircled+'/'+dots.length);
 return {...core,paths,dots,missing,width,dotRadius,validation,
  total:parts.reduce((a,p)=>a+p.total,0),removed:parts.reduce((a,p)=>a+p.removed,0),loops:parts.reduce((a,p)=>a+p.loops,0),crossings:parts.reduce((a,p)=>a+p.crossings,0),segments:parts.reduce((a,p)=>a+p.segments,0),
  geometry:{u:unit,ux:unit,uy:unit,ox:160-n*unit,oy:80-n*unit,cell,angle,stable:true},
  layout:COMPOSITIONS[mode],traced:TRACES[v[12]??0],wings,satelliteSize:m,key:v.join(',')};
}
self.onmessage=({data})=>{try{self.postMessage({id:data.id,...makePattern(data.values)});}catch(e){self.postMessage({id:data.id,error:String(e)});}};
