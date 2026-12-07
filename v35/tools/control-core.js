const SOURCE_NAMES=['Bleu','Vert','Blanc','Rouge'],AUDIO_LABELS=['Diffusion','Désaccord','Harmoniques','Résonance'],VISUAL_LABELS=['Matrice + satellites','Algorithme intérieur','Cadre + évidements','Lumière + tension'];
const bounded=(v,lo=-100,hi=100)=>Math.max(lo,Math.min(hi,v));let fineMode=true,solo=-1,selected=[0,0];
function signed(v){return (v>0?'+':'')+Math.round(v);}
function sourceValues(){return values.map((v,i)=>solo<0||solo===i?v:0);}
function mappedVisual(){return sourceValues();}
function frameName(v){const t=(v+100)/200;return t<.14?'Centre nu':t<.45?'Cadre ouvert':t<.77?'Cadre tressé':'Cadre relié';}
function trailSettings(){const red=sourceValues()[3]/100,f=red<0?1+.6*red:1+1.5*red;return {hold:1.4*f,release:1.8*f,total:3.2*f};}
function baseInk(){return anchored(sourceValues()[3],.12,.4,1);}
function inkColor(v){const heat=Math.max(0,(sourceValues()[3]-65)/35);return 'rgb('+v+','+Math.round(v*(1-heat*.87))+','+Math.round(v*(1-heat*.88))+')';}
function refreshLab(){inputs.forEach(({input,out,box,small},i)=>{input.value=values[i];out.textContent=signed(values[i]);small.textContent=AUDIO_LABELS[i]+' → '+VISUAL_LABELS[i];box.style.setProperty('--angle',values[i]*1.35+'deg');box.classList.toggle('muted-control',solo>=0&&solo!==i);box.querySelector('[data-solo]').setAttribute('aria-pressed',String(solo===i));});q('[data-solo-status]').textContent=solo<0?'Quatre gestes · mapping proposé':'Solo '+SOURCE_NAMES[solo];q('[data-clear-solo]').hidden=solo<0;root.dataset.sources=JSON.stringify(sourceValues());root.dataset.inkIntensity=baseInk().toFixed(3);root.dataset.inkColor=inkColor(255);}
