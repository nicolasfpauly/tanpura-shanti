/* Original implementation: dispersive plucked waveguide with asymmetric bridge colour.
 * A sonic study, not a calibrated physical reconstruction. GPL-3.0-or-later. */
#include "engine.h"
#include "sine.h"
#define N 2048
#define MASK (N-1)
typedef struct {
 int32_t d[N], ap[32];
 uint32_t write, rng, phase;
 int32_t low, dc, body, outdc, smooth[4], last, level;
 int fresh;
} Voice;
static Voice voices[RG_VOICES];
static int32_t clamp(int32_t x,int32_t lo,int32_t hi){return x<lo?lo:(x>hi?hi:x);}
static int32_t mul(int32_t a,int32_t b){int64_t v=(int64_t)a*b;return (int32_t)((v+(v<0?32767:0))>>15);}
static int32_t sn(uint32_t p){return rg_sine[(p>>22)&1023];}
void rg_on(int v,uint32_t seed){
 if(v<0||v>=RG_VOICES)return;
 Voice *s=&voices[v];s->fresh=1;s->rng=seed?seed:1;s->phase=0;s->low=s->dc=s->body=s->outdc=s->last=0;s->write=0;s->level=0;
}
int rg_level(int v){return v>=0&&v<RG_VOICES?voices[v].level:0;}
void rg_render(int v,int16_t *out,const int16_t k[4],uint32_t inc){
 if(v<0||v>=RG_VOICES){for(int n=0;n<RG_BLOCK;n++)out[n]=0;return;}
 Voice *s=&voices[v];
 for(int i=0;i<4;i++){
  int t=clamp(k[i],0,32767);
  if(s->fresh)s->smooth[i]=t;
  else s->smooth[i]+=(t-s->smooth[i])>>3;
 }
 int pl=s->smooth[0],ja=s->smooth[1],bo=s->smooth[2],re=s->smooth[3];
 /* Period computed once per block; 24 Hz .. 8 kHz. 0.5 sample loss-filter correction. */
 if(inc<2337397u)inc=2337397u;if(inc>779132389u)inc=779132389u;
 uint32_t period=(uint32_t)((((uint64_t)1)<<48)/inc);
 int32_t delay=(int32_t)period-98304;
 if(delay<2*65536)delay=2*65536;
 if(delay>(N-3)*65536)delay=(N-3)*65536;
 if(s->fresh){
  int32_t low=0;
  for(int i=0;i<N;i++){
   s->rng=s->rng*1664525u+1013904223u;
   int32_t noise=(int32_t)(s->rng>>17)-16384;
   low+=mul(noise-low,2000+(pl>>1));
   s->d[i]=low*256;
  }
  for(int i=0;i<32;i++)s->ap[i]=0;
  s->fresh=0;
 }
 /* Natural middle travel; only upper quarter adds pronounced dispersion. */
 int extreme=clamp((bo-23000)*3,0,28000);
 int dispersion=300+mul(bo,1200)+extreme;
 int tail=clamp((re-24576)*4,0,32767);
 int ms=1000+mul(re,re)*12000/32768+mul(tail,tail)*60000/32768;
 int loss_per_cycle=(int)((uint64_t)period*226354u*1000u/((uint64_t)44100u*(uint32_t)ms*65536u));
 int feedback=32768-clamp(loss_per_cycle,1,3000); /* strictly dissipative */
 int loss=32000+mul(pl,760);
 int buzz=ja;
 int threshold=(10000-mul(ja,9000))*256;
 int peak=0;
 for(int n=0;n<RG_BLOCK;n++){
  uint32_t pos=((s->write<<16)-(uint32_t)delay)&((N<<16)-1);
  int a=pos>>16, f=(int)(pos&65535u)>>1;
  int x=s->d[a]+mul(s->d[(a+1)&MASK]-s->d[a],f);
  s->low+=mul(x-s->low,loss);
  /* Lossless first-order allpass; changing its dispersion stretches partials. */
  int z=s->ap[0]-mul(s->low,dispersion)+mul(s->ap[1],dispersion);
  s->ap[0]=s->low;s->ap[1]=clamp(z,-24000*256,24000*256);
  int loop=z;
  /* Gentle asymmetric contact removes loop energy rather than adding gain. */
  int contact=loop>threshold?loop-threshold:0;
  loop-=mul(contact,ja>>4);
  s->last+=(loop-s->last)/32768;
  loop-=s->last;
  s->d[s->write&MASK]=mul(loop,feedback);
  s->write=(s->write+1)&MASK;
  /* An AC-coupled contact pickup gives the jawari its moving overtone edge. */
  int rect=x<0?-x:x;
  s->dc+=(rect-s->dc)/128;
  int high=rect-s->dc;
  s->body+=mul(x-s->body,1700+(bo>>2));
  s->phase+=35000u+(uint32_t)(extreme*3);
  int shimmer=mul(high,sn(s->phase));
  int y=x+mul(high,buzz)+mul(s->body-x,bo>>2)+mul(shimmer,extreme>>1);
  s->outdc+=(y-s->outdc)/1024;
  y=clamp((y-s->outdc)/256,-24000,24000);
  /* Smooth saturation, no gain jumps at extremal settings. */
  y-=mul(mul(y,y),y)>>2;
  out[n]=(int16_t)(y>>1);
  int av=y<0?-y:y;if(av>peak)peak=av;
 }
 s->level=peak;
}
/* A woven, dot-centred rangoli-inspired geometry. The four controls jointly
 * change the knot, not merely the colour. Q10 coordinates shared by native and web. */
void rg_geometry(const int16_t k[4],int energy,uint32_t time,int path,int point,int32_t *x,int32_t *y){
 uint32_t t=(uint32_t)point*(0xffffffffu/192u);
 uint32_t offset=(uint32_t)path*0x40000000u;
 int32_t p=clamp(k[0],0,32767),j=clamp(k[1],0,32767),b=clamp(k[2],0,32767),r=clamp(k[3],0,32767);
 uint32_t warp=(uint32_t)(p*8192+j*2048+b*4096+r*1024);
 int32_t breath=mul(clamp(energy,0,32767),sn(time*1700000u+offset));
 int32_t w=68000+mul(b,16000),h=41000+mul(r,7000);
 int32_t xx=sn(3*t+offset+warp), yy=sn(4*t+offset+(uint32_t)(j*4096));
 int32_t knot=sn(7*t+offset+(uint32_t)(b*8192));
 *x=160*1024+((w>>5)*xx>>10)+mul(knot,p>>2)+mul(breath,sn(t+offset))/6;
 *y=88*1024+((h>>5)*yy>>10)+mul(sn(9*t+warp),j>>3)+mul(breath,sn(2*t))/8;
}
