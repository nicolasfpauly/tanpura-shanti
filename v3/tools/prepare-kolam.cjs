/* Uses unmodified Kolam Maker (MIT, Olivier Giulieri) as the topology oracle. */
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const src=fs.readFileSync('vendor/kolam.js','utf8'),key='bgaaaadcapaalaataahasdaaaagj';
const c=vm.createContext({console});vm.runInContext(src,c);
const motif=vm.runInContext(`(()=>{opts.n=7;opts.shape='square';grid=makeGrid();st=decode('${key}');if(!st)throw Error('decode');const ls=trace(grid,st),inside=innerCrossings(grid);return {loops:ls,states:Array.from(st),inside,counts:{grid:[grid.cw,grid.ch],loops:ls.length,segments:ls.reduce((a,x)=>a+x.length,0),internal:inside.length,crossings:inside.filter(([x,y])=>st[idx(grid,x,y)]===CROSS).length,turns:inside.filter(([x,y])=>st[idx(grid,x,y)]!==CROSS).length},d:loopPath(ls[0],{u:10,ox:90,oy:10},.15+.55*.75)};})()`,c);
if(JSON.stringify(motif.counts)!==JSON.stringify({grid:[7,7],loops:1,segments:196,internal:84,crossings:68,turns:16}))throw Error(JSON.stringify(motif.counts));
// Independent directed diamond-edge check, not coordinate-only loop detection.
const loop=motif.loops[0],edges=new Set();for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length];if(Math.abs(a[0]-b[0])!==1||Math.abs(a[1]-b[1])!==1)throw Error('not diagonal');const id=[a.slice(0,2).join(','),b.slice(0,2).join(',')].sort().join('/');if(edges.has(id))throw Error('repeated edge');edges.add(id);}if(edges.size!==196)throw Error('coverage');
const commands=motif.d.match(/[MLCZ][^MLCZ]*/g).map(s=>({op:s[0],v:s.slice(1).trim().split(/\s+/).filter(Boolean).map(Number)}));
let cursor=commands[0].v,segments=[];for(const cmd of commands.slice(1)){if(cmd.op==='Z')continue;segments.push({op:cmd.op,from:cursor,v:cmd.v});cursor=cmd.v.slice(-2);}
// Arc-length LUT: adaptively flatten each cubic until polygon/chord error < .001 px.
let samples=[{x:commands[0].v[0],y:commands[0].v[1],s:0}],length=0;
function add(p){const q=samples.at(-1);length+=Math.hypot(p[0]-q.x,p[1]-q.y);samples.push({x:p[0],y:p[1],s:length});}
function cubic(a,b,c,d,depth=0){const chord=Math.hypot(d[0]-a[0],d[1]-a[1]),poly=Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1])+Math.hypot(d[0]-c[0],d[1]-c[1]);if(poly-chord<.00001||depth>12){add(d);return;}const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],ab=mid(a,b),bc=mid(b,c),cd=mid(c,d),abc=mid(ab,bc),bcd=mid(bc,cd),m=mid(abc,bcd);cubic(a,ab,abc,m,depth+1);cubic(m,bcd,cd,d,depth+1);}
for(const seg of segments){if(seg.op==='L')add(seg.v);else cubic(seg.from,seg.v.slice(0,2),seg.v.slice(2,4),seg.v.slice(4,6));}
if(Math.hypot(samples[0].x-samples.at(-1).x,samples[0].y-samples.at(-1).y)>.001)throw Error('open geometry');
const round=x=>Math.round(x*100000)/100000;
const data={key,counts:motif.counts,roundness:.5625,d:motif.d,totalLength:round(length),samples:samples.map(p=>[round(p.x),round(p.y),round(p.s)]),segments};
fs.writeFileSync('build/kolam.json',JSON.stringify(data,null,2));
fs.writeFileSync('tools/kolam-data.js','const KOLAM='+JSON.stringify(data)+';\n');
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 320 160"><rect width="320" height="160" fill="#000000"/>';
// Short independent paths avoid native per-path rasterizer complexity limits.
for(let i=0;i<segments.length;i+=14){const group=segments.slice(i,i+14);svg+='<path fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" d="M'+group[0].from.join(' ')+group.map(s=>s.op+s.v.join(' ')).join('')+'"/>';}
svg+='</svg>';fs.writeFileSync('build/kolam-native.svg',svg);
console.log({...data.counts,length:data.totalLength,samples:samples.length,svgBytes:svg.length,upstreamSha256:crypto.createHash('sha256').update(src).digest('hex')});
