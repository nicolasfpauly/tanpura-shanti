"""Three original test patches for the harmonic-cloud native engine."""
from pathlib import Path
import importlib.util,json
r=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('writer',r/'tools/preset-writer.py')
w=importlib.util.module_from_spec(spec);spec.loader.exec_module(w)
settings=[('net',[0,0,0,0],[64,10000,24000,13000]),('tanpura',[16384,16384,16384,16384],[64,16320,32767,6000]),('nuage',[32767,19660,24575,26214],[3000,16320,32767,3200]),('psyche',[26541,18349,27688,30473],[3000,16320,32767,3200])]
out=r/'presets/tanpura';out.mkdir(parents=True,exist_ok=True)
for name,knobs,adsr in settings:
 m=w.metadata((name,knobs,0,adsr,0,''));m['knobs'][:4]=knobs
 data=w.aifc(m);assert w.parse(data)==m;(out/(name+'.aif')).write_bytes(data)
(r/'build').mkdir(exist_ok=True)
(r/'build/presets-validation.json').write_text(json.dumps({'count':4,'roundTrip':True,'engine':'tanpura','T2':True,'names':[s[0] for s in settings]},indent=2))
