"""Compare held, pre-firmware voice output of rc1 and rc2 at identical settings."""
from pathlib import Path
import ctypes,subprocess,zipfile,tempfile,json,math
r=Path(__file__).resolve().parents[1];tmp=Path(tempfile.mkdtemp(prefix='tanpura-audio-',dir='/private/tmp'));results=[]
with zipfile.ZipFile(r/'dist/Tanpura-M5-0.1.0-rc1-Hundekraft-3.3.2.zip') as z:z.extractall(tmp)
old=tmp/'Tanpura-M5-0.1.0-rc1/source/tanpura';new=r/'dist/Tanpura-M5-0.1.0-rc2/source/tanpura'
for label,source in [('rc1',old),('rc2',new),('rc3',r/'tanpura')]:
 c=tmp/(label+'.c');c.write_text('''#include "op1_plugin.h"
int32_t host_pitch[128];uint32_t host_voices[6][9];int host_slot;
#include "'''+str(source/'tanpura.c')+'''"
void compare_start(int a,int b,int c,int d){int16_t p[8]={a,b,c,d,0,0,0,0};seed=13;note_on(host_voices[0],p);}
void compare_block(int16_t*out,int a,int b,int c,int d,int inc){int16_t p[8]={a,b,c,d,0,0,0,0};for(int i=0;i<128;i++)host_pitch[i]=inc;render(host_voices[0],out,p);}
''')
 subprocess.run(['clang','-dynamiclib','-O2','-I'+str(r/'tests/include'),str(c),str(source/'waveguide.c'),'-o',str(tmp/(label+'.dylib'))],check=True)
a=ctypes.CDLL(str(tmp/'rc1.dylib'));b=ctypes.CDLL(str(tmp/'rc3.dylib'));bufa=(ctypes.c_int16*128)();bufb=(ctypes.c_int16*128)();inc=int(130.81278265*2**32/88200)
for controls in [[16384]*4,[4000,1600,2400,16384],[32767,32767,31000,16384]]:
 a.compare_start(*controls);b.compare_start(*controls);sq=diff=peak=0
 for j in range(1400):
  a.compare_block(bufa,*controls,inc);b.compare_block(bufb,*controls,inc)
  for x,y in zip(bufa,bufb):sq+=x*x;diff+=(x-y)**2;peak=max(peak,abs(x-y))
 results.append({'controls':controls,'relative_rms_difference':math.sqrt(diff/max(1,sq)),'max_sample_difference':peak,'rc1_vs_rc3_held_equal':peak==0})
(r/'build/audio-rc1-vs-rc3.json').write_text(json.dumps(results,indent=2)+'\n');print(json.dumps(results,indent=2))
