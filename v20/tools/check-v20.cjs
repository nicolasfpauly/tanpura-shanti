const fs=require('fs'),vm=require('vm'),assert=require('assert');
const c=vm.createContext({self:{},console});for(const file of ['vendor/kolam.js','tools/mapping.js','tools/validation.js','tools/references.js','tools/detachment.js','tools/kolam-worker.js'])vm.runInContext(fs.readFileSync(file,'utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;'),c);
let count=0;const bad=[];
for(let f=0;f<3;f++)for(let mode=0;mode<3;mode++)for(const blue of [-100,-40,0,60,100])for(const green of [-100,0,100])for(const white of [-100,0,100]){
 try{const p=vm.runInContext(`makePattern([...visualSettings([${blue},${green},${white},0],${f}),${mode}])`,c);assert(p.validation.ok);assert.equal(p.geometry.ux,p.geometry.uy);assert.equal(p.waveRuns,0);assert.equal(p.looseRings,0);assert(p.rows<=10);for(const dot of p.dots)assert(dot[0]>1&&dot[0]<319&&dot[1]>1&&dot[1]<159);count++;}catch(e){bad.push({f,mode,blue,green,white,error:e.message});}
}
for(let mode=0;mode<3;mode++)for(let f=0;f<3;f++){
 const read=(g,w)=>vm.runInContext(`makePattern([...visualSettings([0,${g},${w},0],${f}),${mode}])`,c),base=read(100,100);
 for(const [g,w]of [[-100,100],[0,0],[100,-100]]){const p=read(g,w);assert.equal(JSON.stringify(p.geometry),JSON.stringify(base.geometry));for(const dot of p.dots)assert(base.dots.some(d=>Math.hypot(d[0]-dot[0],d[1]-dot[1])<.002));}
}
fs.mkdirSync('build',{recursive:true});fs.writeFileSync('build/geometry-v20.json',JSON.stringify({count,bad},null,2));console.log({count,bad:bad.slice(0,6),failures:bad.length,stableFraming:true});if(bad.length)process.exit(1);
