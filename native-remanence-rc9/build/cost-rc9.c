#include "/Users/nicolasfranckpauly/.codex/visualizations/2026/12/04/01a24086-2756-7313-ace8-6aa0c67b0ea2/Tanpura/native-remanence-rc9/tests/host.c"
#define SWAPPED 0
#define CONTINUOUS 1

int main(void){
 host_width=400;parameters[0]=32767;parameters[1]=SWAPPED?28671:12288;parameters[2]=SWAPPED?12288:28671;parameters[3]=32767;screen_init(0);
 for(int v=0;v<6;v++){tan_note_serial[v]=(uint32_t)(v+1);tan_voice_level[v]=32767;}
 unsigned peak=0;double writes=0,stores=0;clock_t began=clock();
 for(int frame=0;frame<900;frame++){
  tan_frames+=1470;for(int v=0;v<6;v++)tan_voice_frame[v]=tan_frames;
  if(frame%15==0)parameters[SWAPPED?2:1]=(int16_t)((frame*431)%32768);
  memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);
  peak=max(peak,device_writes);writes+=device_writes;
#if CONTINUOUS
  stores+=device_writes-smoke_wordstores;
#else
  stores+=device_writes;
#endif
 }
 printf("{\"host_us_per_frame\":%.2f,\"mean_native_writes\":%.1f,\"max_native_writes\":%u,\"history_cells\":%d,\"mean_native_store_operations\":%.1f}\n",(double)(clock()-began)*1000000/CLOCKS_PER_SEC/900,writes/900,peak,FB_N,stores/900);
}
