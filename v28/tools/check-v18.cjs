const fs=require('fs'),vm=require('vm'),assert=require('assert');
function context(base){const c=vm.createContext({self:{},console});for(const file of ['vendor/kolam.js','tools/validation.js','tools/mapping.js','tools/references.js','tools/detachment.js','tools/kolam-worker.js'])vm.runInContext(fs.readFileSync(base+'/'+file,'utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;'),c);return c;}
const old=context('../v17'),now=context('.');let count=0;
const values=[[0,0,0,0],[40,-39,-42,100],[-50,60,50,-60],[0,0,-100,-100],[0,0,100,100]];
for(let f=0;f<3;f++)for(const v of values){
 const expected=vm.runInContext(`visualSettings(${JSON.stringify([v[0],v[1],-v[2],-v[3]])},${f},0)`,old),actual=vm.runInContext(`visualSettings(${JSON.stringify(v)},${f},0)`,now);
 assert.equal(JSON.stringify(actual),JSON.stringify(expected));
 const p=vm.runInContext(`makePattern(visualSettings(${JSON.stringify(v)},${f},0))`,now);assert(p.validation.ok&&p.waveRuns===0&&p.looseRings===0);count++;
 for(let m=1;m<5;m++)assert.equal(JSON.stringify(vm.runInContext(`visualSettings(${JSON.stringify(v)},${f},${m})`,now)),JSON.stringify(vm.runInContext(`visualSettings(${JSON.stringify(v)},${f},${m})`,old)));
}
console.log({M1_inverted_axes:['Évidement','Détachement'],render_checks:count,M2_to_M5_unchanged:true});
