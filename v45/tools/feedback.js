
// A real image history, updated at 10 Hz in a 240 x 120 buffer.
// The visible kolam and lattice never enter the transform chain.
const feedbackCanvas=document.createElement('canvas'),feedbackScratch=document.createElement('canvas');
feedbackCanvas.width=feedbackScratch.width=240;feedbackCanvas.height=feedbackScratch.height=120;
const fb=feedbackCanvas.getContext('2d',{willReadFrequently:true}),fs=feedbackScratch.getContext('2d',{willReadFrequently:true});
let feedbackTime=0,feedbackMass=0,feedbackSteps=0,feedbackTail=0;
function clearFeedback(){for(const g of [fb,fs]){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,240,120);}feedbackMass=feedbackTail=feedbackTime=0;root.dataset.feedbackMass='0';}
function drawFeedbackField(time){
 const enabled=['memory','spiral'].includes(visualMood)&&!reduced;
 if(!enabled){if(feedbackMass)clearFeedback();root.dataset.feedbackMode='off';return;}
 const voices=reactiveVoices(time),e=lightEnergy;
 if(time-feedbackTime>=.095){
  feedbackTime=time;feedbackSteps++;
  const spiral=visualMood==='spiral',turn=spiral?.010+.002*sinWave(time*.13):.0008*sinWave(time*.17),scale=spiral?1.012:1.0055;
  fs.setTransform(1,0,0,1,0,0);fs.globalAlpha=1;fs.fillStyle='#000';fs.fillRect(0,0,240,120);
  fs.save();fs.imageSmoothingEnabled=true;fs.translate(120+.11*sinWave(time*.21),60+.09*sinWave(time*.17));fs.rotate(turn);fs.scale(scale,scale);fs.translate(-120,-60);fs.drawImage(feedbackCanvas,0,0);fs.restore();
  // Small colour values must truly die instead of becoming permanent dark ink.
  const image=fs.getImageData(0,0,240,120),a=image.data;let mass=0;
  for(let i=0;i<a.length;i+=4){for(let c=0;c<3;c++){const v=a[i+c];a[i+c]=Math.max(0,Math.min(175,v-Math.max(1,v>>6)));mass+=a[i+c];}a[i+3]=255;}
  fb.setTransform(1,0,0,1,0,0);fb.globalAlpha=1;fb.globalCompositeOperation='source-over';fb.putImageData(image,0,0);
  if(e>.002){
   const attack=voices.reduce((sum,v)=>sum+Math.exp(-v.age/1.5)*v.strength,0),hue=210+55*sinWave(time*.085)+(voices.length?voices[0].note%12*3:0);
   fb.save();fb.scale(.75,.75);fb.globalCompositeOperation='lighter';fb.globalAlpha=Math.min(.22,.045*e+.075*attack);fb.strokeStyle=`hsl(${hue} 60% 55%)`;fb.lineWidth=1.1;fb.lineJoin='round';fb.lineCap='round';
   for(const p of paths)fb.stroke(p.cached);fb.restore();feedbackTail=time;
  }
  feedbackMass=mass;
  if(!voices.length&&e<.002&&time-feedbackTail>12)clearFeedback();
 }
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.94;ctx.imageSmoothingEnabled=true;ctx.drawImage(feedbackCanvas,0,0,320,160);ctx.restore();
 // Grid pins are a foreground reference, never feedback particles.
 if(points.checked){ctx.save();ctx.fillStyle='#eeeade';for(let row=-4;row<=4;row++)for(let col=-9;col<=9;col++)ctx.fillRect(160+col*16,80+row*16,1,1);ctx.restore();}
 Object.assign(root.dataset,{feedbackMode:visualMood,feedbackMass:feedbackMass,feedbackSteps,feedbackResolution:'240x120',feedbackBuffers:'2',foregroundFixed:'true'});
}
