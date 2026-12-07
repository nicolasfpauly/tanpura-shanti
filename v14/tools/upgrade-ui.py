from pathlib import Path
p=Path('tools/inline.js');s=p.read_text().replace('kolam-workshop-v10','kolam-workshop-v11').replace('kolam-v10-','kolam-v11-').replace('version===10','version===11').replace('version:10','version:11')
s=s.replace("['Composition',0,4,1","['Composition',0,7,1").replace("['Agencement',0,4,1","['Agencement',0,7,1")
s=s.replace("[[7,0,32,41,4,0,4,0],[9,0,55,0,0,35,1,0],[9,0,62,0,0,35,3,0],[9,0,40,40,1,25,2,0],[9,0,0,0,0,0,0,0]]", "[[7,0,32,41,4,0,4,0],[7,0,36,41,5,0,5,0],[9,0,0,0,6,0,6,0],[11,0,0,56,7,0,7,0],[9,0,0,0,0,0,4,0]]")
s=s.replace("['Continu','Cadre','Losange','Rubans','Référence']","['Continu','Cadre','Losange','Rubans','Gouttes','Rotation','Trèfle','Ornements']").replace("['Tressage','Pétales','Nœuds','Rotation','Référence']", "['Tressage','Pétales','Nœuds','Rotation libre','Gouttes','Rotation','Trèfle','Ornements']")
s=s.replace("if(i===3&&values[4]===4)","if(i===3&&values[4]>=4)")
s=s.replace("function sync(){inputs.forEach", "function sync(){inputs.forEach")
s=s.replace("input.value=values[i];out.textContent", "input.value=values[i];input.disabled=values[4]===6&&[0,1,2,3,6].includes(i);out.textContent")
s=s.replace("stats.textContent=p.cols+' × '+p.rows+' · '+p.dots.length+'/'+p.total+' points · '+p.loops+' boucles · '+p.crossings+' croisements · '+p.avoided+'/'+p.opportunities+' évitements';", "stats.textContent=p.study?'Trèfle · étude modulaire · '+p.dots.length+' points · Tension et Variation':p.cols+' × '+p.rows+' · '+p.dots.length+' points · '+p.loops+' boucles · '+p.crossings+' croisements · '+p.avoided+'/'+p.opportunities+' évitements';")
p.write_text(s)
p=Path('tools/template.html');s=p.read_text().replace('kolam-workshop-v10','kolam-workshop-v11');a=s.index('<div class="presets"');b=s.index('<div class="controls">',a);s=s[:a]+'''<div class="presets" aria-label="Références et compositions"><button type="button" data-preset="0">Gouttes · référence validée</button><button type="button" data-preset="1">Rotation · réf. 1</button><button type="button" data-preset="2">Trèfle · étude réf. 2</button><button type="button" data-preset="3">Ornements · réf. 3</button><button type="button" data-preset="4">Tout croisé</button></div>
'''+s[b:];p.write_text(s)
