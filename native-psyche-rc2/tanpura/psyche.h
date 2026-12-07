/* Sparse Moire Psyche. Q16 phases and Q15 amplitudes; no runtime floats.
 * Static polar/diagonal phases are built once per control/shape change.
 * Optical field: 64 x 32 cells, ink lookup only, <=384 background grains. */
#define FIELD_CELLS 2048
#define BG_MAX 384
typedef struct{uint16_t radial,diagonal,cross;int16_t sin4,cos4;} FieldCell;
static FieldCell field_cells[FIELD_CELLS];
static uint8_t field_level[FIELD_CELLS];
static uint16_t grain_cell[MAX_GRAINS],bg_pixel[BG_MAX];
static uint8_t bg_value[BG_MAX];static int bg_count;
static int optical_env,base_q=13107,heat_q,last_ink=-1;
static int16_t field_blue=-1,field_green=-1,field_white=-1;
static uint16_t vibration_pixel[256];static int vibration_count;
static int wave16(unsigned p){unsigned a=(p&65535u)>>6;return rg_sine[a];}
static int screen_bipolar(int v){return tclamp(v*2-32768,-32767,32767);}
static void ink_palette(int red){
 int r=screen_bipolar(red);base_q=r<0?13107+tq(r,9175):13107+tq(r,19660);
 heat_q=tclamp((r-21299)*32767/11468,0,32767);
 for(int v=0;v<256;v++){int g=tq(v,32767-tq(heat_q,28508)),b=tq(v,32767-tq(heat_q,28835));rgb[v]=(uint16_t)(((v>>3)<<11)|((g>>2)<<5)|(b>>3));}
 last_ink=red;
}
static void prepare_field(void){
 int blue=tan_controls[0],green=tan_controls[1],white=tan_controls[2];
 if(field_blue==blue&&field_green==green&&field_white==white)return;
 field_blue=blue;field_green=green;field_white=white;
 /* radian factors expressed in turns/65536, rounded only at this cache step. */
 int radial=1460-tq(blue,626),cross=834+tq(white,417);
 for(int cy=0;cy<32;cy++)for(int cx=0;cx<64;cx++){
  int x=cx*5+2-160,y=cy*5+2-80,r2=x*x+y*y,r=sqrt_i((unsigned)r2);FieldCell*f=&field_cells[cy*64+cx];
  f->radial=(uint16_t)(r*radial);f->diagonal=(uint16_t)((x+y)*730);f->cross=(uint16_t)((x-y)*cross);
  int64_t xx=x*x,yy=y*y,den=(int64_t)r2*r2;
  f->sin4=den?(int16_t)tclamp((int)(4ll*x*y*(xx-yy)*32767/den),-32767,32767):0;
  f->cos4=den?(int16_t)tclamp((int)((xx*xx-6*xx*yy+yy*yy)*32767/den),-32767,32767):32767;
 }
}
static void index_field(void){for(unsigned i=0;i<grain_count;i++){unsigned k=grain_index[i],y=(k*52429u)>>24,x=k-y*320;grain_cell[i]=(uint16_t)((y/5)*64+x/5);}}
static int optical_target(void){
 int target=0;for(int v=0;v<6;v++)if((uint32_t)(tan_frames-tan_voice_frame[v])<8820u)target=max(target,tan_voice_level[v]);
 return tclamp(target,0,32767);
}
static void update_field(void){
 int target=optical_target();optical_env+=tq(target-optical_env,target>optical_env?5243:1147);if(target==0&&optical_env<24)optical_env=0;
 prepare_field();bg_count=0;
 unsigned time=(unsigned)clock_ms,slow=(unsigned)((uint64_t)time*1147/1000),a=(unsigned)((uint64_t)time*9387/1000),b=(unsigned)((uint64_t)time*7301/1000),c=(unsigned)((uint64_t)time*6258/1000);
 int slow_s=wave16(slow),slow_c=wave16(slow+16384),warp=10430+tq(tan_controls[1],20861);
 for(int i=0;i<FIELD_CELLS;i++){
  FieldCell*f=&field_cells[i];int twist=tq(f->sin4,slow_c)+tq(f->cos4,slow_s);
  int z=wave16((unsigned)(f->radial-a+tq(twist,warp)))+wave16(f->diagonal+b)+tq(wave16(f->cross-c+16384),14745);
  int h=tclamp(16384+(int)((int64_t)z*6687/32768),0,32767);field_level[i]=(uint8_t)(tq(h,h)>>7);
  if(optical_env>0&&h>16384&&bg_count<BG_MAX){unsigned threshold=hash((unsigned)i+721u)&32767u;int probability=tq(tq(h-16384,optical_env),37683);if(threshold<(unsigned)probability){int x=(i%64)*5+2,y=(i/64)*5+2;bg_pixel[bg_count]=(uint16_t)(y*320+x);bg_value[bg_count++]=(uint8_t)tclamp(25+tq(tq(h,optical_env),110),0,150);}}
 }
}
static void vibrate_local(void){
 vibration_count=0;if(heat_q<=0)return;
 for(int j=0;j<4&&span_count;j++){
  Span*s=&spans[(j*17+3)%span_count];if(s->curve)continue;int dx=s->dx-s->ax,dy=s->dy-s->ay,len=sqrt_i((unsigned)(dx*dx+dy*dy));if(len<6*256)continue;
  for(int n=0;n<=12;n++){
   int t=205+n*614/12,x=s->ax+dx*t/1024,y=s->ay+dy*t/1024;
   int envelope=wave16((unsigned)n*32768/12),wave=wave16((unsigned)n*131072/12-(unsigned)((uint64_t)(unsigned)clock_ms*177328/1000)+j*9911);
   int displacement=tq(tq(envelope,wave),tq(heat_q,179));int xx=x-dy*displacement/len,yy=y+dx*displacement/len;
   int original=(y>>8)*320+(x>>8);if(original>=0&&original<PIXELS&&owner[original]==s->path)image[original]=0;
   int px=xx>>8,py=yy>>8;if(px>0&&px<319&&py>0&&py<159&&vibration_count<256){int k=py*320+px;image[k]=(uint8_t)tq(255,base_q);vibration_pixel[vibration_count++]=(uint16_t)k;}
  }
 }
}
static void paint_psyche(void){
 paint_calls++;visited_grains=0;
 for(int i=0;i<vibration_count;i++){int k=vibration_pixel[i];if(!base[k])image[k]=0;}
 update_field();
 for(unsigned i=0;i<grain_count;i++){
  int k=grain_index[i],glow=tq((32767-base_q),tq(field_level[grain_cell[i]]*128,optical_env));image[k]=(uint8_t)tclamp(tq(base[k],base_q+glow),0,255);
 }
 vibrate_local();for(int i=0;i<dot_count;i++)image[dot_y[i]*320+dot_x[i]]=255;
}
