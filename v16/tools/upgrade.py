from pathlib import Path
p=Path('tools/kolam-worker.js');s=p.read_text().replace('composition,tensionControl]=v','composition,tensionControl,arrangement=1,variation=0]=v')
a=s.index(" const passageOrbits=orbits(g,'d4')");b=s.index(' const loops=trace(g,s)',a)
s=s[:a]+''' // Rotation preserves quarter turns on square grids, half turns on rectangles.
 const symmetry=arrangement===3?'rot4':'d4',coordinate=k=>[k%(g.W+1),Math.floor(k/(g.W+1))];
 const passageOrbits=orbits(g,symmetry),target=Math.round(internal.length*crossControl/100);
 const phase=variation%4,scale=2+Math.floor(variation/4)%3;
 const ranked=passageOrbits.map(orb=>{
  const [x,y]=coordinate(orb[0][0]),dx=Math.abs(x-g.cw),dy=Math.abs(y-g.ch);
  // Deterministic lattice priorities: no random independent gate decisions.
  const score=arrangement===0?(dx+dy)%4:arrangement===1?(Math.floor(dx/scale)+Math.floor(dy/scale)+phase)%3:arrangement===2?Math.abs(dx-dy)%6:(Math.floor(dx/2)+Math.floor(dy/2)+phase)%4;
  return {orb,score,key:Math.min(...orb.map(q=>q[0]))};
 }).sort((a,b)=>a.score-b.score||a.key-b.key);
 const joinState=x=>x%2===0?H:V;
 // A run of joining mirrors along a row/column produces the unwanted waves.
 function wavePenalty(state){let n=0;for(const [x,y] of internal){if(state[idx(g,x,y)]!==joinState(x))continue;const nx=x+(x%2?2:0),ny=y+(x%2?0:2);if(nx<=g.W&&ny<=g.H&&state[idx(g,nx,ny)]===joinState(nx))n++;}return n;}
 let cross=internal.length;
 for(const {orb} of ranked){
  if(cross<=target)break;if(Math.abs(cross-orb.length-target)>Math.abs(cross-target))continue;
  const [x,y]=coordinate(orb[0][0]),dx=x-g.cw,dy=y-g.ch;
  let preferred;
  if(arrangement===0)preferred=joinState(x)===H?V:H;
  else if(arrangement===1)preferred=((Math.floor(Math.abs(dx)/scale)+Math.floor(Math.abs(dy)/scale)+phase)%2)?H:V;
  else if(arrangement===2)preferred=((Math.floor(Math.max(Math.abs(dx),Math.abs(dy))/scale)+phase)%2)?H:V;
  else preferred=(dx*dy>=0)!==Boolean(phase%2)?H:V;
  const before=wavePenalty(s);setOrbit(s,orb,preferred);
  if(wavePenalty(s)>before){setOrbit(s,orb,flipHV(preferred));if(wavePenalty(s)>before){setOrbit(s,orb,CROSS);continue;}}
  cross-=orb.length;
 }
 for(const [x,y] of internal)for(const tr of symmetries(g,symmetry)){const [xx,yy,swap]=tr(x,y),a=s[idx(g,x,y)],b=s[idx(g,xx,yy)];if(b!==(swap?flipHV(a):a))throw Error('asymmetric pairing');}
 if(wavePenalty(s)!==0)throw Error('consecutive joining mirrors');
''' +s[b:]
s=s.replace('crossings:cross,segments','crossings:cross,waveRuns:wavePenalty(s),symmetry,segments');p.write_text(s)
p=Path('tools/inline.js');s=p.read_text().replace('kolam-workshop-v8','kolam-workshop-v9').replace('kolam-v8-','kolam-v9-').replace('version===8','version===9').replace('version:8','version:9').replace('length===6','length===8')
s=s.replace("['Tension',-100,100,1,'Angles droits → courbes']","['Tension',-100,100,1,'Angles droits → courbes'],['Agencement',0,3,1,'Organisation des virages'],['Variation',0,15,1,'Décalage du même agencement']")
s=s.replace("[[9,0,68,40,1,25],[11,0,55,52,1,40],[9,0,65,45,3,25],[7,0,80,0,0,0]]","[[9,0,45,0,0,35,1,0],[9,0,38,0,0,35,3,0],[9,0,60,40,1,25,2,0],[9,0,100,0,0,0,0,0]]")
s=s.replace("i===4?names[values[i]]:i===0?values[i]", "i===4?names[values[i]]:i===6?['Tressage','Pétales','Nœuds','Rotation'][values[i]]:(i===0||i===7)?values[i]")
s=s.replace("i===4?names[values[i]]:values[i]","i===4?names[values[i]]:i===6?['Tressage','Pétales','Nœuds','Rotation'][values[i]]:values[i]")
s=s.replace("islands:p.islands,patternKey:p.key","islands:p.islands,waveRuns:p.waveRuns,symmetry:p.symmetry,patternKey:p.key")
p.write_text(s)
p=Path('tools/template.html');s=p.read_text().replace('kolam-workshop-v8','kolam-workshop-v9').replace('repeat(3,minmax(0,1fr))','repeat(4,minmax(0,1fr))');s=s.replace('>Cadre</button>','>Pétales</button>').replace('>Ornements</button>','>Rotation</button>').replace('>Rubans</button>','>Ornements</button>').replace('>Plein</button>','>Tressage</button>');p.write_text(s)
