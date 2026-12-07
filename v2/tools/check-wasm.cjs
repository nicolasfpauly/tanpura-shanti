const fs=require('fs');process.chdir(require('path').join(__dirname,'..'));
(async()=>{
 const wasm=fs.readFileSync('preview/engine.wasm');
 const cases=[[16384,16384,16384,16384]];
 for(let corner=0;corner<16;corner++)cases.push(Array.from({length:4},(_,i)=>corner&(1<<i)?32767:0));
 for(let i=0;i<4;i++)for(const n of [0,32767]){const v=[16384,16384,16384,16384];v[i]=n;cases.push(v);}
 const stats=[];
 for(const vals of cases){
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm,{});e.controls(...vals);
  for(let i=0;i<80;i++){const ptr=e.process();if(new Float32Array(e.memory.buffer,ptr,256).some(x=>x!==0))throw Error('self-playing');}
  e.note(48,Math.round(130.81278/44100*4294967296));let peak=0,sum=0,stereo=0;
  for(let i=0;i<1000;i++){
   const data=new Float32Array(e.memory.buffer,e.process(),256);
   for(let n=0;n<256;n++){const x=data[n];if(!Number.isFinite(x)||Math.abs(x)>1)throw Error('unbounded');peak=Math.max(peak,Math.abs(x));sum+=x*x;}
   for(let n=0;n<128;n++)stereo+=Math.abs(data[n]-data[n+128]);
  }
  if(sum<.0001)throw Error('silent');
  e.off(48);for(let i=0;i<100;i++)e.process();e.panic();const tail=new Float32Array(e.memory.buffer,e.process(),256);if(tail.some(x=>Math.abs(x)>1e-8))throw Error('panic residual');
  stats.push({controls:vals,rms:Math.sqrt(sum/256000),peak,stereo});
 }
 fs.writeFileSync('build/audio-check.json',JSON.stringify(stats,null,2));
 console.log('PASS: 25 settings, no self-playing, finite bounded stereo output, note release and panic.');console.log(stats.filter((x,i)=>i===0||i===1||i===16));
})();
