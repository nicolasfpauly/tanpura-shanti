from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
base=root.parent
worker=(base/'native-cloud-rc2/visual_sources/kolam-v31-worker.js').read_text()
worker=worker.replace('function makeSinglePattern(v){',(root/'tools/route-bank.js').read_text()+'\nfunction makeSinglePattern(v){')
needle='const ringsReconnected=reconnectLooseRings(g,s,symmetry),cross=internal.filter(([x,y])=>s[idx(g,x,y)]===CROSS).length;'
assert needle in worker
worker=worker.replace(needle,"""const ringsReconnected=reconnectLooseRings(g,s,symmetry);
 const bank=routeBank(g,s,ranked,symmetry,traced),variant=Math.max(0,Math.min(40,Math.round(v[14]||0)));
 s.set(bank.states[variant]);const variantSignature=Array.from(s).join(''),variantOrdinal=bank.unique.indexOf(variantSignature)+1,variantCount=bank.unique.length;
 const cross=internal.filter(([x,y])=>s[idx(g,x,y)]===CROSS).length;""")
worker=worker.replace('return {cols,rows,dots,missing,','return {variant,variantSignature,variantOrdinal,variantCount,cols,rows,dots,missing,')
worker=worker.replace('wings=m>0,cell=14,unit=7,','wings=m>0,cell=16,unit=8,')
worker=worker.replace('sideValues[12]=0;','sideValues[12]=0;sideValues[14]=0;')
worker=worker.replace('ox:97,oy:17,cell,','ox:88,oy:8,cell,')
(root/'tools/worker.js').write_text(worker)
s=(base/'v32/kolam-mapping-lab.html').read_text().replace('v32','v34').replace('version:32','version:34').replace('version===32','version===34').replace('version!==32','version!==34')
s=s.replace('ATELIER DE MAPPING','16 PX · VARIATIONS FINES')
s=s.replace('let values=[0,0,0,-100]','let values=[30,40,100,-25]')
# A green click is no longer quantized to one of only five family centres.
s=s.replace('outputs[4]=stepped(outputs[4],5,0,force);outputs[6]=stepped(outputs[6],4,1,force);','selectorStates[0]=choice(outputs[4],5);outputs[6]=stepped(outputs[6],4,1,force);')
s=s.replace("const composition=choice(v[3],COMPOSITIONS.length),traced=choice(v[1],5);", "const composition=choice(v[3],COMPOSITIONS.length),cursor=Math.max(0,Math.min(200,Math.round(v[1]+100))),traced=Math.min(4,Math.floor(cursor/40)),variant=cursor-traced*40;")
s=s.replace('composition,traced,satelliteSize(v[0],composition)];','composition,traced,satelliteSize(v[0],composition),variant];')
start=s.index('const worker=new Worker(');end=s.index('\nfunction request()',start)
s=s[:start]+"const worker=new Worker(URL.createObjectURL(new Blob(["+json.dumps(worker)+"],{type:'text/javascript'})));"+s[end:]
s=s.replace("stats.textContent=p.traced+' · '+p.layout+' · '+p.cols+' × '+p.rows+' · '+p.dots.length+' points'", "stats.textContent=p.traced+' · variante '+p.variantOrdinal+'/'+p.variantCount+' · '+p.layout+' · '+p.cols+' × '+p.rows+' · '+p.dots.length+' points'")
s=s.replace("valid:'true',complete:'true',patternKey:p.key", "valid:'true',complete:'true',variant:p.variant,variantOrdinal:p.variantOrdinal,variantCount:p.variantCount,variantSignature:p.variantSignature,patternKey:p.key")
s=s.replace("if(c===4)return TRACES[selectorStates[0]];", "if(c===4)return TRACES[selectorStates[0]]+' · '+signed(outputs[4]);")
s=s.replace('Cellules carrées · trait 1 px · grille fixe','Cellules 16 × 16 px · trait 1 px · grille fixe')
# Keep the mapping workshop available without dominating this visual iteration.
s=s.replace('<div class="matrix-panels" data-matrix-panels>', '<details class="mapping-workshop"><summary>Matrice de mapping audio / visuel</summary><div class="matrix-panels" data-matrix-panels>')
s=s.replace('</section>\n<details class="visual-workshop">','</section></details>\n<details class="visual-workshop">')
needle='<div class="row solo-row">'
extra='<div class="row fine-step"><span>Vert · un cran</span><button type="button" data-fine="-1">−1</button><button type="button" data-fine="1">+1</button><label><input type="checkbox" checked data-fine-mode>Variations fines</label></div>'
s=s.replace(needle,extra+needle)
# A local A/B switch makes it easy to compare old plateaus with fine traversal.
s=s.replace('let banks=[directBank', 'let fineMode=true;\nlet banks=[directBank')
s=s.replace('q(\'[data-envelope]\').value=[\'0\',\'1\',\'2\'].includes(p.envelope)', "fineMode=p.fineMode!==false;q('[data-fine-mode]').checked=fineMode;q('[data-envelope]').value=['0','1','2'].includes(p.envelope)")
s=s.replace('version:34,banks,activeBank,solo,selected,values:', 'version:34,fineMode,banks,activeBank,solo,selected,values:')
s=s.replace("envelope:q('[data-envelope]').value};", "envelope:q('[data-envelope]').value,fineMode,gridPitch:16,variant:pattern?.variantOrdinal,availableVariants:pattern?.variantCount};",1)
s=s.replace('variant=cursor-traced*40;', 'variant=fineMode?cursor-traced*40:0;')
extra_js="""
qAll('[data-fine]').forEach(b=>b.onclick=()=>{values[1]=Math.round(bounded(values[1]+Number(b.dataset.fine)));sync();save();});
q('[data-fine-mode]').onchange=e=>{fineMode=e.target.checked;sync();save();};
"""
s=s.replace('buildMatrix();\nqAll', 'buildMatrix();\n'+extra_js+'\nqAll')
s=s.replace('#tanpura-kolam-v34 .visual-workshop{margin-top:14px}', '#tanpura-kolam-v34 .visual-workshop{margin-top:14px}#tanpura-kolam-v34 .mapping-workshop{margin-top:16px}#tanpura-kolam-v34 .mapping-workshop>.matrix-panels{margin-top:14px}#tanpura-kolam-v34 .fine-step{color:#b9c1b1}#tanpura-kolam-v34 .fine-step label{margin-left:8px}')
(root/'kolam-variations-fines.html').write_text(s)
print('Built',len(s.encode()),'bytes')
