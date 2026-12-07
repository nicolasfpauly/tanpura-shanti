"""Package reviewed RC8 sources and evidence; no firmware or preset changes."""
from pathlib import Path
import json,hashlib,shutil,zipfile
r=Path(__file__).resolve().parents[1]
version='0.4.0-rc8';stage=r/('dist/Tanpura-Remanence-'+version);stage.mkdir(parents=True,exist_ok=True)
for n in ['README.md','VALIDATION.md','LICENSE','LICENSE-KOLAM-MAKER','NOTICE']:shutil.copyfile(r/n,stage/n)
shutil.copyfile(r/'build/tanpura.knl',stage/'tanpura.knl')
for n in ['tanpura','visual_sources/raster-reference','tests/include']:
 shutil.copytree(r/n,stage/'source'/n,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
for n in ['tools/build.py','tools/check-loader.py','tools/generate-raster-bank.py','tools/package.py','tools/check.py','tools/check-blue-course.py','tools/check-powder-cost.py','tests/fluid.c','tests/host.c','tests/loader.c']:
 dest=stage/'source'/n;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r/n,dest)
v=stage/'validation';v.mkdir(exist_ok=True)
for n in ['fluid-validation.txt','build-validation.txt','loader-validation.txt','loader-report.json','raster-bank.json','fluid-red-0.png','fluid-red-1.png','fluid-red-2.png','smoke-3s.png','smoke-8s.png','smoke-changed.png','blue-course-validation.txt','powder-cost-validation.json','audio-source-validation.json','sysex-transfer.json']:
 if (r/'build'/n).is_file():shutil.copyfile(r/'build'/n,v/n)
sha=hashlib.sha256((stage/'tanpura.knl').read_bytes()).hexdigest()
(stage/'SHA256SUMS.txt').write_text(sha+'  tanpura.knl\n')
archive=r/('dist/Tanpura-Remanence-'+version+'-Hundekraft-3.3.2.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(stage.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(stage))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert len([n for n in z.namelist() if n.endswith('.knl')])==1
 assert not any(n.endswith(('.bin','.op1','.db','.sqlite','.aif')) for n in z.namelist())
report={'version':version,'knl':str(stage/'tanpura.knl'),'bytes':(stage/'tanpura.knl').stat().st_size,'sha256':sha,'archive':str(archive),'zipVerified':True,'presets':'preserved on device','sourceIncluded':True}
(r/'build/release.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
