from pathlib import Path
import json,re,base64
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v35/kolam-psyche-mapping.html').read_text().replace('v35','v36').replace('version:35','version:36').replace('version!==35','version!==36').replace('version===35','version===36')
s=s.replace('DIFFUSION · DÉSACCORD · HARMONIQUES · RÉSONANCE','CORDES LONGUES · PERSPECTIVE · REFLET')
s=s.replace('let values=[0,0,0,0],animation=20','let values=[62,12,69,0],animation=23')
s=s.replace('<div class="row" aria-label="Son">',(r/'tools/extra.html').read_text()+'\n<div class="row" aria-label="Son">')
s=s.replace('animation<23?p.animation:20','animation<24?p.animation:23')
s=s.replace('animation=Number.isInteger(p.animation)',"frameZoom=[100,105,108].includes(p.frameZoom)?p.frameZoom:105;frameOffset=Number.isFinite(p.frameOffset)?bounded(p.frameOffset,-6,6):-2;stringView=['flat','relief','mirror'].includes(p.stringView)?p.stringView:'mirror';q('[data-string-view]').value=stringView;animation=Number.isInteger(p.animation)")
s=s.replace('version:36,values:values.slice(),animation,','version:36,values:values.slice(),stringView,frameZoom,frameOffset,animation,')
s=s.replace("animation:ANIMATIONS[animation][0],gridPitch:16", "animation:ANIMATIONS[animation][0],view:stringView,transitionMs:240,gridPitch:16")
# Declare the view before restore is called; string helpers are hoisted.
s=s.replace("const SOURCE_NAMES=", "let stringView='mirror',stringGeometry=null,frameZoom=105,frameOffset=-2;\nconst SOURCE_NAMES=")
custom=(r/'tools/strings.js').read_text().replace("let stringView='mirror',stringGeometry=null;",'')
s=s.replace('function draw(stamp=0){',custom+'\nfunction draw(stamp=0){')
s=s.replace("['Souffle cosmique','Un champ de grain lent traverse le kolam avec la tenue sonore.']", "['Souffle cosmique','Un champ de grain lent traverse le kolam avec la tenue sonore.'],\n ['Cordes longues','Ondes sur plusieurs cellules, perspective et reflet au sol.']")
s=s.replace('[17,20,21,22].includes(i)','[17,20,21,22,23].includes(i)')
s=s.replace('if(animation>=20)activeHarmonics=drawPsychedelic(time);','if(animation===23)activeHarmonics=drawLongStrings(time);else if(animation>=20)activeHarmonics=drawPsychedelic(time);')
s=s.replace("drawLocalTension(time);ctx.globalAlpha=1;ctx.fillStyle='#fff';if(points.checked)","ctx.globalAlpha=1;ctx.fillStyle='#fff';if(animation!==23&&points.checked)")
s=s.replace("if(transitionMode==='grain'&&!reduced)replaceByGrain(time);", "if(transitionMode==='grain'&&!reduced)replaceByGrain(time);")
s=s.replace('(time-transition.start)/.045','(time-transition.start)/.015')
# All modes use the new long wave renderer where string motion is wanted.
s=s.replace('q(\'[data-optical-grain]\').onchange=save;', '''q('[data-optical-grain]').onchange=save;
qAll('[data-extreme]').forEach(b=>b.onclick=()=>{values=Array(4).fill(+b.dataset.extreme);sync();save();});
q('[data-string-view]').onchange=e=>{stringView=e.target.value;animation=23;syncAnimationControls();save();};
qAll('[data-zoom]').forEach(b=>b.onclick=()=>{frameZoom=+b.dataset.zoom;syncFraming();save();});q('[data-offset]').oninput=e=>{frameOffset=+e.target.value;syncFraming();save();};syncFraming();''')
s=s.replace(" ctx.lineCap='round';ctx.lineJoin='round';\n const luminance", " ctx.save();applyFraming();ctx.lineCap='round';ctx.lineJoin='round';\n const luminance")
s=s.replace(";if(transitionMode==='grain'&&!reduced)replaceByGrain(time);", ";ctx.restore();if(transitionMode==='grain'&&!reduced)replaceByGrain(time);")
lines=[]
for line in s.splitlines():
 if line.startswith('const bytes='):
  wasm=base64.b64encode((r/'preview/engine.wasm').read_bytes()).decode();worklet=(r/'preview/audio.js').read_text();line='const bytes=Uint8Array.from(atob('+json.dumps(wasm)+'),c=>c.charCodeAt(0)),workletCode='+json.dumps(worklet)+';let ac=null,worklet=null,starting=null,octave=48,pluckCount=0,pulses=[],energy=0;const down=new Map();'
 lines.append(line)
s='\n'.join(lines)+'\n';(r/'kolam-cordes-miroir.html').write_text(s);print(len(s.encode()),'bytes')
