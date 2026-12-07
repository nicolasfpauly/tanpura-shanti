/* Build-time topology only. The accepted v31 worker is the geometry authority. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..'),saved=root+'/visual_sources/kolam-v31-worker.js';
let worker;
if(fs.existsSync(saved))worker=fs.readFileSync(saved,'utf8');
else{
 const html=fs.readFileSync(root+'/../v31/kolam-nuage-harmonique.html','utf8');
 const start=html.indexOf('new Blob(["// Kolam Maker'),rest=html.slice(start+'new Blob(['.length);
 let end=1;for(;end<rest.length;end++){if(rest[end]==='"'&&rest[end-1]!=='\\')break;}
 worker=JSON.parse(rest.slice(0,end+1));fs.mkdirSync(root+'/visual_sources',{recursive:true});fs.writeFileSync(saved,worker);
}
worker=worker.replace('return {cols,rows,dots,missing,','return {nativeCells:Array.from(g.cells),nativeState:Array.from(s),cols,rows,dots,missing,');
worker=worker.replace('return {...core,paths,dots,missing,','return {...core,nativeParts:parts,paths,dots,missing,');
const c=vm.createContext({self:{},console});vm.runInContext(worker,c);
vm.runInContext('var validateFull=validateDrawing;validateDrawing=()=>({ok:true});',c);
const parts=[],partMap=new Map(),patterns=[],patternMap=new Map(),index=[],samples=[];
function part(p){
 const bytes=[p.cols,p.rows];
 for(let i=0;i<p.nativeCells.length;i+=8){let b=0;for(let j=0;j<8;j++)b|=(p.nativeCells[i+j]||0)<<j;bytes.push(b);}
 for(let i=0;i<p.nativeState.length;i+=4){let b=0;for(let j=0;j<4;j++)b|=(p.nativeState[i+j]||0)<<(2*j);bytes.push(b);}
 const key=bytes.join(',');if(!partMap.has(key)){partMap.set(key,parts.length);parts.push(bytes);}return partMap.get(key);
}
for(let composition=0;composition<4;composition++)for(let stage=0;stage<6;stage++)for(let trace=0;trace<5;trace++)for(let w=0;w<33;w++){
 const last=composition===3?2:3,st=Math.min(stage,last+2),blue=st<2?(st-2)*50:(st-2)*100/last;
 const v=[blue,-80+40*trace,-100+w*6.25,-75+composition*50];c.v=v;
 const p=vm.runInContext('makePattern(visualSettings(v))',c);
 assert.equal(p.waveRuns,0);assert.equal(p.looseRings,0);assert.equal(p.segments,p.dots.length*4);
 const a=part(p.nativeParts[0]),b=p.wings?part(p.nativeParts[1]):65535,key=a+','+b;
 if(!patternMap.has(key)){patternMap.set(key,patterns.length);patterns.push([a,b]);}
 index.push(patternMap.get(key));
 if((stage===2||stage===5)&&[0,2,4].includes(trace)&&[0,16,32].includes(w)){
  c.p=p;const check=vm.runInContext('validateFull(p.paths,p.dots,p.dotRadius,p.width)',c);assert(check.ok);samples.push({v,paths:p.paths,dots:p.dots,loops:p.loops});
 }
}
const data=[],offsets=[];for(const a of parts){offsets.push(data.length);data.push(...a);}offsets.push(data.length);
function arr(name,type,a){return 'static const '+type+' '+name+'['+a.length+']={\n'+a.map((n,i)=>(i%24?'':'\n')+n).join(',')+'\n};\n';}
fs.writeFileSync(root+'/tanpura/atlas.h','/* Exact v31 masks AND mirror decisions. Kolam Maker, MIT, Olivier Giulieri. */\n'+arr('atlas_index','uint16_t',index)+arr('atlas_parts','uint16_t',patterns.flat())+arr('atlas_offsets','uint32_t',offsets)+arr('atlas_data','uint8_t',data));
fs.writeFileSync(root+'/build/atlas-samples.json',JSON.stringify(samples));
const report={entries:index.length,patterns:patterns.length,parts:parts.length,dataBytes:data.length,geometryChecks:samples.length,gridPitch:14,coreMax:9,diamondMax:7,traceTypes:5,compositions:4,satelliteCentres:[48,272]};fs.writeFileSync(root+'/build/atlas-report.json',JSON.stringify(report,null,2));console.log(report);
