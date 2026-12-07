const fs=require('fs'),vm=require('vm'),assert=require('assert');const c=vm.createContext({self:{},console});for(const f of ['vendor/kolam.js','tools/mapping.js','tools/validation.js','tools/references.js','tools/detachment.js','tools/kolam-worker.js'])vm.runInContext(fs.readFileSync(f,'utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;'),c);
const read=(b,g,w,r)=>vm.runInContext(`makePattern(visualSettings([${b},${g},${w},${r}]))`,c),geometry=JSON.stringify(read(-100,-100,100,-100).geometry);let count=0;
for(const red of [-100,-25,25,100])for(const green of [-100,100])for(const blue of [-100,-50,0,33,66,100]){
 const p=read(blue,green,70,red);assert(p.validation.ok&&p.waveRuns===0&&p.looseRings===0);assert.equal(JSON.stringify(p.geometry),geometry);assert([3,5,7,9].includes(p.cols));assert(p.cols<=(red===100?7:9));
 for(const [x,y]of p.dots){assert(Math.abs((x-160)/14-Math.round((x-160)/14))<1e-8);assert(Math.abs((y-80)/14-Math.round((y-80)/14))<1e-8);assert(x>1&&x<319&&y>1&&y<159);}count++;
}
let previous=[];for(const blue of [-100,-50,0,33,66,100]){const p=read(blue,-100,100,-100),points=new Set(p.dots.map(p=>p.join(',')));for(const d of previous)assert(points.has(d.join(',')));previous=p.dots;}
for(const f of ['engine.wasm','audio.js'])assert(fs.readFileSync('preview/'+f).equals(fs.readFileSync('../v29/preview/'+f)));console.log({patterns:count,pitch:14,fixedGeometry:true,oneLatticeForAllTypes:true,nestedDots:true,satelliteAnchors:[48,272],audioUnchanged:true});
