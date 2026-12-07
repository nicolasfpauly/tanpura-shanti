from pathlib import Path
import json,re
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v37/kolam-familles.html').read_text().replace('v37','v38').replace('version:37','version:38').replace('version!==37','version!==38').replace('version===36','version===38')
s=s.replace('TRACÉS · FLEURS · NŒUDS · ENTRELACS','MATRICE FIXE · TRESSAGE · ESPACE · TRAIT').replace('let values=[20,-25,69,0]','let values=[50,-45,-35,0]')
s=re.sub(r'const MATRIX_STEPS=.*?;',"const MATRIX_STEPS=[[1,1],[3,3],[5,5],[7,7],[9,9]];",s)
s=re.sub(r'const TRACES=\[.*?\];',"const TRACES=['Tressage','Gouttes','Rubans','Nœuds','Rotation'];",s)
start=s.index('function matrixLimit(');end=s.index('\nfunction applyDensity',start)
s=s[:start]+'''function matrixStage(blue){return Math.min(4,Math.floor((bounded(blue)+100)*5/200));}
function matrixStep(blue){return matrixStage(blue);}
function matrixLabel(blue){const n=1+matrixStage(blue)*2;return n+' × '+n;}
function grammarSetting(green){const cursor=Math.round(bounded(green)+100),grammar=Math.min(4,Math.floor(cursor/40)),variant=fineMode?Math.min(40,cursor-grammar*40):0;return {grammar,variant};}
function visualSettings(v){const {grammar,variant}=grammarSetting(v[1]),stage=matrixStage(v[0]),n=stage*2+1,m=n>=5&&v[2]>20?(n===9&&v[2]>70?5:3):0;return [stage,0,0,0,0,0,4,0,0,0,0,0,grammar,m,variant,v[2]];}
'''+s[end:]
# The sole worker implementation is the validated mirror-curve engine, not the modular flowers.
w=(r.parent/'v35/tools/worker.js').read_text()
w=re.sub(r'const MATRIX_STEPS=.*?;',"const MATRIX_STEPS=[[1,1],[3,3],[5,5],[7,7],[9,9]];",w).replace('Math.min(7,Math.round(size))','Math.min(4,Math.round(size))')
a=w.index('/* Keep the interior mask independent');b=w.index('\nfunction makeSinglePattern',a);w=w[:a]+w[b:]
a=w.index('function makePattern(v){');b=w.index('self.onmessage=',a);w=w[:a]+(r/'tools/grid-worker.js').read_text()+'\n'+w[b:]
(r/'tools/worker.js').write_text(w)
a=s.index('const worker=new Worker(');b=s.index('\nfunction request()',a);s=s[:a]+'const worker=new Worker(URL.createObjectURL(new Blob(['+json.dumps(w)+"],{type:'text/javascript'})));"+s[b:]
# Visible controls: no camera, zoom or modular motif switch.
a=s.index('<div class="row grammar-buttons"');b=s.index('<div class="row" aria-label="Son">',a)
s=s[:a]+'''<div class="row" aria-label="Taille de la matrice">'''+''.join(f'<button type="button" data-size="{i}">{n} × {n}</button>' for i,n in enumerate([1,3,5,7,9]))+'''</div>
'''+s[b:]
s=s.replace('Cellules 16 × 16 px · trait 1 px · grille fixe','Grille fixe 9 × 9 · pas 16 px')
s=s.replace('Kolam complet sur grille fixe, traînées lumineuses par note','Kolam complet sur une matrice fixe, vibrations de cordes ancrées')
s=s.replace("let stringView='flat',stringGeometry=null,frameZoom=105,frameOffset=0;",'')
s=s.replace("VISUAL_LABELS=['Matrice + satellites','Algorithme intérieur','Cadre + évidements','Lumière + tension']","VISUAL_LABELS=['Taille · 1 / 3 / 5 / 7 / 9','Tressage · mêmes points','Espaces · cadre · satellites','Épaisseur · intensité · cordes']")
s=s.replace("'#f5a354'","'#f36d65'")
s=s.replace("return anchored(sourceValues()[3],.12,.4,1)","return anchored(Math.min(40,sourceValues()[3]),.22,.68,1.48)")
s=s.replace("mapping:'Diffusion / Désaccord / Harmoniques / Résonance'","mapping:'Matrice / Tressage / Espace / Trait'")
# A white plateau followed by red. Clamp intensity separately from colour.
s=s.replace("return anchored(Math.min(40,sourceValues()[3]),.22,.68,1.48)","return Math.min(1,anchored(sourceValues()[3],.22,.68,1.48))")
s=s.replace('(sourceValues()[3]-65)/35','(sourceValues()[3]-55)/45')
a=s.index('function restore(s)');b=s.index('restore(window.openai',a)
s=s[:a]+'''function restore(s){const p=s?.privateContent;if(p?.version!==38)return;if(p.values?.length===4&&p.values.every(Number.isFinite))values=p.values.map(v=>bounded(v));points.checked=p.points!==false;q('[data-envelope]').value=['0','1','2'].includes(p.envelope)?p.envelope:'2';}
'''+s[b:]
s=s.replace('values:values.slice(),stringView,frameZoom,frameOffset,animation,','values:values.slice(),animation,')
s=s.replace('view:stringView,transitionMs:240,gridPitch:16','view:"flat",matrix:matrixLabel(values[0]),fixedScale:true,transitionMs:240,gridPitch:16')
s=s.replace("qAll('[data-grammar]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.grammar===grammarSetting(sourceValues()[1]).grammar)));", "qAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.size===matrixStage(sourceValues()[0]))));")
s=s.replace("['Cordes longues','Ondes sur plusieurs cellules, perspective et reflet au sol.']","['Cordes ancrées','Vibrations stationnaires sur le fil, points et matrice fixes.']")
s=s.replace('if(![17,20,21,22,23].includes(i))return;','if(i!==23)return;')
# Keep the underlying transition system; hide superseded animation/grain workshop controls.
s=s.replace('<label class="points"><input type="checkbox" checked data-optical-grain>Champ de grain</label>','<label hidden><input type="checkbox" data-optical-grain>Champ de grain</label>')
s=s.replace('<label>Animation<select','<label hidden>Animation<select')
s=s.replace('<summary>Voyage visuel</summary>','<summary>Animation du trait</summary>')
a=s.index('/* One continuous wave field');b=s.index('function draw(stamp=0)',a);s=s[:a]+(r/'tools/strings.js').read_text()+'\n'+s[b:]
s=s.replace("ctx.restore();if(transitionMode==='grain'&&!reduced)replaceByGrain(time);", "ctx.restore();if(transitionMode==='grain'&&!reduced)replaceByGrain(time);drawLattice();")
s=s.replace("qAll('[data-grammar]').forEach(b=>b.onclick=()=>{values[1]=-100+25*(+b.dataset.grammar)+(+b.dataset.grammar===4?12:0);sync();save();});", "qAll('[data-size]').forEach(b=>b.onclick=()=>{values[0]=[-100,-50,0,50,100][+b.dataset.size];sync();save();});")
a=s.index("q('[data-string-view]').onchange");b=s.index('syncAnimationControls();',s.index('syncFraming();',a));s=s[:a]+s[b:]
s=s.replace("qAll('[data-chord]').forEach(b=>b.onclick=()=>visualChord(+b.dataset.chord,demo))", "qAll('[data-chord]').forEach(b=>b.onclick=()=>{[48,52,55,59,62].slice(0,+b.dataset.chord).forEach(n=>excite(n,0));})")
s=s.replace("function noteOn(note,el){opticalNotes.add(note);", "function noteOn(note,el){opticalNotes.add(note);excite(note,0);")
s=s.replace("values:[...raw().slice(0,3),16384]",'values:raw()')
s=s.replace("p.dots.length+' points'", "p.dots.length+' points actifs'")
(r/'kolam-matrice-fixe.html').write_text(s)
print(len(s.encode()),'bytes')
