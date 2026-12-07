from pathlib import Path
p=Path('tools/kolam-worker.js');s=p.read_text().replace('crossControl,removal','avoidControl,removal').replace('internal.length*crossControl/100','internal.length*(1-avoidControl/100)')
s=s.replace(' const points=total-removed,internal=', ''' if(composition===4){
  // Photograph: rows 1,5,5,7,5,5,1 on a 7×7 lattice (29 dots).
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=Math.round(i*6/(cols-1)),y=Math.round(j*6/(rows-1));
   const on=(y===0||y===6)?x===3:y===3?true:x>=1&&x<=5;g.cells[j*cols+i]=on?1:0;
  }
  removed=total-g.cells.reduce((a,b)=>a+b,0);
 }
 const points=total-removed,internal=''')
s=s.replace("const symmetry=arrangement===3?'rot4':'d4'", "const symmetry=arrangement===4?'axes':arrangement===3?'rot4':'d4'")
s=s.replace("const passageOrbits=orbits(g,symmetry)","const passageOrbits=patternOrbits(g,symmetry)")
s=s.replace(' const ranked=passageOrbits.filter(orb=>!orb.some(([k])=>rimGate(...coordinate(k)))).map(orb=>{', ''' const refGates=new Map();
 if(cols===7&&rows===7){
  for(const y of [5,9])for(const x of [4,6,8,10])refGates.set(idx(g,x,y),V);
  for(const y of [6,8])for(const x of [3,7,11])refGates.set(idx(g,x,y),H);
 }
 const ranked=passageOrbits.filter(orb=>arrangement===4||!orb.some(([k])=>rimGate(...coordinate(k)))).map(orb=>{''')
s=s.replace('const score=arrangement===0?', 'const score=arrangement===4?(refGates.has(orb[0][0])?-10:10):arrangement===0?')
s=s.replace('  if(arrangement===0)preferred=', '  if(arrangement===4)preferred=refGates.get(orb[0][0])??(joinState(x)===H?V:H);\n  else if(arrangement===0)preferred=')
s=s.replace('symmetries(g,symmetry)', 'patternSymmetries(g,symmetry)')
s=s.replace('crossings:cross,waveRuns','avoided:internal.length-cross,opportunities:internal.length,crossings:cross,waveRuns')
s=s.replace("['Continu','Cadre','Losange','Rubans'][composition]","['Continu','Cadre','Losange','Rubans','Référence'][composition]")
pos=s.index('function makePattern(v)')
s=s[:pos]+'''function patternSymmetries(g,sym){return sym==='axes'?[(x,y)=>[x,y,false],(x,y)=>[g.W-x,y,false],(x,y)=>[x,g.H-y,false],(x,y)=>[g.W-x,g.H-y,false]]:symmetries(g,sym);}
function patternOrbits(g,sym){
 if(sym!=='axes')return orbits(g,sym);
 const seen=new Set(),out=[];
 for(const [x,y] of innerCrossings(g)){const k=idx(g,x,y);if(seen.has(k))continue;const group=new Map();for(const t of patternSymmetries(g,sym)){const [xx,yy,sw]=t(x,y);const kk=idx(g,xx,yy);group.set(kk,sw);seen.add(kk);}out.push([...group]);}return out;
}
''' +s[pos:]
p.write_text(s)
p=Path('tools/inline.js');s=p.read_text().replace('kolam-workshop-v9','kolam-workshop-v10').replace('kolam-v9-','kolam-v10-').replace('version===9','version===10').replace('version:9','version:10')
s=s.replace("['Croisements',0,100,1,'Cible · bordures préservées']","['Évitements',0,100,1,'0 = tout croisé · cible en %']").replace("['Composition',0,3,1","['Composition',0,4,1").replace("['Agencement',0,3,1","['Agencement',0,4,1")
s=s.replace("[[9,0,45,0,0,35,1,0],[9,0,38,0,0,35,3,0],[9,0,60,40,1,25,2,0],[9,0,100,0,0,0,0,0]]","[[7,0,32,41,4,0,4,0],[9,0,55,0,0,35,1,0],[9,0,62,0,0,35,3,0],[9,0,40,40,1,25,2,0],[9,0,0,0,0,0,0,0]]")
s=s.replace("['Continu','Cadre','Losange','Rubans']","['Continu','Cadre','Losange','Rubans','Référence']").replace("['Tressage','Pétales','Nœuds','Rotation']","['Tressage','Pétales','Nœuds','Rotation','Référence']")
s=s.replace("values[i]=+input.value;sync();", "values[i]=+input.value;if(i===3&&values[4]===4)values[4]=2;sync();")
s=s.replace("' croisements'","' croisements · '+p.avoided+'/'+p.opportunities+' évitements'")
s=s.replace("waveRuns:p.waveRuns,symmetry", "avoided:p.avoided,opportunities:p.opportunities,waveRuns:p.waveRuns,symmetry")
p.write_text(s)
p=Path('tools/template.html');s=p.read_text().replace('kolam-workshop-v9','kolam-workshop-v10');s=s.replace('<button type="button" data-preset="0">Pétales</button>', '<button type="button" data-preset="0">Référence · 29 points</button><button type="button" data-preset="1">Pétales</button>').replace('data-preset="1">Rotation','data-preset="2">Rotation').replace('data-preset="2">Ornements','data-preset="3">Ornements').replace('data-preset="3">Tressage','data-preset="4">Tressage');p.write_text(s)
