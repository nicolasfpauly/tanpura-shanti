const fs=require('fs'),vm=require('vm'),assert=require('assert'),{performance}=require('perf_hooks');
const ctx=vm.createContext({self:{},console});vm.runInContext(fs.readFileSync('tools/worker.js','utf8'),ctx);
const make=(n,comp,trace,removal,variant,sat=0)=>{ctx.v=[n-3,0,0,0,comp===2?100:0,0,trace===4?5:4,0,comp===1?9:comp===3?10:0,removal,0,comp,trace,sat,variant];return vm.runInContext('makePattern(v)',ctx);};
const start=performance.now(),report={checks:0,walks:[],errors:[]};
for(let t=0;t<5;t++){
 const signatures=[];let changed=0,last='';for(let v=0;v<40;v++){
  const p=make(9,1,t,0,v);assert.equal(p.waveRuns,0);assert.equal(p.looseRings,0);assert(p.validation.ok);assert.equal(p.geometry.cell,16);assert.equal(p.segments,p.dots.length*4);
  signatures.push(p.variantSignature);if(v&&last!==p.variantSignature)changed++;last=p.variantSignature;report.checks++;
 }
 report.walks.push({trace:t,unique:new Set(signatures).size,changedNeighbours:changed});assert(changed>30,'too many unchanged neighbouring positions');
}
for(const n of [3,5,7,9])for(let c=0;c<4;c++)for(let t=0;t<5;t++)for(const removal of [0,44,78]){
 const p=make(n,c,t,removal,17,n===9?5:0);assert(p.validation.ok);assert.equal(p.waveRuns,0);assert.equal(p.looseRings,0);assert(p.dots.every(([x,y])=>x>0&&x<320&&y>0&&y<160));report.checks++;
}
report.ms=Math.round(performance.now()-start);fs.writeFileSync('build/geometry-checks.json',JSON.stringify(report,null,2));console.log(report);
