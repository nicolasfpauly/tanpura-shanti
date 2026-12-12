#!/usr/bin/env python3
"""Verify the official loaders, preserved graphics and exact DSP tested."""
from pathlib import Path
import argparse, hashlib, json, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--sdk',type=Path,required=True);a=p.parse_args()
sdk=a.sdk.resolve()/'ext/kennel';sys.path.insert(0,str(sdk/'tools/kennel'));import reloc
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def run(args):return subprocess.run([str(x) for x in args],check=True)
for name,digest in json.loads((ROOT/'reference/graphics-sha256.json').read_text()).items():
    assert sha(ROOT/'shanti'/name)==digest,name
audio=json.loads((ROOT/'build/blue-audio-validation.json').read_text())
budget=json.loads((ROOT/'build/blackfin-shanti-audio-native-shanti-rc4.json').read_text())
before=json.loads((ROOT/'build/blackfin-shanti-audio-native-shanti-rc3.json').read_text())
assert sha(ROOT/'shanti/tanpura.c')==audio['sourceSHA256']==budget['dsp_sha256']
assert all(r['midpointPCMIdentical'] for r in audio['comparisons'])
baseline={(r['case'],r['voices']):r for r in before['rows']}
changes=[]
for row in budget['rows']:
    original=baseline.get((row['case'],row['voices']))
    if row['voices']==6 and original:
        change=(row['warm_max_cycles']/original['warm_max_cycles']-1)*100
        changes.append(change)
        assert change<0,(row['case'],change)
sanitizers=(ROOT/'build/audio-sanitized.log').read_text()
assert '1048576 signed-input comparisons passed' in sanitizers
assert 'voice-isolation differences=0 largest=0' in sanitizers
assert 'Shanti native audio: corners, independent voices/release and knob ramps passed.' in sanitizers
raw=(ROOT/'build/shanti.knl').read_bytes();h=reloc.parse(raw,api_version=1)
assert h['type_name']=='shanti'
run(['clang','-std=c11','-O2','-Wall','-Wextra','-Werror','-I'+str(sdk/'synth_sdk/kennel'),ROOT/'tests/loader.c',sdk/'synth_sdk/kennel/kn_load.c','-o',ROOT/'build/loader-check'])
exports={'_op1_engine_word_set':0x01E00100,'_op1_screen_hash':0x01E00200}
for base in [0x00404000,0x01E80000]:
    out=ROOT/'build'/('relocated-'+hex(base)+'.bin')
    run([ROOT/'build/loader-check',ROOT/'build/shanti.knl',hex(base),out])
    assert out.read_bytes()==reloc.relocate(h,base,exports,stubs=True)
report={k:h[k] for k in ['type_name','flags','file_size','crc32','load_size','imports']}
report.update(version=json.loads((ROOT/'shanti/plugin.json').read_text())['version'],
              sha256=sha(ROOT/'build/shanti.knl'),baselineSHA256=sha(ROOT/'reference/shanti-0.7.1.knl'),
              screenAndMappingUnchanged=True,audioMidpointPCMIdentical=True,
              sixVoicesIndependent=True,sixVoiceCPURelativeChangePercent=[round(min(changes),2),round(max(changes),2)],
              benchmarkLimitation='Blackfin ISA lower bounds, no OS, graphics, stock DSP or cache/SDRAM stalls',
              sanitizers='ASan + UBSan',loader='Official C and Python agree at two addresses',
              installed=False,hardwareAudioTested=False)
(ROOT/'build/validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
