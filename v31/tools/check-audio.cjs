const fs=require('fs'),assert=require('assert'),{performance}=require('perf_hooks');
const bytes=fs.readFileSync('preview/engine.wasm');
const env={sin:Math.sin,cos:Math.cos,pow:Math.pow,exp:Math.exp,sqrt:Math.sqrt,fmod:(a,b)=>a%b};
async function create(){const {instance}=await WebAssembly.instantiate(bytes,{env});instance.exports.init_rate(44100);return instance.exports;}
function block(e){let p=e.process();return new Float32Array(e.memory.buffer,p,128);}
function rms(a){return Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);}
function wav(name,data){const b=Buffer.alloc(44+data.length*2);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(44100,24);b.writeUInt32LE(88200,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(data.length*2,40);for(let i=0;i<data.length;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,data[i]))*32767),44+i*2);fs.writeFileSync(name,b);}
(async()=>{
 const report=[];
 for(const value of [0,16384,32767]){
  const e=await create();e.controls(value,value,value,16384);for(let i=0;i<160;i++)block(e);
  const data=[];e.note(60,261.625565);let peak=0,bad=0;const start=performance.now();
  for(let k=0;k<Math.ceil(14*44100/128);k++){
   if(k===Math.floor(4*44100/128))e.off(60);
   for(const y of block(e)){bad+=!Number.isFinite(y);peak=Math.max(peak,Math.abs(y));data.push(y);}
  }
  assert.equal(bad,0);assert(peak>.01&&peak<1);assert.equal(e.active_voices(),0);
  assert(rms(data.slice(13*44100))<1e-6);
  const entry={value,peak,rms:rms(data),renderMs:performance.now()-start};report.push(entry);
  wav('build/audio-'+value+'.wav',data);
 }
 // Envelope and panic cover the resonant body, not only the dry source.
 const e=await create();e.controls(32767,32767,32767,16384);e.envelope(1);for(let i=0;i<160;i++)block(e);
 for(let i=0;i<12;i++)e.note(48+i,440*2**((48+i-69)/12));
 assert.equal(e.active_voices(),8);
 for(let i=0;i<300;i++)for(const y of block(e))assert(Number.isFinite(y));
 for(let i=0;i<12;i++)e.off(48+i);for(let i=0;i<4400;i++)block(e);assert.equal(e.active_voices(),0);
 e.note(64,329.62756);for(let i=0;i<100;i++)block(e);e.panic();assert.equal(e.active_voices(),0);assert(block(e).every(v=>v===0));
 fs.writeFileSync('build/audio-checks.json',JSON.stringify({report,polyphony:8,releaseEnds:true,panicSilent:true},null,2));console.log(report);
})().catch(e=>{console.error(e);process.exit(1);});
