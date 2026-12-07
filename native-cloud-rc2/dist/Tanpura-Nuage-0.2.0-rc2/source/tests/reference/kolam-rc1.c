/* v31 native renderer. Mirror topology from Kolam Maker (MIT, Olivier Giulieri).
 * Fixed 14-unit lattice, complete grain stroke, six independent note trails.
 * Topology is built offline; raster/arc cache is rebuilt only on knob changes. */
#include "tanpura.h"
#include "atlas.h"
#define PIXELS (320*160)
#define MAX_SPANS 524
#define MAX_DOTS 131
typedef struct{int16_t x,y;uint8_t state;} Gate;
typedef struct{int32_t ax,ay,bx,by,cx,cy,dx,dy;uint8_t curve,path;} Span;
typedef struct{uint32_t serial;int start,stop,note,path,offset;} Trail;
static uint8_t base[PIXELS],image[PIXELS],old[PIXELS],owner[PIXELS];
static uint16_t arcs[PIXELS],lengths[192];
static uint8_t cells[81],states[361],seen[1369];static Gate loop[MAX_SPANS];
static Span spans[MAX_SPANS];static int16_t dot_x[MAX_DOTS],dot_y[MAX_DOTS];
static Trail trails[6];
static int cols,rows,span_count,dot_count,path_count,last_id=-1,panel_width=400,panel_height=198;
static int origin_x,origin_y,buildPath,arcQ8,transition_start=-1000,clock_ms;
static uint32_t previous_clock;
static const uint8_t bayer[16]={0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5};
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static unsigned hash(unsigned x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;return x^(x>>16);}
static int sqrt_i(unsigned n){unsigned x=0,bit=1u<<30;while(bit>n)bit>>=2;while(bit){if(n>=x+bit){n-=x+bit;x=(x>>1)+bit;}else x>>=1;bit>>=2;}return (int)x;}
static int has(int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&cells[y*cols+x];}
static int active_gate(int x,int y){return x%2==0?has(x/2-1,(y-1)/2)&&has(x/2,(y-1)/2):has((x-1)/2,y/2-1)&&has((x-1)/2,y/2);}
static int state_at(int x,int y){return active_gate(x,y)?states[y*(2*cols+1)+x]:(x%2==0?2:1);}
static int atlas_id(const int16_t*k){
 int composition=min(3,((int)k[3]*4)>>15),last=composition==3?2:3;
 int stage=k[0]<16384?((int)k[0]+4096)/8192:2+(((int)k[0]-16384)*last+8191)/16383;
 int trace=min(4,((int)k[1]*5)>>15),white=((int)k[2]*32+16383)/32767;
 return atlas_index[((composition*6+stage)*5+trace)*33+white];
}
static void dab(int x,int y,int distance){
 int xx=x>>8,yy=y>>8;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  int px=xx+i,py=yy+j;if(px<0||px>=320||py<0||py>=160)continue;
  int dx=tabs(x-(px*256+128)),dy=tabs(y-(py*256+128));
  int a=tclamp(256-max(dx,dy)-min(dx,dy)*3/8,0,255),k=py*320+px;
  if(a>base[k]){base[k]=(uint8_t)a;owner[k]=(uint8_t)buildPath;arcs[k]=(uint16_t)tclamp(distance/64,0,65535);}
 }
}
static void line(int x,int y,int xx,int yy){
 int dx=xx-x,dy=yy-y,len=sqrt_i((unsigned)(dx*dx+dy*dy));
 int n=max(tabs(dx),tabs(dy))/96+1;
 for(int i=0;i<=n;i++)dab(x+dx*i/n,y+dy*i/n,arcQ8+len*i/n);
 arcQ8+=len;
}
static int lerp(int a,int b,int t){return a+(int)(((int64_t)(b-a)*t)>>10);}
static void paint_span(Span*s){
 int x=s->ax,y=s->ay,steps=s->curve?12:1;
 for(int i=1;i<=steps;i++){
  int t=i*1024/steps,xx,yy;
  if(s->curve){
   int a=lerp(s->ax,s->bx,t),b=lerp(s->bx,s->cx,t),c=lerp(s->cx,s->dx,t);
   xx=lerp(lerp(a,b,t),lerp(b,c,t),t);
   a=lerp(s->ay,s->by,t);b=lerp(s->by,s->cy,t);c=lerp(s->cy,s->dy,t);yy=lerp(lerp(a,b,t),lerp(b,c,t),t);
  }else{xx=s->dx;yy=s->dy;}
  line(x,y,xx,yy);x=xx;y=yy;
 }
}
static int component(int id,int centre){
 const uint8_t*p=atlas_data+atlas_offsets[id];cols=*p++;rows=*p++;int count=cols*rows,W=2*cols,H=2*rows;
 for(int n=0;n<count;n++)cells[n]=(p[n>>3]>>(n&7))&1;p+=(count+7)/8;
 int stateCount=(W+1)*(H+1);for(int n=0;n<stateCount;n++)states[n]=(p[n>>2]>>(2*(n&3)))&3;
 origin_x=centre*256-cols*7*256;origin_y=80*256-rows*7*256;
 for(int y=0;y<rows;y++)for(int x=0;x<cols;x++)if(has(x,y)){
  if(dot_count>=MAX_DOTS)return 0;dot_x[dot_count]=(int16_t)(centre+(2*x+1-cols)*7);dot_y[dot_count++]=(int16_t)(80+(2*y+1-rows)*7);
 }
 for(int n=0;n<1369;n++)seen[n]=0;int KW=2*H+1;
 const int ox[4]={0,1,0,-1},oy[4]={-1,0,1,0},vx[4]={1,-1,-1,1},vy[4]={1,1,-1,-1};
 for(int j=0;j<rows;j++)for(int i=0;i<cols;i++)if(has(i,j))for(int d=0;d<4;d++){
  int x0=2*i+1+ox[d],y0=2*j+1+oy[d],dx0=vx[d],dy0=vy[d];if(seen[(2*x0+dx0)*KW+2*y0+dy0])continue;
  int x=x0,y=y0,dx=dx0,dy=dy0,len=0;
  do{
   int nx=x+dx,ny=y+dy;if(len>=MAX_SPANS||nx<0||ny<0||nx>W||ny>H)return 0;
   seen[(x+nx)*KW+y+ny]=1;int state=state_at(nx,ny);if(state==1)dy=-dy;else if(state==2)dx=-dx;
   loop[len++]=(Gate){(int16_t)nx,(int16_t)ny,(uint8_t)state};x=nx;y=ny;
  }while(!(x==x0&&y==y0&&dx==dx0&&dy==dy0));
  if(path_count>=192)return 0;buildPath=path_count;arcQ8=0;
  for(int z=0;z<len;z++){
   if(span_count>=MAX_SPANS)return 0;Gate a=loop[(z+len-1)%len],b=loop[z],c=loop[(z+1)%len];
   int qx=origin_x+b.x*7*256,qy=origin_y+b.y*7*256;Span*s=&spans[span_count++];
   s->ax=origin_x+(a.x+b.x)*7*128;s->ay=origin_y+(a.y+b.y)*7*128;
   s->dx=origin_x+(c.x+b.x)*7*128;s->dy=origin_y+(c.y+b.y)*7*128;
   s->bx=s->ax+((qx-s->ax)*576>>10);s->by=s->ay+((qy-s->ay)*576>>10);
   s->cx=s->dx+((qx-s->dx)*576>>10);s->cy=s->dy+((qy-s->dy)*576>>10);
   s->curve=b.state!=0;s->path=(uint8_t)buildPath;paint_span(s);
  }
  lengths[path_count++]=(uint16_t)(arcQ8/64);
 }
 return 1;
}
static int build(int id){
 for(int k=0;k<PIXELS;k++){old[k]=image[k];base[k]=0;owner[k]=255;arcs[k]=0;}
 span_count=dot_count=path_count=0;
 int core=atlas_parts[id*2],side=atlas_parts[id*2+1];
 if(!component(core,160))return 0;if(side!=65535&&(!component(side,48)||!component(side,272)))return 0;
 for(unsigned k=0;k<PIXELS;k++)if(base[k]){unsigned h=hash(k+997);base[k]=(uint8_t)((base[k]*(176+(h&79)))>>8);}
 if(last_id>=0)transition_start=clock_ms;
 return span_count==4*dot_count;
}
static int smooth(int u){u=tclamp(u,0,32767);return tq(tq(u,u),98304-2*u);}
static int travelled(int held){return held<220?(int)((int64_t)192*held*held/440000):192*(held-110)/1000;}
static int animate(void){
 int heads[6],tails[6],strengths[6],paths[6],active=0;
 for(int i=0;i<6;i++){
  Trail*t=&trails[i];uint32_t seq=tan_note_serial[i];
  if(seq!=t->serial){t->serial=seq;t->start=clock_ms;t->stop=1400;t->note=tan_note_midi[i];t->path=path_count?(t->note*7)%path_count:0;t->offset=(t->note*40503)&65535;}
  int age=clock_ms-t->start;if(!t->serial||age>=t->stop+1800||!path_count)continue;
  if((uint32_t)(tan_frames-tan_voice_frame[i])>8820u&&age<t->stop)t->stop=age;
  int held=min(age,t->stop),attack=smooth(held*32767/220),u=tclamp((age-t->stop)*32767/1800,0,32767),fade=32767-smooth(u);
  int u2=tq(u,u),u3=tq(u2,u),u4=tq(u3,u),distance=travelled(held)+(int)((int64_t)192*1800*(u-u3+u4/2)/(1000*32768));
  int path=t->path%path_count,len=lengths[path];if(!len)continue;
  heads[active]=((int)((int64_t)t->offset*len>>16)+distance)%len;
  int tail=min(208,len*45/100);tail=tq(tail,fade);tails[active]=max(2,tail);strengths[active]=tq(attack,fade);paths[active++]=path;
 }
 int phase=tclamp((clock_ms-transition_start)/45,0,16);
 for(int k=0;k<PIXELS;k++){
  int a=base[k],strength=0;
  if(a)for(int t=0;t<active;t++)if(owner[k]==paths[t]){
   int len=lengths[paths[t]],behind=(heads[t]-(int)arcs[k]+len)%len;
   if(behind<tails[t]){int v=(tails[t]-behind)*strengths[t]/tails[t];if(v>strength)strength=v;}
  }
  image[k]=(uint8_t)((a*(13107+tq(strength,19660)))>>15);
 }
 for(int i=0;i<dot_count;i++)image[dot_y[i]*320+dot_x[i]]=255;
 if(phase<16)for(int y=0;y<160;y++)for(int x=0;x<320;x++)if(bayer[(y&3)*4+(x&3)]>=phase)image[y*320+x]=old[y*320+x];
 return active||phase<16;
}
static void screen_init(void *scr){
 (void)scr;last_id=-1;clock_ms=0;previous_clock=tan_frames;transition_start=-1000;
 for(int k=0;k<PIXELS;k++)image[k]=0;
 for(int i=0;i<6;i++){trails[i].serial=tan_note_serial[i];trails[i].start=-10000;}
 for(int i=0;i<3;i++)op1_engine_knob_steps(&ENGINE_tanpura.voice,i,33);op1_engine_knob_steps(&ENGINE_tanpura.voice,3,4);
}
static void screen_update(void *scr,int dt){
 (void)dt;int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);for(int z=0;z<4;z++)tan_controls[z]=k[z];
 uint32_t now=tan_frames,elapsed=now-previous_clock;previous_clock=now;clock_ms+=(int)(elapsed*10u/441u);
 int id=atlas_id(k);if(id!=last_id){if(!build(id))return;last_id=id;}
 void*raster=op1_raster();int width=op1_panel_rows(raster);if(width!=320&&width!=376&&width!=400)return;
 panel_width=width;panel_height=width==320?156:width==400?198:188;
 int moving=animate();op1_screen_hash(scr,(uint32_t)(id+1)*31u+(uint32_t)width+(moving?(uint32_t)(clock_ms/50)*997u:0));
 if(!op1_raster_live(raster))return;
 uint16_t*pixels=*(uint16_t**)raster;int rasterRows=((const uint32_t*)raster)[3];
 for(int x=0;x<panel_width;x++){
  int sx=x*320/panel_width;
  for(int y=0;y<panel_height;y++){
   int sy=y*320/panel_width;unsigned c=sy<160?image[sy*320+sx]:0;
   pixels[(rasterRows-1-x)*256+y]=(uint16_t)(((c>>3)<<11)|((c>>2)<<5)|(c>>3));
  }
 }
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
