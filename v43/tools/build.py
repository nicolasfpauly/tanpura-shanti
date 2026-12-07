from pathlib import Path
import re,json
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v42/interieurs-ajoures.html').read_text().replace('v42','v43').replace('version:42','version:43').replace('version!==42','version!==43').replace('version===42','version===43')
s=s.replace('TRESSAGES INTÉRIEURS · ÉVIDEMENTS','LUMIÈRE · INTERFÉRENCES · POUDRE')
s=s.replace('let values=[100,87,-100,27]','let values=[100,-25,75,50]')
s=s.replace("const SOURCE_NAMES=","let visualMood='moire',visualDemo=false;const reactiveNotes=new Map();\nconst SOURCE_NAMES=",1)
s=s.replace("if(p?.version!==43)return;", "if(p?.version!==43)return;if(['moire','waves','powder'].includes(p.visualMood))visualMood=p.visualMood;")
s=s.replace('version:43,values:values.slice(),animation,','version:43,values:values.slice(),visualMood,animation,')
s=s.replace("animation:ANIMATIONS[animation][0],view:","animation:VISUAL_MOODS[visualMood].name,view:")
# No audio calls in the mood buttons or the silent chord preview.
pos=s.index('<div class="instrument">')
bar='''<div class="row" aria-label="Ambiances visuelles"><button type="button" data-mood="moire" aria-pressed="true">Moiré harmonique</button><button type="button" data-mood="waves" aria-pressed="false">Ondes lumineuses</button><button type="button" data-mood="powder" aria-pressed="false">Poudre vivante</button><button type="button" data-visual-chord aria-pressed="false">Voir un accord</button></div><div class="animation-detail" data-mood-detail aria-live="polite"></div>
'''
s=s[:pos]+bar+s[pos:]
s=s.replace('function noteOn(note,el){opticalNotes.add(note);',"function noteOn(note,el){opticalNotes.add(note);reactiveAttack(note,true,'k');")
s=s.replace('function noteOff(note,el){opticalNotes.delete(note);',"function noteOff(note,el){opticalNotes.delete(note);reactiveRelease(note,'k');")
s=s.replace("function excite(note,time){root.dataset.plucks", "function excite(note,time){if(!opticalNotes.has(note))reactiveAttack(note,false,'t');root.dataset.plucks")
s=s.replace('energy=0;opticalEnergy=0;opticalNotes.clear();', "energy=0;opticalEnergy=0;opticalNotes.clear();reactiveNotes.clear();visualDemo=false;lightEnergy=0;syncVisualMood();")
a=s.index('function drawLongStrings(time){');b=s.index('\nfunction draw(stamp=0)',a);s=s[:a]+(r/'tools/reactive.js').read_text()+'\n'+s[b:]
s=s.replace('activeHarmonics=drawLongStrings(time)','activeHarmonics=drawReactiveThreads(time)')
s=s.replace("q('[data-demo]').setAttribute('aria-pressed',String(demo));root.dataset.animation", "q('[data-demo]').setAttribute('aria-pressed',String(demo));syncVisualMood();root.dataset.animation")
s=s.replace("root.dataset.animation=ANIMATIONS[animation][0]", "root.dataset.animation=VISUAL_MOODS[visualMood].name")
# Bind comparison controls only after all renderer state is initialized.
pos=s.index("qAll('[data-fine]').forEach(b=>b.onclick")
s=s[:pos]+'''qAll('[data-mood]').forEach(b=>b.onclick=()=>{if(visualMood!==b.dataset.mood)moodMorph={from:visualMood,start:clock()};visualMood=b.dataset.mood;syncVisualMood();save();});
q('[data-visual-chord]').onclick=()=>{visualDemo=!visualDemo;if(visualDemo){[48,55,60].forEach(n=>reactiveAttack(n,true,'d'));}else{for(const v of reactiveNotes.values())if(v.source==='d')v.released=clock();}syncVisualMood();};
'''+s[pos:]
(r/'ambiances-visuelles.html').write_text(s)
print(len(s.encode()),'bytes')
