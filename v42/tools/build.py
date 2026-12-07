from pathlib import Path
import json,re
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v41/centre-decoupe.html').read_text().replace('v41','v42').replace('version:41','version:42').replace('version!==41','version!==42').replace('version===41','version===42')
w=(r.parent/'v41/tools/worker.js').read_text()
a=w.index('const DRAWINGS=');b=w.index('const DROP_PROGRAMS=',a)
names=re.search(r'const DRAWINGS=(\[.*?\]);',w[a:b])[1]
extra=['Rubans verticaux','Rubans horizontaux','Nœuds répartis','Tresses concentriques','Tressages tournants','Couronne intérieure','Fenêtre centrale','Quatre fenêtres','Œil central','Respirations en croix']
newNames=names[:-1]+','+','.join(json.dumps(n,ensure_ascii=False) for n in extra)+']'
w=w[:a]+'const DRAWINGS='+newNames+';\n'+(r/'tools/interiors.js').read_text()+'\n'+w[b:]
w=w.replace("symmetry=program===10?'rot4':'axes'", "route=program>=20?[0,4,10,6][program-20]:program,symmetry=route===10||program===18?'rot4':(program===16||program===17||program===19?'d4':'axes')")
w=w.replace('program>=11?put(y,x):put(x,y)','route>=11&&route<=13?put(y,x):put(x,y)').replace('DROP_PROGRAMS[program]','DROP_PROGRAMS[route]').replace('if(program===10){','if(route===10){')
w=w.replace(' // White edits only', ' distributedReturns(g,n,program,put);\n // White edits only')
w=w.replace('core=panel(n,(i,j)=>coreCell(n,i,j,white),style,frameDetail)', 'core=panel(n,(i,j)=>coreCell(n,i,j,white)&&!interiorVoid(n,i,j,white,style),style,frameDetail)')
w=w.replace("centralDots,gapShape:centralDots?", "centralDots,interiorVoids:n*n-core.dots.length-(n*n-Array.from({length:n*n},(_,k)=>+coreCell(n,k%n,Math.floor(k/n),white)).reduce((a,b)=>a+b,0)),gapShape:centralDots?")
(r/'tools/worker.js').write_text(w)
a=s.index('const worker=new Worker(');b=s.index('\nfunction request()',a);s=s[:a]+'const worker=new Worker(URL.createObjectURL(new Blob(['+json.dumps(w)+"],{type:'text/javascript'})));"+s[b:]
s=re.sub(r'const TRACES=\[.*?\];','const TRACES='+newNames+';',s,count=1)
s=s.replace('bounded(index,0,13)','bounded(index,0,23)').replace('(i-4)*125/9','(i-4)*125/19').replace('(g+25)*9/125','(g+25)*19/125')
s=s.replace('CŒUR DÉCOUPÉ · GOUTTES · ENTRELACS','TRESSAGES INTÉRIEURS · ÉVIDEMENTS')
s=s.replace('let values=[100,-100,65,0]','let values=[100,87,-100,27]')
s=s.replace('Tressage · mêmes points','Tressage · grille fixe')
s=s.replace("centralDots:p.centralDots??'none',gapShape:p.gapShape", "centralDots:p.centralDots??'none',interiorVoids:p.interiorVoids||0,gapShape:p.gapShape")
s=s.replace("p.dots.length+' points actifs'", "p.dots.length+' points actifs'+(p.interiorVoids?' · '+p.interiorVoids+' évidement'+(p.interiorVoids>1?'s':''):'')")
s=s.replace("dessin:TRACES[grammarSetting(values[1]).grammar],animation:","dessin:TRACES[grammarSetting(values[1]).grammar],evidements:pattern?.interiorVoids||0,animation:")
s=s.replace('</div>\n<div class="row" aria-label="Taille de la matrice">', '<button type="button" data-interior="0">Grand kolam · nœuds</button><button type="button" data-interior="1">Grand kolam · évidement</button></div>\n<div class="row" aria-label="Taille de la matrice">',1)
a=s.index("qAll('[data-reference]').forEach(b=>b.onclick")
s=s[:a]+"qAll('[data-interior]').forEach(b=>b.onclick=()=>{values=[100,greenValue(+b.dataset.interior?22:16),-100,values[3]];sync();save();});\n"+s[a:]
(r/'interieurs-ajoures.html').write_text(s);print(len(s.encode()),'bytes')
