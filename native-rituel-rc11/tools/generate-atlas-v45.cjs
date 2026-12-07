/* v42/v45 approved grammar, one-bit gates, exact square masks and mirrored wings. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');let worker=fs.readFileSync(root+'/visual_sources/kolam-v42-worker.js','utf8');
worker=worker.replace('return {paths,dots,missing,geometry:G,loops:loops.length,segments:loops.reduce((a,l)=>a+l.length,0),signature:', 'return {nativeCells:Array.from(g.cells),nativeState:Array.from(state),cols:n,rows:n,roundness,paths,dots,missing,geometry:G,loops:loops.length,segments:loops.reduce((a,l)=>a+l.length,0),signature:');
const c=vm.createContext({self:{},console});vm.runInContext(worker,c);vm.runInContext('var validateFull=validateDrawing;validateDrawing=()=>({ok:true});',c);
const masks=[],maskMap=new Map(),parts=[],partMap=new Map(),lookup=[],left=[],right=[],samples=[];
function mask(p){const a=[p.cols,p.rows];for(let i=0;i<p.nativeCells.length;i+=8){let b=0;for(let j=0;j<8;j++)b|=(p.nativeCells[i+j]||0)<<j;a.push(b);}const key=a.join(',');if(!maskMap.has(key)){maskMap.set(key,masks.length);masks.push(a);}return maskMap.get(key);}
function part(p,flipX=false,flipY=false){
 const n=p.cols,W=2*n,S=W+1;if(flipX||flipY){const cells=[],state=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)cells.push(p.nativeCells[(flipY?n-1-y:y)*n+(flipX?n-1-x:x)]);for(let y=0;y<S;y++)for(let x=0;x<S;x++)state.push(p.nativeState[(flipY?W-y:y)*S+(flipX?W-x:x)]);p={...p,nativeCells:cells,nativeState:state};}
 const mid=mask(p),round=Math.round(p.roundness*255),a=[mid&255,mid>>8,round],bits=[];
 for(let y=0;y<n;y++)for(let x=1;x<n;x++)bits.push(p.nativeState[(2*y+1)*S+2*x]!==0?1:0);
 for(let y=1;y<n;y++)for(let x=0;x<n;x++)bits.push(p.nativeState[2*y*S+2*x+1]!==0?1:0);
 for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b|=(bits[i+j]||0)<<j;a.push(b);}const key=a.join(',');if(!partMap.has(key)){partMap.set(key,parts.length);parts.push(a);}return partMap.get(key);
}
for(let stage=0;stage<5;stage++)for(let style=0;style<24;style++)for(let white=0;white<33;white++){
 const n=1+stage*2,w=-100+white*6.25;c.n=n;c.style=style;c.w=w;
 const p=vm.runInContext('panel(n,(i,j)=>coreCell(n,i,j,w)&&!interiorVoid(n,i,j,w,style),style,n===9&&w>=74?1:0)',c);
 assert.equal(p.segments,p.dots.length*4);lookup.push(part(p));
 if(style%4===0&&[0,16,28,32].includes(white)){c.p=p;assert(vm.runInContext('validateFull(p.paths,p.dots,.5,1.8).ok',c));samples.push({stage,style,white,paths:p.paths,dots:p.dots});}
}
for(let white=0;white<33;white++){
 const w=-100+white*6.25,kind=Math.min(3,Math.floor((w-20)/20)),detail=(w-20)%20>=10;c.kind=Math.max(0,kind);c.detail=detail;
 const p=vm.runInContext('panel(3,(i,j)=>kind===0?i+j<=2:kind===2?i===1||j===1:kind===3?!(i===1&&j===1):true,detail&&kind!==2?4:0,0,kind===2&&detail?.18:0)',c);
 left.push(part(p,false,kind===0&&detail));right.push(part(p,kind===0,kind===0&&detail));
}
const data=[],offsets=[],maskData=[],maskOffsets=[];for(const a of parts){offsets.push(data.length);data.push(...a);}offsets.push(data.length);for(const a of masks){maskOffsets.push(maskData.length);maskData.push(...a);}maskOffsets.push(maskData.length);
function arr(name,type,a){return 'static const '+type+' '+name+'['+a.length+']={\n'+a.map((n,i)=>(i%24?'':'\n')+n).join(',')+'\n};\n';}
fs.writeFileSync(root+'/tanpura/atlas.h','/* Kolam Maker MIT, O. Giulieri; approved v42/v45 catalogue. */\n#define ATLAS_PARTS '+parts.length+'\n'+arr('atlas_lookup','uint16_t',lookup)+arr('atlas_left','uint16_t',left)+arr('atlas_right','uint16_t',right)+arr('atlas_offsets','uint32_t',offsets)+arr('atlas_data','uint8_t',data)+arr('atlas_mask_offsets','uint16_t',maskOffsets)+arr('atlas_mask_data','uint8_t',maskData));
const report={combinations:lookup.length,drawings:24,matrix:[1,3,5,7,9],parts:parts.length,masks:masks.length,tableBytes:lookup.length*2+data.length+offsets.length*4+maskData.length+maskOffsets.length*2+132,gridPitch:16,sampleGeometryChecks:samples.length,source:'v42 / v45'};
fs.writeFileSync(root+'/build/atlas-report.json',JSON.stringify(report,null,2));fs.writeFileSync(root+'/build/atlas-samples.json',JSON.stringify(samples));console.log(report);
