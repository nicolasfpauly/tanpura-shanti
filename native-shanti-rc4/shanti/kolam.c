/* Native stock lettering and vector UI; original procedural kolam topology.
 * Curves rasterise ON CHANGE at the actual device grid, never by enlarging a bitmap.
 * Shanti audio keeps six independent voices and the native T2 envelope. */
#include "tanpura.h"
#include "sine.h"
#include "native_ui.h"
#include "om.h"
#define MAX_NATIVE (400*200)
#define MAX_CACHE 32768
#define MAX_VALUE_CACHE 4096
#define FW 42
#define FH 80
#define FN (FW*FH)
#define SMOKE_MAX 18000
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
#include "geometry.h"
static uint8_t coverage[MAX_NATIVE],brush_n[256],brush_v[256][25];
static int16_t brush_at[256][25],flow_sx[400],flow_sy[200],om_sx[400],om_sy[200];
static uint32_t column_at[400];
static uint32_t cache_position[MAX_CACHE],smoke_position[SMOKE_MAX];
static uint32_t value_position[MAX_VALUE_CACHE];static uint16_t value_color[MAX_VALUE_CACHE];static unsigned value_count;
static uint16_t cache_color[MAX_CACHE],gray[256],blue[256],green[256],redpal[256];
static uint8_t smoke_value[SMOKE_MAX],field[2][FN];
static unsigned cache_count,smoke_count,geometry_builds,cache_builds,device_writes,record_skips,smoke_steps;
static int panel_width=400,panel_height=198,scale=1280,xoff=0,yoff=0,map_width,map_height,last_id=-1,last_value=-1,last_red=-1;
static int screen_booted,clock_ms,optical_env,ui_number=-1,flow_last,flow_phase,grains_visible,current_shape,value_dirty=1;
static uint32_t gui_remainder,optical_serial[6];static int note_started[6];
static void *static_node,*live_node;static uint8_t *flame_rgba;static int flow_front;
static int tilt_wind,tilt_rise;
#if defined(__bfin__) && !defined(RIT_RENDER_HOST)
/* R246's read-only ADXL345 sample, also used by Hundekraft's Aether.
 * X is positive with the left end up; Y is negative with the front edge up.
 * 16384 counts/g. Smoke drifts toward the raised side of the instrument. */
static const volatile int16_t *const motion_sample=(const volatile int16_t *)0xff801054u;
#else
static int16_t motion_sample[2];
#endif
static uint16_t tint(uint16_t c,int v){return (uint16_t)((((c>>11)*v/255)<<11)|((((c>>5)&63)*v/255)<<5)|((c&31)*v/255));}
static int pxq(int q){return q*scale/1024+xoff;}
static int pyq(int q){return q*scale/1024+yoff;}
static int source_x(int q){return (q-xoff)*1024/scale;}
static int source_y(int q){return (q-yoff)*1024/scale;}

