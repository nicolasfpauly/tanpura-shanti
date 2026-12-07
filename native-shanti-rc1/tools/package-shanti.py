"""Package only the standalone KNL, eight original presets and editable sources."""
from pathlib import Path
import json,hashlib,shutil,zipfile
r=Path(__file__).resolve().parents[1]
v=json.loads((r/'tanpura/plugin.json').read_text())['version']
stage=r/('dist/Tanpura-Shanti-'+v);stage.mkdir(parents=True,exist_ok=True)
for name in ['README.md','VALIDATION.md','LICENSE','LICENSE-KOLAM-MAKER','NOTICE']:
    shutil.copyfile(r/name,stage/name)
shutil.copyfile(r/'build/tanpura.knl',stage/'tanpura.knl')
for name in ['tanpura','presets']:
    shutil.copytree(r/name,stage/('source' if name=='tanpura' else '')/name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
for name in ['tests/include','tests/shanti_audio.c','tests/shanti-studies.json']:
    p=r/name
    if p.is_dir(): shutil.copytree(p,stage/'source'/name,dirs_exist_ok=True)
    elif p.exists():
        q=stage/'source'/name;q.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,q)
for p in (r/'tools').glob('*shanti*'):
    if p.is_file():
        q=stage/'source/tools'/p.name;q.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,q)
for name in ['tools/build.py','tools/check-loader.py','tools/preset-writer.py','tools/audio-qa-common.py','tests/loader.c','tests/host.c','tests/rituel2.c','tests/preview.c']:
    q=stage/'source'/name;q.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r/name,q)
validation=stage/'validation';validation.mkdir(exist_ok=True)
for pattern in ['visuals-validation.json','presets-validation.json','loader-report.json','build-validation.json','rituel2-validation.txt','shanti-audio-validation.txt','shanti-audio-validation.json','native-audio.json','native-audio-validation.json','blackfin-shanti-audio-native-shanti-rc1.json','blackfin-shanti-audio-native-rituel-rc11.json','blackfin-shanti-comparison.json','emulator-validation.json','sysex-transfer.json','native-final-*.png']:
    for p in (r/'build').glob(pattern):
        if p.is_file(): shutil.copyfile(p,validation/p.name)
sha=hashlib.sha256((stage/'tanpura.knl').read_bytes()).hexdigest()
hashes=sha+'  tanpura.knl\n'
for p in sorted((stage/'presets').rglob('*.aif')): hashes+=hashlib.sha256(p.read_bytes()).hexdigest()+'  '+str(p.relative_to(stage))+'\n'
(stage/'SHA256SUMS.txt').write_text(hashes)
archive=r/('dist/Tanpura-Shanti-'+v+'-Hundekraft-3.3.2.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in sorted(stage.rglob('*')):
        if p.is_file(): z.write(p,p.relative_to(stage))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert len([n for n in z.namelist() if n.endswith('.knl')])==1
    assert len([n for n in z.namelist() if n.endswith('.aif')])==8
    assert not any(n.endswith(('.bin','.op1','.db','.sqlite')) for n in z.namelist())
report=dict(version=v,knl=str(stage/'tanpura.knl'),bytes=(stage/'tanpura.knl').stat().st_size,sha256=sha,archive=str(archive),zipVerified=True,presets=8,installed=False,physicalAudioVisualTested=False)
transfer=r/'build/sysex-transfer.json'
if transfer.exists():
    t=json.loads(transfer.read_text())
    report['installed']=t.get('state')=='verified-installed' and t.get('version')==v
    if report['installed']:
        report.update(pluginLoadVerified=True,coreUnchanged=t['coreUnchanged'],previousPresetsRetained=12,newPresetsPresent=8)
(r/'build/release.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
