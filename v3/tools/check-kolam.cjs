const fs=require('fs'),vm=require('vm'),assert=require('assert');
const data=JSON.parse(fs.readFileSync('build/kolam.json'));
const c=vm.createContext({});vm.runInContext(fs.readFileSync('tools/kolam-animation.js','utf8'),c);const a=vm.runInContext('createKolamAnimation',c)(data);
const L=data.totalLength;
assert.deepEqual(data.counts,{grid:[7,7],loops:1,segments:196,internal:84,crossings:68,turns:16});
for(let i=0;i<4;i++){a.pluck(i);assert.equal(a.target,(i+1)*L/4);const start=a.sample(i),mid=a.sample(i+.5),end=a.sample(i+1);assert(mid>start&&end>mid);assert(Math.abs(end-(i+1)*L/4)<1e-7);}
assert.equal(a.plucks,4);assert.equal(a.distance,L);const p=a.pointAt(0),q=a.pointAt(L);assert(Math.hypot(p[0]-q[0],p[1]-q[1])<.001);
const b=vm.runInContext('createKolamAnimation',c)(data);let prev=0;for(let i=0;i<20;i++){b.pluck(i*.16);for(let t=0;t<.16;t+=.01){const now=b.sample(i*.16+t);assert(now>=prev-1e-6&&now<=b.target);prev=now;}}assert.equal(b.target,5*L);
const bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};for(const [x,y] of data.samples){bounds.minX=Math.min(bounds.minX,x);bounds.maxX=Math.max(bounds.maxX,x);bounds.minY=Math.min(bounds.minY,y);bounds.maxY=Math.max(bounds.maxY,y);}
assert(Math.abs((bounds.minX+bounds.maxX)/2-160)<.01);assert(Math.abs((bounds.minY+bounds.maxY)/2-80)<.01);assert(Math.abs((bounds.maxX-bounds.minX)-(bounds.maxY-bounds.minY))<.01);
console.log('PASS topology, directed edges, quarter lengths, continuous monotone interpolation, 5 cycles, square centering',bounds);
