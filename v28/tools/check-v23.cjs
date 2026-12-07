const fs=require('fs'),vm=require('vm'),assert=require('assert');const c=vm.createContext({self:{},console});for(const f of ['vendor/kolam.js','tools/mapping.js','tools/validation.js','tools/references.js','tools/detachment.js','tools/kolam-worker.js'])vm.runInContext(fs.readFileSync(f,'utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;'),c);
let count=0;for(const [red,max]of [[-100,9],[-25,9],[25,9],[100,7]]){
 for(let b=-100;b<=100;b++){const cfg=vm.runInContext(`visualSettings([${b},0,100,${red}])`,c);assert(cfg[0]+3<=max);if(cfg[13])assert.equal(cfg[0]+3,max);}
 for(const green of [-100,100]){
 const read=b=>vm.runInContext(`makePattern(visualSettings([${b},${green},100,${red}]))`,c),base=read(max===7?30:50);assert(!base.wings);assert.equal(base.cols,max);
 for(const blue of [75,100]){const p=read(blue);assert(p.validation.ok&&p.waveRuns===0&&p.looseRings===0);assert.equal(p.cols,max);assert.equal(p.satelliteSize,blue===75?3:5);assert.equal(JSON.stringify(p.geometry),JSON.stringify(base.geometry));assert.equal(p.geometry.ux,p.geometry.uy);for(const d of p.dots)assert(d[0]>1&&d[0]<319&&d[1]>1&&d[1]<159);count++;}
 }
}
const prefix=s=>s.split('function makePattern(v){')[0];assert.equal(prefix(fs.readFileSync('tools/kolam-worker.js','utf8')),prefix(fs.readFileSync('../v22/tools/kolam-worker.js','utf8')));for(const f of ['engine.wasm','audio.js'])assert(fs.readFileSync('preview/'+f).equals(fs.readFileSync('../v22/preview/'+f)));
console.log({patterns:count,maxSquares:'9x9',maxDiamond:'7x7',satellitesAfterLimit:true,stableCentre:true,tracingUnchanged:true,audioUnchanged:true});
