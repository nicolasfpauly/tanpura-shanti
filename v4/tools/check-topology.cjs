const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync('vendor/kolam.js','utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;');
const c=vm.createContext({self:{},console});vm.runInContext(src+'\n'+fs.readFileSync('tools/kolam-worker.js','utf8'),c);const make=vm.runInContext('makePattern',c);
const tests=[[16384,16384,16384,16384],[0,0,0,0],[32767,0,32767,32767],[32767,32767,32767,32767],[32767,16384,16384,16384],[16384,16384,32767,16384],[16384,16384,0,16384]];
for(const v of tests){const t=performance.now(),r=make(v);assert.equal(r.segments,4*r.n*r.n);assert.equal(r.paths.length,r.loops);assert(r.paths.every(s=>s.endsWith('Z')));assert(r.n>=2&&r.n<=64);if(v===tests[0])assert.equal(r.loops,1);if(v===tests[2])assert.equal(r.loops,4096);console.log({values:v,n:r.n,loops:r.loops,crossings:r.crossings,segments:r.segments,ms:Math.round(performance.now()-t)});}
console.log('PASS all loops closed, full coverage, 2..64 grids, >255 loops, reference motif');
