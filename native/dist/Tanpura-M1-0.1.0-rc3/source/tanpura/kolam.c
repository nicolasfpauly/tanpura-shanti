/* Wide, animated kolam renderer. Kolam Maker trace: MIT, Olivier Giulieri.
 * Cached static art + small redraw rectangles: audio never generates topology. */
#include "tanpura.h"
#include "sine.h"
#include "atlas.h"
#define MAX_SPANS 1152
#define MAX_PIXELS 80000
#define MAX_PULSES 24
#define Q 256
typedef struct {int16_t x,y;uint8_t state;} Gate;
typedef struct {int32_t ax,ay,bx,by,cx,cy,dx,dy;uint8_t curve;int16_t x0,y0,x1,y1;} Span;
typedef struct {int span,age;} Pulse;
static Span spans[MAX_SPANS];static Gate loop[MAX_SPANS];
static uint8_t seen[4753],states[1225],cells[288],image[MAX_PIXELS],still[MAX_PIXELS];
static Pulse pulses[MAX_PULSES];
static int cols,rows,span_count,dot_count,last_id=-1,panel_width=400,panel_height=198;
static int spacing,spacing_x,spacing_y,origin_x,origin_y,curve_factor=576;
static int16_t dot_x[288],dot_y[288];
static int clip_x0,clip_y0,clip_x1,clip_y1;
static uint32_t seen_plucks,frame,clock_ms,previous_clock;
static int needs_draw=1;
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int has(int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&cells[y*cols+x];}
static int gate_active(int x,int y){return x%2==0?has(x/2-1,(y-1)/2)&&has(x/2,(y-1)/2):has((x-1)/2,y/2-1)&&has((x-1)/2,y/2);}
static int state_at(int x,int y){return gate_active(x,y)?states[y*(2*cols+1)+x]:(x%2==0?2:1);}
static int atlas_id(const int16_t *k,int family){
 int home=family==2?9:4,g=(int)k[0]*2-32767;
 int n=g<0?home+(g*home-16383)/32767:home+(g*(16-home)+16383)/32767;n=tclamp(n,0,16);
 int green=((int)k[1]*16+16383)/32767,white=((int)k[2]*16+16383)/32767;
 return atlas_index[((family*17+n)*17+green)*17+white];
}
static int scale_pixel(int v){return v*panel_width/(320*256);}
static void build(int id){
 const uint8_t*p=atlas_data+atlas_offsets[id];cols=*p++;rows=*p++;int count=cols*rows;
 for(int i=0;i<count;i++)cells[i]=(p[i>>3]>>(i&7))&1;p+=(count+7)/8;
 for(int i=0;i<1225;i++)states[i]=0;int W=2*cols,H=2*rows;

 int left=cols,right=0,top=rows,bottom=0;
 for(int y=0;y<rows;y++)for(int x=0;x<cols;x++)if(has(x,y)){left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);}
 int viewheight=panel_height*320*256/panel_width;
 spacing_x=312*Q/(2*(right-left+1));spacing_y=(viewheight-10*Q)/(2*(bottom-top+1));
 // Up to 1.35x anisotropy on sparse/small motifs; large matrices are truly rectangular.
 if(spacing_x>spacing_y*135/100)spacing_x=spacing_y*135/100;
 if(spacing_y>spacing_x*135/100)spacing_y=spacing_x*135/100;
 spacing=min(spacing_x,spacing_y);origin_x=160*Q-(left+right+1)*spacing_x;origin_y=viewheight/2-(top+bottom+1)*spacing_y;
 dot_count=0;for(int y=0;y<rows;y++)for(int x=0;x<cols;x++)if(has(x,y)){dot_x[dot_count]=(int16_t)((origin_x+(2*x+1)*spacing_x)/4);dot_y[dot_count++]=(int16_t)((origin_y+(2*y+1)*spacing_y)/4);}
 for(int i=0;i<4753;i++)seen[i]=0;span_count=0;int KW=2*H+1;
 for(int j=0;j<rows;j++)for(int i=0;i<cols;i++)if(has(i,j))for(int dir=0;dir<4;dir++){
  const int ox[4]={0,1,0,-1},oy[4]={-1,0,1,0},vx[4]={1,-1,-1,1},vy[4]={1,1,-1,-1};
  int x0=2*i+1+ox[dir],y0=2*j+1+oy[dir],dx0=vx[dir],dy0=vy[dir];
  if(seen[(2*x0+dx0)*KW+2*y0+dy0])continue;
  int x=x0,y=y0,dx=dx0,dy=dy0,len=0;
  do{
   int nx=x+dx,ny=y+dy;if(len>=MAX_SPANS||nx<0||ny<0||nx>W||ny>H)return;
   seen[(x+nx)*KW+y+ny]=1;int t=state_at(nx,ny);if(t==1)dy=-dy;else if(t==2)dx=-dx;
   loop[len++]=(Gate){(int16_t)nx,(int16_t)ny,(uint8_t)t};x=nx;y=ny;
  }while(!(x==x0&&y==y0&&dx==dx0&&dy==dy0));
  for(int z=0;z<len;z++){
   Gate a=loop[(z+len-1)%len],b=loop[z],c=loop[(z+1)%len];if(span_count>=MAX_SPANS)return;
   int qx=origin_x+b.x*spacing_x,qy=origin_y+b.y*spacing_y;
   Span*s=&spans[span_count++];s->ax=origin_x+(a.x+b.x)*spacing_x/2;s->ay=origin_y+(a.y+b.y)*spacing_y/2;
   s->dx=origin_x+(c.x+b.x)*spacing_x/2;s->dy=origin_y+(c.y+b.y)*spacing_y/2;
   s->bx=s->ax+((qx-s->ax)*curve_factor>>10);s->by=s->ay+((qy-s->ay)*curve_factor>>10);
   s->cx=s->dx+((qx-s->dx)*curve_factor>>10);s->cy=s->dy+((qy-s->dy)*curve_factor>>10);s->curve=b.state!=0;
   s->x0=(int16_t)(scale_pixel(min(min(s->ax,s->bx),min(s->cx,s->dx)))-4);s->x1=(int16_t)(scale_pixel(max(max(s->ax,s->bx),max(s->cx,s->dx)))+4);
   s->y0=(int16_t)(scale_pixel(min(min(s->ay,s->by),min(s->cy,s->dy)))-4);s->y1=(int16_t)(scale_pixel(max(max(s->ay,s->by),max(s->cy,s->dy)))+4);
  }
 }
 for(int i=0;i<MAX_PULSES;i++)if(pulses[i].span>=0)pulses[i].span%=max(1,span_count);
 needs_draw=1;
}
static void dab(int x,int y,int radius){
 int xx=x>>8,yy=y>>8;
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
  int px=xx+i,py=yy+j;if(px<clip_x0||py<clip_y0||px>clip_x1||py>clip_y1)continue;
  int dx=tabs(x-(px*256+128)),dy=tabs(y-(py*256+128));
  int far=max(dx,dy),near=min(dx,dy),a=tclamp(radius+128-far-near*3/8,0,255);
  unsigned k=(unsigned)py*panel_width+px;if(a>image[k])image[k]=(uint8_t)a;
 }
}
static void line(int x,int y,int xx,int yy,int radius){
 int n=max(tabs(xx-x),tabs(yy-y))/128+1,dx=(xx-x)/n,dy=(yy-y)/n;
 for(int i=0;i<=n;i++){dab(x,y,radius);x+=dx;y+=dy;}
}
static int interp(int a,int b,int t){return a+((b-a)*t>>10);}
static int amplitude(int i,int *age){
 int amp=0;*age=(int)clock_ms;
 for(int z=0;z<MAX_PULSES;z++)if(pulses[z].span==i&&pulses[z].age>=0&&pulses[z].age<5000){
  int a=(5000-pulses[z].age)*32768/5000;int candidate=tq(a,230+tclamp(tan_energy/18,0,220));
  if(candidate>amp){amp=candidate;*age=pulses[z].age;}
 }
 // Three slowly changing local spans breathe at rest. The motif never moves as a whole.
 for(int z=0;z<3;z++){
  unsigned slot=clock_ms/3200u,seed=(slot*137u+z*79u+11u)%(unsigned)max(1,span_count);
  if((unsigned)i==seed){int ramp=rg_sine[(clock_ms%3200u)*512u/3200u];int a=tq(ramp,90);if(a>amp){amp=a;*age=(int)clock_ms+z*133;}}
 }
 return min(amp,spacing/6);
}
static void paint_span(int i,int animated){
 const Span*s=&spans[i];int age=0,amp=animated?amplitude(i,&age):0;
 int scale=panel_width*256/320,radius=tclamp(spacing*15/100,166,307)*scale/512;
 int steps=s->curve?10:8,px=s->ax*scale/256,py=s->ay*scale/256;
 for(int z=1;z<=steps;z++){
  int t=z*1024/steps,x,y;
  if(s->curve){int ax=interp(s->ax,s->bx,t),ay=interp(s->ay,s->by,t),bx=interp(s->bx,s->cx,t),by=interp(s->by,s->cy,t),cx=interp(s->cx,s->dx,t),cy=interp(s->cy,s->dy,t);x=interp(interp(ax,bx,t),interp(bx,cx,t),t);y=interp(interp(ay,by,t),interp(by,cy,t),t);}
  else{x=interp(s->ax,s->dx,t);y=interp(s->ay,s->dy,t);}
  if(amp){int window=rg_sine[(z*1024/steps)&1023];window=tq(window,window);int wave=rg_sine[((z*2048/steps)+(age*4))&1023];int shift=tq(tq(window,wave),amp);int dx=s->dx-s->ax,dy=s->dy-s->ay,den=tabs(dx)+tabs(dy);if(den){x-=shift*dy/den;y+=shift*dx/den;}}
  x=x*scale/256;y=y*scale/256;line(px,py,x,y,radius);px=x;py=y;
 }
}
static void paint_dots(void){
 int scale=panel_width*256/320,dr=tclamp(spacing*95/1000,141,384)*scale/256;
 for(int i=0;i<dot_count;i++)dab(dot_x[i]*4*scale/256,dot_y[i]*4*scale/256,dr);
}
static void full_clip(void){clip_x0=clip_y0=0;clip_x1=panel_width-1;clip_y1=panel_height-1;}
static void draw(void){
 full_clip();int size=panel_width*panel_height;
 if(needs_draw){for(int i=0;i<size;i++)image[i]=0;for(int i=0;i<span_count;i++)paint_span(i,0);paint_dots();for(int i=0;i<size;i++)still[i]=image[i];needs_draw=0;}
 else for(int i=0;i<size;i++)image[i]=still[i];
 // Redraw only the rectangles containing an animated span, including crossing neighbours.
 for(int i=0;i<span_count;i++){
  int age;if(amplitude(i,&age)<8)continue;const Span*s=&spans[i];
  clip_x0=max(0,s->x0);clip_x1=min(panel_width-1,s->x1);clip_y0=max(0,s->y0);clip_y1=min(panel_height-1,s->y1);
  for(int y=clip_y0;y<=clip_y1;y++)for(int x=clip_x0;x<=clip_x1;x++)image[y*panel_width+x]=0;
  for(int k=0;k<span_count;k++){const Span*t=&spans[k];if(t->x1<clip_x0||t->x0>clip_x1||t->y1<clip_y0||t->y0>clip_y1)continue;paint_span(k,1);}
  paint_dots();
 }
 full_clip();
}
static void screen_init(void *scr){
 (void)scr;last_id=-1;needs_draw=1;seen_plucks=tan_plucks;previous_clock=tan_frames;clock_ms=0;
 for(int i=0;i<MAX_PULSES;i++)pulses[i].span=-1;
 for(int i=0;i<3;i++)op1_engine_knob_steps(&ENGINE_tanpura.voice,i,33);
 op1_engine_knob_steps(&ENGINE_tanpura.voice,3,3);
}
static void screen_update(void *scr,int dt){
 int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);for(int z=0;z<4;z++)tan_controls[z]=k[z];
 int family=tclamp(((int)k[3]*3)>>15,0,2),id=atlas_id(k,family);
 void*raster=op1_raster();int width=op1_panel_rows(raster);if(width!=320&&width!=376&&width!=400)return;
 // Real visible heights: 156 (A), 188 (B/C2), 198 (default), rather than width/2.
 int height=width==320?156:width==400?198:188;
 int next_curve=480+((int)k[0]*192>>15)+((int)k[1]*48>>15);
 int changed=id!=last_id||width!=panel_width||height!=panel_height||tabs(next_curve-curve_factor)>1;
 panel_width=width;panel_height=height;curve_factor=next_curve;
 if(changed){build(id);last_id=id;}
 (void)dt;uint32_t now=tan_frames;int elapsed=(int)((now-previous_clock)*10u/441u);previous_clock=now;elapsed=tclamp(elapsed,0,100);clock_ms+=(unsigned)elapsed;
 uint32_t plucks=tan_plucks;
 if(plucks!=seen_plucks&&span_count){unsigned add=plucks-seen_plucks;if(add>6)add=6;for(unsigned i=0;i<add;i++)for(int s=0;s<4;s++){
  unsigned note=seen_plucks+i;int slot=(int)((note*4u+(unsigned)s)%MAX_PULSES);pulses[slot]=(Pulse){(int)((note*97u+13u+(unsigned)s*7u)%(unsigned)span_count),-s*85};
 }seen_plucks=plucks;}
 for(int i=0;i<MAX_PULSES;i++)if(pulses[i].span>=0){pulses[i].age+=elapsed;if(pulses[i].age>=5000)pulses[i].span=-1;}
 op1_screen_hash(scr,(uint32_t)(id+1)*31u+(uint32_t)width+(++frame));
 if(!op1_raster_live(raster))return;draw();
 uint16_t *pixels=*(uint16_t**)raster;int raster_rows=((const uint32_t*)raster)[3];
 for(int x=0;x<panel_width;x++)for(int y=0;y<panel_height;y++){unsigned c=image[y*panel_width+x];pixels[(raster_rows-1-x)*256+y]=(uint16_t)(((c>>3)<<11)|((c>>2)<<5)|(c>>3));}
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
