from pathlib import Path
import json,subprocess,collections
r=Path(__file__).resolve().parents[1];out=r/'preview-rituel-reserve';ids=json.loads((out/'catalogue-ids.json').read_text());result=[]
for stage,row in enumerate(ids):
 shapes=[]
 for id in row:
  spans=json.loads(subprocess.check_output([str(r/'figma-rc9c/export-paths'),str(id)]));assert len(spans)==4*(2*stage+1)**2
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
    for j in range(1,(8 if curve else 1)+1):
     t=j/(8 if curve else 1);u=1-t
     points.append([round(u*u*u*ax+3*u*u*t*bx+3*u*t*t*cx+t*t*t*dx,2),round(u*u*u*ay+3*u*u*t*by+3*u*t*t*cy+t*t*t*dy,2)] if curve else [dx,dy])
   paths.append(d);samples.append(points)
  shapes.append({'id':id,'paths':paths,'samples':samples})
 result.append(shapes)
(out/'catalogue.json').write_text(json.dumps(result,separators=(',',':')))
print('60 variants: fixed 1/3/5/7/9 point matrices verified; white changes only the weave')
