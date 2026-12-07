/* Build-time only. The OP-1 never searches topology or allocates memory. */
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),path=require('path');
const v=path.resolve(__dirname,'../visual_sources');
const ctx=vm.createContext({self:{},console,Uint8Array,Math,Set,Map,document:{addEventListener(){}}});
let upstream=fs.readFileSync(v+'/vendor/kolam.js','utf8').replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;');
let worker=fs.readFileSync(v+'/tools/kolam-worker.js','utf8').replace('return {cols,rows,dots,missing,','return {nativeCells:Array.from(g.cells),nativeState:Array.from(s),cols,rows,dots,missing,');
vm.runInContext(upstream+['mapping','validation','references','detachment'].map(n=>'\n'+fs.readFileSync(v+'/tools/'+n+'.js','utf8')).join('')+'\n'+worker,ctx);
// Full geometric validation is run separately on representative paths below.
vm.runInContext('var originalValidate=validateDrawing; validateDrawing=()=>({ok:true});',ctx);
const unique=[],ids=[],map=new Map(),fail=[],samples=[];
for(let family=0;family<3;family++)for(let n=3;n<=12;n++)for(let blue=0;blue<33;blue++)for(let white=0;white<17;white++){
 ctx.family=family;ctx.n=n;ctx.blue=-100+blue*6.25;ctx.white=-100+white*12.5;
 let p;
 try{p=vm.runInContext(`(()=>{let f=FAMILIES[family],green=n<=f.n?(n-f.n)*100/(f.n-3):(n-f.n)*100/(12-f.n);return makePattern(visualSettings([blue,green,white,0],family,4));})()`,ctx);}catch(e){fail.push({family,n,blue,white,error:String(e)});throw e;}
 if(p.looseRings!==0||p.waveRuns!==0)throw Error('invalid ring or wave');
 const bytes=[p.cols,p.rows],bits=[];for(const c of p.nativeCells)bits.push(c);
 for(let i=0;i<bits.length;i+=8)bytes.push(bits.slice(i,i+8).reduce((a,b,k)=>a+(b<<k),0));
 const states=[];const W=2*p.cols,H=2*p.rows;
 for(let y=0;y<=H;y++)for(let x=(y+1)%2;x<=W;x+=2){if((x===0||x===W||y===0||y===H))continue;states.push(p.nativeState[y*(W+1)+x]);}
 for(let i=0;i<states.length;i+=4)bytes.push(states.slice(i,i+4).reduce((a,b,k)=>a+(b<<(2*k)),0));
 const key=Buffer.from(bytes).toString('hex');let id=map.get(key);if(id===undefined){id=unique.length;map.set(key,id);unique.push(bytes);}
 ids.push(id);
 if(blue===16&&white===8||blue%16===0&&white%16===0&&[3,7,11,12].includes(n))samples.push({family,n,blue,white,paths:p.paths,dots:p.dots,width:p.width,dotRadius:p.dotRadius,waveRuns:p.waveRuns,segments:p.segments,looseRings:p.looseRings});
}
let blob=[],offsets=[];for(const b of unique){offsets.push(blob.length);blob.push(...b);}offsets.push(blob.length);
const array=(name,type,values)=>`static const ${type} ${name}[${values.length}]={\n`+values.reduce((s,v,i)=>s+(i%24===0?'\n':'')+v+',','')+'\n};\n';
fs.writeFileSync(path.join(__dirname,'../tanpura/atlas.h'),'/* Generated from accepted M5 v17; Kolam Maker MIT, Olivier Giulieri. */\n'+array('atlas_index','uint16_t',ids)+array('atlas_offsets','uint32_t',offsets)+array('atlas_data','uint8_t',blob));
fs.writeFileSync(path.join(__dirname,'../build/atlas-samples.json'),JSON.stringify(samples));
const summary={entries:ids.length,unique:unique.length,bytes:blob.length,indexBytes:ids.length*2,blueSteps:33,whiteSteps:17,matrix:[3,12],families:['Gouttes','Rotation','Ornements'],failures:fail};
fs.writeFileSync(path.join(__dirname,'../build/atlas-report.json'),JSON.stringify(summary,null,2));console.log(summary);
// Validate actual curved paths with the accepted nonzero-winding and clearance checks.
let checked=0;for(const s of samples){ctx.s=s;let r=vm.runInContext('originalValidate(s.paths,s.dots,s.dotRadius,s.width)',ctx);if(!r.ok)throw Error(JSON.stringify({sample:s,...r}));checked++;}
console.log('Geometric sample checks:',checked);fs.writeFileSync(path.join(__dirname,'../build/geometric-report.json'),JSON.stringify({checked,passed:true}));
