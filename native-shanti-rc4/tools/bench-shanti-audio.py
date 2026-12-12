#!/usr/bin/env python3
"""Compiled Blackfin callback costs, interpreted with op1emu's ISA engine.

These are lower bounds: no SDRAM/cache stalls, OS, stock VoiceCtl/T2/decimator,
graphics, or callback overhead. A count below the physical callback budget is
necessary but does not prove that the whole instrument meets real time.
"""
from pathlib import Path
import argparse, ctypes, hashlib, json, math, struct, subprocess

HERE = Path(__file__).resolve().parents[1]
BASE = HERE.parent
CASES = [
 ('dry-min', [0,0,0,0], [48,51,55,58,62,65]),
 ('dry-centre', [16384,16384,16384,0], [48,51,55,58,62,65]),
 ('hybrid-A', [16384,16384,0,16384], [48,51,55,58,62,65]),
 ('hybrid-AU', [16384,16384,16384,16384], [48,51,55,58,62,65]),
 ('hybrid-MM', [16384,16384,32767,16384], [48,51,55,58,62,65]),
 ('chorus-A', [32767,32767,0,32767], [48,51,55,58,62,65]),
 ('chorus-AU', [32767,32767,16384,32767], [48,51,55,58,62,65]),
 ('chorus-MM', [32767,32767,32767,32767], [48,51,55,58,62,65]),
 ('bright-small-body', [32767,0,0,32767], [48,51,55,58,62,65]),
 ('dark-large-body', [0,32767,32767,32767], [48,51,55,58,62,65]),
 ('bass-chorus', [32767,32767,0,32767], [36,43,48,51,55,60]),
 ('treble-chorus', [32767,32767,0,32767], [72,75,79,82,86,89]),
 ('chorus-AU-MM-transition', [32767,32767,21500,32767], [48,51,55,58,62,65]),
 ('alias-guard-boundary', [32767,32767,0,32767], [108,109,110,111,112,113]),
 ('alias-guard-highest', [32767,32767,32767,32767], [122,123,124,125,126,127]),
]
PARSER = argparse.ArgumentParser(description=__doc__)
PARSER.add_argument('--root',type=Path,default=HERE)
PARSER.add_argument('--toolchain-bin',type=Path,required=True)
PARSER.add_argument('--sdk',type=Path,required=True)
PARSER.add_argument('--runner',type=Path,required=True)
PARSER.add_argument('--quick',action='store_true',help='Only dry, hybrid A and full chorus A, six voices')
ARGS=PARSER.parse_args()
TOOL=ARGS.toolchain_bin;SDK=ARGS.sdk/'ext/kennel/synth_sdk'
ROOT=ARGS.root.resolve(); label=ROOT.name
(HERE/'build').mkdir(exist_ok=True)
cases=[CASES[i] for i in (1,2,5)] if ARGS.quick else CASES
inc=lambda note: round(440*2**((note-69)/12)*2**32/88200)
case_c=',\n'.join('{'+','.join(map(str,k))+','+','.join(str(inc(n)) for n in notes)+'}' for _,k,notes in cases)
src = '#include "'+str(ROOT/'shanti/tanpura.c')+'"\n'+r'''
static const uint32_t settings[][10]={
SETTINGS
};
volatile uint32_t audio_cost[8];
static int16_t outbuf[128],bus[64],k[8];
static unsigned cycles(void){unsigned c;__asm__ volatile("%0 = CYCLES;":"=d"(c));return c;}
void bench(unsigned argument){
 unsigned setting=argument>>4,poly=(argument&15)+1;
 for(unsigned i=0;i<4;i++)k[i]=(int16_t)settings[setting][i];
 for(unsigned n=0;n<128;n++)((int16_t*)OP1_VOICE_ENV)[n]=32767;
 for(unsigned v=0;v<6;v++)((int16_t*)OP1_VOICE_VEL)[v]=32512;
 unsigned begin=cycles();for(unsigned v=0;v<poly;v++)note_on(OP1_VOICE(v),k);audio_cost[0]=cycles()-begin;
 for(unsigned b=0;b<96;b++){
  unsigned used=0;
  for(unsigned v=0;v<poly;v++){
   for(unsigned n=0;n<128;n++)((int32_t*)OP1_PITCH_INC)[n]=(int32_t)settings[setting][4+v];
   begin=cycles();render(OP1_VOICE(v),outbuf,k);used+=cycles()-begin;
  }
  begin=cycles();sum_block(bus,0);used+=cycles()-begin;
  if(!b)audio_cost[1]=used;
  if(b>=32){audio_cost[2]+=used;if(used>audio_cost[3])audio_cost[3]=used;}
 }
 audio_cost[2]/=64;
 /* Retrigger all slots at once, as a six-note chord can do on the hardware. */
 begin=cycles();for(unsigned v=0;v<poly;v++)note_on(OP1_VOICE(v),k);audio_cost[4]=cycles()-begin;
 for(unsigned v=0;v<poly;v++){
  for(unsigned n=0;n<128;n++)((int32_t*)OP1_PITCH_INC)[n]=(int32_t)settings[setting][4+v];
  begin=cycles();render(OP1_VOICE(v),outbuf,k);audio_cost[5]+=cycles()-begin;
 }
}
'''.replace('SETTINGS',case_c)
source=HERE/'build'/('bfin-audio-budget-'+label+('-quick' if ARGS.quick else '')+'.c'); source.write_text(src)
elf=source.with_suffix('.elf');ld=HERE/'build/bench-shanti-audio.ld'
ld.write_text('ENTRY(_bench)\nSECTIONS { . = 0x00100000; .text : { *(.text*) } .rodata : { *(.rodata*) } .data : { *(.data*) } .bss : { *(.bss*) *(COMMON) } }\n')
source_hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'shanti').glob('*')) if p.suffix in ('.c','.h')}
subprocess.run([str(TOOL/'bfin-elf-gcc'),'-O2','-mcpu=bf524','-ffreestanding','-fno-builtin','-nostdlib','-fno-common','-ffunction-sections','-fdata-sections','-Wl,--gc-sections','-I'+str(SDK),str(source),'-Wl,-T,'+str(ld),'-lgcc','-o',str(elf)],check=True)
nm=subprocess.check_output([str(TOOL/'bfin-elf-nm'),str(elf)],text=True)
syms={p[2]:int(p[0],16) for line in nm.splitlines() if len(p:=line.split())==3}
data=elf.read_bytes(); phoff=struct.unpack_from('<I',data,28)[0]; phsize,phnum=struct.unpack_from('<HH',data,42)
lib=ctypes.CDLL(str(ARGS.runner))
lib.runner_call.argtypes=[ctypes.c_uint32,ctypes.c_uint32,ctypes.c_uint64];lib.runner_call.restype=ctypes.c_uint64
lib.runner_write.argtypes=[ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint];lib.runner_read.argtypes=lib.runner_write.argtypes
rows=[]; budget=400000000*64/44100
for case,(name,knobs,notes) in enumerate(cases):
 for poly in ([6] if ARGS.quick else [1,6]):
  lib.runner_reset()
  for index in range(phnum):
   typ,off,va,pa,sz,msz,flags,align=struct.unpack_from('<8I',data,phoff+index*phsize)
   if typ==1 and sz:lib.runner_write(va,ctypes.create_string_buffer(data[off:off+sz]),sz)
  instructions=lib.runner_call(syms['_bench'],case*16+poly-1,250000000)
  if not instructions: raise RuntimeError('ISA benchmark failed: '+name)
  out=(ctypes.c_uint32*8)();lib.runner_read(syms['_audio_cost'],out,32)
  row=dict(case=name,knobs=knobs,notes=notes[:poly],voices=poly,note_on_cycles=out[0],cold_render_cycles=out[1],warm_mean_cycles=out[2],warm_max_cycles=out[3],retrigger_note_on_cycles=out[4],retrigger_render_cycles=out[5],warm_audio_budget_percent=round(out[3]/budget*100,2))
  rows.append(row);print(json.dumps(row),flush=True)
report=dict(engine=label,dsp_sha256=source_hashes['tanpura.c'],source_hashes=source_hashes,benchmark_elf_sha256=hashlib.sha256(data).hexdigest(),method='op1emu Blackfin ISA interpreter lower bounds; no cache/SDRAM stalls, stock envelope/decimator/mixer/OS/graphics cost',physical_callback_cycles=budget,sample_rate=44100,output_frames=64,rows=rows)
dest=HERE/'build'/('blackfin-shanti-audio-'+label+('-quick' if ARGS.quick else '')+'.json')
dest.write_text(json.dumps(report,indent=2)+'\n');print(dest)
