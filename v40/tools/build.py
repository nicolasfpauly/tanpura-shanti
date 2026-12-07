from pathlib import Path
import re,json
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v39/kolam-espaces.html').read_text().replace('v39','v40').replace('version:39','version:40').replace('version!==39','version!==40').replace('version===39','version===40')
s=s.replace('ENTRELACS · GOUTTES · ESPACES','VARIATIONS DE GOUTTES · ESPACES PROTÉGÉS')
programs=(r/'tools/programs.js').read_text()
names=re.search(r'const DRAWINGS=(\[.*?\]);',programs)[1]
s=re.sub(r'const TRACES=\[.*?\];','const TRACES='+names+';',s)
a=s.index('function grammarSetting(');b=s.index('\nfunction applyDensity',a)
s=s[:a]+'''function greenValue(index){const i=bounded(index,0,13);return Math.round(i<=4?-100+i*75/4:-25+(i-4)*125/9);}
function grammarSetting(green){const g=bounded(green),grammar=Math.round(g<=-25?(g+100)*4/75:4+(g+25)*9/125);return {grammar,variant:0};}
function visualSettings(v){const {grammar}=grammarSetting(v[1]);return [matrixStage(v[0]),0,0,0,0,0,4,0,0,0,0,0,grammar,0,0,v[2]];}
'''+s[b:]
w=(r.parent/'v39/tools/worker.js').read_text()
a=w.index('const DRAWINGS=');b=w.index('const SIDES=',a);w=w[:a]+w[b:]
a=w.index('function panel(');b=w.index('function pathBounds(',a);w=w[:a]+programs+'\n'+w[b:]
w=w.replace('variation=v[14],core=panel(n,(i,j)=>coreCell(n,i,j,white),style,variation)',"variation=v[14],frameDetail=n===9&&white>=74?1:0,core=panel(n,(i,j)=>coreCell(n,i,j,white),style,frameDetail)")
w=w.replace('const side=panel(3,mask,0),',"const sideDetail=(white-20)%20>=10,sideProgram=sideDetail&&satelliteKind!==2?4:0,sideRound=satelliteKind===2&&sideDetail?.18:0,side=panel(3,mask,sideProgram,0,sideRound),")
# Triangle orientation changes are mirrored as a pair, with the same slot bounds.
w=w.replace('if(satelliteKind===0){right.paths',"if(satelliteKind===0&&sideDetail){for(const p of [left,right]){p.paths=p.paths.map(d=>d.replace(/[MLC][^MLCZ]*/g,cmd=>{const a=cmd.slice(1).match(/-?\\d*\\.?\\d+/g).map(Number);for(let i=1;i<a.length;i+=2)a[i]=160-a[i];return cmd[0]+a.join(' ');}));p.dots=p.dots.map(([x,y])=>[x,160-y]);}}\n  if(satelliteKind===0){right.paths")
w=w.replace("variant:variation,variantOrdinal:variation+1,variantCount:3",'variant:style,variantOrdinal:style+1,variantCount:DRAWINGS.length')
w=w.replace("frameLabel:n===9&&white>=60?'Ornements séparés'", "frameLabel:n===9&&white>=60?(frameDetail?'Retours détachés':'Arches détachées')")
w=w.replace("satelliteKind:satellite?SIDES[satelliteKind]:'Aucun'", "satelliteKind:satellite?([['Triangle levant','Triangle retourné'],['Carré tressé','Carré à gouttes'],['Rosace fine','Rosace ouverte'],['Couronne tressée','Couronne à retours']][satelliteKind][(white-20)%20>=10?1:0]):'Aucun'")
(r/'tools/worker.js').write_text(w)
a=s.index('const worker=new Worker(');b=s.index('\nfunction request()',a);s=s[:a]+'const worker=new Worker(URL.createObjectURL(new Blob(['+json.dumps(w)+"],{type:'text/javascript'})));"+s[b:]
s=s.replace("p.traced+' · variation '+p.variantOrdinal+'/'+p.variantCount+' · '","p.traced+' · '")
s=s.replace("values[1]=Math.round(bounded(values[1]+Number(b.dataset.fine)))", "values[1]=greenValue(grammarSetting(values[1]).grammar+Number(b.dataset.fine))")
s=s.replace('Vert · un cran','Vert · dessin').replace('>−1</button><button type="button" data-fine="1">+1</button>', '>Précédent</button><button type="button" data-fine="1">Suivant</button>')
s=s.replace('<label><input type="checkbox" checked data-fine-mode>Variations fines</label>','<label hidden><input type="checkbox" checked data-fine-mode>Variations fines</label>')
s=s.replace("[100,-25,75]","[100,-25,75]")
s=s.replace("frame:pattern?.frameLabel,animation:","frame:pattern?.frameLabel,dessin:TRACES[grammarSetting(values[1]).grammar],animation:")
(r/'gouttes-variations.html').write_text(s)
print(len(s.encode()),'bytes')
