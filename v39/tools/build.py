from pathlib import Path
import json,re
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v38/kolam-matrice-fixe.html').read_text().replace('v38','v39').replace('version:38','version:39').replace('version!==38','version!==39').replace('version===38','version===39')
s=s.replace('MATRICE FIXE · TRESSAGE · ESPACE · TRAIT','ENTRELACS · GOUTTES · ESPACES')
s=s.replace('let values=[50,-45,-35,0]','let values=[50,-25,0,0]')
s=s.replace("const TRACES=['Tressage','Gouttes','Rubans','Nœuds','Rotation'];","const TRACES=['Tresse','Gouttes verticales','Gouttes horizontales','Rotation'];")
a=s.index('function grammarSetting(');b=s.index('\nfunction applyDensity',a)
s=s[:a]+'''function grammarSetting(green){const c=Math.min(199,Math.round(bounded(green)+100)),grammar=Math.min(3,Math.floor(c/50)),variant=Math.min(2,Math.floor((c%50)/17));return {grammar,variant};}
function visualSettings(v){const {grammar,variant}=grammarSetting(v[1]);return [matrixStage(v[0]),0,0,0,0,0,4,0,0,0,0,0,grammar,0,variant,v[2]];}
'''+s[b:]
w=(r.parent/'v38/tools/worker.js').read_text();a=w.index('/* One fixed 16 px square lattice.');b=w.index('self.onmessage=',a);w=w[:a]+(r/'tools/composition.js').read_text()+'\n'+w[b:];(r/'tools/worker.js').write_text(w)
a=s.index('const worker=new Worker(');b=s.index('\nfunction request()',a);s=s[:a]+'const worker=new Worker(URL.createObjectURL(new Blob(['+json.dumps(w)+"],{type:'text/javascript'})));"+s[b:]
s=s.replace('Grille fixe 9 × 9 · pas 16 px','Points sur tout l’écran · pas fixe 16 px')
s=s.replace("ctx.fillStyle='rgb(66,70,65)'","ctx.fillStyle='#eeeade'")
s=s.replace('for(let col=-4;col<=4;col++)','for(let col=-9;col<=9;col++)')
s=s.replace("root.dataset.latticeDots='81'","root.dataset.latticeDots='171'").replace('Array.from({length:9},(_,c)=>[96+c*16','Array.from({length:19},(_,c)=>[16+c*16')
# Reserve the channels even while the previous composition is dissolving.
s=s.replace("if(!points.checked)return;ctx.globalAlpha=1;ctx.fillStyle='#eeeade';", """ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(75,0,10,160);ctx.fillRect(235,0,10,160);
 if(pattern?.frameGap!==null&&pattern?.frameGap!==undefined){ctx.fillRect(124,44,72,10);ctx.fillRect(124,106,72,10);ctx.fillRect(124,54,10,52);ctx.fillRect(186,54,10,52);}
 if(!points.checked)return;ctx.fillStyle='#eeeade';""")

s=s.replace("satelliteSize:p.satelliteSize});","satelliteSize:p.satelliteSize,satelliteKind:p.satelliteKind,clearance:p.clearance??'none',frameGap:p.frameGap??'none'});")
s=s.replace("(p.wings?' · 2 satellites '+p.satelliteSize+' × '+p.satelliteSize:'')", "(p.wings?' · satellites '+p.satelliteKind.toLowerCase():'')")
# The background dot field is fixed, distinct from the active kolam size.
s=s.replace("frame:frameName(values[2]),animation:","satellite:pattern?.satelliteKind,clearance:pattern?.clearance,frame:pattern?.frameLabel,animation:")
# Named reference settings, preserving red/audio mappings.
pos=s.index('<div class="row" aria-label="Taille de la matrice">')
buttons='<div class="row" aria-label="Compositions de référence"><button type="button" data-reference="0">Gouttes · référence</button><button type="button" data-reference="1">Tresse · rosaces</button><button type="button" data-reference="2">Ornements · rosaces</button></div>\n'
s=s[:pos]+buttons+s[pos:]
pos=s.index("qAll('[data-size]').forEach(b=>b.onclick")
s=s[:pos]+"qAll('[data-reference]').forEach(b=>b.onclick=()=>{const p=[[50,-25,0],[100,-100,65],[100,-25,75]][+b.dataset.reference];values=[...p,values[3]];sync();save();});\n"+s[pos:]
(r/'kolam-espaces.html').write_text(s);print(len(s.encode()),'bytes')
