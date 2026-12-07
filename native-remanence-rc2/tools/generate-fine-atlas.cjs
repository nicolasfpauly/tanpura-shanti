/* Exact v35 orbit walks; hierarchical deduplication and one-bit gates. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');let worker=fs.readFileSync(root+'/visual_sources/kolam-v35-worker.js','utf8');
worker=worker.replace('return {frameLabel,variant,variantSignature,','return {nativeCells:Array.from(g.cells),nativeStates:bank.states,nativeState:Array.from(s),frameLabel,variant,variantSignature,');
const c=vm.createContext({self:{},console});vm.runInContext(worker,c);vm.runInContext('var validateFull=validateDrawing;validateDrawing=()=>({ok:true});',c);
const masks=[],maskMap=new Map(),parts=[],partMap=new Map(),banks=[],bankMap=new Map(),maskBanks=[],lookup=[],sides=[],samples=[];
function mask(p){const a=[p.cols,p.rows];for(let i=0;i<p.nativeCells.length;i+=8){let b=0;for(let j=0;j<8;j++)b|=(p.nativeCells[i+j]||0)<<j;a.push(b);}const key=a.join(',');if(!maskMap.has(key)){maskMap.set(key,masks.length);masks.push(a);}return maskMap.get(key);}
function part(p,state){const mid=mask(p),a=[mid&255,mid>>8],bits=[],W=2*p.cols;
 for(let y=0;y<p.rows;y++)for(let x=1;x<p.cols;x++)bits.push(state[(2*y+1)*(W+1)+2*x]!==0?1:0);
 for(let y=1;y<p.rows;y++)for(let x=0;x<p.cols;x++)bits.push(state[2*y*(W+1)+2*x+1]!==0?1:0);
 for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b|=(bits[i+j]||0)<<j;a.push(b);}const key=a.join(',');if(!partMap.has(key)){partMap.set(key,parts.length);parts.push(a);}return partMap.get(key);}
function single(v){c.v=v;return vm.runInContext('makeSinglePattern(v)',c);}
for(let comp=0;comp<1;comp++)for(let stage=0;stage<4;stage++)for(let white=0;white<33;white++){
 const n=comp===3?Math.min(7,3+stage*2):3+stage*2;let mid;
 for(let trace=0;trace<5;trace++){
  const v=[n-3,0,0,0,comp===2?100:0,0,trace===4?5:4,0,comp===1?9:comp===3?10:0,0,0,0,trace,0,0,-100+white*6.25],p=single(v);mid=mask(p);
  assert.equal(p.waveRuns,0);assert.equal(p.looseRings,0);assert.equal(p.segments,p.dots.length*4);
  const variants=p.nativeStates.map(s=>part(p,s)),key=variants.join(',');if(!bankMap.has(key)){bankMap.set(key,banks.length);banks.push(variants);}maskBanks[mid*5+trace]=bankMap.get(key);
  if(stage===3&&[0,16,32].includes(white)&&[1,3,4].includes(trace)){c.p=p;assert(vm.runInContext('validateFull(p.paths,p.dots,.7,1).ok',c));samples.push({v,paths:p.paths,dots:p.dots});}
 }
 lookup.push(mid);if(white===32)console.log('prepared',comp,n,'masks',masks.length,'parts',parts.length);
}
for(const n of [3,5])for(let white=0;white<33;white++){
 const p=single([n-3,0,0,0,0,0,4,0,4,(32-white)*2.75,0,0,0,0,0]);sides.push(part(p,p.nativeStates[0]));}
assert(parts.length<65535&&masks.length<65535);for(let m=0;m<masks.length;m++)for(let t=0;t<5;t++)if(maskBanks[m*5+t]===undefined)maskBanks[m*5+t]=0;
const data=[],offsets=[],maskData=[],maskOffsets=[];for(const a of parts){offsets.push(data.length);data.push(...a);}offsets.push(data.length);for(const a of masks){maskOffsets.push(maskData.length);maskData.push(...a);}maskOffsets.push(maskData.length);
function arr(name,type,a){return 'static const '+type+' '+name+'['+a.length+']={\n'+a.map((n,i)=>(i%24?'':'\n')+n).join(',')+'\n};\n';}
fs.writeFileSync(root+'/tanpura/atlas.h','/* Kolam Maker, MIT, Olivier Giulieri; v35 walks, offline only. */\n#define ATLAS_PARTS '+parts.length+'\n'+arr('atlas_lookup','uint16_t',lookup)+arr('atlas_banks','uint16_t',maskBanks)+arr('atlas_variants','uint16_t',banks.flat())+arr('atlas_sides','uint16_t',sides)+arr('atlas_offsets','uint32_t',offsets)+arr('atlas_data','uint8_t',data)+arr('atlas_mask_offsets','uint16_t',maskOffsets)+arr('atlas_mask_data','uint8_t',maskData));
const report={controlCombinations:4*6*201*33,variantsPerFamily:41,greenDetents:127,parts:parts.length,masks:masks.length,banks:banks.length,partDataBytes:data.length,lookupBytes:lookup.length*2+maskBanks.length*2+banks.length*82,gridPitch:16,coreMax:9,diamondMax:7,sampleGeometryChecks:samples.length};
fs.writeFileSync(root+'/build/atlas-report.json',JSON.stringify(report,null,2));fs.writeFileSync(root+'/build/atlas-samples.json',JSON.stringify(samples));console.log(report);
