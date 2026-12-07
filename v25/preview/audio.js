/* AudioWorklet uses the exact compiled C engine, not a JS imitation. */
class TanpuraProcessor extends AudioWorkletProcessor {
 constructor(){super();this.e=null;this.count=0;this.port.onmessage=async({data:m})=>{
  if(m.type==='init'){try{const {instance}=await WebAssembly.instantiate(m.bytes,{});this.e=instance.exports;this.port.postMessage({type:'ready'});}catch(e){this.port.postMessage({type:'error',message:String(e)});}}
  if(!this.e)return;
  if(m.type==='controls')this.e.controls(...m.values);
  if(m.type==='note'){this.e.note(m.note,Math.round(440*2**((m.note-69)/12)/sampleRate*4294967296));this.port.postMessage({type:'pluck',audioTime:currentTime,note:m.note});}
  if(m.type==='off')this.e.off(m.note);
  if(m.type==='panic')this.e.panic();
 };}
 process(inputs,outputs){const o=outputs[0];if(!this.e){for(const c of o)c.fill(0);return true;}
  const ptr=this.e.process();
  for(let c=0;c<o.length;c++)o[c].set(new Float32Array(this.e.memory.buffer,ptr+c*128*4,128));
  if(++this.count%12===0)this.port.postMessage({type:'energy',value:this.e.energy()});return true;
 }
}
registerProcessor('tanpura',TanpuraProcessor);
