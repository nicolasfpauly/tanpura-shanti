#include "host.c"
static unsigned checksum(const void*x,int n){const uint8_t*a=x;unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^a[i])*16777619u;return h;}
static void panel_ppm(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t p=raster_pixels[(panel_width-1-x)*256+y];unsigned char v[3]={(unsigned char)((p>>11)*255/31),(unsigned char)(((p>>5)&63)*255/63),(unsigned char)((p&31)*255/31)};fwrite(v,1,3,f);}fclose(f);}
static void tick(int level){tan_frames+=1470;for(int v=0;v<6;v++){tan_voice_frame[v]=tan_frames;tan_voice_level[v]=(int16_t)level;}memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);}
static void reset_notes(void){for(int v=0;v<6;v++){tan_voice_level[v]=0;tan_note_serial[v]=0;tan_voice_frame[v]=0;}tan_plucks=tan_frames=0;}
static void verify_dots(void){
 int green=0,blue=0,white=0;
 for(int row=0;row<9;row++)for(int col=0;col<19;col++){
  int x=16+col*16,y=16+row*16;int owner=active_pins[row*19+col];uint16_t color=owner==2?DOT_GREEN:owner==1?DOT_WHITE:DOT_BLUE;
  int xx=(device_x[x]+device_x[x+1])/2,yy=(device_y[y]+device_y[y+1])/2;
  assert(raster_pixels[(panel_width-1-xx)*256+yy]==color);
  green+=color==DOT_GREEN;blue+=color==DOT_BLUE;white+=color==DOT_WHITE;
 }
 assert(green+blue+white==171&&green>0&&blue>0&&white>0);
}
static void verify_colours(void){
 int white=0;
 for(unsigned i=0;i<cache_count;i++)assert(cache_color[i]);
 for(unsigned i=0;i<grain_count;i++){
  uint16_t p=rgb[base[grain_index[i]]];int r=p>>11,g=(p>>5)&63,b=p&31;
  assert(tabs(g-r*2)<=2&&tabs(b-r)<=1);white++;
 }
 assert(white>100);
}
static void chord_case(int poly,int octaves){
 reset_notes();parameters[0]=parameters[1]=parameters[2]=parameters[3]=16384;
 for(int v=0;v<6;v++){host_voices[v][0]=0xaabb0000u+(unsigned)v;voices[v].fresh=0;}
 int peak=0,clip=0;double powers[6]={0};int16_t out[128];
 const int notes[6]={48,55,60,64,67,72};
 for(int b=0;b<1800;b++){
  int starts=b/120;for(int v=0;v<poly;v++)if(b==v*120){
   unsigned old_hash[6];for(int j=0;j<v;j++)old_hash[j]=checksum(&voices[j],sizeof voices[j]);
   note_on(host_voices[v],parameters);for(int j=0;j<v;j++)assert(old_hash[j]==checksum(&voices[j],sizeof voices[j]));
  }
  int sum[64]={0};for(int v=0;v<poly&&v<=starts;v++){
   int midi=octaves?48+(v%3)*12:notes[v];double freq=440*pow(2,(midi-69)/12.0);for(int n=0;n<128;n++){host_pitch[n]=(uint32_t)(freq/88200*4294967296.0);host_env[n]=32767;}
   render(host_voices[v],out,parameters);assert(host_voices[v][0]==0xaabb0000u+(unsigned)v);
   for(int n=0;n<64;n++){int a=(out[2*n]+out[2*n+1])/2;sum[n]+=a;if(b>720)powers[v]+=(double)a*a;}
  }
  int16_t bus[64];for(int n=0;n<64;n++){peak=max(peak,tabs(sum[n]));clip+=tabs(sum[n])>=32767;bus[n]=op1_sat16(sum[n]);}sum_block(bus,0);
 }
 assert(clip==0&&peak<32000);for(int v=0;v<poly;v++){assert(powers[v]>1000000);for(int j=0;j<v;j++)assert(tan_note_serial[v]!=tan_note_serial[j]);}
 printf("staggered %d-string %s chord: each note retriggers only its voice, all voices ring, peak %d, no clipped bus samples\n",poly,octaves?"octave":"mixed",peak);
}

