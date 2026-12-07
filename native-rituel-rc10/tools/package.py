"""Package reviewed RC9 sources and offline evidence; no private firmware files."""
from pathlib import Path
import json,hashlib,shutil,zipfile
r=Path(__file__).resolve().parents[1]
version='0.4.0-rc9c';stage=r/('dist/Tanpura-Remanence-'+version)
# This directory is generated exclusively by this packager.
if stage.exists():shutil.rmtree(stage)
stage.mkdir(parents=True)
for n in ['README.md','VALIDATION.md','LICENSE','LICENSE-KOLAM-MAKER','NOTICE']:shutil.copyfile(r/n,stage/n)
shutil.copyfile(r/'build/tanpura.knl',stage/'tanpura.knl')
for n in ['tanpura','visual_sources/raster-reference','tests/include']:
 shutil.copytree(r/n,stage/'source'/n,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
for n in ['tools/build.py','tools/check-loader.py','tools/generate-raster-bank.py','tools/package.py','tools/check.py','tools/bench-blackfin.py','tools/bench-graphics.py','tools/check-shedding.py','tools/build-preview.py','tools/generate-om.py','tests/fluid.c','tests/host.c','tests/loader.c','tests/overlap.c','tests/preview.c','tests/visual-film.c','tests/bfin-runner.c']:
 dest=stage/'source'/n;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r/n,dest)
p=stage/'preview';p.mkdir();shutil.copyfile(r/'preview-om/tanpura-om.html',p/'tanpura-om.html');shutil.copyfile(r/'preview-om/index.html',p/'index.html')
v=stage/'validation';v.mkdir()
for n in ['fluid-validation.txt','overlap-validation.txt','build-validation.txt','loader-validation.txt','loader-report.json','raster-bank.json','audio-layout-validation.json','audio-source-validation.json','blackfin-native-remanence-rc8.json','blackfin-native-remanence-rc9.json','blackfin-graphics-before.json','blackfin-graphics.json','shedding-validation.txt','preview-validation.json','visual-specification.json','contrast-validation.json','sysex-transfer.json','emulator-validation.json','native-stress.log','preview-desktop.png','rc9-idle.png','rc9-six-strings.png','rc9-returned.png','rc9-tail.png']:
 if (r/'build'/n).is_file():shutil.copyfile(r/'build'/n,v/n)
m=stage/'media';m.mkdir()
for n in ['om-winamp-final.webm','cordes-superposees.wav']:shutil.copyfile(r/'build'/n,m/n)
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
report={'version':version,'knl':str(stage/'tanpura.knl'),'bytes':(stage/'tanpura.knl').stat().st_size,'sha256':sha,'archive':str(archive),'zipVerified':True,'presets':'unchanged, not sent','installed':False,'hardwareVerified':False,'sourceIncluded':True}
transfer=r/'build/sysex-transfer.json'
if transfer.is_file():
 t=json.loads(transfer.read_text())
 if t.get('version')==version and t.get('state')=='verified-installed' and any(f.get('sha256')==sha for f in t.get('files',[])):
  report.update(installed=True,pluginLoadVerified=True,coreUnchanged=t.get('coreUnchanged'),presets='12 existing presets preserved; KNL only transferred',hardwareAudioVisualTested=False)
(r/'build/release.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
