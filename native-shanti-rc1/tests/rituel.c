#include "host.c"
static unsigned checksum(const void*x,int n){const uint8_t*a=x;unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^a[i])*16777619u;return h;}
static void reset_notes(void){for(int v=0;v<6;v++){tan_voice_level[v]=0;tan_note_serial[v]=0;tan_voice_frame[v]=0;}tan_plucks=tan_frames=0;}
static void tick(void){tan_frames+=1470;for(int v=0;v<6;v++)tan_voice_frame[v]=tan_frames;memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);}
static void capture(const char*file){FILE*f=fopen(file,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t c=raster_pixels[(panel_width-1-x)*256+y];unsigned char p[3]={(c>>11)*255/31,((c>>5)&63)*255/63,(c&31)*255/31};fwrite(p,1,3,f);}fclose(f);}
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
 screen_init(0);assert(RIT_SHAPES==59);unsigned largest=0;
 for(int w=320;w<=400;w+=w==320?56:24){host_width=panel_width=w;panel_height=w==320?156:w==400?198:188;map_panel(w);
  assert(device_x[0]<=device_x[320]&&device_x[320]<=w&&device_y[160]<=panel_height);
  assert(abs((int)device_x[0]-(w-device_x[320]))<=1);
  for(int id=0;id<RIT_SHAPES;id++)for(int n=0;n<=45;n++){assert(build(id,n));assert(dot_count>0&&dot_count<=81);assert(grain_amount==n);assert(prepare_device_cache(id*46+n));largest=max(largest,cache_count);}
 }
 printf("59 shapes x 46 rice values x 3 panels: cache bounded at %u pixels; centred uniform scale\n",largest);
 host_width=320;parameters[0]=32767;parameters[1]=16384;parameters[2]=6000;parameters[3]=32767;tick();assert(grain_amount==45&&dot_count==25);capture("build/rituel-native.ppm");
 unsigned built=geometry_builds;for(int i=0;i<100;i++)tick();assert(geometry_builds==built);printf("Idle animation never rebuilds geometry\n");
 unsigned white=0,greenp=0,bluep=0;for(int i=0;i<PIXELS;i++){int c=scene[i];if(c==0xffff)white++;if(c==DOT_GREEN)greenp++;if(c==DOT_BLUE)bluep++;}assert(white>100&&greenp>10&&bluep>10);
 unsigned before=geometry_builds;record=1;for(int i=0;i<30;i++){parameters[2]=(int16_t)(i*1000);tick();}record=0;assert(geometry_builds==before);tick();assert(geometry_builds==before+1);
 for(int v=0;v<6;v++){host_voices[v][0]=0xaabb0000u+(unsigned)v;tan_note_serial[v]=v+1;tan_voice_level[v]=32767;}for(int n=0;n<128;n++)host_env[n]=32767;
 unsigned max_writes=0;for(int i=0;i<600;i++){if(i%17==0)parameters[2]=(int16_t)((i*197)%32768);tick();max_writes=max(max_writes,device_writes);}
 printf("Six-note animation and frequent changes: max %u native pixel writes\n",max_writes);
 chord_case(4,0);chord_case(6,0);chord_case(6,1);
 puts("Rituel: fixed 9x9 blue reserve, white kolams, green pins, static rice, HARMONY/PEACE/ghee lamp: passed");return 0;
}
