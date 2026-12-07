from pathlib import Path
import json,subprocess
r=Path(__file__).resolve().parents[1];sdk=r.parent/'native/sdk/hundekraft-3.3.2-source/ext/kennel/synth_sdk'
old=json.loads((r/'build/blackfin-native-remanence-rc8.json').read_text())['positions']['2'];new=json.loads((r/'build/blackfin-native-remanence-rc9.json').read_text())['positions']['2']
c=r/'build/shed-real-core.c'
src='''#define OP1_HOST 1
#include <stdint.h>
#include <stdio.h>
#include <assert.h>
#include "'''+str(sdk/'kennel/kn_shed.c')+'''"
int32_t host_vs[36];uint8_t host_active[6];int host_play_mode=0;
uint32_t kn_audio_block_cycles(void){return 580499;}
static const unsigned cost[2][6]={OLD,NEW};
int main(void){
 for(int setting=0;setting<2;setting++){
  for(int v=0;v<6;v++){host_active[v]=1;host_vs[v*6]=3;host_vs[v*6+1]=100-v*10;host_vs[v*6+2]=0x50000000;kn_shed_note_on(v);}
  unsigned initial=kn_shed_voices;
  for(int frame=0;frame<24;frame++){
   kn_shed_begin();int sounding=0,mode[6];
   for(int v=0;v<6;v++){host_vs[v*6+1]++;mode[v]=kn_shed_render(v);sounding+=mode[v]!=KN_SHED_SILENT;}
   for(int v=0;v<6;v++)if(mode[v]==KN_SHED_RENDER)kn_shed_rendered(v,cost[setting][sounding-1]/sounding);
   kn_shed_end(100000+(sounding?cost[setting][sounding-1]:0));
  }
  unsigned count=kn_shed_voices-initial;printf("%s shed %u voices with 100000-cycle stock-DSP allowance\\n",setting?"RC9":"RC8",count);
  if(setting)assert(count==0);else assert(count>0);
 }
}
'''
src=src.replace('OLD','{'+','.join(str(x['mean_isa_cycles']) for x in old)+'}').replace('NEW','{'+','.join(str(x['mean_isa_cycles']) for x in new)+'}')
c.write_text(src);exe=c.with_suffix('');subprocess.run(['clang','-O2',str(c),'-o',str(exe)],check=True)
out=subprocess.check_output([str(exe)],text=True);(r/'build/shedding-validation.txt').write_text(out);print(out)
