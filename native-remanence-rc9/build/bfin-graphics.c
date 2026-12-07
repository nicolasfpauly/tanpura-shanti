/* Browser harness for the exact native DSP/renderer. A small independent
 * envelope/voice allocator stands in for R246's T2 and VoiceCtl, not emulated. */
#include <stdint.h>
#include "op1_plugin.h"
int32_t host_pitch[128];int16_t host_env[128];uint32_t host_voices[6][9];int host_slot;
static int16_t parameters[8]={29490,12288,24575,29490};
static uint16_t raster_pixels[400*256];
static struct{uint16_t*p;uint32_t columns,rows;} raster={raster_pixels,156,320};
int op1_gfx_heavy(void){return 0;}
void op1_engine_knob_steps(const op1_engine_t*e,int k,int n){(void)e;(void)k;(void)n;}
void op1_engine_shift(const op1_engine_t*e,int k,int n){(void)e;(void)k;(void)n;}
void op1_synth_knobs_live(int slot,int16_t*k){(void)slot;for(int i=0;i<4;i++)k[i]=parameters[i];}
const int16_t*op1_synth_knobs(int slot){(void)slot;return parameters;}
void*op1_raster(void){return &raster;}
int op1_panel_rows(const void*r){(void)r;return 400;}
int op1_raster_live(const void*r){(void)r;return 1;}
void op1_screen_hash(void*s,uint32_t h){(void)s;(void)h;}
#include "../tanpura/tanpura.c"
#include "../tanpura/kolam.c"
typedef struct{int note,held,level,active;uint32_t order;} DemoVoice;
static DemoVoice keys[6];static uint32_t order,ui_remainder;
static int16_t voice_out[128],bus[64];static float audio_out[2048];static uint32_t rgba[320*177];
void init(void){screen_init(0);for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;}
void knob(int k,int value){if(k>=0&&k<4)parameters[k]=(int16_t)tclamp(value,0,32767);}
void key(int note,int down){
 if(note<0||note>127)return;
 if(!down){for(int v=0;v<6;v++)if(keys[v].active&&keys[v].note==note)keys[v].held=0;return;}
 for(int v=0;v<6;v++)if(keys[v].active&&keys[v].held&&keys[v].note==note)return;
 int best=-1;for(int v=0;v<6;v++)if(!keys[v].active){best=v;break;}
 if(best<0)for(int v=0;v<6;v++)if(!keys[v].held&&(best<0||keys[v].level<keys[best].level))best=v;
 if(best<0)for(int v=0;v<6;v++)if(best<0||keys[v].order<keys[best].order)best=v;
 keys[best].note=note;keys[best].held=keys[best].active=1;keys[best].level=0;keys[best].order=++order;
 note_on(host_voices[best],parameters);
}
void audio(int count){
 if(count>2048)count=2048;count=(count/64)*64;
 for(int off=0;off<count;off+=64){
  int sum[64]={0};
  for(int v=0;v<6;v++){
   DemoVoice*d=&keys[v];if(!d->active)continue;
   int before=d->level;
   d->level=d->held?tclamp(d->level+2378,0,32767):tq(d->level,32690);
   if(!d->held&&d->level<16){d->active=0;d->level=tan_voice_level[v]=0;continue;}
   uint32_t inc=midi_increment[d->note]/2;
   for(int n=0;n<128;n++){host_pitch[n]=(int32_t)inc;host_env[n]=(int16_t)(before+(d->level-before)*(n+1)/128);}
   render(host_voices[v],voice_out,parameters);
   for(int n=0;n<64;n++)sum[n]+=(((int)voice_out[n*2]+voice_out[n*2+1])/2)*host_env[n*2+1]/32767;
  }
  for(int n=0;n<64;n++)bus[n]=op1_sat16(sum[n]);sum_block(bus,0);
  for(int n=0;n<64;n++)audio_out[off+n]=bus[n]/32768.0f;
 }
}
void frame(int dt){
 for(unsigned i=0;i<sizeof raster_pixels/sizeof raster_pixels[0];i++)raster_pixels[i]=0;
 ui_remainder+=(uint32_t)tclamp(dt,0,100)*44100u;int blocks=(int)(ui_remainder/64000u);ui_remainder%=64000u;screen_update(0,blocks);
 for(int y=0;y<177;y++)for(int x=0;x<320;x++){
  int yy=y-10;uint16_t c=yy>=0&&yy<156?raster_pixels[(319-x)*256+yy]:0;
  uint32_t r=(c>>11)*255/31,g=((c>>5)&63)*255/63,b=(c&31)*255/31;
  rgba[y*320+x]=0xff000000u|(b<<16)|(g<<8)|r;
 }
}
uintptr_t pixels_ptr(void){return (uintptr_t)rgba;}
uintptr_t audio_ptr(void){return (uintptr_t)audio_out;}
int sounding(void){int n=0;for(int v=0;v<6;v++)n+=keys[v].active;return n;}

volatile unsigned gui_cost[8];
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
