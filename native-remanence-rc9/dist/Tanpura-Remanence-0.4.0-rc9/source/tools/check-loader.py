#!/usr/bin/env python3
import argparse,subprocess,sys,json,hashlib
from pathlib import Path
r=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--sdk',type=Path,required=True);a=p.parse_args();sdk=a.sdk.resolve()/'ext/kennel';sys.path.insert(0,str(sdk/'tools/kennel'));import reloc
subprocess.run(['clang','-std=c11','-O2','-Wall','-Wextra','-Werror','-I'+str(sdk/'synth_sdk/kennel'),str(r/'tests/loader.c'),str(sdk/'synth_sdk/kennel/kn_load.c'),'-o',str(r/'build/loader-check')],check=True)
h=reloc.parse((r/'build/tanpura.knl').read_bytes(),api_version=1)
exports={'_op1_engine_knob_steps':0x01E00100,'_op1_screen_hash':0x01E00200,'_op1_gfx_heavy':0x01E00300};results=[]
for base in [0x00404000,0x01E80000]:
 output=r/'build'/('relocated-'+hex(base)+'.bin')
 subprocess.run([str(r/'build/loader-check'),str(r/'build/tanpura.knl'),hex(base),str(output)],check=True)
 assert output.read_bytes()==reloc.relocate(h,base,exports,stubs=True)
 results.append({'base':hex(base),'C_matches_Python':True})
report={k:h[k] for k in ['type_name','format_version','api_version','flags','file_size','crc32','text_size','image_size','load_size','bss_size','defaults','imports']}
report['sha256']=hashlib.sha256((r/'build/tanpura.knl').read_bytes()).hexdigest();report['relocation_checks']=results
(r/'build/loader-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
