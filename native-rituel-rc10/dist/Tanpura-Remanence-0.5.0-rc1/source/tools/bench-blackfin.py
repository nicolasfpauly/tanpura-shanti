"""Run compiled DSP in op1emu's Blackfin instruction interpreter, without firmware.
The counts exclude hardware cache/memory stalls and the stock callback: lower bounds.
"""
from pathlib import Path
import ctypes,struct,subprocess,json,sys
r=Path(__file__).resolve().parents[1];base=r.parent
sdk=base/'native/sdk/hundekraft-3.3.2-source/ext/kennel/synth_sdk'
tool=Path('/Users/nicolasfranckpauly/Documents/Creative Lab/Teenage Engineering/OP-1/PLOC-RAIN/hundekraft-water/.toolchain/bin')
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else r
label=root.name
source=r/'build'/('bfin-'+label+'.c');elf=source.with_suffix('.elf')
source.write_text('#include "'+str(root/'tanpura/tanpura.c')+'"\n'+r'''
volatile uint32_t costs[12];
static int16_t outbuf[128],k[8];
static unsigned cycles(void){unsigned c;__asm__ volatile("%0 = CYCLES;":"=d"(c));return c;}
void bench(unsigned position){
 for(int i=0;i<4;i++)k[i]=position==0?0:position==1?16384:32767;
 for(int i=0;i<128;i++)((int16_t*)OP1_VOICE_ENV)[i]=32767;
 for(int v=0;v<6;v++){((int16_t*)OP1_VOICE_VEL)[v]=32512;note_on(OP1_VOICE(v),k);}
 for(int poly=1;poly<=6;poly++){
  uint32_t sum=0,max=0;
  for(int b=0;b<16;b++){
   uint32_t start=cycles();
   for(int v=0;v<poly;v++){
    for(int n=0;n<128;n++)((int32_t*)OP1_PITCH_INC)[n]=12740839+v*3185209;
    render(OP1_VOICE(v),outbuf,k);
   }
   tan_frames+=64;unsigned used=cycles()-start;if(used>max)max=used;sum+=used;
  }
  costs[(poly-1)*2]=sum/16;costs[(poly-1)*2+1]=max;
 }
}
''')
ld=r/'build/bench.ld';ld.write_text('ENTRY(_bench)\nSECTIONS { . = 0x00100000; .text : { *(.text*) } .rodata : { *(.rodata*) } .data : { *(.data*) } .bss : { *(.bss*) *(COMMON) } }\n')
cmd=[str(tool/'bfin-elf-gcc'),'-O2','-mcpu=bf524','-ffreestanding','-fno-builtin','-nostdlib','-fno-common','-I'+str(sdk),str(source),'-Wl,-T,'+str(ld),'-lgcc','-o',str(elf)]
subprocess.run(cmd,check=True)
nm=subprocess.check_output([str(tool/'bfin-elf-nm'),str(elf)],text=True);symbols={p[2]:int(p[0],16) for l in nm.splitlines() if len(p:=l.split())==3}
d=elf.read_bytes();phoff=struct.unpack_from('<I',d,28)[0];phsize,phnum=struct.unpack_from('<HH',d,42)
lib=ctypes.CDLL('/private/tmp/tanpura-bfin-sim/runner.dylib');lib.runner_call.argtypes=[ctypes.c_uint32,ctypes.c_uint32,ctypes.c_uint64];lib.runner_call.restype=ctypes.c_uint64
lib.runner_write.argtypes=[ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint];lib.runner_read.argtypes=lib.runner_write.argtypes
result={}
for position in range(3):
 lib.runner_reset()
 for i in range(phnum):
  typ,off,va,pa,sz,msz,flags,align=struct.unpack_from('<8I',d,phoff+i*phsize)
  if typ==1 and sz:lib.runner_write(va,ctypes.create_string_buffer(d[off:off+sz]),sz)
 insns=lib.runner_call(symbols['_bench'],position,300000000);assert insns
 buf=(ctypes.c_uint32*12)();lib.runner_read(symbols['_costs'],buf,48)
 result[str(position)]=[{'voices':i+1,'mean_isa_cycles':buf[i*2],'max_isa_cycles':buf[i*2+1]} for i in range(6)]
 print(label,'setting',position,'cycles',list(buf),flush=True)
p=r/'build'/('blackfin-'+label+'.json');p.write_text(json.dumps({'engine':label,'method':'op1emu bfin_sim instruction interpreter, no cache stalls, no stock DSP; lower-bound estimates','physical_callback_cycles':580499,'positions':result},indent=2)+'\n')
