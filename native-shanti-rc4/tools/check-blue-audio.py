#!/usr/bin/env python3
"""Compare actual native DSP before/after, without FX or per-clip normalisation.

The host supplies individual T2 envelopes; these are not OP-1 recordings.
"""
from pathlib import Path
import hashlib, json, math, subprocess, wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'build/blue-audio'
OUT.mkdir(parents=True, exist_ok=True)

def run(args):
    return subprocess.run([str(a) for a in args], check=True, capture_output=True, text=True).stdout

def read(path):
    with wave.open(str(path), 'rb') as source:
        return np.frombuffer(source.readframes(source.getnframes()), dtype='<i2').copy()

def write(path, samples):
    with wave.open(str(path), 'wb') as dest:
        dest.setnchannels(1); dest.setsampwidth(2); dest.setframerate(44100)
        dest.writeframes(np.asarray(samples, dtype='<i2').tobytes())

def spectrum(samples, start, end, midi=48):
    x = samples[round(start*44100):round(end*44100)].astype(float) / 32768
    size = 1 << (len(x)*4-1).bit_length()
    power = np.abs(np.fft.rfft(x*np.hanning(len(x)), size))**2
    hz = np.fft.rfftfreq(size, 1/44100)
    fundamental = 440*2**((midi-69)/12)
    low = power[(hz>fundamental*.90)&(hz<fundamental*1.10)].sum()
    upper = power[(hz>fundamental*2.8)&(hz<5000)].sum()
    region = np.flatnonzero((hz>fundamental*.94)&(hz<fundamental*1.06))
    peak_index = int(region[np.argmax(power[region])])
    p = np.log(np.maximum(power[peak_index-1:peak_index+2], 1e-30))
    offset = .5*(p[0]-p[2])/(p[0]-2*p[1]+p[2])
    measured = (peak_index+offset)*44100/size
    return dict(upperToFundamentalDB=round(10*math.log10(max(upper,1e-30)/max(low,1e-30)), 3),
                rmsDBFS=round(20*math.log10(max(float(np.sqrt(np.mean(x*x))),1e-15)), 3),
                pitchCents=round(1200*math.log2(measured/fundamental), 3))

executables = {}
for label in ('before', 'after'):
    exe = ROOT/'build'/('audio-'+label)
    command = ['clang','-O2','-I'+str(ROOT/'tests/include'),'-I'+str(ROOT/'shanti')]
    if label == 'before':
        command += ['-DSHANTI_COMPARE_BASELINE','-DSHANTI_DSP="../reference/tanpura-0.7.1.c"']
    run(command+[ROOT/'tests/shanti_audio.c','-lm','-o',exe])
    executables[label] = exe

rows, captures = [], {}
for label, exe in executables.items():
    for mode, white, red in [('pluck',0,0),('A',0,32767),('AU',16384,32767),('MM',32767,32767)]:
        for blue in (0,8192,16384,24576,32767):
            slug = f'{label}-{mode}-{blue}'
            cfg, wav = OUT/(slug+'.txt'), OUT/(slug+'.wav')
            cfg.write_text(f'{blue} 16384 {white} {red} 4 .012 .6 1\n48 0 3.1 .85\n')
            stats = run([exe,'--render',cfg,wav]).strip()
            samples = read(wav); captures[label,mode,blue] = samples
            row = dict(version=label,mode=mode,blue=blue,
                       metrics=spectrum(samples,.18,.65) if mode=='pluck' else spectrum(samples,1.5,2.9),
                       peak=int(np.max(np.abs(samples.astype(int)))),rendererStats=stats)
            rows.append(row)

comparisons=[]
for mode in ('pluck','A','AU','MM'):
    middle_equal = np.array_equal(captures['before',mode,16384], captures['after',mode,16384])
    assert middle_equal, mode+' midpoint changed'
    r = {(row['version'],row['blue']):row['metrics'] for row in rows if row['mode']==mode}
    span = {label:round(r[label,32767]['upperToFundamentalDB']-r[label,0]['upperToFundamentalDB'],3) for label in executables}
    print(mode, 'spectral span dB:',span,'midpoint PCM identical:',middle_equal,flush=True)
    comparisons.append(dict(mode=mode,midpointPCMIdentical=middle_equal,spectralSpanDB=span,
                            newEndpointRMSDifferenceDB=round(r['after',32767]['rmsDBFS']-r['after',0]['rmsDBFS'],3)))
    assert span['after']>span['before']+3, mode+' colour span not sufficiently wider'

# Guard the half-rate formants/hum against introducing folded high notes.
alias_checks=[]
for midi in (111,114,120,127):
    cfg,wav=OUT/f'guard-{midi}.txt',OUT/f'guard-{midi}.wav'
    cfg.write_text(f'32767 32767 0 32767 3 .03 .4 1\n{midi} 0 2.5 .85\n')
    run([executables['after'],'--render',cfg,wav])
    x=read(wav)[66150:103635].astype(float)/32768
    requested=440*2**((midi-69)/12)
    pitch=round(requested*4294967296/88200)
    inc=779132389*2 if pitch>389566194 else 2337397*2 if pitch<1168698 else pitch*4
    actual=inc*22050/4294967296;alias=11025-actual
    t=np.arange(len(x))/44100
    amplitude=lambda f:abs(np.sum(x*np.exp(-2j*np.pi*f*t)))
    separation=20*math.log10(max(amplitude(actual),1e-12)/max(amplitude(alias),1e-12))
    assert separation>12,(midi,separation)
    alias_checks.append(dict(midi=midi,fundamentalOverHalfRateAliasDB=round(separation,3)))

# A held six-note chord, sweeping blue left -> right -> left, all other knobs fixed.
cfg,wav=OUT/'chord-sweep.txt',ROOT/'audio/03-accord-bleu-aller-retour.wav'
cfg.write_text('0 16384 8192 27000 12 .35 1.8 6\n'+''.join(f'{m} {i*.15} 10 .8\n' for i,m in enumerate((48,52,55,59,62,67))))
sweep_stats=run([executables['after'],'--sweep',cfg,wav]).strip()

# Short listening strips: 0, 50, 99, at one common gain, no EQ/reverb.
silence=np.zeros(round(.35*44100),dtype=np.int16)
for mode,name in [('pluck','01-cordes-bleu-0-50-99'),('MM','02-mm-bleu-0-50-99')]:
    pieces=[]
    for blue in (0,16384,32767):
        pieces += [captures['after',mode,blue],silence]
    write(ROOT/'audio'/(name+'.wav'),np.concatenate(pieces))

for wav in (ROOT/'audio').glob('*.wav'):
    run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',wav,'-codec:a','libmp3lame','-b:a','192k',wav.with_suffix('.mp3')])
report=dict(nativeDSP=True,hardwarePlayback=False,effects='none; explicit independent host T2 envelopes',
            sourceSHA256=hashlib.sha256((ROOT/'shanti/tanpura.c').read_bytes()).hexdigest(),
            comparisons=comparisons,highPitchAliasGuards=alias_checks,sixVoiceSweep=sweep_stats,results=rows)
(ROOT/'build/blue-audio-validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(sweep_stats)
print('Native blue comparison and audio examples passed.')