int main(void){
 for(unsigned k=0;k<PIXELS;k++)assert((((k>>6)*205)>>10)==k/320);
 screen_init(0);
 /* Outer rim darkens echoes without changing the transport image or fill. */
 {int edge=-1,inside=-1;for(int k=0;k<FB_N;k++){if(om_outline[k]==255&&om_fill[k]==0)edge=k;if(om_fill[k]==255&&om_outline[k]==0)inside=k;}
 assert(edge>=0&&inside>=0);feedback[edge]=feedback[inside]=200;om_glow=5;
 assert(smoke_level(edge)<smoke_level(inside));assert(feedback[edge]==200&&feedback[inside]==200);
 assert(DOT_BLUE==0x2b11u);feedback_reset();}
 assert(FB_W==240&&FB_H==120);assert(steps[1]==127&&steps[2]==33);unsigned max_native=0;int max_diff=0;
 for(int id=0;id<ATLAS_PARTS;id++){
  assert(build(id));assert(span_count==4*dot_count);char name[80];snprintf(name,sizeof name,"build/reference-%d.raw",id);FILE*f=fopen(name,"rb");assert(f);static uint8_t ref[PIXELS];assert(fread(ref,1,PIXELS,f)==PIXELS);fclose(f);
  for(int k=0;k<PIXELS;k++){int d=tabs(base[k]-ref[k]);max_diff=max(max_diff,d);assert(d<=8);}
 }
 printf("177 source shapes preserved; max quantised coverage difference %d/255\n",max_diff);
 for(int stage=0;stage<5;stage++)for(int g=0;g<127;g++)for(int w=0;w<33;w++){
  parameters[0]=stage?stage==4?32767:stage*6554:0;parameters[1]=(int16_t)(g*32767/126);parameters[2]=(int16_t)(w*32767/32);assert(build(atlas_id(parameters)));assert(span_count==4*dot_count&&dot_count<=99);
 }
 puts("20955 combinations: green selects drawing, white selects space/frame/satellites");
 for(int width=320;width<=400;width+=width==320?56:24){
  host_width=panel_width=width;panel_height=width==320?156:width==400?198:188;map_panel(width);map_smoke();
  for(int stage=0;stage<5;stage++)for(int g=0;g<24;g++)for(int w=0;w<33;w++){
   int side=stage>=2&&(-100*32+w*200)>20*32?w+1:0,id=atlas_lookup[(stage*24+g)*33+w]|(side<<16);assert(build(id));assert(prepare_device_cache(id));max_native=max(max_native,cache_count);
  }
 }
 printf("11880 native caches bounded; largest %u/%d writes\n",max_native,MAX_CACHED_PIXELS);
 for(int width=320;width<=400;width+=width==320?56:24)for(int red=0;red<3;red++){
  reset_notes();host_width=width;parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=red==0?0:red==1?16384:32767;screen_booted=0;screen_init(0);tick(0);verify_dots();verify_colours();
  unsigned fg=checksum(cache_color,cache_count*sizeof cache_color[0]),built=cache_builds;tan_plucks++;
  unsigned mass=0,smoke=0,words=0;
  for(int i=0;i<100;i++){
   tick(0);mass=max(mass,feedback_mass);smoke=max(smoke,smoke_pixels);words=max(words,smoke_wordstores);
   assert(smoke_pixels<=(unsigned)smoke_budget);assert(device_writes==cache_count+smoke_pixels);verify_dots();
   assert(cache_builds==built&&fg==checksum(cache_color,cache_count*sizeof cache_color[0]));
  }
  if(!red)assert(mass==0&&smoke==0&&feedback_steps==0);else assert(mass>1000&&smoke>500&&words>50);
  static uint8_t history[FB_N];memcpy(history,feedback,FB_N);unsigned old_mass=feedback_mass;
  parameters[1]=32767;int id=atlas_id(parameters);assert(build(id));assert(!memcmp(history,feedback,FB_N)&&feedback_mass==old_mass);last_id=id;assert(prepare_device_cache(id));
  unsigned init_hash=checksum(feedback,FB_N),old_builds=cache_builds;screen_init(0);assert(init_hash==checksum(feedback,FB_N)&&old_builds==cache_builds);
  if(width==320){char p[80];snprintf(p,sizeof p,"build/fluid-red-%d.ppm",red);panel_ppm(p);}
  printf("panel %d, red %d: all-white kolam/green core/white frame and satellite pins/blue lattice, smoke %u native pixels, %u packed stores; history retained\n",width,red,smoke,words);
  for(int i=0;i<600;i++)tick(0);assert(optical_env==0);if(red){assert(feedback_mass>0);parameters[3]=0;tick(0);assert(feedback_mass==0);}
 }
 reset_notes();host_width=400;host_heavy=0;screen_booted=0;parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=32767;screen_init(0);tick(0);
 for(int v=0;v<6;v++)tan_note_serial[v]=(uint32_t)(v+1);tan_plucks+=6;
 unsigned peak=0,packed=0;clock_t began=clock();
 for(int frame=0;frame<600;frame++){
  if(frame==300)parameters[1]=32767;
  tick(32767);peak=max(peak,device_writes);packed=max(packed,smoke_wordstores);
  assert(smoke_target_budget==42000&&smoke_pixels<=(unsigned)smoke_budget&&device_writes==cache_count+smoke_pixels);
  for(int k=0;k<256;k++)assert((feedback_rgb[k]&0x7ffu)==0);
  if(frame==90)panel_ppm("build/smoke-3s.ppm");if(frame==240)panel_ppm("build/smoke-8s.ppm");if(frame==420)panel_ppm("build/smoke-changed.ppm");
 }
 printf("6-note smoke: max %u native writes, %u paired stores, %.1f host us/frame, capped continuous fill (no particles)\n",peak,packed,(double)(clock()-began)*1000000/CLOCKS_PER_SEC/600);
 unsigned h=checksum(feedback,FB_N),before=feedback_steps,paint=paint_calls;record=1;for(int i=0;i<30;i++)screen_update(0,23);record=0;
 assert(h==checksum(feedback,FB_N)&&before==feedback_steps&&paint==paint_calls);tick(32767);assert(feedback_steps==before+1);
 host_heavy=1;tick(32767);assert(smoke_target_budget==28000&&smoke_pixels<=(unsigned)smoke_budget);host_heavy=0;
 // A smoke cell is a continuous rectangle, never stippled points.
 history_clear();feedback[120*FB_H+60]=255;feedback_mass=255;memset(raster_pixels,0,sizeof raster_pixels);draw_smoke(raster_pixels);
 for(int x=smoke_x[120];x<smoke_x[121];x++)for(int y=smoke_y[60];y<smoke_y[61];y++)assert(raster_pixels[(panel_width-1-x)*256+y]&&!(raster_pixels[(panel_width-1-x)*256+y]&0x7ffu));
 // A very dense cloud must never switch off when its top bin fills the target.
 for(int k=0;k<FB_N;k++)feedback[k]=255;feedback_mass=FB_N*255u;smoke_dirty=1;smoke_gate=0;smoke_target_budget=28000;draw_smoke(raster_pixels);
 assert(smoke_pixels>28000&&smoke_pixels<=(unsigned)(panel_width*panel_height));assert(smoke_wordstores>0);assert(feedback[FB_N]==0);
 puts("Dense smoke stays visible above the soft target; zero boundary drains avoid edge build-up");
 puts("Continuous red cells, bounded native writes, record skip and one-step resume: passed");
 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;for(int n=0;n<128;n++)host_env[n]=32767;parameters[3]=16384;
 audio_case(-1,1,1);audio_case(0,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(0,6,0);audio_case(1,6,0);chord_case(4,0);chord_case(6,0);chord_case(6,1);
 puts("Winamp feedback, ambient Om, round green/blue pins and all-white kolam: passed");return 0;
}
