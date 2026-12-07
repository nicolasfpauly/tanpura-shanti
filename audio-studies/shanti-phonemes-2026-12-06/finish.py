"""Consistent listening loudness and shareable MP3s; preserves float originals."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, re, subprocess

ROOT=Path(__file__).resolve().parent
OUT=ROOT/'output'
studies=json.loads((ROOT/'studies.json').read_text())['studies']

def call(args):
    result=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-y',*map(str,args)],capture_output=True,text=True)
    if result.returncode: raise RuntimeError(result.stderr[-4000:])
    return result.stderr

def finish(s):
    stem=s['slug']; raw=OUT/(stem+'.raw.wav'); wav=OUT/(stem+'.wav'); mp3=OUT/(stem+'.mp3')
    pre='highpass=f=28,lowpass=f=9500'
    log=call(['-i',raw,'-af',pre+',loudnorm=I=-18:TP=-1.5:LRA=14:print_format=json','-f','null','-'])
    measure=json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}',log,re.S)[-1])
    filt=(pre+',loudnorm=I=-18:TP=-1.5:LRA=14:'
        f'measured_I={measure["input_i"]}:measured_TP={measure["input_tp"]}:'
        f'measured_LRA={measure["input_lra"]}:measured_thresh={measure["input_thresh"]}:'
        f'offset={measure["target_offset"]}:linear=true:print_format=json')
    log=call(['-i',raw,'-af',filt,'-ar','44100','-ac','2','-c:a','pcm_s16le','-af',filt+',aresample=dither_method=triangular',wav])
    report=json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}',log,re.S)[-1])
    call(['-i',wav,'-c:a','libmp3lame','-b:a','192k','-metadata','title='+s['name'],'-metadata','artist=Tanpura / Shanti — maquette de synthese',mp3])
    return {'slug':stem,'input':measure,'output':report,'wav_bytes':wav.stat().st_size,'mp3_bytes':mp3.stat().st_size}

with ThreadPoolExecutor(max_workers=3) as pool:
    reports=list(pool.map(finish,studies))
(ROOT/'loudness.json').write_text(json.dumps(reports,indent=2)+'\n')
for r in reports: print(r['slug'],r['output']['output_i'],'LUFS',r['output']['output_tp'],'dBTP')
