"""Compare the actual native generator to the approved JS, including ornaments.
Spans may appear in a different path order, but must have the same geometry.
"""
from pathlib import Path
import subprocess,json,hashlib
r=Path(__file__).resolve().parents[1]
subprocess.run(['clang','-O1','-g','-fsanitize=address,undefined','-fno-sanitize-recover=all',str(r/'tests/geometry.c'),'-o',str(r/'build/geometry-check')],check=True)
cases=json.loads((r/'build/geometry-reference.json').read_text())
p=subprocess.run([str(r/'build/geometry-check')],input=''.join(f"{c['blue']} {c['green']} {c['white']}\n" for c in cases),text=True,capture_output=True,check=True)
actual=[json.loads(x) for x in p.stdout.splitlines()];assert len(actual)==len(cases)
worst=0;fail=[]
for i,(a,c) in enumerate(zip(actual,cases)):
 try:
  assert (a['family'],a['phase'])==(c['family'],c['phase']),'recipe'
  assert sorted(a['points'])==sorted(c['points']),'point mask'
  assert a['paths']==c['pathCount'],f"path count {a['paths']} != {c['pathCount']}"
  assert len(a['spans'])==len(c['spans']),f"span count {len(a['spans'])} != {len(c['spans'])}"
  pool={}
  for s in a['spans']:pool.setdefault(tuple(s[:2]),[]).append(s)
  for s in c['spans']:
   start=tuple(round(v*256) for v in s['a']);candidates=pool.get(start,[])
   if not candidates:
    candidates=[v for k,vals in pool.items() if max(abs(k[j]-start[j]) for j in (0,1))<8 for v in vals]
   assert candidates,f'no start {start}'
   expected=[v*256 for k in ['a','b','c','d'] for v in s[k]]
   dist=lambda v:max(abs(v[j]-expected[j]) for j in range(8) if s['curve'] or j in (0,1,6,7))
   candidate=min(candidates,key=dist);err=dist(candidate)/256
   assert candidate[8]==int(s['curve']),'curve type'
   assert err<.065,f'control point error {err:.4f}'
   worst=max(worst,err);pool[tuple(candidate[:2])].remove(candidate)
 except AssertionError as e:fail.append(dict(case=i,blue=c['blue'],green=c['green'],white=c['white'],family=c['family'],reason=str(e)))
report=dict(cases=len(cases),failures=fail,maxControlPointErrorPx=worst,sanitizers='ASan + UBSan',sourceSHA256=hashlib.sha256((r/'tanpura/geometry.h').read_bytes()).hexdigest())
(r/'build/geometry-validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({**report,'failures':fail[:20]},indent=2));assert not fail,f'{len(fail)} mismatches'
