/* Native fixed-point port of the accepted browser tanpura. No float, heap or I/O.
 * The waveguide and oscillator layer run at 44.1 kHz; R246 receives 88.2 kHz.
 * Mono instrument bus; the two delay reservoirs are folded to mono. */
#include "tanpura.h"
#include "waveguide.h"
#include "sine.h"
#include "soft.h"
volatile uint32_t tan_plucks,tan_frames;
volatile int32_t tan_energy;
volatile int16_t tan_controls[4]={16384,16384,16384,16384};
typedef struct {
 uint32_t phase[10];
 int32_t env,release,attack,mod,lp,previous,sm[4];
 uint8_t held,live,fresh;
} TVoice;
static TVoice voice[6];
static int16_t wg[64],tank[2][32768];
static uint32_t writepos,drift,seed=13;
static int32_t tankdc;
static int sn(uint32_t p){uint32_t a=p>>22,f=(p>>7)&32767;return rg_sine[a]+tq(rg_sine[(a+1)&1023]-rg_sine[a],f);}
static int soft(int x){unsigned a=x<0?(unsigned)-x:(unsigned)x;if(a>524288)a=524288;unsigned i=a>>8,f=a&255;int y=soft_lut[i];if(i<2048)y+=(soft_lut[i+1]-y)*f>>8;return x<0?-y:y;}
static int vi(void *self){int i=op1_voice_index(self);return i>=0&&i<6?i:0;}
static void note_on(void *self,const int16_t *p){
 int i=vi(self);TVoice*s=&voice[i];for(int j=0;j<10;j++)s->phase[j]=i*55834575u;
 s->env=s->release=0x7fffffff;s->attack=s->mod=s->lp=s->previous=0;s->held=s->live=s->fresh=1;
 for(int j=0;j<4;j++)s->sm[j]=(int32_t)p[j]*2-32767;
 rg_on(i,++seed*7919u+13u);tan_plucks++;
}
static void note_off(void *self){voice[vi(self)].held=0;}
static int finished(void *self){TVoice*s=&voice[vi(self)];return !s->live;}
static void render(void *self,int16_t *out,const int16_t *p){
 int i=vi(self);TVoice*s=&voice[i];
 if(!s->live){for(int n=0;n<128;n++)out[n]=0;return;}
 for(int j=0;j<4;j++){s->sm[j]+=tq((int32_t)p[j]*2-32767-s->sm[j],746);tan_controls[j]=p[j];}
 int a=s->sm[0],j=s->sm[1],b=s->sm[2],r=s->sm[3];
 int ep=tedge(a),ej=tedge(j),eb=tedge(b),er=tedge(r),wild=tclamp(ep+ej+eb+er,0,32767);
 int dark=tclamp((-tq(a,ep)-tq(j,ej)-tq(b,eb)-tq(r,er))/2,0,32767);
 int16_t k[4]={(int16_t)(13500+tq(a,11000)),(int16_t)(14500+tq(j,9000)),(int16_t)(11000+tq(b,9000)),(int16_t)(19000+tq(er,13767))};
 uint32_t inc=(uint32_t)OP1_PITCH_INC[64];inc=inc>389566194u?779132389u:inc*2;
 rg_render(i,wg,k,inc);
 // Times in milliseconds. Block envelopes interpolate through each 64-frame block.
 int decayms=2000+tq(er,70000)+tq(eb,7000),relms=500+tq(er,4000);
 int32_t env0=s->env,rel0=s->release;
 int32_t envloss=(int32_t)(((int64_t)s->env*64000)/((int64_t)44100*decayms));
 int32_t relloss=s->held?0:(int32_t)(((int64_t)s->release*64000)/((int64_t)44100*relms));
 int32_t envstep=-(envloss>>6),relstep=-(relloss>>6),env=env0,rel=rel0;
 // Q31 attack multiplier, matching the browser's 32..18032-frame rise.
 int at=32+tq(tq(tclamp(-a,0,32767),ep),18000);
 int32_t attackcoef=(int32_t)(2147483647u/(uint32_t)at);
 int level=op1_voice_vel_gain(self),norm=1073741824/(32768+tq(wild,13107));
 int lowcoef=18022-tq(dark,16876),darkmix=tq(dark,22938);
 uint32_t step[10];
 step[0]=inc;step[1]=inc/2;step[2]=inc/4;
 step[3]=(uint32_t)(((uint64_t)inc*(46341+tq(eb,10158)))>>15);
 step[4]=(uint32_t)(((uint64_t)inc*16286)>>15);
 step[5]=(uint32_t)(((uint64_t)inc*(88998+tq(eb,3703)))>>15);
 step[6]=(uint32_t)(((uint64_t)inc*(j<0?16482:53020))>>15);
 step[7]=(uint32_t)(((uint64_t)inc*426)>>15);
 step[8]=inc+(inc/10000)*7;step[9]=inc*2+(inc/1000);
 for(int n=0;n<64;n++){
  int32_t attack=s->attack;s->attack=attack+(int32_t)(((int64_t)(2147483647-attack)*attackcoef)>>31);
  int sub=sn(s->phase[1])+tq(sn(s->phase[2]),18022);
  uint32_t fmoffset=(uint32_t)((int64_t)tq(sn(s->phase[4]),ej)*3*131072);
  int fm=sn(s->phase[3]+fmoffset);
  uint32_t cloffset=(uint32_t)((int64_t)tq(fm,eb)*367002);
  int cluster=(sn(s->phase[5]+cloffset)+fm)/2;
  uint32_t orgoffset=(uint32_t)((int64_t)sn(s->phase[7])*9175);
  int organic=sn(s->phase[0])+tq(sn(s->phase[0]*2+orgoffset),7864);
  int shade=tq(dark,sub)+tq(32767-dark,tq(sub,14746)+tq(organic,18022));
  uint32_t ringoff=(uint32_t)((int64_t)tq(s->mod,ej)*235930);
  int ring=sn(s->phase[6]+ringoff);
  int growl=soft(tq(organic+tq(tq(fm,ej),26214)+tq(s->mod,13107),32768+ej*8));
  s->mod+=tq(growl-s->mod,2949);
  int strange=tq(shade,19661+tq(dark,13107))+tq(tq(cluster,eb),b>0?32767:11469)+tq(tq(growl,ej),22938);
  strange=tq(strange,32768-ej/2);strange+=tq(tq(tq(strange,ring),ej),21299);
  int bloom=tq(tq(sn(s->phase[8])+sn(s->phase[9])/4,115),32768-tq(wild,22938));
  int added=tq(tq(strange,tq(wild,1802))+bloom,(int)(env>>16));added=tq(added,s->attack>>16);
  int x=tq(tq(wg[n],26214),32768-tq(dark,21299))+added;
  x=tq(tq(x,rel>>16),norm);
  s->lp+=tq(x-s->lp,lowcoef);x=tq(x,32768-darkmix)+tq(s->lp,darkmix);
  x=tq(x,level);x=op1_sat16(x);
  out[2*n]=(int16_t)((s->previous+x)/2);out[2*n+1]=(int16_t)x;s->previous=x;
  env+=envstep;rel+=relstep;
  for(int z=0;z<10;z++)s->phase[z]+=step[z];
 }
 s->env=env0-envloss;s->release=rel0-relloss;s->fresh=0;
 if(tq(s->env>>16,s->release>>16)<2)s->live=0;
}
static void sum_block(int16_t *bus,int fresh){
 if(fresh){for(int n=0;n<32768;n++)tank[0][n]=tank[1][n]=0;writepos=drift=0;tankdc=0;}
 int r=(int)tan_controls[3]*2-32767,b=(int)tan_controls[2]*2-32767;
 int er=tedge(r),eb=tedge(b),wild=0;
 for(int k=0;k<4;k++)wild+=tedge((int)tan_controls[k]*2-32767);
 wild=tclamp(wild,0,32767);
 int fb=5898+tq(er,23593),wet=1475+tq(er,21299)+tq(eb,4588),peak=0;
 int wob=tq(sn(drift),4+tq(wild,39));drift+=2251799u; // 0.000008 cycles/sample * 64
 for(int n=0;n<64;n++){
  unsigned wp=writepos;
  int l=tank[0][(wp-7847-wob)&32767],rr=tank[1][(wp-11027+wob*7/10)&32767];
  int h=(l+rr)/2+tq((tank[1][(wp-17431)&32767]+tank[0][(wp-23117)&32767])/2,11469);
  int input=bus[n];tank[0][wp]=(int16_t)soft(input+tq(rr,fb));tank[1][wp]=(int16_t)soft(input+tq(l,fb));
  int x=input+tq(h,wet);tankdc+=(x-tankdc)/1024;
  x=soft(tq(x-tankdc,45875));x=tq(x,19661);bus[n]=(int16_t)x;
  if(tabs(x)>peak)peak=tabs(x);writepos=(wp+1)&32767;
 }
 tan_energy=peak;tan_frames+=64;
}
const op1_engine_sum_t ENGINE_tanpura={ {note_on,render,note_off,{0,0,0,0}},finished,sum_block };
