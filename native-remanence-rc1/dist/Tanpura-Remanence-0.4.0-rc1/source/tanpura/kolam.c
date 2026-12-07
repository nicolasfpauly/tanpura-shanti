/* v45 native renderer: fixed kolam foreground + image-history feedback. Mirror topology from Kolam Maker (MIT, Olivier Giulieri).
 * Fixed 16-unit lattice, complete grain stroke, six independent note trails.
 * Topology is built offline; raster/arc cache is rebuilt only on knob changes. */
#include "tanpura.h"
#include "atlas.h"
#include "sine.h"
#define PIXELS (320*160)
#define MAX_SPANS 524
#define MAX_DOTS 131
#define MAX_GRAINS 12288 /* bounded and checked for the complete rc3 atlas */
typedef struct{int16_t x,y;uint8_t state;} Gate;
typedef struct{int32_t ax,ay,bx,by,cx,cy,dx,dy;uint8_t curve,path;} Span;
typedef struct{uint32_t serial;int start,stop,note,path,offset;} Trail;
static uint8_t base[PIXELS],image[PIXELS],old[PIXELS],owner[PIXELS];
static uint16_t arcs[PIXELS],lengths[192];
/* Only the ink is indexed. Its order is path, then travelled distance. */
static uint16_t grain_index[MAX_GRAINS],path_begin[193],grain_count;
static uint8_t shade[16][256];static uint16_t rgb[256],device_x[321],device_y[161];
static int map_width,map_height,painted_key=-1;
static int heads[6],tails[6],strengths[6],trail_paths[6],active_trails;
static unsigned visited_grains,frame_grains,device_writes,record_skips,paint_calls;
static uint8_t cells[81],states[361],seen[1369];static Gate loop[MAX_SPANS];
static Span spans[MAX_SPANS];static int16_t dot_x[MAX_DOTS],dot_y[MAX_DOTS];
static Trail trails[6];
static int cols,rows,span_count,dot_count,path_count,last_id=-1,panel_width=400,panel_height=198;
static int origin_x,origin_y,buildPath,arcQ8,transition_start=-1000,clock_ms;
static uint32_t previous_clock,gui_remainder;
static const uint8_t bayer[16]={0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5};
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static unsigned hash(unsigned x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;return x^(x>>16);}
static int sqrt_i(unsigned n){unsigned x=0,bit=1u<<30;while(bit>n)bit>>=2;while(bit){if(n>=x+bit){n-=x+bit;x=(x>>1)+bit;}else x>>=1;bit>>=2;}return (int)x;}
static int has(int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&cells[y*cols+x];}
static int active_gate(int x,int y){return x%2==0?has(x/2-1,(y-1)/2)&&has(x/2,(y-1)/2):has((x-1)/2,y/2-1)&&has((x-1)/2,y/2);}
static int state_at(int x,int y){return active_gate(x,y)?states[y*(2*cols+1)+x]:(x%2==0?2:1);}
static int atlas_id(const int16_t*k){
 int stage=min(4,(int)k[0]*5/32768),g=(int)k[1]*2-32768;
 int style=g<=-8192?((g+32768)*4+12288)/24576:4+((g+8192)*19+20480)/40960;
 int white=((int)k[2]*32+16383)/32767;
 int core=atlas_lookup[(stage*24+min(23,style))*33+white];
 int side=stage>=2&&(-100*32+white*200)>20*32?white+1:0;
 return core|(side<<16);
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
 /* Exact integer DDA: same samples as dx*i/n, without a divide at each dab. */
 int qx=dx/n,qy=dy/n,qa=len/n,rx=tabs(dx%n),ry=tabs(dy%n),ra=len%n;
 int ex=0,ey=0,ea=0,px=x,py=y,pa=arcQ8,sx=dx<0?-1:1,sy=dy<0?-1:1;
 for(int i=0;i<=n;i++){
  dab(px,py,pa);px+=qx;py+=qy;pa+=qa;ex+=rx;ey+=ry;ea+=ra;
  if(ex>=n){px+=sx;ex-=n;}if(ey>=n){py+=sy;ey-=n;}if(ea>=n){pa++;ea-=n;}
 }
 arcQ8+=len;
}
/* Control-point differences are below 3584, so this product fits int32. */
static int lerp(int a,int b,int t){return a+(((b-a)*t)>>10);}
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
 const uint8_t*p=atlas_data+atlas_offsets[id];int mask=p[0]|p[1]<<8,curve_k=576+(int)p[2]*346/255;p+=3;
 const uint8_t*m=atlas_mask_data+atlas_mask_offsets[mask];cols=*m++;rows=*m++;int count=cols*rows,W=2*cols,H=2*rows;
 for(int n=0;n<count;n++)cells[n]=(m[n>>3]>>(n&7))&1;
 int stateCount=(W+1)*(H+1);for(int n=0;n<stateCount;n++)states[n]=0;
 int bit=0;for(int y=0;y<rows;y++)for(int x=1;x<cols;x++,bit++)if((p[bit>>3]>>(bit&7))&1)states[(2*y+1)*(W+1)+2*x]=2;
 for(int y=1;y<rows;y++)for(int x=0;x<cols;x++,bit++)if((p[bit>>3]>>(bit&7))&1)states[2*y*(W+1)+2*x+1]=1;
 origin_x=centre*256-cols*8*256;origin_y=80*256-rows*8*256;
 for(int y=0;y<rows;y++)for(int x=0;x<cols;x++)if(has(x,y)){
  if(dot_count>=MAX_DOTS)return 0;dot_x[dot_count]=(int16_t)(centre+(2*x+1-cols)*8);dot_y[dot_count++]=(int16_t)(80+(2*y+1-rows)*8);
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
   int qx=origin_x+b.x*8*256,qy=origin_y+b.y*8*256;Span*s=&spans[span_count++];
   s->ax=origin_x+(a.x+b.x)*8*128;s->ay=origin_y+(a.y+b.y)*8*128;
   s->dx=origin_x+(c.x+b.x)*8*128;s->dy=origin_y+(c.y+b.y)*8*128;
   s->bx=s->ax+((qx-s->ax)*curve_k>>10);s->by=s->ay+((qy-s->ay)*curve_k>>10);
   s->cx=s->dx+((qx-s->dx)*curve_k>>10);s->cy=s->dy+((qy-s->dy)*curve_k>>10);
   s->curve=b.state!=0;s->path=(uint8_t)buildPath;paint_span(s);
  }
  lengths[path_count++]=(uint16_t)(arcQ8/64);
 }
 return 1;
}
static void sift(int begin,int root,int n){
 for(;;){int child=root*2+1;if(child>=n)return;
  if(child+1<n&&arcs[grain_index[begin+child]]<arcs[grain_index[begin+child+1]])child++;
  if(arcs[grain_index[begin+root]]>=arcs[grain_index[begin+child]])return;
  uint16_t v=grain_index[begin+root];grain_index[begin+root]=grain_index[begin+child];grain_index[begin+child]=v;root=child;
 }
}
static int index_grains(void){
 uint16_t cursor[192];for(int p=0;p<=path_count;p++)path_begin[p]=0;
 unsigned count=0;for(int k=0;k<PIXELS;k++)if(base[k]){
  if(owner[k]>=path_count||++count>MAX_GRAINS)return 0;
  if(arcs[k]>=lengths[owner[k]])arcs[k]=(uint16_t)(arcs[k]%lengths[owner[k]]);
  path_begin[owner[k]+1]++;
 }
 for(int p=0;p<path_count;p++){path_begin[p+1]+=path_begin[p];cursor[p]=path_begin[p];}
 for(int k=0;k<PIXELS;k++)if(base[k])grain_index[cursor[owner[k]]++]=(uint16_t)k;
 grain_count=(uint16_t)count;
 for(int p=0;p<path_count;p++){
  int begin=path_begin[p],n=path_begin[p+1]-begin;
  for(int root=n/2;root>0;root--)sift(begin,root-1,n);
  for(int end=n-1;end>0;end--){uint16_t v=grain_index[begin];grain_index[begin]=grain_index[begin+end];grain_index[begin+end]=v;sift(begin,0,end);}
 }
 return 1;
}
static void snapshot_current(void){
 int phase=tclamp((clock_ms-transition_start)/15,0,16),k=0;
 for(int y=0;y<160;y++)for(int x=0;x<320;x++,k++)if(phase>=16||bayer[(y&3)*4+(x&3)]<phase)old[k]=image[k];
}
static void index_field(void);
static void ink_palette(int red);
static int base_q_value(void);
static int build(int id){
 snapshot_current();
 for(int k=0;k<PIXELS;k++){image[k]=base[k]=0;owner[k]=255;arcs[k]=0;}
 span_count=dot_count=path_count=0;
 int core=id&65535,side=id>>16;
 if(!component(core,160))return 0;if(side&&(!component(atlas_left[side-1],48)||!component(atlas_right[side-1],272)))return 0;
 for(unsigned k=0;k<PIXELS;k++)if(base[k]){unsigned h=hash(k+997);base[k]=(uint8_t)((base[k]*(176+(h&79)))>>8);}
 if(!index_grains())return 0;index_field();
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i];image[k]=(uint8_t)tq(base[k],base_q_value());}
 for(int i=0;i<dot_count;i++)image[dot_y[i]*320+dot_x[i]]=255;
 if(last_id>=0)transition_start=clock_ms;painted_key=-1;
 return span_count==4*dot_count;
}
static int smooth(int u){u=tclamp(u,0,32767);return tq(tq(u,u),98304-2*u);}
static int travelled(int held){return held<220?(int)((int64_t)192*held*held/440000):192*(held-110)/1000;}
static int plan_trails(void){
 int active=0;
 for(int i=0;i<6;i++){
  Trail*t=&trails[i];uint32_t seq=tan_note_serial[i];
  if(seq!=t->serial){t->serial=seq;t->start=clock_ms;t->stop=1400;t->note=tan_note_midi[i];t->path=path_count?(t->note*7)%path_count:0;t->offset=(t->note*40503)&65535;}
  int age=clock_ms-t->start;if(!t->serial||age>=t->stop+1800||!path_count)continue;
  if((uint32_t)(tan_frames-tan_voice_frame[i])>8820u&&age<t->stop)t->stop=age;
  int held=min(age,t->stop),attack=smooth(held*32767/220),u=tclamp((age-t->stop)*32767/1800,0,32767),fade=32767-smooth(u);
  int u2=tq(u,u),u3=tq(u2,u),u4=tq(u3,u),distance=travelled(held)+(int)((int64_t)192*1800*(u-u3+u4/2)/(1000*32768));
  int path=t->path%path_count,len=lengths[path];if(!len)continue;
  heads[active]=((int)((int64_t)t->offset*len>>16)+distance)%len;
  int tail=min(208,len*45/100);tail=tq(tail,fade);tails[active]=max(2,tail);strengths[active]=tq(attack,fade);trail_paths[active++]=path;
 }
 int phase=tclamp((clock_ms-transition_start)/15,0,16);
 active_trails=active;return active||phase<16;
}
static int lower_arc(int path,int value){
 int lo=path_begin[path],hi=path_begin[path+1];
 while(lo<hi){int m=(lo+hi)/2;if(arcs[grain_index[m]]<value)lo=m+1;else hi=m;}return lo;
}
static void paint_trails(void){
 visited_grains=0;paint_calls++;
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i];image[k]=(uint8_t)tq(base[k],base_q_value());}
 for(int t=0;t<active_trails;t++){
  int path=trail_paths[t],head=heads[t],tail=tails[t],len=lengths[path];
  int slope=(strengths[t]*61440)/(32768*tail);
  /* A closed path needs at most two small, binary-searched intervals. */
  int from[2]={max(0,head-tail+1),len+head-tail+1},to[2]={head+1,len},wraps=head<tail?2:1;
  for(int part=0;part<wraps;part++){
   int end=lower_arc(path,to[part]),unwrapped_head=head+(part?len:0);
   for(int i=lower_arc(path,from[part]);i<end;i++){
    int k=grain_index[i],behind=unwrapped_head-arcs[k];visited_grains++;
    int level=tclamp(((tail-behind)*slope+2048)>>12,0,15),v=shade[level][base[k]];
    if(v>image[k])image[k]=(uint8_t)v;
   }
  }
 }
 for(int i=0;i<dot_count;i++)image[dot_y[i]*320+dot_x[i]]=255;
}
static void map_panel(int width){
 if(map_width==width&&map_height==panel_height)return;map_width=width;map_height=panel_height;
 int drawnWidth=min(width,panel_height*2),drawnHeight=drawnWidth/2,ox=(width-drawnWidth)/2,oy=(panel_height-drawnHeight)/2;
 for(int x=0;x<=320;x++)device_x[x]=(uint16_t)(ox+(x*drawnWidth+319)/320);
 for(int y=0;y<=160;y++)device_y[y]=(uint16_t)(oy+(y*drawnHeight+159)/160);
}
static void put_pixel(uint16_t*pixels,int rasterRows,int x,int y,int value){
 int top=device_y[y],bottom=min(device_y[y+1],panel_height);uint16_t color=value==256?65535:rgb[value];
 for(int xx=device_x[x];xx<device_x[x+1];xx++){
  /* Panel rows come from the screen matrix; rasterRows can still be 400 on a
   * 320/376 panel. Using it here displaced the picture on physical panels. */
  uint16_t*dst=pixels+(panel_width-1-xx)*256+top;
  for(int yy=top;yy<bottom;yy++){*dst++=color;device_writes++;}
 }
}
#include "psyche.h"
static int base_q_value(void){return base_q;}
static void put_color(uint16_t*pixels,int x,int y,uint16_t color){
 int top=device_y[y],bottom=min(device_y[y+1],panel_height);
 for(int xx=device_x[x];xx<device_x[x+1];xx++){
  uint16_t*dst=pixels+(panel_width-1-xx)*256+top;
  for(int yy=top;yy<bottom;yy++){*dst++=color;device_writes++;}
 }
}
static void present(uint16_t*pixels,int rasterRows){
 int phase=tclamp((clock_ms-transition_start)/15,0,16);device_writes=frame_grains=0;
 /* Image history is behind the untouched foreground. Grid dots are not fed back. */
 if(feedback_mass)for(int y=0;y<160;y++)for(int x=0;x<320;x++){
  int v=feedback[(y*3/4)*FB_W+x*3/4];if(v>2)put_color(pixels,x,y,feedback_rgb[v]);
 }
 if(phase<16){int k=0;for(int y=0;y<160;y++)for(int x=0;x<320;x++,k++)if(old[k]&&bayer[(y&3)*4+(x&3)]>=phase)put_pixel(pixels,rasterRows,x,y,old[k]);}
 for(unsigned i=0;i<grain_count;i++){
  unsigned k=grain_index[i],y=(k*52429u)>>24,x=k-y*320;frame_grains++;
  if(phase>=16||bayer[(y&3)*4+(x&3)]<phase)put_pixel(pixels,rasterRows,(int)x,(int)y,image[k]);
 }
 for(int i=0;i<bg_count;i++){int k=bg_pixel[i];put_pixel(pixels,rasterRows,k%320,k/320,bg_value[i]);}
 /* Fixed full-screen 19 x 9 grid, independent of the active blue matrix. */
 for(int y=16;y<=144;y+=16)for(int x=16;x<=304;x+=16)put_pixel(pixels,rasterRows,x,y,256);
}
static void screen_init(void *scr){
 (void)scr;last_id=-1;clock_ms=0;previous_clock=tan_frames;gui_remainder=0;transition_start=-1000;
 map_width=map_height=0;painted_key=-1;optical_env=bg_count=0;last_ink=-1;feedback_reset();
 for(int v=0;v<256;v++){
  rgb[v]=(uint16_t)(((v>>3)<<11)|((v>>2)<<5)|(v>>3));
  for(int level=0;level<16;level++)shade[level][v]=(uint8_t)((v*(13107+tq(level*32767/15,19660)))>>15);
 }
 for(int k=0;k<PIXELS;k++)image[k]=0;
 for(int i=0;i<6;i++){trails[i].serial=tan_note_serial[i];trails[i].start=-10000;}
 op1_engine_knob_steps(&ENGINE_tanpura.voice,0,33);op1_engine_knob_steps(&ENGINE_tanpura.voice,1,127);
 op1_engine_knob_steps(&ENGINE_tanpura.voice,2,33);op1_engine_knob_steps(&ENGINE_tanpura.voice,3,33);
}
static void screen_update(void *scr,int dt){
 int16_t k[4];op1_synth_knobs_live(OP1_SCREEN_SLOT,k);for(int z=0;z<4;z++)tan_controls[z]=k[z];
 /* dt is GUI elapsed 64-sample blocks, including an idle synth. */
 uint32_t elapsed=(uint32_t)tclamp(dt,0,6890)*64000u+gui_remainder;clock_ms+=(int)(elapsed/44100u);gui_remainder=elapsed%44100u;
 if(last_ink!=k[3]){ink_palette(k[3]);painted_key=-1;}
 int id=atlas_id(k);if(id!=last_id){if(!build(id))return;last_id=id;}
 void*raster=op1_raster();int width=op1_panel_rows(raster);if(width!=320&&width!=376&&width!=400)return;
 panel_width=width;panel_height=width==320?156:width==400?198:188;
 int moving=optical_target()>0||optical_env>0||feedback_mass>0||clock_ms-transition_start<240,tick=moving?clock_ms/50:0,key=(id+1)*31+width+tick*997;
 /* The replacement phase is independent of the 33 ms trail cadence. Hash both,
  * otherwise a phase boundary inside one cadence bucket could be skipped. */
 op1_screen_hash(scr,(uint32_t)(id+1));op1_screen_hash(scr,(uint32_t)width);
 op1_screen_hash(scr,(uint32_t)tick);op1_screen_hash(scr,(uint32_t)tclamp((clock_ms-transition_start)/15,0,16));
 if(!op1_raster_live(raster)){record_skips++;return;}
 if(painted_key!=key){paint_psyche();painted_key=key;}
 map_panel(width);
 uint16_t*pixels=*(uint16_t**)raster;int rasterRows=((const uint32_t*)raster)[3];
 present(pixels,rasterRows);
}
const op1_screen_t SCREEN_tanpura={screen_init,screen_update};
