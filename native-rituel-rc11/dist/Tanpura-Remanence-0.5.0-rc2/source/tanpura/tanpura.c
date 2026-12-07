/* v31 harmonic cloud, fixed-point native port. GPL-3.0-or-later.
 * Twelve additive partials with slow beating and light phase modulation, plucked
 * delay string and four per-voice body resonators. No heap, floats or I/O.
 * The string runs at 22.05 kHz; modal/body banks at 11.025 kHz with linear
 * reconstruction and a 4.9 kHz partial cutoff. Jawari stays in the string path.
 * Twelve additive modes and four body modes per independent string; bounded
 * work is constant across polyphony. Native T2 owns amplitude/release. */
#include "tanpura.h"
#include "sine.h"
#include "dsp_tables.h"
#define MODES 12
#define BANK_MODES 28
#define DELAY 2048
#define ONE 8388608
volatile uint32_t tan_plucks,tan_frames;
volatile int32_t tan_energy;
volatile int16_t tan_controls[4]={16384,16384,16384,0};
volatile uint32_t tan_note_serial[6],tan_voice_frame[6];
volatile int16_t tan_note_midi[6],tan_voice_level[6];
typedef struct {
 int32_t d[DELAY],low,dc,hpIn,hpOut,previous,sm[4];
 int32_t modalGain[MODES],amp[MODES],loss[MODES],detune[MODES],detuneStep[MODES],target[MODES],pmDepth[MODES];
 uint32_t phase,offset[MODES],lfo[MODES],lfoStep[MODES],age,write;
 int32_t re[4],im[4],co[4],si[4],bodyLoss,bodyInject;
 int fresh,seed;int32_t modalCached,bodyCached,polyGain;
} TVoice;
static TVoice voices[6];static uint32_t serial;
static inline int32_t mul31(int32_t a,int32_t b){
#ifdef __bfin__
 return __builtin_bfin_mult_fr1x32x32(a,b);
#else
 return (int32_t)(((int64_t)a*b)>>31);
#endif
}
static inline int32_t mul30(int32_t a,int32_t b){return mul31(a,b)*2;}
static int sn(uint32_t p){unsigned a=p>>22;int f=(int)((p>>7)&32767);return rg_sine[a]+((rg_sine[(a+1)&1023]-rg_sine[a])*f>>15);}
static inline int m16(int a,int b){return (int32_t)(int16_t)a*(int16_t)b;}
static inline int sn_fast(uint32_t p){return rg_sine[p>>22];}
static int soft_contact(int32_t x){if(x<=0)return 0;unsigned i=(unsigned)x>>14;if(i>=1024)return contact_lut[1024];return contact_lut[i]+tq(contact_lut[i+1]-contact_lut[i],(x&16383)*2);}
static int bipolar(int v){int x=v*2-32768;return x>0?x+1:x< -32767?-32767:x;}
static int vi(void *s){int i=op1_voice_index(s);return i>=0&&i<6?i:0;}
static uint32_t pitch(int n){uint32_t p=(uint32_t)OP1_PITCH_INC[n];return p>389566194u?779132389u:p<1168698u?2337397u:p*2u;}
static void note_on(void *self,const int16_t *p){
 int i=vi(self);TVoice*s=&voices[i];s->fresh=1;s->seed=(int)(++serial&3);s->age=0;
 for(int k=0;k<4;k++)s->sm[k]=bipolar(k==2?32767-p[k]:p[k]);
 tan_note_serial[i]=serial;tan_voice_frame[i]=tan_frames;tan_voice_level[i]=32767;tan_plucks++;
}
static void render(void *self,int16_t *out,const int16_t *p){
 int i=vi(self);TVoice*s=&voices[i];
 for(int k=0;k<4;k++){s->sm[k]+=tq(bipolar(k==2?32767-p[k]:p[k])-s->sm[k],1024);tan_controls[k]=p[k];}tan_controls[3]=p[3];
 int polyphony=0;for(int v=0;v<6;v++)if((uint32_t)(tan_frames-tan_voice_frame[v])<256u&&tan_voice_level[v]>64)polyphony++;
 if(polyphony<1)polyphony=1;
 static const int16_t poly_gain[6]={32767,32767,32767,31129,28180,26214};
 int desired_gain=poly_gain[polyphony-1];if(s->fresh)s->polyGain=desired_gain;else s->polyGain+=tq(desired_gain-s->polyGain,8192);
 int voice_limit=30000/polyphony,knee=voice_limit*7/10,knee_room=voice_limit-knee;
 int knee_scale=(int)(((int64_t)32768*32768)/(2*knee_room));
 int blue=s->sm[0],green=s->sm[1],white=s->sm[2],red=s->sm[3],x=blue,cloud=x>0?x:0,clean=x<0?-x:0;
 uint32_t inc=pitch(64)*2u;int32_t period=(int32_t)(((uint64_t)1<<48)/inc);
 int alpha=28836+tq(blue,blue<0?6226:2621);alpha=32768-tq(32768-alpha,32768-alpha);
 int32_t delay=period-(int32_t)(((int64_t)(32768-alpha)*65536)/alpha);delay=tclamp(delay,2*65536,(DELAY-3)*65536);
 int life=x<0?13000-tq(clean,11200):13000+tq(cloud,19000);
 int scale=pow_half[tclamp((red+32767)*32/65534,0,32)];life=tq(life,scale);if(life<100)life=100;
 int32_t roundLoss=(int32_t)(((int64_t)period*10266)/life);roundLoss=tclamp(roundLoss,1,268435456);
 int32_t feedback=2147483647-roundLoss+mul31(roundLoss,roundLoss)/2;
 int jaw=tq(tq(18022,32767-clean),32767-tq(cloud,18350));jaw=tq(jaw,32768+tq(white,13107));
 int drive=tq(cloud,1174);drive=tq(drive,32768+tq(blue,11469));
 int invScale=(int)(((int64_t)32768*32768)/scale);
 for(int m=0;m<12;m++){
  s->detune[m]=tq(detune_ratio[s->seed*BANK_MODES+m],green<0?200+tq(green,200):200+tq(green,32567));
  s->pmDepth[m]=tq(pm_depth[m],cloud);
  s->detuneStep[m]=(int32_t)(((int64_t)inc*s->detune[m])>>23);
  s->lfoStep[m]=(uint32_t)tq((int32_t)lfo_increment[m],32768+tq(green,19661));
  int32_t loss=x<0?partial_loss_clean[m]:partial_loss_cloud[s->seed*BANK_MODES+m];s->loss[m]=tq(loss,invScale);
 }
 s->bodyLoss=x>0?9610:240250;s->bodyLoss=tq(s->bodyLoss,invScale)*2;s->bodyInject=s->bodyLoss*43/10;
 for(int m=0;m<4;m++){uint32_t w=(uint32_t)((uint64_t)inc*(m+1));s->co[m]=sn(w+1073741824u);s->si[m]=sn(w);}
 if(s->fresh){
  int min_delay_fill=(delay>>16)+4;if(min_delay_fill>DELAY)min_delay_fill=DELAY;
  uint32_t phase=0,rng=123u+(uint32_t)s->seed*7919u;
  int start=DELAY-min_delay_fill;
  for(int n=start;n<DELAY;n++){
   int32_t tri=phase<816043786u?tq((int32_t)(phase>>9),172463):tq((int32_t)((0xffffffffu-phase)>>9),40454);
   rng=rng*1664525u+1013904223u;s->d[n]=tq(tri-ONE/2,17039)+(int32_t)(rng>>18)-8192;phase+=inc;
  }
  s->modalCached=s->bodyCached=0;s->phase=s->write=0;s->low=s->dc=s->hpIn=s->hpOut=s->previous=0;
  for(int m=0;m<12;m++){s->offset[m]=0;s->lfo[m]=(uint32_t)(m*505000000u+s->seed*683000000u);s->amp[m]=x>0?tq(partial_weight[m],492):partial_weight[m];}
  for(int m=0;m<4;m++){s->re[m]=0;s->im[m]=tq(body_initial[m],cloud)>>8;}
  s->fresh=0;int note=0;uint32_t diff=0xffffffffu;
  for(int n=0;n<128;n++){uint32_t d=inc>midi_increment[n]?inc-midi_increment[n]:midi_increment[n]-inc;if(d<diff){diff=d;note=n;}}
  tan_note_midi[i]=(int16_t)note;
 }
 int32_t ampRise=tclamp((int)(s->age>=70560u?32767u:s->age*32768u/70560u),0,32767);ampRise=tq(tq(ampRise,ampRise),98304-2*ampRise);
 int gain=x<0?52855+tq(clean,79431):52855-tq(cloud,8356);
 gain=tq(gain,32768+tq(cloud,9830));
 gain=tq(gain,21300);gain=tq(gain,s->polyGain);gain=tq(gain,op1_voice_vel_gain(self)); // Raised master level; independent polyphonic headroom below.
 int mixMode=tclamp(6000+tq(cloud,24000)+tq(green>0?green:0,3000),0,32767),wet=x>0?tq(cloud,49152):4588;
 /* Constant work per voice: adding a note never removes partials from older notes. */
 int detail=12;
 int maxH=(int)(966367641u/inc);if(maxH>detail)maxH=detail;
 for(int m=0;m<12;m++){
  s->target[m]=tq(tq(partial_weight[m],ampRise),32768+tq(sn(s->lfo[m]),4588));s->lfo[m]+=s->lfoStep[m]*64;
  if(cloud>0)s->amp[m]+=tq(s->target[m]-s->amp[m],192);else s->amp[m]-=mul31(s->amp[m],s->loss[m]*64);
  s->modalGain[m]=tclamp(tq(s->amp[m],tclamp(32768+tq(white,m*2000),0,65535))>>8,0,32767);
 }
 /* The cloud keeps an independent string attack, even while older notes ring. */
 int pluck_window=s->age<13230u?(int)((13230u-s->age)*32767u/13230u):0;
 mixMode-=tq(cloud,tq(pluck_window,19660));
 s->previous=tclamp(s->previous,-voice_limit,voice_limit);
 int nativeLevel=0,contactFeed=tq(jaw,786);
 for(int n=0;n<32;n++){
  uint32_t sampleInc=pitch(4*n+3)*2u,pos=((s->write<<16)-(uint32_t)delay)&((DELAY<<16)-1);int a=(int)(pos>>16),f=(int)((pos&65535u)>>1);
  int32_t y=s->d[a]+tq(s->d[(a+1)&(DELAY-1)]-s->d[a],f);s->low+=tq(y-s->low,alpha);
  int32_t contact=soft_contact(s->low-218104);s->dc+=tq(contact-s->dc,49);
  int32_t feed=drive?tq(tq(sn_fast(s->phase)+tq(sn_fast(s->phase*2),7209),drive),ampRise):0;
  s->d[s->write]=tclamp(mul31(s->low,feedback)-tq(contact,contactFeed)+feed,-10066330,10066330);s->write=(s->write+1)&(DELAY-1);
  int32_t string=s->low+tq(contact-s->dc,jaw*4),modal=0;
  int mod=cloud?sn_fast(s->phase*2+((s->phase>>12)*197u>>4)):0;
  if(!(n&1)&&mixMode)for(int m=0;m<maxH;m++){
   int h=m+1;
   uint32_t pm=cloud?(uint32_t)(m16(mod,s->pmDepth[m]>>16)*2):0;
   modal+=m16(sn_fast(s->phase*(unsigned)h+s->offset[m]+pm),s->modalGain[m])>>7;
   s->offset[m]+=(uint32_t)s->detuneStep[m]*2u;
  }
  if(!(n&1)){modal=tq(modal,18022);int32_t current=modal;modal=(s->modalCached+current)/2;s->modalCached=current;}else modal=s->modalCached;
  int32_t source=tq(string+tq(modal-string,mixMode),18022),body=0;
  if(!(n&1))for(int m=0;m<4;m++){
   if((uint64_t)inc*(m+1)>1932735283ull)continue;
   int32_t re=(m16(s->re[m],s->co[m])-m16(s->im[m],s->si[m]))>>15;
   int32_t im=(m16(s->re[m],s->si[m])+m16(s->im[m],s->co[m]))>>15;
   int loss=(s->bodyLoss+32768)>>16;if(loss<1)loss=1;
   int injection=(s->bodyInject+32768)>>16;
   s->re[m]=tclamp(re-((re*loss)>>15)+(((source>>8)*injection)>>15),-32767,32767);s->im[m]=tclamp(im-((im*loss)>>15),-32767,32767);body+=(m16(s->im[m],body_weight[m]))>>7;
  }
  if(!(n&1)){int32_t current=body+body/2;body=(s->bodyCached+current)/2;s->bodyCached=current;}else body=s->bodyCached;
  int32_t input=tq(source,32768-tq(cloud,13763))+tq(tq(body,18022),wet);
  int32_t hp=input-s->hpIn+tq(s->hpOut,32684);s->hpIn=input;s->hpOut=hp;
  int32_t v=tq(hp,gain)/256;int amplitude=tabs(v);
 if(amplitude>knee){int u=tclamp(tq(amplitude-knee,knee_scale),0,32767);amplitude=knee+tq(knee_room,2*u-tq(u,u));v=v<0?-amplitude:amplitude;}
 v=op1_sat16(v);
  out[4*n]=(int16_t)((3*s->previous+v)/4);out[4*n+1]=(int16_t)((s->previous+v)/2);out[4*n+2]=(int16_t)((s->previous+3*v)/4);out[4*n+3]=(int16_t)v;s->previous=v;s->phase+=sampleInc;
  int env=OP1_VOICE_ENV[4*n+3];if(env>nativeLevel)nativeLevel=env;
 }
 if(s->age<2646000u)s->age+=64;
 tan_voice_frame[i]=tan_frames;tan_voice_level[i]=(int16_t)nativeLevel;
}
static void sum_block(int16_t *bus,int fresh){
 (void)fresh;int peak=0;for(int n=0;n<64;n++){int a=tabs(bus[n]);if(a>peak)peak=a;}tan_energy=peak;tan_frames+=64;
}
const op1_engine_sum_t ENGINE_tanpura={{note_on,render,0,{0,0,0,0}},0,sum_block};
