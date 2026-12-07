const fs=require('fs'),vm=require('vm'),assert=require('assert');process.chdir(require('path').join(__dirname,'..'));
const src=fs.readFileSync('vendor/kolam.js','utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;');
const c=vm.createContext({self:{}});vm.runInContext(src+'\n'+fs.readFileSync('tools/kolam-worker.js','utf8'),c);const make=vm.runInContext('makePattern',c);
const vals=[0,8192,16384,24576,32767];let total=0;
for(const matrix of [0,16384,32767])for(const cross of vals)for(const shape of [0,16384,32767]){
 const p=make([matrix,cross,shape,16384]);assert(p.cols<=12&&p.rows<=6);assert(p.symmetric);assert.equal(p.segments,4*p.dots.length);assert(p.paths.every(s=>s.endsWith('Z')));assert(p.spans.length);
 const dotSet=new Set(p.dots.map(([x,y])=>`${x.toFixed(4)},${y.toFixed(4)}`));for(const [x,y] of p.dots){assert(dotSet.has(`${(320-x).toFixed(4)},${y.toFixed(4)}`));assert(dotSet.has(`${x.toFixed(4)},${(160-y).toFixed(4)}`));}total++;
}
const d=vm.createContext({});vm.runInContext(fs.readFileSync('tools/local-vibration.js','utf8'),d);const vibrate=vm.runInContext('vibratingPoint',d),span={op:'L',p:[[40,30],[80,70]]};
for(const t of [-1,0,1])for(const age of [.01,.1,.4]){const a=vibrate(span,0,age,t,18,1),b=vibrate(span,1,age,t,18,1);assert(Math.hypot(a[0]-40,a[1]-30)<1e-9);assert(Math.hypot(b[0]-80,b[1]-70)<1e-9);}
const at=vibrate(span,.4,.03,-1,18,1);assert(Math.hypot(at[0]-56,at[1]-46)>.1);
for(const matrix of [0,16384,32767])for(const shape of vals){const p=make([matrix,8192,shape,0]);assert(p.rectilinear);assert(p.paths.every(s=>!/[CQAST]/i.test(s)));}
console.log('PASS',total,'symmetric topologies, all closed paths and complete dot coverage, immobile anchors and local displacement');
