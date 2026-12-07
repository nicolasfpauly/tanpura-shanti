const fs=require('fs'),assert=require('assert');
const bytes=fs.readFileSync('preview/engine.wasm');
(async()=>{const report=[];for(let knob=0;knob<4;knob++)for(const value of [0,16384,32767]){
 const {instance}=await WebAssembly.instantiate(bytes),e=instance.exports,p=[16384,16384,16384,16384];p[knob]=value;e.controls(...p);e.envelope(1);e.note(60,261.625565);let peak=0,sum=0,hash=2166136261;
 for(let i=0;i<1200;i++){if(i===500)e.off(60);const ptr=e.process(),a=new Float32Array(e.memory.buffer,ptr,128);for(const x of a){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x*x;hash=Math.imul(hash^(Math.round(x*32767)&65535),16777619);}}
 assert(peak>.001&&peak<1);assert.equal(e.active_voices(),0);report.push({knob,value,peak,rms:Math.sqrt(sum/(1200*128)),hash:hash>>>0});}
 for(let k=0;k<4;k++)assert.equal(new Set(report.filter(x=>x.knob===k).map(x=>x.hash)).size,3,'inactive knob '+k);
 const {instance}=await WebAssembly.instantiate(bytes),e=instance.exports;e.controls(32767,32767,32767,32767);for(let i=0;i<6;i++)e.note(48+i*3,440*2**((48+i*3-69)/12));let peak=0;for(let i=0;i<1400;i++){const ptr=e.process();for(const x of new Float32Array(e.memory.buffer,ptr,128)){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));}}assert(peak<1);e.panic();assert(new Float32Array(e.memory.buffer,e.process(),256).every(x=>x===0));fs.writeFileSync('build/audio-checks.json',JSON.stringify({report,sixVoicePeak:peak},null,2));console.log({fourActiveKnobs:true,sixVoicePeak:peak});
})().catch(e=>{console.error(e);process.exit(1);});
