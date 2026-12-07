/* RANGOLI study 02 — browser-only stereo sound exploration.
 * Original code, GPL-3.0-or-later. Not optimized for an OP-1 processor. */
#include "engine.h"
#include "sine.h"
static int16_t knobs[4]={13500,14500,11000,19000},block[128];
static float target[4],sm[4];
static uint32_t pitch[6],age[6],clock;
static int notes[6],held[6];
typedef struct {float phase,env,attack,release,mod,lp;int live;} Voice;
static Voice v[6];
static float output[256],tank[2][32768],dc[2];static unsigned wp;static float drift;
static float absf(float x){return x<0?-x:x;}
static float clip(float x,float lo,float hi){return x<lo?lo:x>hi?hi:x;}
static float soft(float x){return x/(1+absf(x));}
static float sine(float x){int whole=(int)x;x-=whole;if(x<0)x+=1;float at=x*1024;int i=(int)at;float f=at-i;return (rg_sine[i&1023]+f*(rg_sine[(i+1)&1023]-rg_sine[i&1023]))/32768.f;}
static float edge(float x){float y=clip((absf(x)-.35f)/.65f,0,1);return y*y*(3-2*y);}
static float readtap(int ch,float delay){float p=(float)wp-delay;while(p<0)p+=32768;int i=(int)p;float f=p-i;return tank[ch][i&32767]+f*(tank[ch][(i+1)&32767]-tank[ch][i&32767]);}
void controls(int a,int b,int c,int d){int k[4]={a,b,c,d};for(int i=0;i<4;i++)target[i]=clip(k[i]/16383.5f-1,-1,1);}
void note(int midi,uint32_t inc){int n=0;for(int i=0;i<6;i++){if(!v[i].live){n=i;break;}if(age[i]<age[n])n=i;}
 notes[n]=midi;pitch[n]=inc;held[n]=1;age[n]=++clock;v[n].phase=.013f*n;v[n].mod=0;v[n].env=1;v[n].attack=0;v[n].release=1;v[n].lp=0;v[n].live=1;rg_on(n,clock*7919u+13u);}
void off(int midi){for(int i=0;i<6;i++)if(notes[i]==midi)held[i]=0;}
void panic(void){for(int i=0;i<6;i++){held[i]=0;v[i].live=0;}for(int c=0;c<2;c++){dc[c]=0;for(int j=0;j<32768;j++)tank[c][j]=0;}wp=0;}
static int meter;
float *process(void){
 for(int i=0;i<4;i++)sm[i]+=(target[i]-sm[i])*.045f;
 float p=sm[0],j=sm[1],b=sm[2],r=sm[3],ep=edge(p),ej=edge(j),eb=edge(b),er=edge(r);
 float wild=clip(ep+ej+eb+er,0,1),dark=clip((-p*ep-j*ej-b*eb-r*er)*.5f,0,1);
 knobs[0]=(int16_t)clip(13500+p*11000,0,32767);knobs[1]=(int16_t)clip(14500+j*9000,0,32767);
 knobs[2]=(int16_t)clip(11000+b*9000,0,32767);knobs[3]=(int16_t)(19000+er*13767);
 for(int n=0;n<256;n++)output[n]=0;
 float max=0;
 for(int i=0;i<6;i++)if(v[i].live){
  rg_render(i,block,knobs,pitch[i]);Voice *s=&v[i];float inc=pitch[i]/4294967296.f;
  float decay=1.f-1.f/(44100.f*(2.f+er*70.f+eb*7.f));
  float rel=1.f-1.f/(44100.f*(.5f+er*4.f));
  float attack=1.f/(32.f+clip(-p,0,1)*ep*18000.f);
  float pan=(i-2.5f)*.07f;
  for(int n=0;n<128;n++){
   s->env*=decay;if(!held[i])s->release*=rel;s->attack+=(1-s->attack)*attack;
   float phase=s->phase,sub=sine(phase*.5f)+.55f*sine(phase*.25f);
   float fm=sine(phase*(1.4142136f+eb*.31f)+sine(phase*.497f)*ej*3.f);
   float cluster=(sine(phase*(2.716f+eb*.113f)+fm*eb*2.8f)+fm)*.5f;
   float organic=sine(phase)+.24f*sine(phase*2.f+sine(phase*.013f)*.07f);
   float shade=dark*sub+(1-dark)*(.45f*sub+.55f*organic);
   float ring=sine(phase*(j<0?.503f:1.618034f)+s->mod*ej*1.8f);
   float growl=soft((organic+fm*ej*.8f+s->mod*.4f)*(1+ej*8));
   s->mod+=(growl-s->mod)*.09f;
   float strange=(shade*(.6f+dark*.4f)+cluster*eb*(b>0?1.f:.35f)+growl*ej*.7f);
   strange*=1.f-ej*.5f;strange+=strange*ring*ej*.65f;
   float dry=block[n]/32768.f*.8f;
   float bloom=.0035f*(sine(phase*1.0007f)+.25f*sine(phase*2.001f))*(1-wild*.7f);
   float added=(strange*.055f*wild+bloom)*s->env*s->attack;
   float x=(dry*(1-dark*.65f)+added)*s->release/(1+wild*.4f);
   s->lp+=(x-s->lp)*(.55f-dark*.515f);
   x=x*(1-dark*.7f)+s->lp*dark*.7f;
   output[n]+=x*(1-pan);output[128+n]+=x*(1+pan);
   s->phase+=inc;if(s->phase>4096)s->phase-=4096;
  }
  if(s->release*s->env<.00003f)s->live=0;
 }
 for(int n=0;n<128;n++){
  drift+=.000008f;if(drift>1)drift-=1;
  float wob=sine(drift)*(4+wild*39),fb=.18f+er*.72f;
  float l=readtap(0,7847+wob),rr=readtap(1,11027-wob*.71f);
  float hazeL=l+readtap(1,17431)*.35f,hazeR=rr+readtap(0,23117)*.35f;
  tank[0][wp]=soft(output[n]+rr*fb);
  tank[1][wp]=soft(output[128+n]+l*fb);
  float wet=.045f+er*.65f+eb*.14f;
  for(int c=0;c<2;c++){
   float x=output[c*128+n]+(c?hazeR:hazeL)*wet;
   dc[c]+=(x-dc[c])*.001f;x=soft((x-dc[c])*1.4f);
   output[c*128+n]=x;
   if(absf(x)>max)max=absf(x);
  }
  wp=(wp+1)&32767;
 }
 meter=(int)clip(max*180000,0,32767);return output;
}
int energy(void){return meter;}
