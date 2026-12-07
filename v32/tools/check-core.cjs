const fs=require('fs'),vm=require('vm'),assert=require('assert');
const context=vm.createContext({console});vm.runInContext('function choice(v,n){return Math.min(n-1,Math.floor((v+100)*n/200));}\nlet values=[0,0,0,-100];\n'+fs.readFileSync('tools/lab-core.js','utf8'),context);
vm.runInContext(`
 const a=directBank('A');
 if(route(a,[0,0,0,0]).some(x=>x!==0))throw Error('zero');
 if(route(a,[100,0,0,0])[0]!==100||route(a,[100,0,0,0])[3]!==100)throw Error('blue');
 if(route(a,[0,0,100,0])[5]!==-100)throw Error('inverse white');
 if(route(a,[100,100,100,100],0)[2]!==0)throw Error('solo');
 for(const c of Object.keys(CURVES))if(shaped(0,c)!==0||shaped(100,c)!==100||shaped(-100,c)!==-100)throw Error('curve');
 if(shaped(50,'soft')!==12.5||shaped(30,'edge')!==0)throw Error('curves');
 a.weights[1][0]=100;if(route(a,[100,100,0,0])[0]!==100)throw Error('clamp');
 if(cleanBank({weights:[]},a)!==a)throw Error('validate');
 evaluateMapping(true);if(mappedVisual()[2]!==0||selectorStates[1]!==0)throw Error('initial');
 stepped(-61,5,0,true);if(selectorStates[0]!==0)throw Error('selector');
 stepped(-59,5,0);if(selectorStates[0]!==0)throw Error('hysteresis');
 stepped(-57,5,0);if(selectorStates[0]!==1)throw Error('selector forward');
`,context);
(async()=>{
 const bytes=fs.readFileSync('preview/engine.wasm'),m=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(m),[]);
 const {instance}=await WebAssembly.instantiate(bytes),e=instance.exports;const report=[];
 for(const v of [0,16384,32767]){
  e.panic();e.controls(v,v,v,16384);e.envelope(0);e.note(60,261.625565);let peak=0,sum=0;
  for(let i=0;i<1200;i++){if(i===350)e.off(60);const ptr=e.process(),x=new Float32Array(e.memory.buffer,ptr,128);for(const y of x){assert(Number.isFinite(y));peak=Math.max(peak,Math.abs(y));sum+=y*y;}}
  assert(peak>.001);assert.equal(e.active_voices(),0);report.push({value:v,peak,rms:Math.sqrt(sum/(1200*128))});
 }
 for(let i=0;i<8;i++)e.note(48+i,440*2**((48+i-69)/12));assert.equal(e.active_voices(),6);e.process();e.panic();assert(new Float32Array(e.memory.buffer,e.process(),256).every(v=>v===0));
 fs.writeFileSync('build/core-checks.json',JSON.stringify({mapping:true,sixVoices:true,audio:report},null,2));console.log({mapping:true,audio:report});
})().catch(e=>{console.error(e);process.exit(1);});
