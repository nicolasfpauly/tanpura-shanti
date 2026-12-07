"""Eight original Shanti presets, native T2; no samples or firmware bundled."""
from pathlib import Path
import importlib.util,json,hashlib
r=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('writer',r/'tools/preset-writer.py')
w=importlib.util.module_from_spec(spec);spec.loader.exec_module(w)
# Short lowercase names, no numeric prefixes. Do not replace previous presets.
settings=[
 ('cordes',[0,-45,-100,-100],[64,16320,32767,6500],'Pincements indépendants, cordes claires.'),
 ('harmonium',[0,45,-65,-15],[1200,16320,32767,4300],'Corps tenu avec une légère ouverture vocale.'),
 ('velours',[60,65,-40,5],[700,16320,32767,4300],'Cordes et voix superposées, attaque douce.'),
 ('vowel a',[35,35,-100,40],[1800,16320,32767,4300],'Voyelle A tenue, bouche ouverte.'),
 ('vowel au',[45,65,0,40],[2100,16320,32767,4300],'Voyelle AU tenue, résonance ronde.'),
 ('vowel mm',[10,75,100,40],[2100,16320,32767,4300],'Bourdonnement nasal MM, bouche fermée.'),
 ('aum',[40,35,-100,100],[1200,16320,32767,3800],'Articulation cyclique lente, propre à chaque touche.'),
 ('shanti',[70,75,-100,100],[1500,16320,32767,3500],'Chœur de cordes, respirations polyphoniques lentes.'),
]
out=r/'presets/tanpura';out.mkdir(parents=True,exist_ok=True);rows=[]
for name,values,adsr,description in settings:
    knobs=[max(0,min(32767,round((v+100)*32767/200))) for v in values]
    m=w.metadata((name,knobs,0,adsr,0,description))
    m['knobs'][:4]=knobs
    m['knobs'][4]=0x5300
    data=w.aifc(m);assert w.parse(data)==m
    assert len(name)<=12 and not name[:1].isdigit()
    (out/(name+'.aif')).write_bytes(data)
    rows.append(dict(name=name,file='presets/tanpura/'+name+'.aif',controls=values,knobs=knobs,adsr=adsr,description=description,sha256=hashlib.sha256(data).hexdigest()))
report=dict(version='0.6.0-rc1',count=len(rows),roundTrip=True,engine='tanpura',T2=True,stockLFO=False,stockFX=False,hardwareImported=False,presets=rows)
(r/'build/presets-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False,indent=2))
