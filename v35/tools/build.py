from pathlib import Path
import json,re,base64
r=Path(__file__).resolve().parents[1];base=r.parent
s=(base/'v34/kolam-variations-fines.html').read_text().replace('v34','v35').replace('version:34','version:35').replace('version===34','version===35').replace('version!==34','version!==35')
s=s.replace('16 PX · VARIATIONS FINES','DIFFUSION · DÉSACCORD · HARMONIQUES · RÉSONANCE').replace('let values=[30,40,100,-25],animation=17','let values=[0,0,0,0],animation=20')
s=re.sub(r'<div class="row banks".*?</div>\n','',s)
start=s.index('<details class="mapping-workshop">');end=s.index('<details class="visual-workshop">',start);s=s[:start]+s[end:]
s=s.replace('<details class="visual-workshop"><summary>Animation et transition</summary>','<details class="visual-workshop" open><summary>Voyage visuel</summary><label class="points"><input type="checkbox" checked data-optical-grain>Champ de grain</label>')
s=s.replace('data-phrase>Phrase test','data-phrase>Accord tenu').replace('<option value="0">Pincée</option>','<option value="0">Pincée</option>').replace('<option value="2">Nappe</option>','<option value="2" selected>Nappe</option>')
start=s.index('/* Mapping:');end=s.index('function restore(s)',start);s=s[:start]+(r/'tools/control-core.js').read_text()+'\n'+s[end:]
start=s.index('function restore(s)');end=s.index('restore(window.openai',start)
s=s[:start]+'''function restore(s){const p=s?.privateContent;if(p?.version!==35)return;if(p.values?.length===4&&p.values.every(Number.isFinite))values=p.values.map(v=>bounded(v));animation=Number.isInteger(p.animation)&&p.animation>=0&&p.animation<23?p.animation:20;points.checked=p.points!==false;q('[data-optical-grain]').checked=p.opticalGrain!==false;q('[data-envelope]').value=['0','1','2'].includes(p.envelope)?p.envelope:'0';}
'''+s[end:]
s=re.sub(r'function raw\(\)\{[^\n]*\}',"function raw(){return sourceValues().map(v=>Math.round((v+100)/200*32767));}",s)
start=s.index('let saveTimer;');end=s.index('function qAll(',start)
s=s[:start]+'''let saveTimer;
function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{const privateContent={version:35,values:values.slice(),animation,points:points.checked,opticalGrain:q('[data-optical-grain]').checked,envelope:q('[data-envelope]').value};window.openai?.setWidgetState?.({modelContent:{mapping:'Diffusion / Désaccord / Harmoniques / Résonance',knobs:Object.fromEntries(SOURCE_NAMES.map((n,i)=>[n,values[i]])),frame:frameName(values[2]),animation:ANIMATIONS[animation][0],gridPitch:16,ink:baseInk()},privateContent})?.catch(()=>{});},120);}
function sync(sendAudio=true){family=0;refreshLab();if(sendAudio)worklet?.port.postMessage({type:'controls',values:raw()});request();}
'''+s[end:]
start=s.index('const cellButtons=[]');end=s.index('syncAnimationControls();',start);s=s[:start]+'''qAll('[data-fine]').forEach(b=>b.onclick=()=>{values[1]=Math.round(bounded(values[1]+Number(b.dataset.fine)));sync();save();});
q('[data-fine-mode]').onchange=e=>{fineMode=e.target.checked;sync();save();};q('[data-clear-solo]').onclick=()=>{solo=-1;sync();save();};q('[data-optical-grain]').onchange=save;
'''+s[end:]
start=s.index('function visualSettings(v)');end=s.index('\nfunction applyDensity',start)
s=s[:start]+'''function visualSettings(v){const composition=0,cursor=Math.round(bounded(v[1])+100),traced=Math.min(4,Math.floor(cursor/40)),variant=fineMode?cursor-traced*40:0;return [matrixStep(v[0],0),0,0,0,0,0,traced===4?5:4,0,0,0,0,0,traced,satelliteSize(v[0],0),variant,v[2]];}
'''+s[end:]
worker=(base/'v34/tools/worker.js').read_text();worker=worker.replace('function makeSinglePattern(v){',(r/'tools/border.js').read_text()+'\nfunction makeSinglePattern(v){');worker=worker.replace('const points=total-removed,internal=innerCrossings(g),','const frameLabel=Number.isFinite(v[15])?buildFrame(g,v[15]):"Satellite",points=g.cells.reduce((a,b)=>a+b,0),internal=innerCrossings(g),');worker=worker.replace('return {variant,variantSignature,','return {frameLabel,variant,variantSignature,');worker=worker.replace('sideValues[14]=0;','sideValues[14]=0;sideValues[15]=undefined;');(r/'tools/worker.js').write_text(worker)
start=s.index('const worker=new Worker(');end=s.index('\nfunction request()',start);s=s[:start]+"const worker=new Worker(URL.createObjectURL(new Blob(["+json.dumps(worker)+"],{type:'text/javascript'})));"+s[end:]
s=s.replace("p.layout+' · '","p.frameLabel+' · '")
lines=s.splitlines();new=[]
for line in lines:
 if line.startswith('const bytes='):
  wasm=base64.b64encode((r/'preview/engine.wasm').read_bytes()).decode();worklet=(r/'preview/audio.js').read_text();line='const bytes=Uint8Array.from(atob('+json.dumps(wasm)+'),c=>c.charCodeAt(0)),workletCode='+json.dumps(worklet)+';let ac=null,worklet=null,starting=null,octave=48,pluckCount=0,pulses=[],energy=0;const down=new Map();'
 new.append(line)
