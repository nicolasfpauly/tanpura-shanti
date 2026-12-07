from pathlib import Path
p=Path('tools/mapping.js');s=p.read_text();s="""const MAPPINGS=[
 {id:'M1',name:'Direct',route:[0,1,2,3]},
 {id:'M2',name:'Attaque → gouttes',route:[2,0,1,3]},
 {id:'M3',name:'Résonance → taille',route:[3,1,0,2]},
 {id:'M4',name:'Jawari → séparation',route:[2,3,0,1]}
];
"""+s;s=s.replace('function visualSettings(values,family){', 'function visualSettings(audioValues,family,mapping=0){\n const values=MAPPINGS[mapping].route.map(i=>audioValues[i]);');p.write_text(s)
p=Path('tools/inline.js');s=p.read_text().replace('tanpura-kolam-v14','tanpura-kolam-v15').replace('version===14','version===15').replace('version:14','version:15');s=s.replace('let values=[0,0,0,0],family=0,pattern=', 'let values=[-75,-100,-100,100],family=0,mapping=0,pattern=');s=s.replace("family=p.family;points.checked", "family=p.family;mapping=Number.isInteger(p.mapping)&&p.mapping>=0&&p.mapping<MAPPINGS.length?p.mapping:0;points.checked")
s=s.replace('label.textContent=name;', 'label.textContent=audioNames[i];').replace('small.textContent=audioNames[i];','small.textContent=name;').replace("input.setAttribute('aria-label',name+' / '+audioNames[i]);", "input.setAttribute('aria-label',audioNames[i]);").replace('return{input,out,box};','return{input,out,box,small};')
s=s.replace('famille:FAMILIES[family].name,controls:', "famille:FAMILIES[family].name,mapping:MAPPINGS[mapping].id+' · '+MAPPINGS[mapping].name,correspondances:Object.fromEntries(audioNames.map((name,i)=>[name,visualNames[MAPPINGS[mapping].route.indexOf(i)]])),controls:")
s=s.replace('values:values.slice(),family,points:', 'values:values.slice(),family,mapping,points:')
s=s.replace('function sync(){inputs.forEach(({input,out,box},i)=>{', "function sync(sendAudio=true){inputs.forEach(({input,out,box,small},i)=>{small.textContent='→ '+visualNames[MAPPINGS[mapping].route.indexOf(i)];")
s=s.replace("worklet?.port.postMessage({type:'controls',values:raw()});request();}", "qAll('[data-map]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.map===mapping)));root.dataset.mapping=MAPPINGS[mapping].id;root.dataset.audioControls=raw().join(',');if(sendAudio)worklet?.port.postMessage({type:'controls',values:raw()});request();}")
s=s.replace('visualSettings(values,family)', 'visualSettings(values,family,mapping)')
s=s.replace("points.onchange=()=>save();", "qAll('[data-map]').forEach(b=>b.onclick=()=>{mapping=+b.dataset.map;sync(false);save();});points.onchange=()=>save();")
p.write_text(s)
p=Path('tools/template.html');s=p.read_text().replace('tanpura-kolam-v14','tanpura-kolam-v15');s=s.replace('<div class="controls"></div>', '''<div class="row" aria-label="Mapping visuel"><small>Mapping</small><button type="button" data-map="0">M1 · Direct</button><button type="button" data-map="1">M2 · Attaque → gouttes</button><button type="button" data-map="2">M3 · Résonance → taille</button><button type="button" data-map="3">M4 · Jawari → séparation</button></div>
<div class="controls"></div>''');p.write_text(s)
