const fs=require('fs'),assert=require('assert');const bytes=fs.readFileSync('preview/engine.wasm');
async function create(){const {instance}=await WebAssembly.instantiate(bytes);return instance.exports;}
function samples(e){return new Float32Array(e.memory.buffer,e.process(),128);}
(async()=>{const report=[];
 for(const knob of [0,16384,32767]){
  const e=await create();e.controls(knob,knob,knob,knob);e.envelope(0);
  for(const note of [48,52,55,59,62,67])e.note(note,440*2**((note-69)/12));assert.equal(e.active_voices(),6);let peak=0,energyEarly=0,energyLate=0,nEarly=0,nLate=0;
  for(let b=0;b<Math.ceil(8*44100/128);b++){for(const x of samples(e)){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));if(b<345){energyEarly+=x*x;nEarly++;}if(b>1723){energyLate+=x*x;nLate++;}}}
  assert(peak>.001&&peak<.95);report.push({knob,peak,rmsEarly:Math.sqrt(energyEarly/nEarly),rmsLate:Math.sqrt(energyLate/nLate)});
  // Change the whole chord repeatedly, then release everything.
  for(let chord=0;chord<8;chord++){for(let i=0;i<6;i++){const n=48+i*3+chord%3;e.note(n,440*2**((n-69)/12));}assert.equal(e.active_voices(),6);for(let b=0;b<80;b++)for(const x of samples(e))assert(Number.isFinite(x));}
  for(let n=0;n<128;n++)e.off(n);for(let b=0;b<1000;b++)samples(e);assert.equal(e.active_voices(),0);assert(samples(e).every(x=>x===0));
 }
 assert(report[0].rmsLate<report[0].rmsEarly*.02);assert(report[2].rmsLate>report[0].rmsLate*1000);assert(report[2].rmsLate>.001);
 fs.writeFileSync('build/polyphony-checks.json',JSON.stringify({voices:6,report,chordChanges:true,releasesClean:true},null,2));console.log(report);
})().catch(e=>{console.error(e);process.exit(1);});
