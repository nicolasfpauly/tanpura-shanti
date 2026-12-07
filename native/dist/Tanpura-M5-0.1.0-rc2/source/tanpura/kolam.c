/* M5 geometry: immutable topology atlas, fixed points, local pinned string spans.
 * Trace algorithm adapted from Kolam Maker, MIT, Olivier Giulieri (vendor license).
 * The renderer uses the SDK's documented raster geometry; no native SVG heap growth. */
#include "tanpura.h"
#include "sine.h"
#include "atlas.h"
#define MAX_SPANS 576
#define MAX_PIXELS 80000
#define Q 256
typedef struct {int16_t x,y;uint8_t state;} Gate;
typedef struct {int32_t ax,ay,bx,by,cx,cy,dx,dy;uint8_t curve;} Span;
typedef struct {uint32_t stamp;int span,age;} Pulse;
static Span spans[MAX_SPANS];
static Gate loop[MAX_SPANS];
static uint8_t seen[2401],states[625],cells[144],image[MAX_PIXELS];
static Pulse pulses[6];
static int cols,rows,span_count,dot_count,last_id=-1,panel_width=400,panel_height=200;
static int32_t spacing,origin_x,origin_y;
static int16_t dot_x[144],dot_y[144];
static uint32_t seen_plucks,frame;
static int last_animation,needs_draw;
static uint32_t previous_clock;
static int has(int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&cells[y*cols+x];}
static int state_at(int x,int y){int a,b;if(x%2==0){a=has(x/2-1,(y-1)/2);b=has(x/2,(y-1)/2);}else{a=has((x-1)/2,y/2-1);b=has((x-1)/2,y/2);}return a&&b?states[y*(2*cols+1)+x]:(x%2==0?2:1);}
static int min(int a,int b){return a<b?a:b;}
static int atlas_id(const int16_t *k,int family){
 int home=family==2?11:7,g=(int)k[1]*2-32767;
 int n=g<0?home+(g*(home-3)-16383)/32767:home+(g*(12-home)+16383)/32767;
 n=tclamp(n,3,12);int blue=((int)k[0]*32+16383)/32767,white=((int)k[2]*16+16383)/32767;
 return atlas_index[((family*10+n-3)*33+blue)*17+white];
}
static void build(int id){
 const uint8_t*p=atlas_data+atlas_offsets[id];cols=*p++;rows=*p++;int count=cols*rows;
 for(int i=0;i<count;i++)cells[i]=(p[i>>3]>>(i&7))&1;p+=(count+7)/8;
 for(int i=0;i<625;i++)states[i]=0;int st=0,W=2*cols,H=2*rows;
 for(int y=0;y<=H;y++)for(int x=(y+1)%2;x<=W;x+=2){if(x==0||y==0||x==W||y==H)continue;states[y*(W+1)+x]=(p[st>>2]>>(2*(st&3)))&3;st++;}
 spacing=min(304*Q/(2*cols),144*Q/(2*rows));origin_x=160*Q-cols*spacing;origin_y=80*Q-rows*spacing;
 // Q8 coordinates exceed int16 at x>128; dot coordinates are instead stored in Q6.
 dot_count=0;for(int y=0;y<rows;y++)for(int x=0;x<cols;x++)if(has(x,y)){dot_x[dot_count]=(int16_t)((origin_x+(2*x+1)*spacing)/4);dot_y[dot_count++]=(int16_t)((origin_y+(2*y+1)*spacing)/4);}
 for(int i=0;i<2401;i++)seen[i]=0;span_count=0;
 int KW=2*H+1;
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
   int qx=origin_x+b.x*spacing,qy=origin_y+b.y*spacing;
   Span*s=&spans[span_count++];s->ax=origin_x+(a.x+b.x)*spacing/2;s->ay=origin_y+(a.y+b.y)*spacing/2;
   s->dx=origin_x+(c.x+b.x)*spacing/2;s->dy=origin_y+(c.y+b.y)*spacing/2;
   s->bx=s->ax+(qx-s->ax)*9/16;s->by=s->ay+(qy-s->ay)*9/16;
   s->cx=s->dx+(qx-s->dx)*9/16;s->cy=s->dy+(qy-s->dy)*9/16;s->curve=b.state!=0;
  }
 }
 for(int i=0;i<6;i++)pulses[i].span=-1;
}
static void dab(int x,int y,int radius){
 int xx=x>>8,yy=y>>8;
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
  int px=xx+i,py=yy+j;if(px<0||py<0||px>=panel_width||py>=panel_height)continue;
  int dx=tabs(x-(px*256+128)),dy=tabs(y-(py*256+128));
  int far=dx>dy?dx:dy,near=dx<dy?dx:dy;
  int a=tclamp(radius+128-far-near*3/8,0,256);if(a==256)a=255;
  unsigned k=(unsigned)py*panel_width+px;if(a>image[k])image[k]=(uint8_t)a;
 }
}
static void line(int x,int y,int xx,int yy,int radius){
 int n=(tabs(xx-x)>tabs(yy-y)?tabs(xx-x):tabs(yy-y))/128+1;
 int dx=(xx-x)/n,dy=(yy-y)/n;
 for(int i=0;i<=n;i++){dab(x,y,radius);x+=dx;y+=dy;}
}
static int interp(int a,int b,int t){return a+((b-a)*t>>10);}
static void draw(int ms,int res){
 for(int i=0;i<panel_width*panel_height;i++)image[i]=0;
 int scale=panel_width*256/320;
 int radius=spacing*15/100;radius=tclamp(radius,166,307);radius=radius*scale/512;
 for(int i=0;i<span_count;i++){
  const Span*s=&spans[i];int32_t amplitude=0,age=0;
  for(int z=0;z<6;z++)if(pulses[z].span==i){age=pulses[z].age;int life=1500+(8500*res>>15);if(age<life){int fade=(life-age)*32768/life;int amp=tq(tq(fade,fade),140+res/64);amp=tq(amp,tclamp(8192+tan_energy*6,8192,32767));if(amp>amplitude)amplitude=amp;}}
  // Pin endpoints and the crossing at the middle; only the free short span moves.
  int amp_limit=spacing/12;if(amplitude>amp_limit)amplitude=amp_limit;
  int steps=s->curve?12:8,px=s->ax*scale/256,py=s->ay*scale/256;
  for(int z=1;z<=steps;z++){
   int t=z*1024/steps,x,y;
   if(s->curve){int ax=interp(s->ax,s->bx,t),ay=interp(s->ay,s->by,t),bx=interp(s->bx,s->cx,t),by=interp(s->by,s->cy,t),cx=interp(s->cx,s->dx,t),cy=interp(s->cy,s->dy,t);x=interp(interp(ax,bx,t),interp(bx,cx,t),t);y=interp(interp(ay,by,t),interp(by,cy,t),t);}
   else{x=interp(s->ax,s->dx,t);y=interp(s->ay,s->dy,t);}
   if(amplitude){int window=rg_sine[(z*1024/steps)&1023];window=tq(window,window);int wave=rg_sine[((z*2048/steps)+(age*7))&1023];int shift=tq(tq(window,wave),amplitude);int dx=s->dx-s->ax,dy=s->dy-s->ay,den=tabs(dx)+tabs(dy);if(den){x-=shift*dy/den;y+=shift*dx/den;}}
   x=x*scale/256;y=y*scale/256;line(px,py,x,y,radius);px=x;py=y;
  }
 }
 int dr=tclamp(spacing*95/1000,141,384)*scale/256;
 for(int i=0;i<dot_count;i++)dab(dot_x[i]*4*scale/256,dot_y[i]*4*scale/256,dr);
 (void)ms;
}
static void screen_init(void *scr){(void)scr;last_id=-1;seen_plucks=tan_plucks;previous_clock=tan_frames;for(int i=0;i<6;i++)pulses[i].span=-1;op1_engine_shift(&ENGINE_tanpura.voice,0,3);}
static void screen_update(void *scr,int dt){
 int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);const int16_t*p=op1_synth_knobs(OP1_SCREEN_SLOT);
 for(int z=0;z<4;z++)tan_controls[z]=k[z];
 int family=tclamp(((int)p[5]*3)>>15,0,2),id=atlas_id(k,family);
 void*raster=op1_raster();int width=op1_panel_rows(raster);if(width!=320&&width!=376&&width!=400)return;
 int changed=id!=last_id||width!=panel_width;
 panel_width=width;panel_height=width/2;
 if(changed){build(id);last_id=id;needs_draw=1;}
 // Animation uses the audio sample clock, independent of native GUI dt units.
 (void)dt;
 uint32_t now=tan_frames;int elapsed=(int)((now-previous_clock)*10u/441u);previous_clock=now;elapsed=tclamp(elapsed,0,100);int rv=(int)k[3]*2-32767;
 int res=tq(tabs(rv),14746)+tq(tedge(rv),18022),life=1500+(8500*res>>15),animated=0;
 uint32_t plucks=tan_plucks;
 if(plucks!=seen_plucks&&span_count){unsigned add=plucks-seen_plucks;if(add>6)add=6;for(unsigned i=0;i<add;i++){int slot=(seen_plucks+i)%6;pulses[slot]=(Pulse){seen_plucks+i,(int)(((seen_plucks+i)*97u+13u)%(unsigned)span_count),0};}seen_plucks=plucks;}
 for(int z=0;z<6;z++)if(pulses[z].span>=0){pulses[z].age+=elapsed;if(pulses[z].age<life)animated=1;else pulses[z].span=-1;}
 op1_screen_hash(scr,(uint32_t)(id+1)*31u+(uint32_t)width+(animated?++frame:0));
 if(!op1_raster_live(raster))return;
 if(needs_draw||animated||last_animation){draw(0,res);needs_draw=0;}
 uint16_t *pixels=*(uint16_t**)raster;int raster_rows=((const uint32_t*)raster)[3];
 // Panel mapping documented by op1_plugin.h; raster stride is always 256 pixels.
 for(int x=0;x<panel_width;x++)for(int y=0;y<panel_height;y++){unsigned c=image[y*panel_width+x];pixels[(raster_rows-1-x)*256+y]=(uint16_t)(((c>>3)<<11)|((c>>2)<<5)|(c>>3));}
 last_animation=animated;
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
