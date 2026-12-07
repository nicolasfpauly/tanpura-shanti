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
static uint32_t host_hash;
void op1_screen_hash(void*s,uint32_t h){(void)s;host_hash=(host_hash^h)*16777619u;}
#include "../tanpura/tanpura.c"
#ifdef REFERENCE
#include "reference/kolam-rc1.c"
#else
#include "../tanpura/kolam.c"
#endif
static unsigned checksum(const uint8_t*x,int n){unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^x[i])*16777619u;return h;}
static void dump(const char*name){FILE*f=fopen(name,"wb");assert(f);fwrite(raster_pixels,1,sizeof raster_pixels,f);fclose(f);}
int main(void){
 const char*tag=
#ifdef REFERENCE
 "rc1";
#else
 "rc2";
#endif
 char file[120];snprintf(file,sizeof file,"build/base-checks-%s.txt",tag);FILE*hashes=fopen(file,"w");assert(hashes);
 screen_init(0);int patterns=(int)(sizeof(atlas_parts)/sizeof(atlas_parts[0])/2);unsigned maxInk=0;
 for(int id=0;id<patterns;id++){
  assert(build(id));fprintf(hashes,"%d %08x\n",id,checksum(base,PIXELS));
  unsigned ink=0;for(int k=0;k<PIXELS;k++)ink+=base[k]!=0;if(ink>maxInk)maxInk=ink;
#ifndef REFERENCE
  assert(ink==grain_count);
  for(int p=0;p<path_count;p++)for(int n=path_begin[p];n<path_begin[p+1];n++){
   int k=grain_index[n];assert(owner[k]==p&&arcs[k]<lengths[p]);
   if(n>path_begin[p])assert(arcs[grain_index[n-1]]<=arcs[k]);
  }
#endif
 }
 fclose(hashes);printf("max_ink %u\n",maxInk);
#ifndef REFERENCE
 for(unsigned k=0;k<PIXELS;k++)assert(((k*52429u)>>24)==k/320);
#endif
 for(int width=320;width<=400;width+=width==320?56:24)for(int count=0;count<=6;count+=count==0?1:5){
  host_width=width;for(int k=0;k<3;k++)parameters[k]=32767;parameters[3]=0;tan_frames=0;
  for(int v=0;v<6;v++)tan_note_serial[v]=0;
  screen_init(0);memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,0);
  for(int v=0;v<count;v++){tan_note_serial[v]=v+1;tan_note_midi[v]=48+v*3;tan_voice_frame[v]=0;}
  screen_update(0,0);
  tan_frames=13230;for(int v=0;v<count;v++)tan_voice_frame[v]=tan_frames;
  memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,300);
  snprintf(file,sizeof file,"build/pixels-%s-%d-%d.bin",tag,width,count);dump(file);
  const int frames=400;clock_t start=clock();
  for(int n=0;n<frames;n++){
   tan_frames+=1470;
   for(int v=0;v<count;v++){trails[v].start=clock_ms-400;trails[v].stop=1400;tan_voice_frame[v]=tan_frames;}
   memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,33);
  }
  double us=(double)(clock()-start)*1000000/CLOCKS_PER_SEC/frames;
  printf("frame %s %d %d %.3f",tag,width,count,us);
#ifndef REFERENCE
  printf(" local=%u ink=%u writes=%u",visited_grains,grain_count,device_writes);
#endif
  putchar('\n');
#ifndef REFERENCE
  unsigned before=paint_calls;record=1;screen_update(0,33);record=0;assert(paint_calls==before);
#endif
 }
#ifndef REFERENCE
 /* Sparse native writes must equal a dense nearest-neighbour reference, including
  * every transition threshold, on each supported panel and with active trails. */
 for(int width=320;width<=400;width+=width==320?56:24){
  host_width=width;screen_init(0);parameters[3]=0;memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,0);
  parameters[3]=32767;tan_frames+=100;memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,0);
  static uint16_t expected[400*256];
  for(int phase=0;phase<=16;phase++){
   clock_ms=transition_start+phase*45;memset(raster_pixels,0,sizeof raster_pixels);present(raster_pixels,400);memset(expected,0,sizeof expected);
   for(int x=0;x<width;x++)for(int y=0;y<panel_height;y++){
    int sx=x*320/width,sy=y*320/width;unsigned a=0;
    if(sy<160){int k=sy*320+sx;a=phase<16&&bayer[(sy&3)*4+(sx&3)]>=phase?old[k]:image[k];}
    expected[(399-x)*256+y]=rgb[a];
   }
   assert(!memcmp(raster_pixels,expected,sizeof expected));
  }
 }
 puts("sparse_vs_dense_pixels 51/51, record_frames_skip_paint true");
 /* A 45 ms replacement boundary may fall inside one 33 ms trail bucket. */
 clock_ms=transition_start+89;host_hash=2166136261u;screen_update(0,0);uint32_t first=host_hash;
 clock_ms=transition_start+90;host_hash=2166136261u;screen_update(0,0);assert(host_hash!=first);
 static uint8_t composite[PIXELS];int phase=tclamp((clock_ms-transition_start)/45,0,16);
 for(int y=0;y<160;y++)for(int x=0;x<320;x++){int k=y*320+x;composite[k]=phase<16&&bayer[(y&3)*4+(x&3)]>=phase?old[k]:image[k];}
 assert(build((last_id+3)%patterns));assert(!memcmp(old,composite,PIXELS));
 puts("phase_hash_boundary true, interrupted_transition_continuity true");
#endif
 return 0;
}
