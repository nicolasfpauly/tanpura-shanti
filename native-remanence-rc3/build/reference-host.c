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
static int host_width=400,steps[4],record;
void op1_engine_knob_steps(const op1_engine_t*e,int k,int n){(void)e;steps[k]=n;}
void op1_engine_shift(const op1_engine_t*e,int k,int n){(void)e;(void)k;(void)n;assert(0);}
void op1_synth_knobs_live(int slot,int16_t*k){(void)slot;memcpy(k,parameters,8);}
const int16_t*op1_synth_knobs(int slot){(void)slot;return parameters;}
void*op1_raster(void){return &raster;}
int op1_panel_rows(const void*r){(void)r;return host_width;}
int op1_raster_live(const void*r){(void)r;return !record;}
static uint32_t test_hash;void op1_screen_hash(void*s,uint32_t h){(void)s;test_hash=(test_hash^h)*16777619u;}
#include "../tanpura/tanpura.c"
#include "reference-raster.c"
static void ppm(const char*file){FILE*f=fopen(file,"wb");assert(f);fprintf(f,"P6\n320 160\n255\n");for(int k=0;k<PIXELS;k++){unsigned char c[3]={image[k],image[k],image[k]};fwrite(c,1,3,f);}fclose(f);}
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
int main(void){
 unsigned r=17;for(int k=0;k<100000;k++){r=r*1664525u+1013904223u;int a=(int)r;r=r*1664525u+1013904223u;int b=(int)r;assert(tq(a,b)==(int32_t)(((int64_t)a*b)>>15));}
 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;
 for(int n=0;n<128;n++)host_env[n]=32767;
 assert(!ENGINE_tanpura.voice.note_off&&!ENGINE_tanpura.finished);
 screen_init(0);assert(steps[0]==33&&steps[1]==127&&steps[2]==33&&steps[3]==4);
 int patterns=ATLAS_PARTS;clock_t start=clock();
 for(int id=0;id<patterns;id++){
  assert(build(id));assert(span_count==4*dot_count&&span_count<=MAX_SPANS&&path_count<192);
  for(int k=0;k<dot_count;k++){assert(dot_x[k]>0&&dot_x[k]<320&&dot_y[k]>0&&dot_y[k]<160);assert((dot_x[k]-160)%16==0&&(dot_y[k]-80)%16==0);}
  for(int k=0;k<path_count;k++)assert(lengths[k]>0);
 }
 printf("geometry: %d unique patterns, complete loops, same square lattice, build %.3fs\n",patterns,(double)(clock()-start)/CLOCKS_PER_SEC);
 for(int f=0;f<4;f++){
  parameters[0]=32767;parameters[1]=16384;parameters[2]=32767;parameters[3]=(f*2+1)*4096;
  screen_init(0);screen_update(0,33);char file[80];snprintf(file,sizeof(file),"build/kolam-%d.ppm",f);ppm(file);int regions[3]={0},br[3]={0};for(int y=0;y<160;y++)for(int x=0;x<320;x++){regions[x<100?0:x>220?2:1]+=image[y*320+x]>0;br[x<100?0:x>220?2:1]+=base[y*320+x]>0;}printf("f%d id%d clock%d tr%d parts%u/%u points%d strokes %d/%d/%d base %d/%d/%d\n",f,last_id,clock_ms,transition_start,(unsigned)(last_id&65535),(unsigned)(last_id>>16),dot_count,regions[0],regions[1],regions[2],br[0],br[1],br[2]);
 }
 int16_t dx[MAX_DOTS],dy[MAX_DOTS];memcpy(dx,dot_x,sizeof dx);memcpy(dy,dot_y,sizeof dy);
 uint8_t idle[PIXELS];memcpy(idle,image,PIXELS);tan_note_serial[0]=999;tan_note_midi[0]=60;tan_voice_frame[0]=tan_frames;screen_update(0,0);
 tan_frames+=8820;screen_update(0,200);int changed=0;for(int k=0;k<PIXELS;k++)changed+=idle[k]!=image[k];assert(changed>0&&changed<3000);assert(!memcmp(dx,dot_x,sizeof dx)&&!memcmp(dy,dot_y,sizeof dy));ppm("build/trail.ppm");
 tan_frames+=160000;screen_update(0,3600);assert(!memcmp(idle,image,PIXELS));
 puts("trail: local, fixed dots, dies back to the complete static motif");
 for(int width=320;width<=400;width+=width==320?56:24){host_width=width;memset(raster_pixels,0,sizeof raster_pixels);screen_init(0);screen_update(0,33);assert(panel_width==width&&panel_height==(width==320?156:width==400?198:188));}
 puts("native raster panels: 320/376/400, uniform scaling and bounded writes");
 audio_case(-1,1,1);audio_case(0,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(0,6,0);audio_case(1,6,0);
 unsigned rng=7;int16_t out[128];
 for(int k=0;k<1600;k++){
  if(k%23==0){for(int n=0;n<3;n++){rng=rng*1664525u+1013904223u;parameters[n]=rng&32767;}note_on(host_voices[k%6],parameters);}
  for(int n=0;n<128;n++)host_pitch[n]=(uint32_t)(((k/100)%2?24.0:7000.0)/88200*4294967296.0);
  for(int v=0;v<6;v++)render(host_voices[v],out,parameters);
 }
 puts("mixed knobs, repeated steals, 24 Hz / 7 kHz: passed");return 0;
}
