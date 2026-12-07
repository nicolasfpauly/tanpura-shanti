from pathlib import Path
import json,hashlib,shutil,zipfile
r=Path(__file__).resolve().parents[1];v=json.loads((r/'tanpura/plugin.json').read_text())['version'];stage=r/('dist/Tanpura-Remanence-'+v);stage.mkdir(parents=True,exist_ok=True)
for name in ['README.md','VALIDATION.md','LICENSE','LICENSE-KOLAM-MAKER','NOTICE']:
 shutil.copyfile(r/name,stage/name)
shutil.copyfile(r/'build/tanpura.knl',stage/'tanpura.knl')
for name in ['tanpura','design']:
 target=stage/'source'/name
 if target.exists():shutil.rmtree(target)
 shutil.copytree(r/name,target,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
for name in ['tests/host.c','tests/rituel2.c','tests/loader.c','tests/preview.c','tools/build.py','tools/check-loader.py','tools/bench-rituel.py','tools/package-rituel.py']:
 target=stage/'source'/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r/name,target)
shutil.copytree(r/'tests/include',stage/'source/tests/include',dirs_exist_ok=True)
validate=stage/'validation';validate.mkdir(exist_ok=True)
for name in ['rituel2-validation.txt','layout-validation.json','loader-validation.txt','loader-report.json','build-validation.txt','graphics-validation.txt','blackfin-rituel-graphics.json','audio-source-validation.json','native-final-idle.png','native-final-chord.png','native-final-returned.png','emulator-validation.json','sysex-transfer.json']:
 if (r/'build'/name).exists():shutil.copyfile(r/'build'/name,validate/name)
sha=hashlib.sha256((stage/'tanpura.knl').read_bytes()).hexdigest();(stage/'SHA256SUMS.txt').write_text(sha+'  tanpura.knl\n')
archive=r/('dist/Tanpura-Rituel-'+v+'-Hundekraft-3.3.2.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(stage.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(stage))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None;assert len([n for n in z.namelist() if n.endswith('.knl')])==1;assert not any(n.endswith(('.bin','.op1','.db','.sqlite','.aif')) for n in z.namelist())
report={'version':v,'knl':str(stage/'tanpura.knl'),'bytes':(stage/'tanpura.knl').stat().st_size,'sha256':sha,'archive':str(archive),'zipVerified':True,'presets':'preserved; not sent','audioSourceUnchanged':True,'installed':False}
transfer=r/'build/sysex-transfer.json'
if transfer.exists():
 t=json.loads(transfer.read_text());report['installed']=t.get('state')=='verified-installed' and t.get('version')==v
(r/'build/release.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
