from pathlib import Path
import re,json
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v44/poudre-profonde.html').read_text().replace('v44','v45').replace('version:44','version:45').replace('version!==44','version!==45').replace('version===44','version===45')
s=s.replace('POUDRE LENTE · RÉMANENCE · PROFONDEUR','RÉMANENCE · DÉRIVE · WINAMP')
s=s.replace("visualMood='tunnel'","visualMood='memory'").replace("['powder','dispersion','echo','tunnel']","['memory','spiral','powder']")
a=s.index('<div class="row" aria-label="Ambiances visuelles">');b=s.index('<div class="instrument">',a)
s=s[:a]+'''<div class="row" aria-label="Ambiances visuelles"><button type="button" data-mood="memory" aria-pressed="true">Rémanence douce</button><button type="button" data-mood="spiral" aria-pressed="false">Spirale psyché</button><button type="button" data-mood="powder" aria-pressed="false">Poudre seule</button><button type="button" data-visual-chord aria-pressed="false">Voir un accord</button></div><div class="animation-detail" data-mood-detail aria-live="polite"></div>
'''+s[b:]
a=s.index('const VISUAL_MOODS=');b=s.index('const waveTable=',a)
s=s[:a]+'''const VISUAL_MOODS={
 memory:{name:'Rémanence douce',detail:'Les notes déposent une image qui se diffuse lentement en arrière-plan.'},
 spiral:{name:'Spirale psyché',detail:'La mémoire des notes dérive en spirale derrière le kolam fixe.'},
 powder:{name:'Poudre seule',detail:'Le grain lent du trait, sans rémanence en arrière-plan.'}
};
'''+s[b:]
s=s.replace("['powder','dispersion','tunnel'].includes(visualMood)","['powder','memory','spiral'].includes(visualMood)")
s=s.replace('drawDepthEchoes(geometry,time,energy,visualMood);','')
a=s.index('// Three cached optical silhouettes.');b=s.index('\nfunction draw(stamp=0)',a)
s=s[:a]+(r/'tools/feedback.js').read_text()+s[b:]
s=s.replace("replaceByGrain(time);drawLattice();","replaceByGrain(time);drawLattice();drawFeedbackField(time);")
s=s.replace('lightEnergy=0;syncVisualMood();','lightEnergy=0;clearFeedback();syncVisualMood();')
(r/'kolam-remanence.html').write_text(s)
# Audio, worker and audio-worklet sources must stay identical.
old=(r.parent/'v44/poudre-profonde.html').read_text()
assert re.findall(r'[A-Za-z0-9+/=]{500,}',old)==re.findall(r'[A-Za-z0-9+/=]{500,}',s)
for needle in ['const worker=new Worker','const workletCode=']:
 if needle in old:
  x=next(l for l in old.splitlines() if needle in l);y=next(l for l in s.splitlines() if needle in l);assert x==y,needle
print(len(s.encode()),'bytes; audio payload and geometry worker unchanged')
