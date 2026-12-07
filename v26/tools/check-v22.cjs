const fs=require('fs'),vm=require('vm'),assert=require('assert');const c=vm.createContext({self:{},console});for(const f of ['vendor/kolam.js','tools/mapping.js','tools/validation.js','tools/references.js','tools/detachment.js','tools/kolam-worker.js'])vm.runInContext(fs.readFileSync(f,'utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;'),c);
const read=(b,g,w,r)=>vm.runInContext(`makePattern(visualSettings([${b},${g},${w},${r}]))`,c);let count=0;const bad=[];
for(const r of [-100,-25,25,100])for(const g of [-100,-50,0,50,100]){
 const base=read(50,g,100,r);assert.equal(base.cols,10);assert.equal(base.wings,false);
 for(const b of [70,100])for(const w of [100,-100]){try{const p=read(b,g,w,r);assert.equal(p.cols,10);assert.equal(p.rows,10);assert.equal(p.satelliteSize,b===70?3:5);assert(p.wings);assert(p.validation.ok&&p.waveRuns===0&&p.looseRings===0);assert.equal(JSON.stringify(p.geometry),JSON.stringify(base.geometry));for(const d of p.dots)assert(d[0]>1&&d[0]<319&&d[1]>1&&d[1]<159);count++;}catch(e){bad.push({b,g,w,r,error:e.message});}}
}
for(const b of [-100,0,50])for(const r of [-100,-25,25,100]){const p=read(b,0,100,r);assert(!p.wings&&p.satelliteSize===0);count++;}
fs.writeFileSync('build/check-v22.json',JSON.stringify({count,bad},null,2));console.log({count,failures:bad.length,bad:bad.slice(0,5),centreStable:true});if(bad.length)process.exit(1);
