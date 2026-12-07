"""Blackfin instruction-interpreter lower bounds for the actual C renderer.
The framebuffer is the native 400x198 raster; core hash/import overhead and
real SDRAM/cache stalls are not included. A smooth full-field test is used.
"""
from pathlib import Path
import ctypes,struct,subprocess,json
r=Path(__file__).resolve().parents[1];tool=Path('/Users/nicolasfranckpauly/Documents/Creative Lab/Teenage Engineering/OP-1/PLOC-RAIN/hundekraft-water/.toolchain/bin')
src=(r/'tests/preview.c').read_text().replace('return 320;}','return 400;}')
src+='''\nvolatile unsigned gui_cost[8];
static unsigned cycles(void){unsigned c;__asm__ volatile("%0 = CYCLES;":"=d"(c));return c;}
void bench(unsigned position){
 init();knob(0,32767);knob(1,12288);knob(2,28671);knob(3,position==0?0:position==1?16384:32767);
 ink_palette(parameters[3]);
 feedback_mass=0;for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){unsigned v=(x*3+y*2)%201;feedback[x*FB_H+y]=v;feedback_mass+=v;}
 for(int v=0;v<6;v++){tan_note_serial[v]=v+1;tan_voice_level[v]=32767;}tan_plucks=6;
 unsigned total=0,max=0,changed=0;
 for(int frame=0;frame<16;frame++){
  tan_frames+=1470;for(int v=0;v<6;v++)tan_voice_frame[v]=tan_frames;
  if(frame==8)knob(1,29000);
  unsigned t=cycles();screen_update(0,23);unsigned used=cycles()-t;
  if(frame==0)gui_cost[0]=used;else if(frame==8)changed=used;else{total+=used;if(used>max)max=used;}
 }
 gui_cost[1]=total/14;gui_cost[2]=max;gui_cost[3]=changed;gui_cost[4]=device_writes;gui_cost[5]=FB_N;
}
'''
c=r/'build/bfin-graphics.c';c.write_text(src);elf=c.with_suffix('.elf');ld=r/'build/bench.ld'
subprocess.run([str(tool/'bfin-elf-gcc'),'-O2','-mcpu=bf524','-ffreestanding','-ffunction-sections','-fdata-sections','-fno-builtin','-nostdlib','-fno-common','-I'+str(r/'tests/include'),'-I'+str(r/'tanpura'),str(c),'-Wl,-T,'+str(ld),'-Wl,--gc-sections','-lgcc','-o',str(elf)],check=True)
nm=subprocess.check_output([str(tool/'bfin-elf-nm'),str(elf)],text=True);symbols={p[2]:int(p[0],16) for l in nm.splitlines() if len(p:=l.split())==3}
d=elf.read_bytes();phoff=struct.unpack_from('<I',d,28)[0];phsize,phnum=struct.unpack_from('<HH',d,42)
lib=ctypes.CDLL('/private/tmp/tanpura-bfin-sim/runner.dylib');lib.runner_call.argtypes=[ctypes.c_uint32,ctypes.c_uint32,ctypes.c_uint64];lib.runner_call.restype=ctypes.c_uint64;lib.runner_write.argtypes=[ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint];lib.runner_read.argtypes=lib.runner_write.argtypes
out=[]
for pos in range(3):
 lib.runner_reset()
 for i in range(phnum):
  typ,off,va,pa,sz,msz,flags,align=struct.unpack_from('<8I',d,phoff+i*phsize)
  if typ==1 and sz:lib.runner_write(va,ctypes.create_string_buffer(d[off:off+sz]),sz)
 assert lib.runner_call(symbols['_bench'],pos,500000000)
 buf=(ctypes.c_uint32*8)();lib.runner_read(symbols['_gui_cost'],buf,32)
 row=dict(red=pos,cold_frame_cycles=buf[0],cached_frame_cycles=buf[1],max_cached_frame_cycles=buf[2],change_frame_cycles=buf[3],native_writes=buf[4],history_cells=buf[5]);out.append(row);print(row,flush=True)
(r/'build/blackfin-graphics.json').write_text(json.dumps({'method':'instruction-interpreter lower bounds, no SDRAM stalls, 400MHz nominal','frames':out},indent=2)+'\n')
