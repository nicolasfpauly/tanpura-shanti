#define main previous_host_main
#include "host.c"
#undef main
static unsigned checksum(const uint8_t*x,int n){unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^x[i])*16777619u;return h;}
static void panel_ppm(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t p=raster_pixels[(panel_width-1-x)*256+y];unsigned char v[3]={(unsigned char)((p>>11)*255/31),(unsigned char)(((p>>5)&63)*255/63),(unsigned char)((p&31)*255/31)};fwrite(v,1,3,f);}fclose(f);}
static void tick(int voices){tan_frames+=2205;for(int v=0;v<6;v++){tan_voice_frame[v]=tan_frames;tan_voice_level[v]=v<voices?32767:0;}memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,34);}
int main(void){
 screen_init(0);assert(steps[0]==33&&steps[1]==127&&steps[2]==33&&steps[3]==33);assert(!ENGINE_tanpura.voice.note_off&&!ENGINE_tanpura.finished);
 unsigned maximum=0;for(int id=0;id<ATLAS_PARTS;id++){assert(build(id));assert(span_count==dot_count*4);maximum=max(maximum,grain_count);for(int k=0;k<dot_count;k++)assert((dot_x[k]-160)%16==0&&(dot_y[k]-80)%16==0);}
 printf("%d components, complete closed circuits, fixed 16 px square cells; max ink %u\n",ATLAS_PARTS,maximum);
 for(int stage=0;stage<5;stage++)for(int g=0;g<127;g++)for(int w=0;w<33;w++){
  parameters[0]=stage?stage==4?32767:stage*6554:0;parameters[1]=(int16_t)(g*32767/126);parameters[2]=(int16_t)(w*32767/32);assert(build(atlas_id(parameters)));assert(span_count==4*dot_count);assert(dot_count<=99);
 }
 puts("20955 physical knob combinations: bounded circuits, central matrices 1/3/5/7/9, wings mirrored");
 for(int width=320;width<=400;width+=width==320?56:24){
  host_width=width;raster.rows=400;parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=24575;
  for(int v=0;v<6;v++){tan_voice_level[v]=0;tan_note_serial[v]=0;}screen_init(0);tick(0);assert(feedback_mass==0);
  assert(dot_count==59);int16_t x[MAX_DOTS],y[MAX_DOTS];memcpy(x,dot_x,sizeof x);memcpy(y,dot_y,sizeof y);
  for(int v=0;v<6;v++){tan_note_serial[v]++;tan_note_midi[v]=(int16_t)(48+v*3);}
  unsigned first=0,last=0;clock_t started=clock();
  for(int t=0;t<120;t++){
   tick(6);if(t==40)first=checksum(feedback,FB_N);if(t==119)last=checksum(feedback,FB_N);
   assert(bg_count<=BG_MAX);assert(!memcmp(x,dot_x,sizeof x)&&!memcmp(y,dot_y,sizeof y));
   for(int row=width;row<400;row++)for(int cy=0;cy<256;cy++)assert(raster_pixels[row*256+cy]==0);
   for(int yy=16;yy<=144;yy+=16)for(int xx=16;xx<=304;xx+=16)assert(raster_pixels[(panel_width-1-device_x[xx])*256+device_y[yy]]==65535);
  }
  assert(first!=last);assert(optical_env>30000&&feedback_mass>0);char name[80];snprintf(name,sizeof name,"build/remanence-panel-%d.ppm",width);panel_ppm(name);
  printf("panel %d: true evolving image history, six notes; %.1f host us/frame (not hardware FPS); %u writes/frame; grid 171 fixed dots\n",width,(double)(clock()-started)*1000000/CLOCKS_PER_SEC/120,device_writes);
  unsigned mass=feedback_mass;parameters[1]=30000;tick(6);assert(feedback_mass>mass/4);puts("changing the foreground preserves the previous image history");
  record=1;unsigned calls=paint_calls;screen_update(0,34);record=0;assert(calls==paint_calls);
  for(int t=0;t<600;t++)tick(0);assert(optical_env==0&&feedback_mass==0);puts("finite release: all feedback extinguishes, complete foreground stays visible");
 }
 for(int red=0;red<2;red++){
  parameters[0]=32767;parameters[1]=0;parameters[2]=28671;parameters[3]=red?32767:16384;screen_init(0);screen_update(0,34);int old_id=last_id;parameters[1]=32767;screen_update(0,34);assert(last_id!=old_id);int start=transition_start;
  uint32_t before=tan_frames;for(int t=0;t<8;t++)screen_update(0,34);assert(clock_ms-start>=240&&tan_frames==before);printf("idle transition red=%d completes in %d GUI ms without audio clock\n",red,clock_ms-start);
 }
 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;for(int n=0;n<128;n++)host_env[n]=32767;
 parameters[3]=16384;audio_case(-1,1,1);audio_case(0,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(0,6,0);audio_case(1,6,0);
 puts("DSP source unchanged, one/six voices and T2 envelope contract pass sanitizers");return 0;
}
