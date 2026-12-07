#include "atlas.h"
#define MAX_SPANS 524
#define MAX_DOTS 131
typedef struct{int16_t x,y;uint8_t state;} Gate;
typedef struct{int32_t ax,ay,bx,by,cx,cy,dx,dy;uint8_t curve,path;} Span;
static uint8_t cells[81],states[361],seen[1369];static Gate loop[MAX_SPANS];
static uint16_t lengths[192];static Span spans[MAX_SPANS];static int16_t dot_x[MAX_DOTS],dot_y[MAX_DOTS];
static int cols,rows,span_count,dot_count,path_count,origin_x,origin_y,buildPath,arcQ8;
static int has(int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&cells[y*cols+x];}
static int active_gate(int x,int y){return x%2==0?has(x/2-1,(y-1)/2)&&has(x/2,(y-1)/2):has((x-1)/2,y/2-1)&&has((x-1)/2,y/2);}
static int state_at(int x,int y){return active_gate(x,y)?states[y*(2*cols+1)+x]:(x%2==0?2:1);}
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
   s->curve=b.state!=0;s->path=(uint8_t)buildPath;
  }
  lengths[path_count++]=(uint16_t)(arcQ8/64);
 }
 return 1;
}
