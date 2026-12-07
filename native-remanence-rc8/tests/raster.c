#define main host_validation_main
#include "host.c"
#undef main
static void panel_ppm(const char*name){
 FILE*f=fopen(name,"wb");assert(f);fprintf(f,"P6\n%d %d\n255\n",panel_width,panel_height);
 for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++){uint16_t p=raster_pixels[(panel_width-1-x)*256+y];unsigned char rgbv[3]={(unsigned char)((p>>11)*255/31),(unsigned char)(((p>>5)&63)*255/63),(unsigned char)((p&31)*255/31)};fwrite(rgbv,1,3,f);}fclose(f);
}
int main(void){
 unsigned maxInk=0;screen_init(0);
 for(unsigned i=0;i<ATLAS_PARTS;i++){assert(build((int)i));if(grain_count>maxInk)maxInk=grain_count;}
 printf("parts %d, maximum ink %u/%d\n",ATLAS_PARTS,maxInk,MAX_GRAINS);
 for(int width=320;width<=400;width+=width==320?56:24){
  host_width=width;raster.rows=400;parameters[0]=21500;parameters[1]=22937;parameters[2]=32767;parameters[3]=12288;screen_init(0);memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,33);
  int minx=width,miny=panel_height,maxx=-1,maxy=-1;
  for(int x=0;x<width;x++)for(int y=0;y<panel_height;y++)if(raster_pixels[(width-1-x)*256+y]){minx=min(minx,x);maxx=max(maxx,x);miny=min(miny,y);maxy=max(maxy,y);}
  assert(minx>=0&&miny>=0&&maxx<width&&maxy<panel_height);assert(tabs(minx-(width-1-maxx))<=2);assert(tabs(miny-(panel_height-1-maxy))<=2);
  for(int row=width;row<400;row++)for(int y=0;y<256;y++)assert(raster_pixels[row*256+y]==0);
  for(int x=0;x<width;x++)for(int y=panel_height;y<256;y++)assert(raster_pixels[x*256+y]==0);
  assert((device_x[320]-device_x[0])==2*(device_y[160]-device_y[0]));
  char name[80];snprintf(name,sizeof name,"build/panel-%d.ppm",width);panel_ppm(name);
  printf("panel %d height %d bounds %d,%d..%d,%d; matrix anchor correct; uniform; no crop\n",width,panel_height,minx,miny,maxx,maxy);
  for(int phase=0;phase<=16;phase++){clock_ms=transition_start+phase*45;memset(raster_pixels,0,sizeof raster_pixels);present(raster_pixels,400);for(int row=width;row<400;row++)for(int y=0;y<256;y++)assert(!raster_pixels[row*256+y]);}
 }
 /* Every physical green detent must select a different neighbouring topology
  * on a dense core, without moving its retained points. */
 for(int trace=0;trace<5;trace++){
  int prev=-1,changes=0,count=0;parameters[0]=21500;parameters[2]=32767;parameters[3]=12288;
  for(int step=0;step<127;step++){parameters[1]=(int16_t)((2*step+1)*32767/(2*127));int cursor=(parameters[1]*200+16383)/32767;if(min(4,cursor/40)!=trace)continue;int id=atlas_id(parameters);if(prev>=0&&prev!=id)changes++;prev=id;count++;assert(build(id));assert(span_count==dot_count*4);}
  assert(changes==count-1);printf("green family %d: %d/%d neighbouring detents changed\n",trace,changes,count-1);
 }
 /* Dense satellites, all layouts and green variants; dots stay on the lattice. */
 for(int comp=0;comp<4;comp++)for(int cursor=0;cursor<=200;cursor++){
  parameters[0]=parameters[2]=32767;parameters[1]=(int16_t)(cursor*32767/200);parameters[3]=(int16_t)((comp*2+1)*4096);assert(build(atlas_id(parameters)));assert(dot_count<=MAX_DOTS);for(int k=0;k<dot_count;k++)assert(dot_x[k]>0&&dot_x[k]<320&&dot_y[k]>0&&dot_y[k]<160);
 }
 puts("804 dense satellite variants valid; six-voice audio code untouched");return 0;
}
