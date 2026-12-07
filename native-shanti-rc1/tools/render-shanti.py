"""Render the actual native DSP, with a separate explicit host T2 per note.
No prototype formants, stereo room or master normalisation are added here.
"""
from pathlib import Path
import json,subprocess,hashlib
root=Path(__file__).resolve().parents[1]
studies=json.loads((root/'tests/shanti-studies.json').read_text())['studies']
build=root/'build'; out=build/'native-audio';out.mkdir(parents=True,exist_ok=True)
exe=build/'shanti-audio'
subprocess.run(['clang','-O2','-I'+str(root/'tests/include'),str(root/'tests/shanti_audio.c'),'-lm','-o',str(exe)],check=True)
envelopes=[(.009,4),(.45,7),(.22,7),(.85,7),(1.1,7),(1.2,7),(.55,7.5),(.65,8)]
report=[]
for index,s in enumerate(studies):
    p=[max(0,min(32767,round((x+100)*32767/200))) for x in s['knobs']]
    attack,release=envelopes[index]
    cfg=out/(s['slug']+'.txt');wav=out/(s['slug']+'.wav')
    text=' '.join(map(str,[*p,s['seconds'],attack,release,len(s['notes'])]))+'\n'
    for i,n in enumerate(s['notes']):text+=' '.join(map(str,[n['midi'],n['on'],n['off'],.85-.05*i]))+'\n'
    cfg.write_text(text)
    r=subprocess.run([str(exe),'--render',str(cfg),str(wav)],check=True,capture_output=True,text=True)
    print(r.stdout,end='')
    report.append(dict(name=s['name'],file=str(wav.relative_to(root)),knobs=p,seconds=s['seconds'],attack=attack,release=release,sha256=hashlib.sha256(wav.read_bytes()).hexdigest(),metrics=r.stdout.strip(),note='Actual native DSP, explicit host T2, mono dry; full-red articulation follows native control mapping.'))
for name,white in [('a',0),('au',16384),('mm',32767)]:
    cfg=out/('phoneme-'+name+'.txt');wav=out/('phoneme-'+name+'.wav')
    cfg.write_text(f'20000 20000 {white} 16384 12 .2 2 1\n48 .1 9 .85\n')
    r=subprocess.run([str(exe),'--render',str(cfg),str(wav)],check=True,capture_output=True,text=True)
    print(r.stdout,end='')
for midi in [111,114,120,127]:
    cfg=out/f'guard-{midi}.txt';wav=out/f'guard-{midi}.wav'
    cfg.write_text(f'32767 32767 0 32767 4 .03 1 1\n{midi} .05 2.5 .85\n')
    r=subprocess.run([str(exe),'--render',str(cfg),str(wav)],check=True,capture_output=True,text=True)
    print(r.stdout,end='')
(build/'native-audio.json').write_text(json.dumps({'nativeDSP':True,'hardwarePlayback':False,'sourceSHA256':hashlib.sha256((root/'tanpura/tanpura.c').read_bytes()).hexdigest(),'studies':report},indent=2)+'\n')
