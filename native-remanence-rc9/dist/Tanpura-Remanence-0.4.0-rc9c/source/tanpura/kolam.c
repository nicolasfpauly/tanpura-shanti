/* Native fluid renderer: pre-rasterised 8x8 kolam elements and cached panel writes.
 * Topology/coverage comes from the validated v42/v45 catalogue (Kolam Maker MIT).
 * Geometry selection never resets the note-driven powder history. */
#include "tanpura.h"
#include "atlas.h"
#include "raster_atlas.h"
#include "sine.h"
#define PIXELS (320*160)
#define MAX_DOTS 131
#define MAX_SPANS 524
#define MAX_GRAINS 32768
#define MAX_CACHED_PIXELS 49152
#define DOT_BLUE 0x2b11u /* quieter blue: RGB565 (41,97,140) */
#define DOT_GREEN 0x47e8u
#define DOT_WHITE 0xffffu
static uint8_t base[PIXELS];
static uint16_t grain_index[MAX_GRAINS],grain_count,rgb[256],device_x[321],device_y[161];
static uint32_t cache_position[MAX_CACHED_PIXELS];static uint16_t cache_color[MAX_CACHED_PIXELS];
static unsigned cache_count,cache_builds,geometry_builds,decoded_tiles,device_writes,paint_calls,record_skips;
static int16_t dot_x[MAX_DOTS],dot_y[MAX_DOTS];
static uint8_t active_pins[171];
static uint16_t pin_blue[256],pin_green[256];
static int cols,rows,dot_count,span_count,path_count,last_id=-1,cached_id=-1,map_width,map_height;
static int screen_booted,framed_core,core_dot_count;
static int panel_width=400,panel_height=198,clock_ms;static uint32_t gui_remainder;
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static unsigned hash(unsigned x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;return x^(x>>16);}
static int sqrt_i(unsigned n){unsigned x=0,bit=1u<<30;while(bit>n)bit>>=2;while(bit){if(n>=x+bit){n-=x+bit;x=(x>>1)+bit;}else x>>=1;bit>>=2;}return (int)x;}
static int smooth(int u){u=tclamp(u,0,32767);return tq(tq(u,u),98304-2*u);}
static int atlas_id(const int16_t*k){
 int stage=min(4,(int)k[0]*5/32768),g=(int)k[1]*2-32768;
 int style=g<=-8192?((g+32768)*4+12288)/24576:4+((g+8192)*19+20480)/40960;
 int white=((int)k[2]*32+16383)/32767,core=atlas_lookup[(stage*24+min(23,style))*33+white];
 int side=stage>=2&&(-100*32+white*200)>20*32?white+1:0;return core|(side<<16);
}
static int component(int id,int centre){
 if((unsigned)id>=ATLAS_PARTS)return 0;
 const uint16_t*m=raster_meta+id*7;int x0=m[0]*8+centre-160,y0=m[1]*8,w=m[2],h=m[3];
 const uint8_t*map=raster_maps+raster_offsets[id];
 for(int by=0;by<h;by++)for(int bx=0;bx<w;bx++){
  unsigned tile=*map++;if(!tile)continue;decoded_tiles++;const uint8_t*p=raster_tiles+tile*32;
  for(int y=0;y<8;y++)for(int x=0;x<8;x++){
   int nib=y*8+x,v=(p[nib>>1]>>((nib&1)?0:4))&15;if(!v)continue;
   int px=x0+bx*8+x,py=y0+by*8+y;if(px<0||px>=320||py<0||py>=160||grain_count>=MAX_GRAINS)return 0;
   int k=py*320+px;if(base[k])return 0; // reserved components must never touch
   base[k]=(uint8_t)(v*17);grain_index[grain_count++]=(uint16_t)k;
  }
 }
 const uint8_t*a=atlas_data+atlas_offsets[id];int mask=a[0]|a[1]<<8;const uint8_t*c=atlas_mask_data+atlas_mask_offsets[mask];cols=c[0];rows=c[1];c+=2;
 if(centre==160)framed_core=cols==9&&rows==9&&(c[0]&(1u<<2))&&!(c[0]&1u);
 int before=dot_count;for(int y=0;y<rows;y++)for(int x=0;x<cols;x++)if(c[(y*cols+x)>>3]&(1u<<((y*cols+x)&7))){
  if(dot_count>=MAX_DOTS)return 0;dot_x[dot_count]=(int16_t)(centre+(2*x+1-cols)*8);dot_y[dot_count++]=(int16_t)(80+(2*y+1-rows)*8);
 }
 if(dot_count-before!=m[4])return 0;span_count+=m[5];path_count+=m[6];return 1;
}
static void index_field(void);
static int build(int id){
 for(unsigned i=0;i<grain_count;i++)base[grain_index[i]]=0;
 grain_count=0;span_count=dot_count=path_count=0;decoded_tiles=0;
 int core=id&65535,side=id>>16;
 if(!component(core,160))return 0;core_dot_count=dot_count;
 if(side&&(!component(atlas_left[side-1],48)||!component(atlas_right[side-1],272)))return 0;
 index_field();cached_id=-1;geometry_builds++;
 return span_count==4*dot_count;
}
/* Same owner-approved RC2 framing: fixed uniform scale, never a matrix zoom. */
static void map_panel(int width){
 if(map_width==width&&map_height==panel_height)return;map_width=width;map_height=panel_height;cached_id=-1;
 int fit=min(width,panel_height*2),scale=(fit*65536/320)*41/40;
 int ox=(width*65536-320*scale)/2-2*(fit*65536/320),oy=(panel_height*65536-160*scale)/2-4*(fit*65536/320);
 for(int x=0;x<=320;x++)device_x[x]=(uint16_t)tclamp((ox+x*scale+32768)/65536,0,width);
 for(int y=0;y<=160;y++)device_y[y]=(uint16_t)tclamp((oy+y*scale+32768)/65536,0,panel_height);
}
static int cache_add(unsigned position,uint16_t color){
 if(cache_count>=MAX_CACHED_PIXELS)return 0;cache_position[cache_count]=position;cache_color[cache_count++]=color;return 1;
}
static int prepare_device_cache(int id){
 if(cached_id==id)return 1;cache_count=0;
 for(unsigned i=0;i<grain_count;i++){
  int k=grain_index[i],y=((k>>6)*205)>>10,x=k-y*320;uint16_t color=rgb[base[k]];
  for(int xx=device_x[x];xx<device_x[x+1];xx++)for(int yy=device_y[y];yy<device_y[y+1];yy++)if(!cache_add((unsigned)(panel_width-1-xx)*256u+(unsigned)yy,color))return 0;
 }
 /* Fixed lattice, colour indicates ownership. Active frame/satellite pins are white; inactive lattice pins are blue.
  * Antialiased disks replace square patches; there is no black cutout layer. */
 for(int row=0;row<9;row++)for(int col=0;col<19;col++){
  int x=16+col*16,y=16+row*16;int owner=active_pins[row*19+col];uint16_t color=owner==2?DOT_GREEN:owner==1?DOT_WHITE:DOT_BLUE;
  static const uint8_t coverage[36]={0,73,176,176,73,0,73,254,255,255,254,73,176,255,255,255,255,176,176,255,255,255,255,176,73,254,255,255,254,73,0,73,176,176,73,0};
  const uint16_t*palette=color==DOT_GREEN?pin_green:color==DOT_WHITE?rgb:pin_blue;
  for(int dy=-3;dy<3;dy++)for(int dx=-3;dx<3;dx++){
   int alpha=coverage[(dy+3)*6+dx+3];if(!alpha)continue;
   uint16_t packed=palette[alpha];
   for(int xx=device_x[x+dx];xx<device_x[x+dx+1];xx++)for(int yy=device_y[y+dy];yy<device_y[y+dy+1];yy++)
    if(!cache_add((unsigned)(panel_width-1-xx)*256u+(unsigned)yy,packed))return 0;
  }
 }
 cached_id=id;cache_builds++;return 1;
}
#include "psyche.h"
static void present(uint16_t*pixels){
 device_writes=0;
 draw_smoke(pixels);
 for(unsigned i=0;i<cache_count;i++)pixels[cache_position[i]]=cache_color[i];device_writes+=cache_count;
}
static void screen_init(void *scr){
 (void)scr;
 op1_engine_knob_steps(&ENGINE_tanpura.voice,0,33);op1_engine_knob_steps(&ENGINE_tanpura.voice,1,127);
 op1_engine_knob_steps(&ENGINE_tanpura.voice,2,33);op1_engine_knob_steps(&ENGINE_tanpura.voice,3,33);
 /* Lazy page reloads must not reset powder or rebuild the panel tables. */
 if(screen_booted)return;screen_booted=1;
 last_id=cached_id=-1;clock_ms=0;gui_remainder=0;map_width=map_height=0;grain_count=dot_count=cache_count=0;
 optical_env=0;last_ink=-1;feedback_reset();
 for(int v=0;v<256;v++){
  rgb[v]=(uint16_t)(((v>>3)<<11)|((v>>2)<<5)|(v>>3));
  pin_blue[v]=(uint16_t)(((((DOT_BLUE>>11)*v+127)>>8)<<11)|(((((DOT_BLUE>>5)&63)*v+127)>>8)<<5)|(((DOT_BLUE&31)*v+127)>>8));
  pin_green[v]=(uint16_t)(((((DOT_GREEN>>11)*v+127)>>8)<<11)|(((((DOT_GREEN>>5)&63)*v+127)>>8)<<5)|(((DOT_GREEN&31)*v+127)>>8));
 }
 for(int k=0;k<PIXELS;k++)base[k]=0;

}
static void screen_update(void *scr,int dt){
 int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);for(int z=0;z<4;z++)tan_controls[z]=k[z];
 uint32_t elapsed=(uint32_t)tclamp(dt,0,6890)*64000u+gui_remainder;clock_ms+=(int)(elapsed/44100u);gui_remainder=elapsed%44100u;
 poll_optical_notes();int id=atlas_id(k);void*raster=op1_raster();int width=op1_panel_rows(raster);if(width!=320&&width!=376&&width!=400)return;
 panel_width=width;panel_height=width==320?156:width==400?198:188;
 int moving=k[3]!=0,tick=moving?clock_ms/33:0;
 op1_screen_hash(scr,(uint32_t)(id+1));op1_screen_hash(scr,(uint32_t)width);op1_screen_hash(scr,(uint32_t)k[3]);op1_screen_hash(scr,tan_plucks);op1_screen_hash(scr,(uint32_t)tick);
 if(!op1_raster_live(raster)){record_skips++;return;}
 if(last_ink!=k[3])ink_palette(k[3]);
 if(id!=last_id){if(!build(id))return;last_id=id;}
 map_panel(width);map_smoke();if(!prepare_device_cache(id))return;
 paint_psyche();uint16_t*pixels=*(uint16_t**)raster;present(pixels);
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
