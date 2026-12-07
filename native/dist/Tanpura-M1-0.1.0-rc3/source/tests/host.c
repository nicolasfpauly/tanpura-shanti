#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "op1_plugin.h"
int32_t host_pitch[128];uint32_t host_voices[6][9];int host_slot;
static int16_t parameters[8]={16384,16384,16384,16384,0,0,0,0};
static uint16_t raster_pixels[400*256];
static struct {uint16_t*p;uint32_t cols,rows;} raster={raster_pixels,198,400};
static int host_width=400;
static int record_frame,shift_knob=-1,shift_count,steps[4];
void op1_engine_knob_steps(const op1_engine_t*e,int k,int n){(void)e;steps[k]=n;}
void op1_engine_shift(const op1_engine_t*e,int k,int n){(void)e;shift_knob=k;shift_count=n;}
void op1_synth_knobs_live(int s,int16_t*k){(void)s;memcpy(k,parameters,8);}
const int16_t*op1_synth_knobs(int s){(void)s;return parameters;}
void*op1_raster(void){return &raster;}
int op1_panel_rows(const void*r){(void)r;return host_width;}
int op1_raster_live(const void*r){(void)r;return !record_frame;}
void op1_screen_hash(void*s,uint32_t h){(void)s;(void)h;}
#include "../tanpura/tanpura.c"
#include "../tanpura/kolam.c"
static void saveppm(const char *file){FILE*f=fopen(file,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int i=0;i<panel_width*panel_height;i++){unsigned char rgb[3]={image[i],image[i],image[i]};fwrite(rgb,1,3,f);}fclose(f);}
static double samples[44100*6];
static void wav(const char *file,int frames){FILE*f=fopen(file,"wb");assert(f);uint32_t len=frames*2+36,sz=frames*2;uint16_t fmt=1,ch=1,bits=16,align=2;uint32_t rate=44100,bytes=88200,fsz=16;fwrite("RIFF",1,4,f);fwrite(&len,4,1,f);fwrite("WAVEfmt ",1,8,f);fwrite(&fsz,4,1,f);fwrite(&fmt,2,1,f);fwrite(&ch,2,1,f);fwrite(&rate,4,1,f);fwrite(&bytes,4,1,f);fwrite(&align,2,1,f);fwrite(&bits,2,1,f);fwrite("data",1,4,f);fwrite(&sz,4,1,f);for(int i=0;i<frames;i++){int16_t s=(int16_t)samples[i];fwrite(&s,2,1,f);}fclose(f);}
static int audio_case(int setting,int poly,int output){
 for(int k=0;k<4;k++)parameters[k]=setting<0?0:setting>0?32767:16384;
 for(int v=0;v<poly;v++){host_voices[v][0]=0xaabb0000u+v;note_on(host_voices[v],parameters);}
 int peak=0;double power=0;int frames=0;
 for(int block=0;block<3446;block++){
  int sum[64]={0};
  for(int v=0;v<poly;v++){
   double hz=130.81278265*pow(2,v/12.0);uint32_t inc=(uint32_t)(hz*4294967296.0/88200.0);
   for(int n=0;n<128;n++)host_pitch[n]=(int32_t)inc;
   int16_t buf[128];render(host_voices[v],buf,parameters);
   for(int n=0;n<64;n++)sum[n]+=(buf[2*n]+buf[2*n+1])/2;
   assert(host_voices[v][0]==0xaabb0000u+(unsigned)v);
  }
  int16_t bus[64];for(int n=0;n<64;n++){assert(tabs(sum[n])<32767);bus[n]=sum[n];}
  sum_block(bus,block==0);
  for(int n=0;n<64;n++){int x=tabs(bus[n]);if(x>peak)peak=x;power+=(double)bus[n]*bus[n];if(output)samples[frames]=bus[n];frames++;}
 }
 assert(peak>100&&peak<24000&&power>0);printf("audio setting %d voices %d peak %d rms %.1f\n",setting,poly,peak,sqrt(power/frames));if(output)wav(setting<0?"build/dark.wav":setting>0?"build/extreme.wav":"build/natural.wav",frames);return peak;
}
int main(void){
 screen_init(0);assert(shift_knob==-1&&steps[0]==33&&steps[3]==3);
 for(int f=0;f<3;f++){
  for(int k=0;k<4;k++)parameters[k]=16384;parameters[3]=(2*f+1)*32768/6;
  record_frame=1;screen_update(0,33);record_frame=0;screen_update(0,33);
  assert(span_count==4*dot_count);char path[120];snprintf(path,sizeof path,"build/kolam-%d.ppm",f);saveppm(path);
  unsigned on=0;for(int i=0;i<panel_width*panel_height;i++)if(image[i])on++;assert(on>1000);
 }
 for(int w=320;w<=400;w+=(w==320?56:24)){
  host_width=w;for(int k=0;k<4;k++)parameters[k]=32767;parameters[5]=0;screen_init(0);screen_update(0,33);
  assert(panel_width==w&&panel_height==(w==320?156:w==400?198:188)&&span_count==dot_count*4);printf("panel %d x %d: full frame in bounds\n",w,panel_height);
 }
 host_width=400;
 // Check every packed topology with the actual C tracer, including all mask edges.
 int patterns=sizeof(atlas_offsets)/sizeof(atlas_offsets[0])-1;
 for(int i=0;i<patterns;i++){build(i);assert(cols>=3&&cols<=20&&rows>=3&&rows<=10);assert(span_count==dot_count*4);for(int n=0;n<span_count;n++){Span*s=&spans[n];assert(s->ax>=0&&s->dx<=320*256&&s->ay>=0&&s->dy<=160*256);}}
 printf("native tracer: %d unique topologies, complete coverage\n",patterns);
 audio_case(0,1,1);audio_case(-1,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(1,6,0);
 // Mixed control travel, repeated steals and lowest/highest useful notes.
 unsigned rng=7;for(int v=0;v<6;v++)note_on(host_voices[v],parameters);
 for(int z=0;z<1200;z++){
  if(z%37==0){for(int k=0;k<4;k++){rng=rng*1664525u+1013904223u;parameters[k]=rng&32767;}note_on(host_voices[z%6],parameters);}
  int16_t out[128];for(int v=0;v<6;v++){
   double hz=(z/100)%2?24.0:7000.0;for(int n=0;n<128;n++)host_pitch[n]=(uint32_t)(hz*4294967296.0/88200.0);
   render(host_voices[v],out,parameters);assert(host_voices[v][0]==0xaabb0000u+(unsigned)v);
  }
 }
 puts("mixed controls, steals, 24 Hz / 7 kHz: passed");
 // The dot positions remain fixed during pulses; the bitmap must change locally.
 for(int k=0;k<4;k++)parameters[k]=16384;parameters[5]=0;screen_init(0);screen_update(0,33);
 uint8_t before[80000];memcpy(before,image,80000);int16_t dots_before[288];memcpy(dots_before,dot_x,sizeof dot_x);
 tan_plucks++;tan_frames+=1470;screen_update(0,33);int changed=0;for(int i=0;i<80000;i++)changed+=before[i]!=image[i];assert(changed>0&&changed<6000);assert(!memcmp(dots_before,dot_x,sizeof dot_x));saveppm("build/kolam-vibration.ppm");
 printf("local vibration: %d changed pixels; fixed dots; full drawing retained\n",changed);
 return 0;
}
