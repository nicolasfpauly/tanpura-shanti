#define main previous_host_main
#include "host.c"
#undef main
static unsigned checksum(const uint8_t*x,int n){unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^x[i])*16777619u;return h;}
static void panel_ppm(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t p=raster_pixels[(panel_width-1-x)*256+y];unsigned char v[3]={(unsigned char)((p>>11)*255/31),(unsigned char)(((p>>5)&63)*255/63),(unsigned char)((p&31)*255/31)};fwrite(v,1,3,f);}fclose(f);}
int main(void){
 screen_init(0);assert(steps[0]==33&&steps[1]==127&&steps[2]==33&&steps[3]==33);assert(!ENGINE_tanpura.voice.note_off&&!ENGINE_tanpura.finished);
 unsigned maximum=0;for(int id=0;id<ATLAS_PARTS;id++){assert(build(id));assert(span_count==dot_count*4);maximum=max(maximum,grain_count);for(int k=0;k<dot_count;k++)assert((dot_x[k]-160)%16==0&&(dot_y[k]-80)%16==0);}
 printf("%d components, complete circuits, fixed 16 px lattice; max core ink %u\n",ATLAS_PARTS,maximum);
 parameters[0]=parameters[2]=32767;parameters[3]=16384;for(int g=0;g<=200;g++){parameters[1]=(int16_t)(g*32767/200);assert(build(atlas_id(parameters)));assert(span_count==4*dot_count);}
 puts("201 green positions with dense frame and satellites: valid");
 for(int width=320;width<=400;width+=width==320?56:24){
  host_width=width;raster.rows=400;parameters[0]=26542;parameters[1]=18350;parameters[2]=27688;parameters[3]=30473;screen_init(0);memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,33);
  int16_t x[MAX_DOTS],y[MAX_DOTS];memcpy(x,dot_x,sizeof x);memcpy(y,dot_y,sizeof y);
  unsigned first=0,last=0;clock_t started=clock();
  for(int tick=0;tick<90;tick++){
   tan_note_serial[0]=1;tan_note_midi[0]=48;tan_voice_frame[0]=tan_frames;tan_voice_level[0]=32767;tan_frames+=2205;memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,50);
   unsigned h=checksum(image,PIXELS);if(tick==20)first=h;if(tick==89)last=h;
   assert(bg_count<=BG_MAX&&vibration_count<=256);assert(!memcmp(x,dot_x,sizeof x)&&!memcmp(y,dot_y,sizeof y));
   for(int row=width;row<400;row++)for(int cy=0;cy<256;cy++)assert(raster_pixels[row*256+cy]==0);
   for(int i=0;i<dot_count;i++)assert(image[dot_y[i]*320+dot_x[i]]==255);
  }
  assert(first!=last);assert(optical_env>30000);assert(heat_q>0);assert(vibration_count>0);char name[80];snprintf(name,sizeof name,"build/psyche-panel-%d.ppm",width);panel_ppm(name);
  printf("panel %d: animated moire, red palette, %d background grains, %.1f host us/frame; fixed dots, no stray rows\n",width,bg_count,(double)(clock()-started)*1000000/CLOCKS_PER_SEC/90);
  record=1;unsigned calls=paint_calls;screen_update(0,50);record=0;assert(calls==paint_calls);
 }
 tan_voice_level[0]=0;for(int tick=0;tick<300;tick++){tan_frames+=2205;screen_update(0,50);}assert(optical_env==0&&bg_count==0);puts("optical field returns to rest; record frames skip drawing");
 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;for(int n=0;n<128;n++)host_env[n]=32767;
 parameters[3]=16384;audio_case(-1,1,1);audio_case(0,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(0,6,0);audio_case(1,6,0);
 int16_t out[128];for(int control=0;control<4;control++)for(int end=0;end<2;end++){
  for(int k=0;k<4;k++)parameters[k]=16384;parameters[control]=end?32767:0;note_on(host_voices[0],parameters);for(int n=0;n<128;n++)host_pitch[n]=(uint32_t)(261.625565/88200*4294967296.0);for(int block=0;block<400;block++)render(host_voices[0],out,parameters);
 }
 puts("four independent audio controls and six voices: sanitizer checks passed");return 0;
}
