from pathlib import Path
import re,json
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v36/kolam-cordes-miroir.html').read_text().replace('v36','v37').replace('version:36','version:37').replace('version!==36','version!==37')
s=s.replace('CORDES LONGUES · PERSPECTIVE · REFLET','TRACÉS · FLEURS · NŒUDS · ENTRELACS')
s=s.replace("let stringView='mirror'","let stringView='flat'").replace("?p.stringView:'mirror'","?p.stringView:'flat'")
s=s.replace('<option value="flat">','<option value="flat" selected>').replace('<option value="mirror" selected>','<option value="mirror">')
s=s.replace('let values=[62,12,69,0],animation=23','let values=[20,-25,69,0],animation=23')
s=s.replace('frameOffset=-2','frameOffset=0').replace('):-2','):0')
names=['Tressage','Gouttes','Rotation','Nœuds croisés','Fleurs','Cœur & pétales','Ornements','Rubans']
s=re.sub(r'const TRACES=\[.*?\];','const TRACES='+json.dumps(names,ensure_ascii=False)+';',s)
start=s.index('function visualSettings(v)');end=s.index('\nfunction applyDensity',start)
s=s[:start]+'''function grammarSetting(green){const cursor=Math.round(bounded(green)+100),grammar=Math.min(7,Math.floor(cursor/25)),variant=fineMode?Math.min(24,cursor-grammar*25):0;return {grammar,variant};}
function visualSettings(v){const {grammar,variant}=grammarSetting(v[1]);return [matrixStep(v[0],0),0,0,0,0,0,4,0,0,0,0,0,0,satelliteSize(v[0],0),0,v[2],grammar,variant];}
'''+s[end:]
worker=(r.parent/'v35/tools/worker.js').read_text().replace('function makePattern(v){','function makeLegacyPattern(v){')
pos=worker.index('self.onmessage=');worker=worker[:pos]+(r/'tools/grammars.js').read_text()+'\n'+worker[pos:]
(r/'tools/worker.js').write_text(worker)
start=s.index('const worker=new Worker(');end=s.index('\nfunction request()',start)
s=s[:start]+'const worker=new Worker(URL.createObjectURL(new Blob(['+json.dumps(worker)+"],{type:'text/javascript'})));"+s[end:]
buttons='<div class="row grammar-buttons" aria-label="Familles de tracés">'+''.join('<button type="button" data-grammar="'+str(i)+'">'+name+'</button>' for i,name in enumerate(names))+'</div>'
s=s.replace('<div class="row" aria-label="Comparaison des extrêmes">',buttons+'\n<div class="row" aria-label="Comparaison des extrêmes">')
s=s.replace("function sync(sendAudio=true){family=0;refreshLab();", "function sync(sendAudio=true){family=0;refreshLab();qAll('[data-grammar]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.grammar===grammarSetting(sourceValues()[1]).grammar)));root.dataset.grammar=TRACES[grammarSetting(sourceValues()[1]).grammar];")
s=s.replace("qAll('[data-extreme]').forEach", "qAll('[data-grammar]').forEach(b=>b.onclick=()=>{values[1]=-100+25*(+b.dataset.grammar)+(+b.dataset.grammar===4?12:0);sync();save();});\nqAll('[data-extreme]').forEach")
s=s.replace("p.traced+' · variante '","p.traced+' · variation '")
s=s.replace('data-offset-value>−2 px','data-offset-value>0 px').replace('value="-2" data-offset','value="0" data-offset')
(r/'kolam-familles.html').write_text(s)
print(len(s.encode()),'bytes')
