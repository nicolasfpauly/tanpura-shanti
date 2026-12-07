#!/usr/bin/env python3
"""Package a tested release; do not include SDK/firmware/emulator fixtures."""
from pathlib import Path
import json,shutil,hashlib,zipfile,subprocess
r=Path(__file__).resolve().parents[1];meta=json.loads((r/'tanpura/plugin.json').read_text());version=meta['version'];dist=r/'dist';stage=dist/('Tanpura-M1-'+version);stage.mkdir(parents=True,exist_ok=True)
for name in ['README.md','VALIDATION.md','LICENSE','NOTICE','LICENSE-KOLAM-MAKER']:shutil.copyfile(r/name,stage/name)
shutil.copyfile(r/'build/tanpura.knl',stage/'tanpura.knl')
for name in ['tanpura','tests','tools','reference_audio','visual_sources']:shutil.copytree(r/name,stage/'source'/name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
for name in ['README.md','VALIDATION.md','LICENSE','NOTICE','LICENSE-KOLAM-MAKER']:shutil.copyfile(r/name,stage/'source'/name)
v=stage/'validation';v.mkdir(exist_ok=True)
for name in ['host-validation.txt','atlas-report.json','atlas-validation.txt','geometric-report.json','loader-report.json','loader-validation.txt','native-build.txt','audio-rc1-vs-rc3.json','visual-coverage.txt']:shutil.copyfile(r/'build'/name,v/name)
for name in ['kolam-0','kolam-1','kolam-2','kolam-vibration']:subprocess.run(['sips','-s','format','png',str(r/'build'/(name+'.ppm')),'--out',str(v/(name+'.png'))],stdout=subprocess.DEVNULL,check=True)
for name in ['natural.wav','dark.wav','extreme.wav']:shutil.copyfile(r/'build'/name,v/name)
for p in (r/'presets').glob('*'):
 if p.is_file():
  (stage/'presets/tanpura').mkdir(parents=True,exist_ok=True);shutil.copyfile(p,stage/'presets/tanpura'/p.name)
if (r/'build/kolam-rc3-animation.gif').exists():shutil.copyfile(r/'build/kolam-rc3-animation.gif',v/'kolam-rc3-animation.gif')
sha=hashlib.sha256((stage/'tanpura.knl').read_bytes()).hexdigest();(stage/'SHA256SUMS.txt').write_text(sha+'  tanpura.knl\n')
archive=dist/('Tanpura-M1-'+version+'-Hundekraft-3.3.2.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(stage.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(dist))
print(json.dumps({'knl':str(stage/'tanpura.knl'),'bytes':(stage/'tanpura.knl').stat().st_size,'sha256':sha,'archive':str(archive)},indent=2))
