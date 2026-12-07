/* Symmetric mirror-curve controls; Kolam Maker upstream is MIT, Olivier Giulieri.
 * All topology edits are complete symmetry orbits, never isolated random gates. */
function controlGrid(raw){const u=raw/32767;return u<=.5?Math.round(2+u*10):Math.min(64,Math.round(7*Math.pow(64/7,(u-.5)*2)));}
function makePattern(values){
 const n=controlGrid(values[0]),cols=n,rows=Math.max(2,Math.round(n/2));
 opts.shape='rect';opts.n=cols;opts.rows=rows;const g=makeGrid();
 const silhouette=values[2]/16383.5-1,tension=values[3]/16383.5-1;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=Math.abs((2*i+1-cols)/cols),y=Math.abs((2*j+1-rows)/rows);
  g.cells[j*cols+i]=silhouette<0?(x+y<=2+silhouette+1e-8?1:0):(Math.min(x,y)<=Math.max(1-.68*silhouette,Math.min(1/cols,1/rows))+1e-8?1:0);
 }
 grid=g;let points=0;for(const c of g.cells)points+=c;
 const internal=innerCrossings(g),s=new Uint8Array((g.W+1)*(g.H+1));
 const sym=cols===rows?'d4':'d4',groups=orbits(g,sym),target=Math.round(internal.length*Math.pow(values[1]/32767,.3));
 const coordinate=k=>[k%(g.W+1),Math.floor(k/(g.W+1))];
 // Remove crossings at the perimeter first, symmetrically, leaving a woven core.
 const ranked=groups.map(orb=>{const [x,y]=coordinate(orb[0][0]);const X=(x-g.W/2)/(g.W/2),Y=(y-g.H/2)/(g.H/2);return {orb,score:Math.max(Math.abs(X),Math.abs(Y))+.12*(X*X+Y*Y),key:Math.min(...orb.map(x=>x[0]))};}).sort((a,b)=>b.score-a.score||a.key-b.key);
 let cross=internal.length;
 for(const {orb} of ranked){if(cross<=target)break;const delta=orb.length;if(Math.abs(cross-delta-target)>Math.abs(cross-target))continue;
  const [x]=coordinate(orb[0][0]);setOrbit(s,orb,x%2===0?V:H);cross-=delta;
 }
 // Check both cell mask and pairing under every symmetry, including H/V swaps.
 for(const [x,y] of internal)for(const tr of symmetries(g,'d4')){const [xx,yy,swap]=tr(x,y),a=s[idx(g,x,y)],b=s[idx(g,xx,yy)];if(b!==(swap?flipHV(a):a))throw Error('asymmetric topology');}
 const loops=trace(g,s),segments=loops.reduce((a,l)=>a+l.length,0);if(segments!==4*points)throw Error('incomplete coverage');
 const spacing=Math.min(304/(2*cols),144/(2*rows)),G={u:spacing,ox:160-cols*spacing,oy:80-rows*spacing};
 const curve=tension<0?.5625-tension*.3375:.5625-tension*.4125;
 const paths=loops.map(l=>loopPath(l,G,curve)),dots=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)if(g.cells[row*cols+col])dots.push([G.ox+(2*col+1)*spacing,G.oy+(2*row+1)*spacing]);
 const P=p=>[f1(G.ox+p[0]*spacing),f1(G.oy+p[1]*spacing)],mid=(a,b)=>[f1((a[0]+b[0])/2),f1((a[1]+b[1])/2)],straight=[],curved=[];
 for(const loop of loops)for(let i=0;i<loop.length;i++){
  const prev=loop[(i+loop.length-1)%loop.length],a=loop[i],b=loop[(i+1)%loop.length],A=P(a),B=P(b);
  if(a[2]===CROSS&&b[2]===CROSS)straight.push({op:'L',p:[A,B],d:`M${A.join(' ')}L${B.join(' ')}`});
  if(a[2]!==CROSS){const from=mid(P(prev),A),to=mid(A,B),c1=from.map((x,j)=>f1(x+curve*(A[j]-x))),c2=to.map((x,j)=>f1(x+curve*(A[j]-x)));curved.push({op:'C',p:[from,c1,c2,to],d:`M${from.join(' ')}C${c1.join(' ')} ${c2.join(' ')} ${to.join(' ')}`});}
 }
 const candidates=straight.length?straight:curved,spans=[];
 // Spatially distributed, bounded set for note-triggered local animation only.
 const stride=Math.max(1,Math.ceil(candidates.length/384));for(let i=0;i<candidates.length;i+=stride)spans.push(candidates[i]);
 return {n,cols,rows,dots,dotRadius:Math.max(.3,Math.min(1.8,spacing*.11)),geometry:G,loops:loops.length,crossings:cross,turns:internal.length-cross,segments,paths,spans,silhouette:silhouette<-.25?'Losange':silhouette>.25?'Croix':'Rectangle',symmetry:cols===rows?'D4':'miroirs X/Y',symmetric:true,width:Math.max(.35,Math.min(1.2,spacing*.15)),key:values.join(',')};
}
self.onmessage=({data})=>{try{self.postMessage({id:data.id,...makePattern(data.values)});}catch(e){self.postMessage({id:data.id,error:String(e)});}};
