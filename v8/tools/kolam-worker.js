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
 const P=p=>[f1(G.ox+p[0]*G.u),f1(G.oy+p[1]*G.u)],mid=(a,b)=>[f1((a[0]+b[0])/2),f1((a[1]+b[1])/2)];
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
function makePattern(v){
 const [size,format,crossControl,removal,composition,tensionControl]=v,cols=Math.max(3,Math.min(12,Math.round(size))),rows=Math.max(3,Math.round(cols*(1-.6*format/100)));
 opts.shape='rect';opts.n=cols;opts.rows=rows;const g=makeGrid();grid=g;
 const groups=cellOrbits(g).map(group=>({group,score:group.reduce((a,k)=>a+compositionScore(k%cols,Math.floor(k/cols),g,composition),0)/group.length})).sort((a,b)=>b.score-a.score||a.group[0]-b.group[0]);
 const total=cols*rows,removeBudget=Math.round(total*removal/100);let removed=0;
 for(const {group} of groups){
  // Keep the central symmetry orbit so an extreme never yields an empty canvas.
  const central=group.some(k=>Math.abs(k%cols-(cols-1)/2)<=.51&&Math.abs(Math.floor(k/cols)-(rows-1)/2)<=.51);
  if(central||removed+group.length>removeBudget)continue;
  for(const k of group)g.cells[k]=0;removed+=group.length;
 }
 const points=total-removed,internal=innerCrossings(g),s=new Uint8Array((g.W+1)*(g.H+1));
 const passageOrbits=orbits(g,'d4'),target=Math.round(internal.length*crossControl/100),coordinate=k=>[k%(g.W+1),Math.floor(k/(g.W+1))];
 const ranked=passageOrbits.map(orb=>{const [x,y]=coordinate(orb[0][0]);const X=(x-g.W/2)/(g.W/2),Y=(y-g.H/2)/(g.H/2);return {orb,score:Math.max(Math.abs(X),Math.abs(Y)),key:Math.min(...orb.map(x=>x[0]))};}).sort((a,b)=>b.score-a.score||a.key-b.key);
 let cross=internal.length;
 for(const {orb} of ranked){if(cross<=target)break;if(Math.abs(cross-orb.length-target)>Math.abs(cross-target))continue;const [x]=coordinate(orb[0][0]);setOrbit(s,orb,x%2===0?H:V);cross-=orb.length;}
 for(const [x,y] of internal)for(const tr of symmetries(g,'d4')){const [xx,yy,swap]=tr(x,y),a=s[idx(g,x,y)],b=s[idx(g,xx,yy)];if(b!==(swap?flipHV(a):a))throw Error('asymmetric pairing');}
 const loops=trace(g,s),segments=loops.reduce((a,l)=>a+l.length,0);if(segments!==4*points)throw Error('incomplete coverage');
 const spacing=Math.min(304/(2*cols),144/(2*rows)),G={u:spacing,ox:160-cols*spacing,oy:80-rows*spacing},tension=tensionControl/100;
 const paths=loops.map(l=>polygonToCurvePath(l,G,tension)),dots=[],missing=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)(g.cells[row*cols+col]?dots:missing).push([G.ox+(2*col+1)*spacing,G.oy+(2*row+1)*spacing]);
 const width=Math.max(.65,Math.min(1.2,spacing*.15)),dotRadius=Math.max(.55,Math.min(1.5,spacing*.095));
 const validation=validateDrawing(paths,dots,dotRadius,width);
 if(!validation.ok)throw Error('Vérification géométrique échouée : '+validation.encircled+'/'+points+' points entourés ; '+validation.clear+'/'+points+' sans contact');
 return {cols,rows,dots,missing,removed,total,dotRadius,geometry:G,paths,width,loops:loops.length,islands:countIslands(g),crossings:cross,segments,rectilinear:tension<=-1,validation,key:v.join(','),composition:['Continu','Cadre','Losange','Rubans'][composition]};
}
self.onmessage=({data})=>{try{self.postMessage({id:data.id,...makePattern(data.values)});}catch(e){self.postMessage({id:data.id,error:String(e)});}};