s='\n'.join(new)+'\n'
# Native 1px grain, with a cached colour/intensity plate per red setting.
s=s.replace("pattern.key+'|aa1'","pattern.key+'|aa1|'+sourceValues()[3]")
s=s.replace('quiet=Math.round(intensity*.4)','quiet=Math.round(intensity*baseInk()),heat=Math.max(0,(sourceValues()[3]-65)/35)')
s=s.replace('baseData.data[j]=baseData.data[j+1]=baseData.data[j+2]=quiet;', 'baseData.data[j]=quiet;baseData.data[j+1]=Math.round(quiet*(1-heat*.87));baseData.data[j+2]=Math.round(quiet*(1-heat*.88));')
s=s.replace("baseIntensity:'.4'",'baseIntensity:baseInk().toFixed(3)')
s=s.replace('p.intensity*(.4+.6*strength*fade)','p.intensity*(baseInk()+(1-baseInk())*strength*fade)').replace('ctx.fillStyle=pixelPalette[v];','ctx.fillStyle=inkColor(v);')
s=s.replace('if(animation===17)addTrail(note);','if([17,20,21,22].includes(animation))addTrail(note);')
s=s.replace("function noteOn(note,el){worklet?", "function noteOn(note,el){opticalNotes.add(note);worklet?")
s=s.replace('function noteOff(note,el){releaseTrail(note);','function noteOff(note,el){opticalNotes.delete(note);releaseTrail(note);')
s=s.replace('energy=0;pulses=[];noteTrails.clear();','energy=0;opticalEnergy=0;opticalNotes.clear();pulses=[];noteTrails.clear();')
idx=s.index('const TRANSITIONS=');before=s[:idx];pos=before.rfind('\n];');before=before[:pos].rstrip()+",\n ['Ondes croisées','Interférences lentes de lumière, une direction par note.'],\n ['Moiré psyché','Anneaux et diagonales produisent des battements optiques.'],\n ['Souffle cosmique','Un champ de grain lent traverse le kolam avec la tenue sonore.']\n];\n";s=before+s[idx:]
s=s.replace('if(animation===17)activeHarmonics=drawHarmonicRice(time);','if(animation>=20)activeHarmonics=drawPsychedelic(time);else if(animation===17)activeHarmonics=drawHarmonicRice(time);')
s=s.replace('const effectCount=animation===17?0:renderEffect(time,events)', 'const effectCount=animation===17||animation>=20?0:renderEffect(time,events)')
s=s.replace('ctx.globalAlpha=1;ctx.fillStyle=\'#fff\';if(points.checked)', "drawLocalTension(time);ctx.globalAlpha=1;ctx.fillStyle='#fff';if(points.checked)")
s=s.replace('function draw(stamp=0){',(r/'tools/local-vibration.js').read_text()+'\n'+(r/'tools/psychedelic.js').read_text()+'\nfunction draw(stamp=0){')
s=s.replace('ANIMATIONS.forEach(([name],i)=>{','ANIMATIONS.forEach(([name],i)=>{if(![17,20,21,22].includes(i))return;')
s=s.replace('[55,60,60,48].forEach((n,i)=>{','[48,55,60].forEach((n,i)=>{').replace('i*900));','i*220));').replace('i*900+750));','5000));').replace('disabled=false,5000)','disabled=false,5400)')
s=s.replace('playing:animation===17?activeHarmonics>0:events.length>0','playing:animation===17||animation>=20?activeHarmonics>0:events.length>0').replace('vibrating:animation===17?activeHarmonics:events.length','vibrating:animation===17||animation>=20?activeHarmonics:events.length')
(r/'kolam-psyché-mapping.html').write_text(s);(r/'kolam-psyche-mapping.html').write_text(s)
print('Built',len(s.encode()),'bytes')
