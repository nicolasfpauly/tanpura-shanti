// Export rule choices only. Never sampled contours or bitmaps.
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const K=require('../../curation/generator/kolam-engine.js');
fs.mkdirSync(path.join(root,'build'),{recursive:true});
const whites=[-100,-60,-20,20,50,70,100],banks=[],tests=[];
for(const s of K.SUPPORTS)for(const white of whites){
 const blue=s.start,c=K.catalogue(blue,white);banks.push(c.entries.map(e=>[e.family,e.phase]));
 c.entries.forEach((e,i)=>{
  const green=i===0?-100:i===c.entries.length-1?100:Math.round(-100+(i+.5)*201/c.entries.length);
  const g=K.generate({blue,green,white});
  if(g.familyIndex!==e.family||g.phase!==e.phase)throw Error('selection mismatch');
  tests.push({blue,green,white,family:e.family,phase:e.phase,points:g.points,spans:g.paths.flatMap(p=>p.spans),pathCount:g.paths.length});
 });
}
const header='/* Generated rule catalogue. No drawing coordinates. */\n'+
 '#define KOLAM_SUPPORTS '+K.SUPPORTS.length+'\n'+
 'static const int8_t support_starts[]={'+K.SUPPORTS.map(s=>s.start).join(',')+'};\n'+
 'static const uint8_t support_sizes[]={'+K.SUPPORTS.map(s=>s.n).join(',')+'};\n'+
 'static const uint8_t support_shapes[]={'+K.SUPPORTS.map(s=>['diamond','square','octagon','shouldered'].indexOf(s.shape)).join(',')+'};\n'+
 'static const uint8_t recipe_counts[]={'+banks.map(b=>b.length).join(',')+'};\n'+
 'static const uint8_t recipes[][23][2]={\n'+banks.map(b=>'{'+b.map(r=>'{'+r.join(',')+'}').join(',')+'}').join(',\n')+'\n};\n';
fs.writeFileSync(path.join(root,'tanpura/curation.h'),header);
fs.writeFileSync(path.join(root,'build/geometry-reference.json'),JSON.stringify(tests));
console.log(`${tests.length} reference cases; ${banks.length} curated rule banks; ${header.length} bytes`);
