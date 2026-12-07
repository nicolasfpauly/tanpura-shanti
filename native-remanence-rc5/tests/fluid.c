#include "host.c"
static unsigned checksum(const void*x,int n){const uint8_t*a=x;unsigned h=2166136261u;for(int i=0;i<n;i++)h=(h^a[i])*16777619u;return h;}
static void panel_ppm(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t p=raster_pixels[(panel_width-1-x)*256+y];unsigned char v[3]={(unsigned char)((p>>11)*255/31),(unsigned char)(((p>>5)&63)*255/63),(unsigned char)((p&31)*255/31)};fwrite(v,1,3,f);}fclose(f);}
static void tick(int level){tan_frames+=1470;for(int v=0;v<6;v++){tan_voice_frame[v]=tan_frames;tan_voice_level[v]=(int16_t)level;}memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);}
static void reset_notes(void){for(int v=0;v<6;v++){tan_voice_level[v]=0;tan_note_serial[v]=0;tan_voice_frame[v]=0;}tan_plucks=tan_frames=0;}
static void verify_dots(void){
 int count=0,expected=0;for(int x=0;x<panel_width;x++)for(int y=0;y<panel_height;y++)count+=raster_pixels[(panel_width-1-x)*256+y]==DOT_BLUE;
 for(int i=0;i<dot_count;i++){
  int left=device_x[max(0,dot_x[i]-1)],right=device_x[min(320,dot_x[i]+1)],top=device_y[max(0,dot_y[i]-1)],bottom=device_y[min(160,dot_y[i]+1)];
  expected+=(right-left)*(bottom-top);for(int x=left;x<right;x++)for(int y=top;y<bottom;y++)assert(raster_pixels[(panel_width-1-x)*256+y]==DOT_BLUE);
 }
 assert(count==expected&&count>=4*dot_count);
}
static void verify_colours(void){
 int green=0,white=0;
 for(int x=0;x<panel_width;x++)for(int y=0;y<panel_height;y++){
  uint16_t p=raster_pixels[(panel_width-1-x)*256+y];if(!p||p==DOT_BLUE)continue;int r=p>>11,g=(p>>5)&63,b=p&31;
  int is_green=g>r*3+2&&g>b*3/2+2;green+=is_green;white+=tabs(g-r*2)<=2&&tabs(b-r)<=1;
  if(x<device_x[80]||x>=device_x[240]||y<device_y[36]||y>=device_y[124])assert(!is_green);
 }
 assert(green>100&&white>100);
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
 screen_init(0);unsigned max_ink=0,max_native=0;int max_diff=0;
 for(int id=0;id<ATLAS_PARTS;id++){
  assert(build(id));assert(span_count==4*dot_count);max_ink=max(max_ink,grain_count);
  char name[90];snprintf(name,sizeof name,"build/reference-%d.raw",id);FILE*f=fopen(name,"rb");assert(f);static uint8_t ref[PIXELS];assert(fread(ref,1,PIXELS,f)==PIXELS);fclose(f);
  for(int k=0;k<PIXELS;k++){int d=tabs(base[k]-ref[k]);max_diff=max(max_diff,d);assert(d<=8);}
 }
 printf("177 cached components match original geometry, max AA difference %d/255; max source ink %u; no runtime curves\n",max_diff,max_ink);
 clock_t began=clock();for(int stage=0;stage<5;stage++)for(int g=0;g<127;g++)for(int w=0;w<33;w++){
  parameters[0]=stage?stage==4?32767:stage*6554:0;parameters[1]=(int16_t)(g*32767/126);parameters[2]=(int16_t)(w*32767/32);assert(build(atlas_id(parameters)));assert(span_count==4*dot_count&&dot_count<=99);
 }
 printf("20955 control combinations, %.1f host us/geometry build\n",(double)(clock()-began)*1000000/CLOCKS_PER_SEC/20955);
 for(int width=320;width<=400;width+=width==320?56:24){
  host_width=panel_width=width;panel_height=width==320?156:width==400?198:188;map_panel(width);
  for(int stage=0;stage<5;stage++)for(int g=0;g<24;g++)for(int w=0;w<33;w++){
   int side=stage>=2&&(-100*32+w*200)>20*32?w+1:0;
   int id=atlas_lookup[(stage*24+g)*33+w]|(side<<16);assert(build(id));assert(prepare_device_cache(id));max_native=max(max_native,cache_count);assert(cache_count<MAX_CACHED_PIXELS);
  }
 }
 printf("11880 native panel/control caches bounded; largest %u/%d writes\n",max_native,MAX_CACHED_PIXELS);
 for(int width=320;width<=400;width+=width==320?56:24)for(int red=0;red<3;red++){
  reset_notes();host_width=width;parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=red==0?0:red==1?16384:32767;screen_booted=0;screen_init(0);tick(0);assert(feedback_mass==0);verify_dots();verify_colours();
  unsigned white=checksum(cache_color,cache_count*sizeof cache_color[0]),built=cache_builds,shape=geometry_builds;tan_plucks++;
  int peaks=0;unsigned mass=0;
  for(int t=0;t<90;t++){tick(0);peaks=max(peaks,particle_count);mass=max(mass,feedback_mass);verify_dots();assert(cache_builds==built&&geometry_builds==shape&&white==checksum(cache_color,cache_count*sizeof cache_color[0]));}
  if(red==0)assert(mass==0&&peaks==0&&feedback_steps==0);else assert(mass>1000&&peaks>0);
  if(red){
   static uint8_t history[FB_N];static Powder powder[BG_MAX];memcpy(history,feedback,FB_N);memcpy(powder,particles,sizeof particles);unsigned oldmass=feedback_mass;
   parameters[1]=32767;int id=atlas_id(parameters);assert(build(id));assert(feedback_mass==oldmass&&!memcmp(history,feedback,FB_N)&&!memcmp(powder,particles,sizeof particles));last_id=id;assert(prepare_device_cache(id));
   // Red edits change only the powder; never rebuild the white/blue foreground.
   unsigned before=cache_builds;parameters[3]=red==1?32767:16384;tick(0);assert(cache_builds==before);verify_dots();
   parameters[3]=red==1?16384:32767;tick(0);
   int rcount=0;for(int k=0;k<FB_N;k++)rcount+=feedback_rgb[feedback[k]]!=0;assert(rcount>0);
  }
  max_native=max(max_native,cache_count);assert(cache_count<MAX_CACHED_PIXELS);
  for(int row=width;row<400;row++)for(int y=0;y<256;y++)assert(raster_pixels[row*256+y]==0);
  if(width==320){char file[100];snprintf(file,sizeof file,"build/fluid-red-%d.ppm",red);panel_ppm(file);}
  printf("panel %d red %d: static green/white cache, %d active blue dots, %d peak grains, history %u; geometry edits preserve powder exactly\n",width,red,dot_count,peaks,mass);
  if(red){unsigned before=paint_calls;record=1;screen_update(0,23);record=0;assert(before==paint_calls);}
  for(int t=0;t<4500;t++)tick(0);assert(optical_env==0&&feedback_mass==0&&particle_count==0);
 }
 printf("max native foreground cache %u/%d pixels; old powder decays naturally\n",max_native,MAX_CACHED_PIXELS);
 // Sustained chord, maximum powder, rapid kolam edits and page reloads.
 reset_notes();host_width=400;host_heavy=0;screen_booted=0;parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=32767;screen_init(0);tick(0);
 for(int v=0;v<6;v++)tan_note_serial[v]=(uint32_t)(v+1);tan_plucks+=6;
 unsigned max_writes=0;clock_t paint_start=clock();
 for(int frame=0;frame<240;frame++){
  if(frame%5==0)parameters[1]=(int16_t)((frame*431)%32768);
  tick(32767);assert(powder_detail==4);assert(device_writes<=cache_count+FB_N*4+BG_MAX);max_writes=max(max_writes,device_writes);
  if(frame%17==0){
   unsigned m=checksum(feedback,FB_N),p=checksum(particles,sizeof particles),c=cache_builds,pm=powder_map_builds;int old_id=last_id;screen_init(0);
   assert(m==checksum(feedback,FB_N)&&p==checksum(particles,sizeof particles)&&c==cache_builds&&pm==powder_map_builds&&last_id==old_id);
  }
 }
 printf("6-string visual stress: max %u native writes/frame, %.1f host us/frame, lazy page reloads retain history and cache\n",max_writes,(double)(clock()-paint_start)*1000000/CLOCKS_PER_SEC/240);
 assert(feedback_mass>0);unsigned m=checksum(feedback,FB_N),p=checksum(particles,sizeof particles),steps_before=feedback_steps;
 record=1;for(int i=0;i<30;i++)screen_update(0,23);record=0;assert(m==checksum(feedback,FB_N)&&p==checksum(particles,sizeof particles)&&steps_before==feedback_steps);
 tick(32767);assert(feedback_steps==steps_before+1); // no catch-up loop on page return
 for(int v=0;v<6;v++)tan_note_serial[v]=0;reset_notes();host_heavy=1;tick(0);assert(powder_detail==2);host_heavy=0;tick(0);assert(powder_detail==POWDER_DETAIL);
 puts("Governor degrades powder detail only; record/hidden intervals never replay simulation backlog");
 // Fresh powder can be white; old field remains red, with a gentle curling flow.
 int64_t angular=0,radial=0;
 for(int k=0;k<FB_N;k++){
  assert(flow_weight[k]<16&&flow_weight_y[k]<16);int x=k/FB_H,y=k%FB_H,dx=x-FB_W/2,dy=y-FB_H/2;
  int vx=(x-flow_neighbour[k]/FB_H)*flow_weight[k],vy=(y-flow_neighbour_y[k]%FB_H)*flow_weight_y[k];
  angular+=(int64_t)dx*vy-(int64_t)dy*vx;radial+=(int64_t)dx*vx+(int64_t)dy*vy;
 }
 assert(angular>0&&angular>2*llabs(radial));
 for(int v=0;v<6;v++)tan_note_serial[v]=(uint32_t)(v+11);tan_plucks+=6;
 for(int i=0;i<20;i++)tick(32767);
 int white_grains=0;for(int i=0;i<bg_count;i++)white_grains+=(bg_color[i]&0x7ffu)!=0;assert(white_grains==0);
 for(int i=0;i<256;i++)assert((feedback_rgb[i]&0x7ffu)==0);
 panel_ppm("build/fluid-playing.ppm");
 for(int i=0;i<130;i++)tick(0);assert(optical_env==0);
 for(int i=0;i<bg_count;i++)assert((bg_color[i]&0x7ffu)==0);
 printf("White grains %d; ALL powder stays red; rotational flow dominates radial escape; no extra pixels\n",white_grains);

 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;for(int n=0;n<128;n++)host_env[n]=32767;parameters[3]=16384;
 audio_case(-1,1,1);audio_case(0,1,1);audio_case(1,1,1);audio_case(-1,6,0);audio_case(0,6,0);audio_case(1,6,0);
 chord_case(4,0);chord_case(4,1);chord_case(6,0);chord_case(6,1);
 puts("Thicker green/white stroke, enlarged active blue dots, retained red powder, independent strings and raised gain: passed");return 0;
}
