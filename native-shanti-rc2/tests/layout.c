#include "host.c"
static void tick(void){tan_frames+=1470;for(int v=0;v<6;v++)tan_voice_frame[v]=tan_frames;memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);}
static void ppm(const char*name){FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t c=raster_pixels[(panel_width-1-x)*256+y];unsigned char b[3]={(c>>11)*255/31,((c>>5)&63)*255/63,(c&31)*255/31};fwrite(b,1,3,f);}fclose(f);}
static int smoke_displacement(int axis,int tilt){
 flow_front=0;flow_phase=0;tilt_wind=tilt_rise=0;
 motion_sample[axis]=(int16_t)tilt;
 for(int i=0;i<12;i++){clock_ms+=66;flow_advance(32767);}
 memset(field,0,sizeof field);
 field[flow_front][15*FW+20]=240;
 clock_ms+=66;flow_advance(32767);
 motion_sample[axis]=0;
 int moment=0;
 for(int y=12;y<=16;y++)for(int x=18;x<=22;x++)
  moment+=field[flow_front][y*FW+x]*(axis==0?x-20:y-14);
 return moment;
}
int main(void){screen_init(0);unsigned max_pixels=0;int checks=0;
 for(int k=0;k<4;k++){
  parameters[k]=16384;
  assert(ENGINE_tanpura.input(OP1_ENG_T1,OP1_ENG_TURN,k,OP1_ENG_DETENT/2)&&parameters[k]==16384);
  assert(ENGINE_tanpura.input(OP1_ENG_T1,OP1_ENG_TURN,k,OP1_ENG_DETENT/2)&&parameters[k]==17377);
  ENGINE_tanpura.input(OP1_ENG_T1,OP1_ENG_TURN,k,3*OP1_ENG_DETENT);
  assert(parameters[k]==20356);
  shift_held=1;
  ENGINE_tanpura.input(OP1_ENG_T1,OP1_ENG_TURN,k,-OP1_ENG_DETENT);
  assert(parameters[k]==20025);
  shift_held=0;
  parameters[k]=32500;
  ENGINE_tanpura.input(OP1_ENG_T1,OP1_ENG_TURN,k,OP1_ENG_DETENT);
  assert(parameters[k]==32767);
 }
 puts("All four encoders: normal, Shift fine adjustment, accelerated delta, and endpoint clamp.");
 const int widths[3]={320,376,400};
 for(int j=0;j<3;j++){int w=widths[j];host_width=w;set_panel(w);
  assert(abs(pxq(160*256)-w*128)<=8);assert(abs(pyq(80*256)-panel_height*128)<=1);
  for(int bank=0;bank<KOLAM_SUPPORTS*7;bank++)for(int choice=0;choice<recipe_counts[bank];choice++){
   assert(build_geometry(bank*24+choice));assert(span_count<MAX_SPANS&&dot_count<=81);
   for(int v=0;v<2;v++){memset(raster_pixels,0,sizeof raster_pixels);build_cache(0,&raster,v?99:0);value_cache(&raster,v?99:0);assert(grains_visible==(v?99:0));max_pixels=max(max_pixels,cache_count);assert(cache_count<MAX_CACHE&&value_count<MAX_VALUE_CACHE);}
   checks++;
  }
 }
 /* Every visible point survives a clockwise blue step, at every white stage. */
 for(int white=0;white<7;white++){int previous[81]={0};for(int support=0;support<KOLAM_SUPPORTS;support++){
  assert(generate_geometry((support*7+white)*24));int current[81]={0};
  for(int d=0;d<dot_count;d++)current[((dot_y[d]-16)/16)*9+(dot_x[d]-96)/16]=1;
  for(int i=0;i<81;i++){assert(!previous[i]||current[i]);previous[i]=current[i];}
 }}
 parameters[0]=32767;parameters[1]=14745;parameters[2]=32767;parameters[3]=32767;tick();
 unsigned built=geometry_builds;for(int i=0;i<100;i++)tick();assert(built==geometry_builds);
 unsigned caches=cache_builds;for(int i=0;i<10;i++){parameters[0]=(int16_t)(32767-i*200);tick();}assert(caches==cache_builds&&geometry_builds==built);
 for(int v=0;v<6;v++){tan_note_serial[v]=v+1;tan_voice_level[v]=32767;}
 for(int i=0;i<160;i++){if(i%21==0)parameters[1]=(int16_t)((i*319)%32768);tick();}
 assert(smoke_count>200&&smoke_steps>50);ppm("build/native-raster-smoke.ppm");
 unsigned step=smoke_steps,geom=geometry_builds;record=1;for(int i=0;i<20;i++)tick();record=0;assert(smoke_steps==step&&geometry_builds==geom);tick();
 assert(smoke_displacement(0,8192)<smoke_displacement(0,0));
 assert(smoke_displacement(0,-8192)>smoke_displacement(0,0));
 assert(smoke_displacement(1,-8192)>0);
 assert(smoke_displacement(1,8192)<0);
 puts("Synthetic tilt bends the smoke left/right and changes its rise.");
 printf("%d native configurations across 3 raster grids; max cached pixels %u; centred grid; cumulative points; 0..99 fixed rice; six-note smoke and page skipping passed.\n",checks,max_pixels);
 return 0;
}
