from pathlib import Path
import base64,json,re
root=Path(__file__).resolve().parents[1]
s=(root.parent/'v30/kolam-workshop.html').read_text()
s=s.replace('v30','v31').replace('version:30','version:31').replace('version===30','version===31')
s=s.replace('HARMONIQUES · GRILLE FIXE','NUAGE HARMONIQUE · GRILLE FIXE')
s=s.replace("let values=[0,-50,100,50]","let values=[0,0,0,-100]")
s=s.replace("audioNames=['Pincement','Jawari','Corps','Kolam']","audioNames=['Excitation','Harmoniques','Résonance','Type de kolam']")
s=s.replace("small.textContent=i===0?'Bleu':i===1?'Vert':i===2?'Blanc':'Rouge';","small.textContent=audioNames[i]+' · '+(values[i]>0?'+':'')+values[i];")
s=s.replace("gain.gain.value=.6","gain.gain.value=.8")
s=s.replace("if(m.type==='energy'){energy=m.value;root.dataset.energy=String(energy);}","if(m.type==='energy'){energy=m.value;root.dataset.energy=String(energy);root.dataset.voices=m.voices;}")
line=next(l for l in s.splitlines() if l.startswith('const bytes='))
new="const bytes=Uint8Array.from(atob('"+base64.b64encode((root/'preview/engine.wasm').read_bytes()).decode()+"'),c=>c.charCodeAt(0)),workletCode="+json.dumps((root/'preview/audio.js').read_text())+";let ac=null,worklet=null,starting=null,octave=48,pluckCount=0,pulses=[],energy=0;const down=new Map();"
s=s.replace(line,new)
s=s.replace("root.dataset.mapping='M2';","root.dataset.engine='harmonic-cloud';root.dataset.mapping='Matrice / Tracé / Évidement / Composition';")
# Keep the established animation workshop available but out of the playing surface.
s=s.replace('<div class="animation-controls">','<details class="visual-workshop"><summary>Atelier visuel</summary><div class="animation-controls">',1)
s=s.replace('<div class="controls"></div>','</details><div class="controls"></div>',1)
s=s.replace('<div class="powder-detail">','<div class="powder-detail" hidden>',1)
old='<div class="row" aria-label="Son"><button type="button" data-start>Activer le son</button><button type="button" data-stop>Silence</button><button type="button" data-tone="0">Naturel</button><button type="button" data-tone="1">Aéré</button><button type="button" data-tone="2">Furie</button><button type="button" data-tone="3">Abysse</button></div>'
new='<div class="row" aria-label="Son"><button type="button" data-start>Activer le son</button><button type="button" data-stop>Silence</button><button type="button" data-tone="0">Net · −100</button><button type="button" data-tone="1">Tanpura · 0</button><button type="button" data-tone="2">Nuage · +100</button><button type="button" data-phrase>Phrase test</button><label>Enveloppe <select data-envelope aria-label="Enveloppe"><option value="0">Pincée</option><option value="1">Tenue</option><option value="2">Nappe</option></select></label></div>'
assert old in s;s=s.replace(old,new)
old="const tones=[[16384,16384,16384,16384],[22937,2458,6553,20479],[32767,32767,31000,32767],[4000,1600,2400,0]];"
assert old in s;s=s.replace(old,"const tones=[[0,0,0,16384],[16384,16384,16384,16384],[32767,32767,32767,16384]];")
s=s.replace("map(x=>x/32767*200-100)","map(x=>Math.round(x/32767*200-100))")
# Note-offs, envelopes and delayed phrase callbacks belong to the same panic lifecycle.
s=s.replace("function panic(){worklet?", "let phraseTimers=[];function panic(){phraseTimers.forEach(clearTimeout);phraseTimers=[];q('[data-phrase]').disabled=false;worklet?")
insert="""
q('[data-envelope]').onchange=()=>{worklet?.port.postMessage({type:'envelope',mode:+q('[data-envelope]').value});save();};
q('[data-phrase]').onclick=async()=>{
 if(!await start())return;
 phraseTimers.forEach(clearTimeout);phraseTimers=[];q('[data-phrase]').disabled=true;
 [55,60,60,48].forEach((n,i)=>{
  phraseTimers.push(setTimeout(()=>noteOn(n,keys[n-48]),i*900));
  phraseTimers.push(setTimeout(()=>noteOff(n,keys[n-48]),i*900+750));
 });
 phraseTimers.push(setTimeout(()=>q('[data-phrase]').disabled=false,5000));
};
"""
s=s.replace("const worker=new Worker(",insert+"\nconst worker=new Worker(",1)
s=s.replace("root.dataset.audio='running';","worklet.port.postMessage({type:'envelope',mode:+q('[data-envelope]').value});root.dataset.audio='running';")
s=s.replace("pointsVisibles:points.checked},privateContent:","pointsVisibles:points.checked,audioEngine:'Nuage harmonique',envelope:q('[data-envelope]').value},privateContent:")
s=s.replace("privateContent:{version:31,values:","privateContent:{version:31,envelope:q('[data-envelope]').value,values:")
s=s.replace("values=p.values.slice();family=p.family;","values=p.values.slice();q('[data-envelope]').value=['0','1','2'].includes(p.envelope)?p.envelope:'0';family=p.family;")
# Preserve the native stroke and show only the screen at the top.
s=s.replace('</style>',"""
#tanpura-kolam-v31 .visual-workshop{margin:12px 0}
#tanpura-kolam-v31 summary{cursor:pointer;color:#bec8b2}
#tanpura-kolam-v31 .powder-detail[hidden]{display:none}
#tanpura-kolam-v31 .row select{width:auto;max-width:100%}
#tanpura-kolam-v31 .row label{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#tanpura-kolam-v31 .control small{min-height:2.4em}
#tanpura-kolam-v31 .stats{min-height:1.4em}
</style>""",1)
out=root/'kolam-nuage-harmonique.html';out.write_text(s)
assert len(s.encode())<1000000
assert '<html' not in s and '<!doctype' not in s.lower()
assert 'HARMONIQUES · GRILLE FIXE' not in s
print(out,len(s.encode()))
