"""Package the native RC and its corresponding source, excluding SDK/private fixtures."""
from pathlib import Path
import json,hashlib,shutil,zipfile
r=Path(__file__).resolve().parents[1]
stage=r/'dist/Tanpura-Nuage-0.2.0-rc2';stage.mkdir(parents=True,exist_ok=True)
for n in ['README.md','VALIDATION.md','LICENSE','LICENSE-KOLAM-MAKER','NOTICE']:shutil.copyfile(r/n,stage/n)
shutil.copyfile(r/'build/tanpura.knl',stage/'tanpura.knl')
for n in ['tanpura','tools','tests','visual_sources']:shutil.copytree(r/n,stage/'source'/n,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc','midi'))
for n in ['README.md','VALIDATION.md','LICENSE','LICENSE-KOLAM-MAKER','NOTICE']:shutil.copyfile(r/n,stage/'source'/n)
shutil.copytree(r/'presets',stage/'presets',dirs_exist_ok=True)
v=stage/'validation';v.mkdir(exist_ok=True)
for n in ['host-validation.txt','loader-validation.txt','loader-report.json','atlas-report.json','atlas-validation.txt','native-build.txt','svg-validation.txt','presets-validation.json','emulator-status.txt','performance.json','benchmark-rc1.txt','benchmark-rc2.txt','benchmark-sanitized.txt']:
 shutil.copyfile(r/'build'/n,v/n)
for n in ['kolam-0.ppm','kolam-1.ppm','kolam-2.ppm','kolam-3.ppm','trail.ppm']:
 shutil.copyfile(r/'build'/n,v/n)
sha=hashlib.sha256((stage/'tanpura.knl').read_bytes()).hexdigest()
(stage/'SHA256SUMS.txt').write_text(sha+'  tanpura.knl\n')
archive=r/'dist/Tanpura-Nuage-0.2.0-rc2-Hundekraft-3.3.2.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(stage.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(stage))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert len([n for n in z.namelist() if n.endswith('.knl')])==1
 assert len([n for n in z.namelist() if n.endswith('.aif')])==3
 assert not any(n.endswith(('.bin','.op1','.db','.sqlite')) for n in z.namelist())
report={'knl':str(stage/'tanpura.knl'),'bytes':(stage/'tanpura.knl').stat().st_size,'sha256':sha,'archive':str(archive),'zipVerified':True,'presets':3,'sourceIncluded':True}
(r/'build/release.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
