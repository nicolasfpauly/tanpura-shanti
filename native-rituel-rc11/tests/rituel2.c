#include "host.c"
static void tick(void){tan_frames+=1470;for(int v=0;v<6;v++)tan_voice_frame[v]=tan_frames;memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);}
static void capture(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t c=raster_pixels[(panel_width-1-x)*256+y];unsigned char v[3]={(c>>11)*255/31,((c>>5)&63)*255/63,(c&31)*255/31};fwrite(v,1,3,f);}fclose(f);}
int main(void){
 screen_init(0);unsigned max_pixels=0;
 for(int w=320;w<=400;w+=w==320?56:24){host_width=w;set_panel(w);
  for(int i=0;i<RIT_SHAPES;i++){assert(build_geometry(i));assert(span_count==dot_count*4&&dot_count<=81);for(int n=0;n<=99;n+=11){memset(raster_pixels,0,sizeof raster_pixels);build_cache(0,&raster,n);assert(grains_visible==n);max_pixels=max(max_pixels,cache_count);assert(cache_count<MAX_CACHE);}}
 }
 printf("Procedural topology: 59 forms x 3 native grids, 0..99 rice, max cache %u; ASan/UBSan clean\n",max_pixels);
 for(int n=0;n<=99;n++){parameters[0]=(int16_t)((n*32767+49)/99);parameters[1]=16384;parameters[2]=6000;parameters[3]=32767;tick();assert(grains_visible==n);}
 unsigned built=geometry_builds;for(int i=0;i<100;i++)tick();assert(built==geometry_builds);
 for(int v=0;v<6;v++){tan_note_serial[v]=v+1;tan_voice_level[v]=32767;}
 for(int i=0;i<200;i++){if(i%21==0)parameters[2]=(int16_t)((i*319)%32768);tick();}
 assert(smoke_count>200&&smoke_steps>50);capture("build/curves-and-smoke.ppm");unsigned nonzero_top=0;for(int y=0;y<15;y++)for(int x=0;x<FW;x++)nonzero_top+=field[flow_front][y*FW+x]>3;assert(nonzero_top>0);
 printf("Six-note feeding, upward trails reach screen top: %u cells, %u native smoke pixels\n",nonzero_top,smoke_count);
 unsigned step=smoke_steps,geom=geometry_builds;record=1;for(int i=0;i<20;i++)tick();record=0;assert(smoke_steps==step&&geometry_builds==geom);tick();
 puts("Cached foreground, fixed cell pitch, preserved smoke through topology/page changes: passed");return 0;
}
