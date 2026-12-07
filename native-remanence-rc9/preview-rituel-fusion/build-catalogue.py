from pathlib import Path
import json,subprocess,collections,hashlib
r=Path(__file__).resolve().parents[1];out=r/'preview-rituel-fusion';rows=json.loads((out/'catalogue-specs.json').read_text());unique={};result=[]
for stage,row in enumerate(rows):
 indices=[]
 for spec in row:
  id=spec['id'];indices.append(id)
  if str(id) in unique:continue
  spans=json.loads(subprocess.check_output([str(r/'figma-rc9c/export-paths'),str(id)]));assert len(spans)==4*len(spec['points'])
  groups=collections.defaultdict(list)
  for s in spans:groups[s[9]].append(s)
  paths=[];samples=[]
  for group in groups.values():
   d='';points=[]
   for i,(ax,ay,bx,by,cx,cy,dx,dy,curve,p) in enumerate(group):
    ax,ay,bx,by,cx,cy,dx,dy=[v/256 for v in [ax,ay,bx,by,cx,cy,dx,dy]]
    f=lambda v:('%0.2f'%v).rstrip('0').rstrip('.')
    if i==0:d='M'+f(ax)+' '+f(ay);points.append([round(ax,2),round(ay,2)])
    d+=('C'+','.join(map(f,[bx,by,cx,cy,dx,dy])) if curve else 'L'+f(dx)+' '+f(dy))
    for j in range(1,(5 if curve else 1)+1):
     t=j/(5 if curve else 1);u=1-t
     points.append([round(u*u*u*ax+3*u*u*t*bx+3*u*t*t*cx+t*t*t*dx,1),round(u*u*u*ay+3*u*u*t*by+3*u*t*t*cy+t*t*t*dy,1)] if curve else [dx,dy])
   paths.append(d);samples.append(points)
  unique[str(id)]={'paths':paths,'samples':samples,'points':spec['points']}
 result.append(indices)
 # Every active point stays on the fixed odd-size lattice, even with voids.
 size=2*stage+1;valid={(160+(x-stage)*16,80+(y-stage)*16) for y in range(size) for x in range(size)}
 assert all(tuple(p) in valid for spec in row for p in spec['points'])
(out/'catalogue.json').write_text(json.dumps({'lookup':result,'shapes':unique},separators=(',',':')))
report={'variantsPerMatrix':24,'unique9x9':len(set(result[4])),'active9x9':[len(s['points']) for s in rows[4]],'fixedLattice':True,'uniqueShapes':len(unique),'bytes':(out/'catalogue.json').stat().st_size}
(out/'catalogue-validation.json').write_text(json.dumps(report,indent=2));print(report)
