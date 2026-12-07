/* Rituel + Reserve: fixed 9x9 lattice and owner-edited Figma 16:9460.
 * Rasterise curves and lettering offline; native draw only replays sparse pixels.
 * Audio/T2 and six independent strings are unchanged from RC9c. */
#include "tanpura.h"
#include "rituel_assets.h"
#include "sine.h"
#define PIXELS 51200
#define MAX_CACHED_PIXELS 32768
#define DOT_BLUE 0x543au
#define DOT_GREEN 0x1ed1u
static uint16_t scene[PIXELS],gray[16],blue[16],green[16],reds[256];
static uint32_t cache_position[MAX_CACHED_PIXELS];
static uint16_t cache_color[MAX_CACHED_PIXELS],device_x[321],device_y[161];
static unsigned cache_count,cache_builds,geometry_builds,device_writes,record_skips;
static int panel_width=400,panel_height=198,map_width,map_height,last_id=-1,last_grains=-1,cached_id=-1;
static int screen_booted,clock_ms,optical_env,last_red=-1,current_shape,grain_amount;
static uint32_t gui_remainder,optical_serial[6];
static int note_started[6],dot_count;
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static uint16_t tint(uint16_t c,int v){return (uint16_t)((((c>>11)*v/255)<<11)|((((c>>5)&63)*v/255)<<5)|((c&31)*v/255));}
static int atlas_id(const int16_t*k){int stage=min(4,(int)k[1]*5/32768),style=min(23,(int)k[2]*24/32768);return rit_lookup[stage*24+style];}
static void disk(int x,int y,int role,int radius){
 /* Coverage masks are generated once; dots remain round at native resolution. */
 static const uint8_t small[16]={0,4,4,0,4,15,15,4,4,15,15,4,0,4,4,0};
 static const uint8_t active[16]={1,8,8,1,8,15,15,8,8,15,15,8,1,8,8,1};
 const uint16_t*pal=role==1?green:blue;const uint8_t*cover=radius?active:small;
 for(int dy=0;dy<4;dy++)for(int dx=0;dx<4;dx++){int a=cover[dy*4+dx],xx=x+dx-2,yy=y+dy-2;if(a&&xx>=0&&xx<320&&yy>=0&&yy<160)scene[yy*320+xx]=pal[a];}
}
static void digit(int d,int left){if(d<0||d>9)return;const uint8_t*src=rit_digits+d*25*43;for(int y=0;y<43;y++)for(int x=0;x<25;x++){int a=src[y*25+x];if(a)scene[(103+y)*320+left+x]=blue[a];}}
static void pyramid(int n){
 grain_amount=n;int rows=0;while(rows*(rows+1)/2<n)rows++;
 int rest=n;for(int row=0;row<rows;row++){int count=min(rows-row,rest);rest-=count;for(int col=0;col<count;col++){
  int x=54+(2*col+1-count)*31/20,y=57-row*22/10;
  /* 1.4px rice grains, rounded and stationary. */
  scene[y*320+x]=blue[15];scene[y*320+x+1]=blue[5];scene[(y+1)*320+x]=blue[5];
 }}
 if(n>=10){digit(n/10,24);digit(n%10,53);}else digit(n,39);
}
static int build(int id,int grains){
 if((unsigned)id>=RIT_SHAPES)return 0;for(int k=0;k<PIXELS;k++)scene[k]=0;
 for(unsigned i=0;i<RIT_STATIC_COUNT;i++)scene[rit_static[i*2]]=rit_static[i*2+1];
 const uint8_t*m=rit_meta+id*4;const uint16_t*map=rit_maps+rit_offsets[id];
 for(int by=0;by<m[3];by++)for(int bx=0;bx<m[2];bx++){
  unsigned tile=*map++;if(!tile)continue;const uint8_t*p=rit_tiles+tile*32;
  for(int y=0;y<8;y++)for(int x=0;x<8;x++){int nib=y*8+x,v=(p[nib>>1]>>((nib&1)?0:4))&15;if(v)scene[((m[1]+by)*8+y)*320+(m[0]+bx)*8+x]=gray[v];}
 }
 for(int row=0;row<9;row++)for(int col=0;col<9;col++)if(rit_grid[id*81+row*9+col])disk(96+col*16,16+row*16,0,0);
 dot_count=rit_pinmeta[id*2+1];const uint16_t*p=rit_pins+rit_pinmeta[id*2];
 for(int i=0;i<dot_count;i++){int k=p[i],y=k/320,x=k-y*320;disk(x,y,1,1);}
 pyramid(grains);current_shape=id;geometry_builds++;cached_id=-1;return 1;
}
static void map_panel(int width){
 if(map_width==width&&map_height==panel_height)return;map_width=width;map_height=panel_height;cached_id=-1;
 int scale=min(width*65536/320,panel_height*65536/160),ox=(width*65536-320*scale)/2,oy=(panel_height*65536-160*scale)/2;
 for(int x=0;x<=320;x++)device_x[x]=(uint16_t)tclamp((ox+x*scale+32768)/65536,0,width);
 for(int y=0;y<=160;y++)device_y[y]=(uint16_t)tclamp((oy+y*scale+32768)/65536,0,panel_height);
}
static int prepare_device_cache(int id){
 if(cached_id==id)return 1;cache_count=0;
 for(int y=0;y<160;y++)for(int x=0;x<320;x++){uint16_t c=scene[y*320+x];if(!c)continue;
  for(int xx=device_x[x];xx<device_x[x+1];xx++)for(int yy=device_y[y];yy<device_y[y+1];yy++){
   if(cache_count>=MAX_CACHED_PIXELS)return 0;cache_position[cache_count]=(unsigned)(panel_width-1-xx)*256u+(unsigned)yy;cache_color[cache_count++]=c;
  }
 }cached_id=id;cache_builds++;return 1;
}
static void pixel(uint16_t*p,int x,int y,uint16_t c){if(!c||x<0||x>=320||y<0||y>=160)return;for(int xx=device_x[x];xx<device_x[x+1];xx++)for(int yy=device_y[y];yy<device_y[y+1];yy++){p[(panel_width-1-xx)*256+yy]=c;device_writes++;}}
static void red_palette(int knob){
 for(int a=0;a<256;a++){int v=a*knob/32767;reds[a]=(uint16_t)(((v*30/255)<<11)|((v*13/255)<<5)|(v*11/255));}last_red=knob;
}
static void draw_om(uint16_t*p,int dx,int dy,int gain,int ghost){
 for(unsigned i=0;i<RIT_RED_COUNT;i++){int k=rit_red[i*2],y=k/320,x=k-y*320;if(ghost&&y>90)continue;int a=rit_red[i*2+1]*gain/255;pixel(p,x+dx,y+dy,reds[tclamp(a,0,255)]);}
}
static void present(uint16_t*p,int red){
 device_writes=0;
 /* Restrained Om echoes and a living flame: bounded sparse sprites, no full-screen smoke. */
 if(red){for(int v=0;v<6;v++){int age=clock_ms-note_started[v];if(age<0||age>4000)continue;int gain=(4000-age)*red/32767*24/4000;if(gain>0)draw_om(p,2+age/850,-age/1700,gain,1);}
  int wave=rg_sine[(clock_ms/10)&1023];int gain=tclamp(208+tq(wave,12)+optical_env*35/32767,0,255);draw_om(p,0,0,gain,0);
 }
 for(unsigned i=0;i<cache_count;i++)p[cache_position[i]]=cache_color[i];device_writes+=cache_count;
}
static void screen_init(void*scr){
 (void)scr;for(int k=0;k<4;k++)op1_engine_knob_steps(&ENGINE_tanpura.voice,k,127);if(screen_booted)return;screen_booted=1;
 for(int i=0;i<16;i++){gray[i]=tint(0xffffu,i*17);blue[i]=tint(DOT_BLUE,i*17);green[i]=tint(DOT_GREEN,i*17);}
 for(int v=0;v<6;v++)note_started[v]=-20000;last_id=last_grains=cached_id=-1;map_width=map_height=0;clock_ms=0;gui_remainder=0;
}
static void screen_update(void*scr,int dt){
 int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);for(int i=0;i<4;i++)tan_controls[i]=k[i];
 uint32_t elapsed=(uint32_t)tclamp(dt,0,6890)*64000u+gui_remainder;clock_ms+=(int)(elapsed/44100u);gui_remainder=elapsed%44100u;
 int target=0;for(int v=0;v<6;v++){if(optical_serial[v]!=tan_note_serial[v]){optical_serial[v]=tan_note_serial[v];note_started[v]=clock_ms;}if((uint32_t)(tan_frames-tan_voice_frame[v])<256u)target=max(target,tan_voice_level[v]);}
 optical_env+=(target-optical_env)/4;int id=atlas_id(k),n=((int)k[0]*45+16383)/32767;
 void*raster=op1_raster();int width=op1_panel_rows(raster);if(width!=320&&width!=376&&width!=400)return;panel_width=width;panel_height=width==320?156:width==400?198:188;
 op1_screen_hash(scr,(uint32_t)id+1);op1_screen_hash(scr,(uint32_t)n);op1_screen_hash(scr,(uint32_t)width);op1_screen_hash(scr,(uint32_t)k[3]);op1_screen_hash(scr,k[3]?(uint32_t)(clock_ms/33):0);op1_screen_hash(scr,tan_plucks);
 if(!op1_raster_live(raster)){record_skips++;return;}
 if(id!=last_id||n!=last_grains){if(!build(id,n))return;last_id=id;last_grains=n;}
 map_panel(width);if(!prepare_device_cache(id*46+n))return;if(last_red!=k[3])red_palette(k[3]);present(*(uint16_t**)raster,k[3]);
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
