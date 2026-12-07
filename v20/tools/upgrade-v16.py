from pathlib import Path
p=Path('tools/mapping.js');s=p.read_text().replace("{id:'M4',name:'Jawari → séparation',route:[2,3,0,1]}","{id:'M4',name:'Jawari → séparation',route:[2,3,0,1]},\n {id:'M5',name:'Organique',route:[0,1,2,3],organic:true}")
s=s.replace('function visualSettings(audioValues,family,mapping=0){', '''function sonicEdge(bipolar){const x=Math.max(0,Math.min(1,(Math.abs(bipolar)/100-.35)/.65));return x*x*(3-2*x);}
function organicLifetime(resonance){return 1.5+8.5*sonicEdge(resonance);}
function visualSettings(audioValues,family,mapping=0){
 if(MAPPINGS[mapping].organic){
  const f=FAMILIES[family],jaw=audioValues[1],depth=.25*Math.abs(jaw)/100+.75*sonicEdge(jaw);
  const n=Math.round(anchored(audioValues[0],3,f.n,12)),avoid=Math.round(f.avoid+depth*((jaw<0?72:64)-f.avoid));
  const variation=Math.abs(jaw)<8?0:Math.min(15,1+Math.floor(depth*14));
  const format=n>f.n?Math.min(65,(n-f.n)*13):0;
  return [n,format,avoid,0,f.detach,0,f.arrange,variation,f.layout,audioValues[2]];
 }''');p.write_text(s)
p=Path('tools/inline.js');s=p.read_text().replace('tanpura-kolam-v15','tanpura-kolam-v16').replace('version===15','version===16').replace('version:15','version:16');s=s.replace('let values=[-75,-100,-100,100],family=0,mapping=0,pattern=', 'let values=[0,38,3,38],family=2,mapping=4,pattern=')
s=s.replace("visualNames[MAPPINGS[mapping].route.indexOf(i)]", "visualTarget(i)")
s=s.replace('function save(){', "function visualTarget(i){return mapping===4?['Matrice','Complexité des entrelacs','Évidement','Durée des vibrations'][i]:visualNames[MAPPINGS[mapping].route.indexOf(i)];}\nfunction save(){")
s=s.replace("root.dataset.audioControls=raw().join(',');if(sendAudio)","root.dataset.audioControls=raw().join(',');root.dataset.vibrationLifetime=String(mapping===4?organicLifetime(values[3]):1.8);q('[data-kolam]').value=family;q('[data-kolam-name]').textContent=FAMILIES[family].name;q('[data-kolam-knob]').style.setProperty('--angle',((family-1)*120)+'deg');if(sendAudio)")
s=s.replace("qAll('[data-family]').forEach(b=>b.onclick=()=>{family=+b.dataset.family;values=[0,0,0,0];sync();save();});", "q('[data-kolam]').oninput=e=>{family=+e.target.value;sync(false);save();};const familyKnob=q('[data-kolam-knob]');familyKnob.onpointerdown=e=>{e.preventDefault();familyKnob.setPointerCapture(e.pointerId);const y=e.clientY,startFamily=family;familyKnob.onpointermove=m=>{const next=Math.max(0,Math.min(2,startFamily+Math.round((y-m.clientY)/24)));if(next!==family){family=next;sync(false);}};};familyKnob.onpointerup=()=>{familyKnob.onpointermove=null;save();};familyKnob.onpointercancel=()=>familyKnob.onpointermove=null;")
s=s.replace("function request(){geometryKey=JSON.stringify(visualSettings(values,family,mapping));pending=true;send();}","function request(){const next=JSON.stringify(visualSettings(values,family,mapping));if(next===geometryKey&&pattern)return;geometryKey=next;pending=true;send();}")
# Keep organic resonance edits out of geometry regeneration, preserving active pluck spans.
s=s.replace("const envelope=Math.sin(Math.PI*t*2)**2*Math.exp(-age*(3.2-values[3]/100));const wave=Math.sin(2*Math.PI*(2*t-age*(9+values[0]/40)));const a=amplitude*envelope*wave*strength;", '''const organic=mapping===4,edge=sonicEdge(values[3]),tau=.35+edge*2.4;
 const attack=organic?1-Math.exp(-age/(.012+Math.max(0,-values[0]/100)*sonicEdge(values[0])*.4)):1;
 const decay=organic?Math.exp(-age/tau):Math.exp(-age*(3.2-values[3]/100));
 const envelope=Math.sin(Math.PI*t*2)**2*decay*attack;
 const modes=organic?2+sonicEdge(values[1])*2.5:2;
 const wave=.8*Math.sin(2*Math.PI*(modes*t-age*(9+values[0]/40)))+.2*Math.sin(2*Math.PI*(t*4-age*13));
 const coupling=organic?Math.max(0,Math.min(1,audioFollower)):1;
 const a=amplitude*envelope*wave*strength*coupling;''')
s=s.replace("const reduced=matchMedia", "let audioFollower=0,lastDrawTime=0;const reduced=matchMedia")
s=s.replace("const time=ac?.currentTime||0;pulses=pulses.filter(p=>time-p.start<1.8);", "const time=ac?.currentTime||0,dt=Math.max(0,Math.min(.1,time-lastDrawTime));lastDrawTime=time;const target=Math.sqrt(Math.min(1,energy/12000));audioFollower+=(target-audioFollower)*(1-Math.exp(-dt/.075));const lifetime=mapping===4?organicLifetime(values[3]):1.8;pulses=pulses.filter(p=>time-p.start<lifetime);")
s=s.replace("root.dataset.vibrating=String(pulses.length);", "root.dataset.vibrating=String(pulses.length);root.dataset.audioFollower=String(audioFollower);root.dataset.vibrationLifetime=String(lifetime);")
p.write_text(s)
p=Path('tools/template.html');s=p.read_text().replace('tanpura-kolam-v15','tanpura-kolam-v16');a=s.index('<div class="row" aria-label="Famille du kolam">');b=s.index('<div class="row" aria-label="Mapping visuel">',a)
s=s[:a]+'''<div class="secondary" aria-label="Commande secondaire Shift plus bleu" style="--knob:#55aafa"><label for="kolam-shift-blue">Kolam <small>SHIFT + BLEU</small></label><span class="knob cursor-interaction" data-kolam-knob aria-hidden="true"></span><div><output data-kolam-name>Ornements</output><input id="kolam-shift-blue" type="range" min="0" max="2" step="1" value="2" data-kolam aria-label="Kolam / Shift + bleu"></div><label class="points"><input type="checkbox" checked data-points>Points</label></div>
'''+s[b:];s=s.replace('<button type="button" data-map="3">M4 · Jawari → séparation</button>', '<button type="button" data-map="3">M4 · Jawari → séparation</button><button type="button" data-map="4">M5 · Organique</button>')
s=s.replace('</style>', '#tanpura-kolam-v16 .secondary{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:16px 0}#tanpura-kolam-v16 .secondary>label small{display:block;color:#8fc4f8;margin-top:5px}#tanpura-kolam-v16 .secondary>div{width:150px;max-width:100%}#tanpura-kolam-v16 .secondary .knob{width:48px;height:48px}#tanpura-kolam-v16 .secondary .knob:after{left:22px;transform-origin:1px 18px;height:13px}\n</style>')
p.write_text(s)
