#define OP1_HOST 1
#include <stdint.h>
#include <stdio.h>
#include <assert.h>
#include "/Users/nicolasfranckpauly/.codex/visualizations/2026/12/04/01a24086-2756-7313-ace8-6aa0c67b0ea2/Tanpura/native/sdk/hundekraft-3.3.2-source/ext/kennel/synth_sdk/kennel/kn_shed.c"
int32_t host_vs[36];uint8_t host_active[6];int host_play_mode=0;
uint32_t kn_audio_block_cycles(void){return 580499;}
static const unsigned cost[2][6]={{225874,472270,704447,764316,887129,1058743},{49176,97710,146328,193939,241069,287722}};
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
  unsigned count=kn_shed_voices-initial;printf("%s shed %u voices with 100000-cycle stock-DSP allowance\n",setting?"RC9":"RC8",count);
  if(setting)assert(count==0);else assert(count>0);
 }
}
