#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
#include "op1_plugin.h"
int32_t host_pitch[128];int16_t host_env[128];uint32_t host_voices[6][9];int host_slot;
static int16_t parameters[8]={16384,16384,16384,0};
static uint16_t raster_pixels[400*256];
static struct{uint16_t*p;uint32_t columns,rows;} raster={raster_pixels,198,400};
static int host_width=400,steps[4],record,host_heavy;
int op1_gfx_heavy(void){return host_heavy;}
void op1_engine_knob_steps(const op1_engine_t*e,int k,int n){(void)e;steps[k]=n;}
void op1_engine_shift(const op1_engine_t*e,int k,int n){(void)e;(void)k;(void)n;assert(0);}
void op1_synth_knobs_live(int slot,int16_t*k){(void)slot;memcpy(k,parameters,8);}
const int16_t*op1_synth_knobs(int slot){(void)slot;return parameters;}
void*op1_raster(void){return &raster;}
int op1_panel_rows(const void*r){(void)r;return host_width;}
int op1_raster_live(const void*r){(void)r;return !record;}
static uint32_t test_hash;void op1_screen_hash(void*s,uint32_t h){(void)s;test_hash=(test_hash^h)*16777619u;}
#include "../tanpura/tanpura.c"
#include "../tanpura/kolam.c"
static void ppm(const char*file){FILE*f=fopen(file,"wb");assert(f);fprintf(f,"P6\n320 160\n255\n");for(int k=0;k<PIXELS;k++){uint16_t v=scene[k];unsigned char c[3]={(v>>11)*255/31,((v>>5)&63)*255/63,(v&31)*255/31};fwrite(c,1,3,f);}fclose(f);}
static void wav(const char*file,const int16_t*d,int n){FILE*f=fopen(file,"wb");assert(f);uint32_t size=36+n*2,fmtlen=16,sr=44100,bytes=88200,data=n*2;uint16_t fmt=1,ch=1,align=2,bits=16;fwrite("RIFF",1,4,f);fwrite(&size,4,1,f);fwrite("WAVEfmt ",1,8,f);fwrite(&fmtlen,4,1,f);fwrite(&fmt,2,1,f);fwrite(&ch,2,1,f);fwrite(&sr,4,1,f);fwrite(&bytes,4,1,f);fwrite(&align,2,1,f);fwrite(&bits,2,1,f);fwrite("data",1,4,f);fwrite(&data,4,1,f);fwrite(d,2,n,f);fclose(f);}
static int16_t recording[44100*8];
static void audio_case(int setting,int poly,int save){
 for(int k=0;k<3;k++)parameters[k]=setting<0?0:setting>0?32767:16384;
 for(int i=0;i<poly;i++)note_on(host_voices[i],parameters);
 int peak=0,clipped=0,offset=0;double power=0;clock_t start=clock();
 for(int block=0;block<5512;block++){
  int sum[64]={0};for(int i=0;i<poly;i++){
   double f=130.81278265*pow(2,i*3/12.0);for(int n=0;n<128;n++)host_pitch[n]=(uint32_t)(f/88200*4294967296.0);
   int16_t out[128];render(host_voices[i],out,parameters);
   assert(host_voices[i][0]==0xaabb0000u+(unsigned)i);
   for(int n=0;n<64;n++)sum[n]+=(out[2*n]+out[2*n+1])/2;
  }
  int16_t bus[64];for(int n=0;n<64;n++){clipped+=tabs(sum[n])>=32767;bus[n]=op1_sat16(sum[n]);}sum_block(bus,block==0);
  for(int n=0;n<64;n++){int a=tabs(bus[n]);if(a>peak)peak=a;power+=(double)bus[n]*bus[n];if(save)recording[offset]=bus[n];offset++;}
 }
 assert(peak>100&&peak<32000&&clipped==0);printf("audio %d voices %d peak %d rms %.1f hostSeconds %.3f\n",setting,poly,peak,sqrt(power/offset),(double)(clock()-start)/CLOCKS_PER_SEC);
 if(save){char file[80];snprintf(file,sizeof(file),"build/audio-%d.wav",setting);wav(file,recording,offset);}
}
