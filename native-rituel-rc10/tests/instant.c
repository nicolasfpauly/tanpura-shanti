#define main previous_host_main
#include "host.c"
#undef main
static unsigned checksum(const uint8_t*x,int n){unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^x[i])*16777619u;return h;}
static void panel_ppm(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t p=raster_pixels[(panel_width-1-x)*256+y];unsigned char v[3]={(unsigned char)((p>>11)*255/31),(unsigned char)(((p>>5)&63)*255/63),(unsigned char)((p&31)*255/31)};fwrite(v,1,3,f);}fclose(f);}
static void tick(int level){tan_frames+=2205;for(int v=0;v<6;v++){tan_voice_frame[v]=tan_frames;tan_voice_level[v]=(int16_t)level;}memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,34);}
static void reset_notes(void){for(int v=0;v<6;v++){tan_voice_level[v]=0;tan_note_serial[v]=0;tan_voice_frame[v]=0;}tan_plucks=tan_frames=0;}
int main(void){
 unsigned max_ink=0;
 screen_init(0);for(int id=0;id<ATLAS_PARTS;id++){assert(build(id));assert(span_count==dot_count*4);max_ink=max(max_ink,grain_count);}
 printf("177 native components unchanged: closed loops, max ink %u\n",max_ink);
 clock_t began=clock();for(int stage=0;stage<5;stage++)for(int g=0;g<127;g++)for(int w=0;w<33;w++){
  parameters[0]=stage?stage==4?32767:stage*6554:0;parameters[1]=(int16_t)(g*32767/126);parameters[2]=(int16_t)(w*32767/32);assert(build(atlas_id(parameters)));assert(span_count==4*dot_count&&dot_count<=99);
 }
 printf("20955 knob combinations, %.1f host us/build; no sort or image copy\n",(double)(clock()-began)*1000000/CLOCKS_PER_SEC/20955);
 for(int width=320;width<=400;width+=width==320?56:24)for(int red=0;red<3;red++){
  reset_notes();host_width=width;parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=red==0?0:red==1?16384:32767;
  screen_init(0);tick(0);assert(feedback_mass==0);int old_id=last_id;unsigned old_image=checksum(image,PIXELS);
  // A record pass reads the latest controls and hashes, but never rasterises a discarded shape.
  parameters[1]=32767;record=1;screen_update(0,0);assert(last_id==old_id);record=0;screen_update(0,0);assert(last_id!=old_id&&checksum(image,PIXELS)!=old_image);assert(feedback_mass==0);
  assert(transition_start<0); // no crossfade phase is started
  parameters[1]=12288;screen_update(0,0);
  int16_t dx[MAX_DOTS],dy[MAX_DOTS];memcpy(dx,dot_x,sizeof dx);memcpy(dy,dot_y,sizeof dy);
  unsigned pre_hash=test_hash;tan_plucks++;tan_note_serial[0]++;tan_note_midi[0]=48;screen_update(0,0);assert(test_hash!=pre_hash);
  int peak_grains=0,off_stroke=0;unsigned peak_mass=0;
  // Quick key tap whose stock envelope was missed by the GUI: the attack event still draws.
  for(int t=0;t<20;t++){
   tick(0);peak_mass=max(peak_mass,feedback_mass);peak_grains=max(peak_grains,bg_count);
   for(int i=0;i<bg_count;i++)off_stroke+=base[bg_pixel[i]]==0;
   for(int yy=16;yy<=144;yy+=16)for(int xx=16;xx<=304;xx+=16)assert(raster_pixels[(panel_width-1-device_x[xx])*256+device_y[yy]]==65535);
   assert(!memcmp(dx,dot_x,sizeof dx)&&!memcmp(dy,dot_y,sizeof dy));
   for(int row=width;row<400;row++)for(int cy=0;cy<256;cy++)assert(raster_pixels[row*256+cy]==0);
  }
  if(red==0)assert(peak_mass==0&&peak_grains==0&&feedback_steps==0);
  else{assert(peak_mass>1000&&peak_grains>0&&off_stroke>0);int c=feedback_rgb[255],r=(c>>11)*255/31,g=((c>>5)&63)*255/63,b=(c&31)*255/31;if(red==1)assert(tabs(r-g)<5&&tabs(g-b)<5);else assert(r>g*4&&r>b*4);}
  if(width==320){char name[80];snprintf(name,sizeof name,"build/instant-red-%d.ppm",red);panel_ppm(name);}
  assert(device_y[8]>=1&&device_y[152]<panel_height);assert(device_x[16]>=1&&device_x[304]<panel_width);
  printf("panel %d red %d: tap event wakes GUI, mass %u, grains %d, off-ink samples %d; grid fixed, corrected uniform framing\n",width,red,peak_mass,peak_grains,off_stroke);
  if(red){int calls=paint_calls;record=1;screen_update(0,34);record=0;assert(calls==paint_calls);}
  for(int t=0;t<500;t++)tick(0);assert(optical_env==0&&feedback_mass==0);
  // Never carry an old kolam into a knob edit, even with a residual note history.
  tan_plucks++;for(int t=0;t<10;t++)tick(0);parameters[1]=0;screen_update(0,0);assert(bg_count<=BG_MAX);assert(transition_start<0);
 }
 // Red alone must invalidate a still all-white frame.
 reset_notes();parameters[3]=16384;screen_init(0);tick(0);test_hash=2166136261u;screen_update(0,0);unsigned h=test_hash;parameters[3]=0;test_hash=2166136261u;screen_update(0,0);assert(test_hash!=h);
 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;for(int n=0;n<128;n++)host_env[n]=32767;parameters[3]=16384;
 audio_case(-1,1,1);audio_case(0,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(0,6,0);audio_case(1,6,0);
 puts("Instant complete redraws, -100/off 0/white +100/red, short taps, finite trails and six audio voices: passed");return 0;
}
