"""Compile the frozen geometric reference offline, then deduplicate exact 8x8 tiles.
Only the AA coverage is quantised to 16 levels (maximum error 8/255).
No curves, square roots or gate tracing are needed on the OP-1 at runtime.
"""
from pathlib import Path
import subprocess,json
r=Path(__file__).resolve().parents[1];ref=r/'visual_sources/raster-reference'
subprocess.run(['clang','-std=c11','-O2','-I'+str(ref),str(ref/'export.c'),'-lm','-o',str(r/'build/export-raster')],check=True)
p=subprocess.run([str(r/'build/export-raster')],cwd=r,capture_output=True,text=True,check=True)
meta=[list(map(int,s.split())) for s in p.stdout.splitlines()];(r/'build/raster-parts.txt').write_text(p.stdout)
tiles=[bytes(32)];seen={tiles[0]:0};maps=[];offsets=[];bounds=[]
for i,dots,segments,loops in meta:
 d=(r/f'build/reference-{i}.raw').read_bytes();nz=[k for k,v in enumerate(d) if v];x0=min(k%320 for k in nz)//8;x1=max(k%320 for k in nz)//8;y0=min(k//320 for k in nz)//8;y1=max(k//320 for k in nz)//8
 offsets.append(len(maps));bounds.extend([x0,y0,x1-x0+1,y1-y0+1,dots,segments,loops])
 for by in range(y0,y1+1):
  for bx in range(x0,x1+1):
   a=[(d[(by*8+y)*320+bx*8+x]+8)//17 for y in range(8) for x in range(8)];key=bytes(a[j]*16+a[j+1] for j in range(0,64,2))
   if key not in seen:seen[key]=len(tiles);tiles.append(key)
   maps.append(seen[key])
assert len(tiles)<256
def arr(name,typ,a):return f'static const {typ} {name}[{len(a)}]={{\n'+','.join(('\n' if i%24==0 else '')+str(v) for i,v in enumerate(a))+'\n};\n'
(r/'tanpura/raster_atlas.h').write_text('/* Offline reference geometry. Kolam Maker MIT, O. Giulieri; NFP raster packing. */\n'+arr('raster_offsets','uint16_t',offsets)+arr('raster_meta','uint16_t',bounds)+arr('raster_maps','uint8_t',maps)+arr('raster_tiles','uint8_t',[v for t in tiles for v in t]))
report={'components':len(meta),'uniqueTiles':len(tiles),'tileSize':8,'coverageLevels':16,'maximumCoverageError':8,'mapBytes':len(maps),'dictionaryBytes':len(tiles)*32,'runtimeCurves':0}
(r/'build/raster-bank.json').write_text(json.dumps(report,indent=2));print(report)
