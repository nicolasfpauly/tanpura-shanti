const fs=require('fs'),vm=require('vm');
let s=fs.readFileSync('tools/worker-original.js','utf8');
s=s.replace('Array.from({length:8},(_,i)=>[i+3,i+3])','Array.from({length:9},(_,i)=>[i+1,i+1])');
s=s.replace('Math.min(7,Math.round(size))','Math.min(8,Math.round(size))');
s=s.replace('sideValues[0]=m-3','sideValues[0]=m-1');
s=s.replace('Math.abs(i-centre)+Math.abs(j-centre)<=centre?1:0','Math.abs(i-centre)+Math.abs(j-centre)<=Math.floor(cols/2)?1:0');
fs.writeFileSync('tools/worker.js',s);
const c=vm.createContext({self:{},console});vm.runInContext(s,c);
const report={checks:0,failures:[]};
for(let n=1;n<=9;n++)for(let comp=0;comp<4;comp++)for(let trace=0;trace<5;trace++)for(const removal of [0,44,88]){
 c.v=[n-1,0,0,0,comp===2?100:0,0,trace===4?5:4,0,comp===1?9:comp===3?10:0,removal,0,comp,trace,0];
 try{const p=vm.runInContext('makePattern(v)',c);if(p.cols!==n)throw Error('wrong size '+p.cols);if(p.waveRuns||(n>1&&p.looseRings))throw Error('wave or loose ring');report.checks++;}
 catch(e){report.failures.push({n,comp,trace,removal,error:String(e)});}
}
fs.writeFileSync('build/worker-checks.json',JSON.stringify(report,null,2));console.log(report);