static void set_panel(int width){
 panel_width=width;panel_height=width==320?156:width==400?198:188;scale=width==400?1280:width==376?1203:1024;xoff=width==376?16:0;yoff=(panel_height*256-160*scale/4)/2;
 rt_identity[6]=0;rt_identity[7]=yoff*4096/scale;
#if RIT_NATIVE_UI
 if(static_node)op1_node_set_transform(static_node,rt_identity);if(live_node)op1_node_set_transform(live_node,rt_identity);
#endif
 int radius=scale*211/1024;
 for(int fy=0;fy<16;fy++)for(int fx=0;fx<16;fx++){
  int phase=fy*16+fx,n=0;
  for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++){
   int vx=tabs(fx*16-(dx*256+128)),vy=tabs(fy*16-(dy*256+128));
   int v=tclamp(radius+128-max(vx,vy)-min(vx,vy)*3/8,0,255);
   if(v){brush_at[phase][n]=(int16_t)(dy*panel_width+dx);brush_v[phase][n++]=(uint8_t)v;}
  }brush_n[phase]=(uint8_t)n;
 }
 for(int x=0;x<width;x++){int q=source_x(x*256+128);flow_sx[x]=(int16_t)((q-236*256)/2);om_sx[x]=(int16_t)((q-249*256)*128/44);column_at[x]=(unsigned)(width-1-x)*256u;}
 for(int y=0;y<panel_height;y++){int q=source_y(y*256+128);flow_sy[y]=(int16_t)(q/2);om_sy[y]=(int16_t)((q-60*256)*12800/4211);}
}
static void dab(int x,int y,int radius){
 (void)radius;int xx=x>>8,yy=y>>8,phase=((y>>4)&15)*16+((x>>4)&15),at=yy*panel_width+xx;
 const int16_t*offset=brush_at[phase];const uint8_t*value=brush_v[phase];
 if(xx>=2&&xx<panel_width-2&&yy>=2&&yy<panel_height-2){for(int i=0;i<brush_n[phase];i++){int k=at+offset[i],v=value[i];if(v>coverage[k])coverage[k]=(uint8_t)v;}}
 else for(int i=0;i<brush_n[phase];i++){int k=at+offset[i];if(k>=0&&k<panel_width*panel_height&&value[i]>coverage[k])coverage[k]=value[i];}
}
static void line(int x,int y,int xx,int yy,int radius){
 int dx=xx-x,dy=yy-y,n=max(tabs(dx),tabs(dy))/128+1;
 int qx=dx/n,qy=dy/n,rx=tabs(dx%n),ry=tabs(dy%n),ex=0,ey=0,sx=dx<0?-1:1,sy=dy<0?-1:1;
 for(int i=0;i<=n;i++){dab(x,y,radius);x+=qx;y+=qy;ex+=rx;ey+=ry;if(ex>=n){x+=sx;ex-=n;}if(ey>=n){y+=sy;ey-=n;}}
}
static int lerp(int a,int b,int t){return a+((b-a)*t>>10);}
static void draw_curve(const Span*s){
 int x=pxq(s->ax),y=pyq(s->ay),n=s->curve?12:1,radius=scale*211/1024;
 for(int i=1;i<=n;i++){int t=i*1024/n,xx,yy;
  if(s->curve){int a=lerp(s->ax,s->bx,t),b=lerp(s->bx,s->cx,t),c=lerp(s->cx,s->dx,t);xx=lerp(lerp(a,b,t),lerp(b,c,t),t);
   a=lerp(s->ay,s->by,t);b=lerp(s->by,s->cy,t);c=lerp(s->cy,s->dy,t);yy=lerp(lerp(a,b,t),lerp(b,c,t),t);
  }else{xx=s->dx;yy=s->dy;}xx=pxq(xx);yy=pyq(yy);line(x,y,xx,yy,radius);x=xx;y=yy;
 }
}
static void paint_disk(uint16_t*p,int x,int y,int radius,const uint16_t*pal){
 int xx=x>>8,yy=y>>8,r=(radius+255)/256+1;
 for(int dy=-r;dy<=r;dy++)for(int dx=-r;dx<=r;dx++){int a=xx+dx,b=yy+dy;if(a<0||a>=panel_width||b<0||b>=panel_height)continue;
  int vx=tabs(x-(a*256+128)),vy=tabs(y-(b*256+128)),d=max(vx,vy)+min(vx,vy)*3/8;
  int v=tclamp(radius+128-d,0,255);if(v)p[(panel_width-1-a)*256+b]=pal[v];
 }
}
static int build_geometry(int id){
 if(!generate_geometry(id))return 0;
 for(int i=0;i<panel_width*panel_height;i++)coverage[i]=0;
 for(int i=0;i<span_count;i++)draw_curve(&spans[i]);current_shape=id;geometry_builds++;return 1;
}
static void draw_grains(uint16_t*p,int number){
 /* The display is 0..99; the stationary pile has exactly that many grains. */
 grains_visible=0;
 for(int shell=0;shell<10;shell++)for(int row=0;row<=shell;row++){
  int x=shell-row;
  for(int sign=-1;sign<=1;sign+=2){if(!x&&sign==1)continue;if(grains_visible>=number)return;
   int px=14362+sign*x*374,py=15526-row*499;
   paint_disk(p,pxq(px),pyq(py),max(80,scale*95/1024),blue);grains_visible++;
  }
 }
}
static void text_init(void){
 rt_ctor(native_text[0],50*1024,85,10,rt_green);rt_set(native_text[0],"harmony");
 rt_ctor(native_text[1],271*1024,25,11,rt_black);rt_set(native_text[1],"peace");
 rt_ctor(native_text[2],50*1024,104,44,rt_blue);ui_number=-1;
}
static void text_draw(void*r,int number){
 if(ui_number!=number){char t[3];int n=0;if(number>=10)t[n++]=(char)('0'+number/10);t[n++]=(char)('0'+number%10);t[n]=0;rt_set(native_text[2],t);ui_number=number;}
 rt_draw(native_text[2],r,rt_identity);
}
static void build_cache(void*scr,void*r,int number){
 uint16_t*p=*(uint16_t**)r;cache_count=0;
#if RIT_NATIVE_UI
 if(static_node)op1_node_set_visible(static_node,1);if(live_node)op1_node_set_visible(live_node,0);op1_screen_draw(scr,0);
#endif
 (void)number;for(int i=0;i<2;i++)rt_draw(native_text[i],r,rt_identity);
 for(int i=0;i<panel_width*panel_height;i++)if(coverage[i]){int y=i/panel_width,x=i-y*panel_width;p[(panel_width-1-x)*256+y]=gray[coverage[i]];}
 for(int row=0;row<9;row++)for(int col=0;col<9;col++){
  int sx=96+col*16,sy=16+row*16,active=0;
  for(int d=0;d<dot_count;d++)if(dot_x[d]==sx&&dot_y[d]==sy)active=1;
  if(!active)paint_disk(p,pxq(sx*256),pyq(sy*256),scale*205/1024,blue);
 }
 for(int i=0;i<dot_count;i++)paint_disk(p,pxq(dot_x[i]*256),pyq(dot_y[i]*256),scale*325/1024,green);
 for(int x=0;x<panel_width;x++)for(int y=0;y<panel_height;y++){unsigned at=(unsigned)(panel_width-1-x)*256u+(unsigned)y;uint16_t c=p[at];if((c||(x>=pxq(244*256)/256&&x<pxq(299*256)/256&&y>=pyq(22*256)/256&&y<pyq(41*256)/256))&&cache_count<MAX_CACHE){cache_position[cache_count]=at;cache_color[cache_count++]=c;}}
#if RIT_NATIVE_UI
 if(static_node)op1_node_set_visible(static_node,0);if(live_node)op1_node_set_visible(live_node,1);
#endif
 cache_builds++;
}
static void value_cache(void*r,int number){
 uint16_t*p=*(uint16_t**)r;value_count=0;text_draw(r,number);draw_grains(p,number);
 const int box[2][4]={{18,102,84,154},{40,40,73,63}};
 for(int b=0;b<2;b++)for(int x=max(0,pxq(box[b][0]*256)/256);x<min(panel_width,(pxq(box[b][2]*256)+255)/256);x++)
  for(int y=max(0,pyq(box[b][1]*256)/256);y<min(panel_height,(pyq(box[b][3]*256)+255)/256);y++){
   unsigned at=(unsigned)(panel_width-1-x)*256u+(unsigned)y;uint16_t color=p[at];
   if(color&&value_count<MAX_VALUE_CACHE){value_position[value_count]=at;value_color[value_count++]=color;}
  }
 value_dirty=0;
}
static int om_sample(int x,int y){
 if(x<0||x>=128*256||y<0||y>=128*256)return 0;int ix=x>>8,iy=y>>8,fx=x&255,fy=y&255;
 int a=om_at(96+ix,16+iy),b=om_at(97+ix,16+iy),c=om_at(96+ix,17+iy),d=om_at(97+ix,17+iy);
 return ((a*(256-fx)+b*fx)*(256-fy)+(c*(256-fx)+d*fx)*fy)>>16;
}
static void draw_om(uint16_t*p,int gain){
 int left=pxq(249*256)>>8,top=pyq(60*256)>>8,right=(pxq(293*256)+255)>>8,bottom=(pyq(103*256)+255)>>8;
 for(int y=top;y<bottom&&y<panel_height;y++)for(int x=left;x<right&&x<panel_width;x++){
  int a=om_sample(om_sx[x],om_sy[y])*gain/255;if(a>0)p[(panel_width-1-x)*256+y]=redpal[a];
 }
}
static void flow_advance(int red){
 if(red<1000){smoke_count=0;return;}if(clock_ms-flow_last<66)return;flow_last=clock_ms;flow_phase++;
 int x=tclamp(motion_sample[0],-8192,8192),y=tclamp(motion_sample[1],-8192,8192);
 int wind_target=(x*168)/8192,rise_target=y/96;
 tilt_wind+=(wind_target-tilt_wind)/3;
 tilt_rise+=(rise_target-tilt_rise)/3;
 int rise=256+tilt_rise;
 uint8_t*a=field[flow_front],*b=field[1-flow_front];int haze=tclamp((red-16000)*32767/16767,0,32767);
 for(int y=0;y<FH;y++){
  int wind=(rg_sine[(flow_phase+y*4)&1023]>>10)+tilt_wind,weight=tabs(wind);
  int yy=min(FH-1,y+(rise>>8)),next=min(FH-1,yy+1),fraction=rise&255;
  for(int x=0;x<FW;x++){
  int xx=tclamp(x,1,FW-2),side=xx+(wind<0?-1:1);
  int mixed=(a[yy*FW+xx]*(256-weight)+a[yy*FW+side]*weight)>>8;
  int v=(mixed*6+a[yy*FW+xx-1]+a[yy*FW+xx+1])>>3;
  if(fraction){
   int mixed_next=(a[next*FW+xx]*(256-weight)+a[next*FW+side]*weight)>>8;
   int v_next=(mixed_next*6+a[next*FW+xx-1]+a[next*FW+xx+1])>>3;
   v+=(v_next-v)*fraction/256;
  }
  b[y*FW+x]=(uint8_t)(x==0||x==FW-1||y==FH-1?0:max(0,v-1));
 }}
 int feed=tq(68+optical_env*130/32767,haze);
 for(int y=55;y<64;y++)for(int x=21;x<29;x++){int dx=x-25,dy=y-60,v=feed-(dx*dx+dy*dy)*7;if(v>b[y*FW+x])b[y*FW+x]=(uint8_t)v;}
 /* A faint Om edge is fed into the same rising image, then naturally disperses. */
 if(haze>0)for(int y=30;y<52;y++)for(int x=6;x<29;x++){
  int sx=(236+x*2-249)*128/44,sy=(y*2-60)*12800/4211;int v=om_at(96+sx,16+sy);int add=tq(min(255,v*(60+optical_env*60/32767)/100),haze);
  if(add>b[y*FW+x])b[y*FW+x]=(uint8_t)add;
 }
 flow_front=1-flow_front;smoke_steps++;
}
static void flow_cache(void){
 smoke_count=0;uint8_t*a=field[flow_front];int left=pxq(236*256)>>8;
 for(int y=0;y<panel_height;y++)for(int x=left;x<panel_width;x++){
  int sx=flow_sx[x],sy=flow_sy[y],ix=sx>>8,iy=sy>>8;if(ix<0||ix>=FW-1||iy<0||iy>=FH-1)continue;
  int fx=sx&255,fy=sy&255,v=((a[iy*FW+ix]*(256-fx)+a[iy*FW+ix+1]*fx)*(256-fy)+(a[(iy+1)*FW+ix]*(256-fx)+a[(iy+1)*FW+ix+1]*fx)*fy)>>16;
  if(v>4&&smoke_count<SMOKE_MAX){smoke_position[smoke_count]=column_at[x]+(unsigned)y;smoke_value[smoke_count++]=(uint8_t)v;}
 }
}
static void present(void*scr,void*r,int red){
 uint16_t*p=*(uint16_t**)r;device_writes=0;
 if(red){for(unsigned i=0;i<smoke_count;i++)p[smoke_position[i]]=redpal[smoke_value[i]>>1];device_writes+=smoke_count;}
 for(unsigned i=0;i<cache_count;i++)p[cache_position[i]]=cache_color[i];device_writes+=cache_count;
 if(value_dirty)value_cache(r,last_value);
 for(unsigned i=0;i<value_count;i++)p[value_position[i]]=value_color[i];device_writes+=value_count;
 draw_om(p,255);
#if RIT_NATIVE_UI
 if(flame_rgba)flame_rgba[3]=(uint8_t)(red?170+(optical_env*85/32767):100);op1_screen_draw(scr,0);
#endif
}
static void screen_init(void*scr){
#if RIT_NATIVE_UI
 static_node=op1_find_node(scr,"static-art");live_node=op1_find_node(scr,"live-art");flame_rgba=op1_node_fill_rgba(scr,"flame-fill");
#endif
 if(screen_booted){
#if RIT_NATIVE_UI
  if(static_node)op1_node_set_visible(static_node,0);if(live_node)op1_node_set_visible(live_node,1);
#endif
  return;
 }screen_booted=1;clock_ms=flow_last=0;gui_remainder=0;last_id=last_value=-1;
 for(int v=0;v<256;v++){gray[v]=tint(0xffffu,v);blue[v]=tint(0x543au,v);green[v]=tint(0x1ed1u,v);redpal[v]=tint(0xf9abu,v);}
 for(int v=0;v<6;v++)note_started[v]=-20000;text_init();
}
static void screen_update(void*scr,int dt){
 int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);for(int i=0;i<4;i++)tan_controls[i]=k[i];
 uint32_t elapsed=(uint32_t)tclamp(dt,0,6890)*64000u+gui_remainder;clock_ms+=(int)(elapsed/44100u);gui_remainder=elapsed%44100u;
 int target=0;for(int v=0;v<6;v++){if(optical_serial[v]!=tan_note_serial[v]){optical_serial[v]=tan_note_serial[v];note_started[v]=clock_ms;}if((uint32_t)(tan_frames-tan_voice_frame[v])<256u)target=max(target,tan_voice_level[v]);}optical_env+=(target-optical_env)/4;
 int id=kolam_id(k),value=((int)k[0]*99+16383)/32767;void*r=op1_raster();int width=op1_panel_rows(r);if(width!=320&&width!=376&&width!=400)return;
 op1_screen_hash(scr,(uint32_t)id+1);op1_screen_hash(scr,(uint32_t)value);op1_screen_hash(scr,(uint32_t)width);op1_screen_hash(scr,(uint32_t)k[3]);op1_screen_hash(scr,k[3]?(uint32_t)(clock_ms/33):0);op1_screen_hash(scr,tan_plucks);
 if(!op1_raster_live(r)){record_skips++;return;}
 int remap=map_width!=width,changed=id!=last_id||remap;if(remap){set_panel(width);map_width=width;map_height=panel_height;smoke_count=0;}
 if(changed){if(!build_geometry(id))return;build_cache(scr,r,value);last_id=id;}
 if(value!=last_value||remap)value_dirty=1;last_value=value;
 if(last_red!=k[3]){for(int v=0;v<256;v++)redpal[v]=tint(0xf9abu,v*(23+232*(int)k[3]/32767)/255);last_red=k[3];}
 unsigned steps_before=smoke_steps;flow_advance(k[3]);if(smoke_steps!=steps_before)flow_cache();present(scr,r,k[3]);
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
