"""Integrity/pitch/vowel checks on dry PCM rendered by the native plugin.
Not an emulator/hardware performance result or a subjective listening test.
"""
from pathlib import Path
import array, hashlib, importlib.util, json, math, subprocess, sys, wave
root=Path(__file__).resolve().parents[1]
fixture=root/'tools/audio-qa-common.py'
spec=importlib.util.spec_from_file_location('offline_qa',fixture)
qa=importlib.util.module_from_spec(spec);spec.loader.exec_module(qa)
directory=root/'build/native-audio'
results=[]
for wav in sorted(directory.glob('*.wav')):
    r=qa.analyse(wav)
    # The native plugin has a mono voice bus. Stereo belongs to external FX.
    r['warnings']=[s for s in r['warnings'] if 'expected stereo' not in s]
    if wav.name.startswith(('phoneme-','guard-')):
        r['warnings']=[s for s in r['warnings'] if 'shorter than' not in s]
    results.append(r)
    print(('FAIL' if r['errors'] else 'PASS'),wav.name,r['peak_dbfs'],r['rms_dbfs_per_channel'])
shanti=next(r for r in results if r['file']=='shanti-polyphonique.wav')
poly=shanti['polyphony_spectral_probes']
poly_ok=all(s['pitch_energy_detected'] for voice in ('C3','G3') for s in poly[voice])
vowels={}
for name in ['a','au','mm']:
    wav=directory/('phoneme-'+name+'.wav');bands={}
    for low,high in [(100,400),(500,1500),(1600,4000)]:
        run=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-ss','2','-t','6','-i',str(wav),'-af',f'highpass=f={low},lowpass=f={high}','-f','f32le','-'],capture_output=True,check=True)
        samples=array.array('f');samples.frombytes(run.stdout)
        rms=math.sqrt(sum(x*x for x in samples)/len(samples))
        bands[f'{low}-{high}']=round(20*math.log10(max(rms,1e-12)),3)
    vowels[name]=bands
spectra_distinct=all(abs(vowels[a]['500-1500']-vowels[b]['500-1500'])+abs(vowels[a]['1600-4000']-vowels[b]['1600-4000'])>.5 for a,b in [('a','au'),('au','mm'),('a','mm')])
guards=[]
for midi in [111,114,120,127]:
    with wave.open(str(directory/f'guard-{midi}.wav'),'rb') as source:
        rate=source.getframerate();source.setpos(int(1.5*rate));samples=array.array('h');samples.frombytes(source.readframes(int(.85*rate)))
    mono=[s/32768 for s in samples]
    requested=440*2**((midi-69)/12)
    pitch=round(requested*4294967296/88200)
    inc=(779132389*2 if pitch>389566194 else 2337397*2 if pitch<1168698 else pitch*4)
    actual=inc*22050/4294967296
    alias=11025-actual
    fundamental=qa.goertzel_amplitude(mono,rate,actual)
    folded=qa.goertzel_amplitude(mono,rate,alias)
    separation=20*math.log10(max(fundamental,1e-12)/max(folded,1e-12))
    guards.append(dict(midi=midi,requestedHz=requested,nativeClampedHz=actual,halfRateAliasHz=alias,fundamentalOverHalfRateAliasDB=round(separation,3),passed=separation>12))
guard_ok=all(g['passed'] for g in guards)
all_ok=not any(r['errors'] for r in results) and poly_ok and spectra_distinct and guard_ok
report=dict(nativeDSP=True,hardwarePlayback=False,sourceSHA256=hashlib.sha256((root/'tanpura/tanpura.c').read_bytes()).hexdigest(),allPassed=all_ok,persistentC3AndG3=poly_ok,controlledVowelSpectraDistinct=spectra_distinct,vowelBandsDBFS=vowels,highPitchHalfRateAliasGuard=guards,results=results)
(root/'build/native-audio-validation.json').write_text(json.dumps(report,indent=2)+'\n')
print('Persistent C3 and G3:',poly_ok,'Vowels distinct:',spectra_distinct,'All passed:',all_ok)
print('Vowel bands:',vowels)
print('High-pitch alias guard:',guards)
raise SystemExit(0 if all_ok else 1)
