/* Shanti: independent plucked strings which become singing resonators.
 * GPL-3.0-or-later with the OP-1 firmware permission; see LICENSE.
 * 22.05 kHz string; 11.025 kHz formants and modal bank.
 * Source/filter states are per voice. Native T2 owns
 * amplitude/release. No heap, float, per-sample division or global voice ducking.
 */
#include "tanpura.h"
#include "sine.h"
#include "dsp_tables.h"
#include "vocal_tables.h"
#define MODES 12
#define BANK_MODES 28
#define DELAY 2048
#define ONE 8388608
volatile uint32_t tan_plucks,tan_frames;
volatile int32_t tan_energy;
volatile int16_t tan_controls[4]={16384,16384,16384,0};
volatile uint32_t tan_note_serial[6],tan_voice_frame[6];
volatile int16_t tan_note_midi[6],tan_voice_level[6],tan_vowel_position[6];
typedef struct {int32_t b0,a1,a2,x1,x2,y1,y2;int gain;} Formant;
typedef struct {
 int32_t d[DELAY],low,dc,hpIn,hpOut,postIn,postOut,previous,sm[4];
 int32_t modalGain[MODES],amp[MODES],offsetStep[MODES];
 uint32_t phase,choirPhase,offset[MODES],lfo[MODES],age,write;
 int fresh,seed;int32_t modalCached,vocalCached,glottalLow;
 Formant formant[4];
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
/* Exact Q15 product for a non-negative 0..65535 coefficient. The generic
 * helper also supports signed/wider factors; the audio loop does not need
 * those branches for these bounded colour and mixing coefficients. */
static inline int32_t qpos(int32_t a,uint32_t b){
 return (int32_t)((uint32_t)((a>>16)*(int32_t)b)*2u+(((uint32_t)a&65535u)*b>>15));
}
static int sn(uint32_t p){unsigned a=p>>22;int f=(int)((p>>7)&32767);return rg_sine[a]+((rg_sine[(a+1)&1023]-rg_sine[a])*f>>15);}
static inline int m16(int a,int b){return (int32_t)(int16_t)a*(int16_t)b;}
static inline int sn_fast(uint32_t p){return rg_sine[p>>22];}
static int soft_contact(int32_t x){if(x<=0)return 0;unsigned i=(unsigned)x>>14;if(i>=1024)return contact_lut[1024];return contact_lut[i]+tq(contact_lut[i+1]-contact_lut[i],(x&16383)*2);}
static int vi(void *s){int i=op1_voice_index(s);return i>=0&&i<6?i:0;}
static uint32_t pitch(int n){uint32_t p=(uint32_t)OP1_PITCH_INC[n];return p>389566194u?779132389u:p<1168698u?2337397u:p*2u;}
static int ease15(int x){x=tclamp(x,0,32767);return tq(tq(x,x),98304-2*x);}
/* Blue changes the spectrum, with the previous midpoint as its anchor.
 * All coefficients are evaluated per block; the voice allocation and
 * fundamental remain independent of the harmonic colour control. */
static int blue_colour(int blue,int dark,int centre,int bright){
 return blue<16384?dark+qpos(centre-dark,blue*2):centre+qpos(bright-centre,(blue-16384)*2);
}
static int vowel_position(int white)
{
 /* Give each settled sound room around its centre so a partial LFO
  * sweep can reach both endpoints and spend time on AU and M. */
 if(white<14500)return ease15((white-8500)*32767/6000)/2;
 return 16384+ease15((white-18000)*32767/6000)/2;
}
static int wave(unsigned row,uint32_t p){unsigned a=p>>22;int f=(int)((p>>7)&32767);return glottal_wave[row][a]+tq(glottal_wave[row][(a+1)&1023]-glottal_wave[row][a],f);}
static int formant_tick(Formant*q,int input){
 int32_t y=mul30(q->b0,input-q->x2)-mul30(q->a1,q->y1)-mul30(q->a2,q->y2);
 y=tclamp(y,-16777216,16777216);q->x2=q->x1;q->x1=input;q->y2=q->y1;q->y1=y;
 return tq(y,q->gain);
}
static void set_formants(TVoice*s,int position,int body){
 int vp=position*64,vr=vp>>15,vf=vp&32767;
 int bp=body*8,br=bp>>15,bf=bp&32767;
 if(vr>=64){vr=63;vf=32767;}if(br>=8){br=7;bf=32767;}
 for(int k=0;k<4;k++){
  Formant*q=&s->formant[k];int32_t c[3];
  for(int j=0;j<3;j++){
   int32_t a=vocal_coef[br][vr][k][j]+qpos(vocal_coef[br][vr+1][k][j]-vocal_coef[br][vr][k][j],vf);
   int32_t b=vocal_coef[br+1][vr][k][j]+qpos(vocal_coef[br+1][vr+1][k][j]-vocal_coef[br+1][vr][k][j],vf);
   c[j]=a+qpos(b-a,bf);
  }
  q->b0=c[0];q->a1=c[1];q->a2=c[2];
  q->gain=vocal_gain[vr][k]+qpos(vocal_gain[vr+1][k]-vocal_gain[vr][k],vf);
 }
}
static void note_on(void *self,const int16_t *p){
 int i=vi(self);TVoice*s=&voices[i];s->fresh=1;s->seed=(int)(++serial&3);s->age=0;
 for(int k=0;k<4;k++)s->sm[k]=p[k];
 tan_note_serial[i]=serial;tan_voice_frame[i]=tan_frames;tan_voice_level[i]=32767;tan_plucks++;
}
static void render(void *self,int16_t *out,const int16_t *p){
 int i=vi(self);TVoice*s=&voices[i];
 for(int k=0;k<4;k++){
  int delta=(int)p[k]-s->sm[k];
  s->sm[k]+=k==2&&tabs(delta)<16?delta:tq(delta,2048);
  tan_controls[k]=p[k];
 }
 int blue=s->sm[0],green=s->sm[1],white=s->sm[2],red=s->sm[3];
 uint32_t inc=pitch(64)*2u;int32_t period=(int32_t)(((uint64_t)1<<48)/inc);
 int alpha=blue_colour(blue,14000,30250,32700);
 int jaw=blue_colour(blue,700,11750,26500);
 jaw=tq(jaw,36000-tq(white,6500));
 int32_t delay=period-(int32_t)(((int64_t)(32768-alpha)*65536)/alpha);delay=tclamp(delay,2*65536,(DELAY-3)*65536);
 int life=6500+tq(red,26000)+tq(green,4000);
 int32_t roundLoss=(int32_t)(((int64_t)period*10266)/life);roundLoss=tclamp(roundLoss,1,268435456);
 int32_t feedback=2147483647-roundLoss+mul31(roundLoss,roundLoss)/2;
 int vocalMix=tq(ease15(red),30800);
 int sustain=tq(red,red);int modalMix=blue_colour(blue,900,5450,10000)+tq(red,9000);
 int ampRise=ease15(s->age>=35280u?32767:(int)(s->age*32767u/35280u));
 int pluckWindow=s->age>=13230u?0:(int)((13230u-s->age)*32767u/13230u);
 int stringFeed=tq(tq(red,red),80);
 /* The bright jawari output can grow without damping the string more. */
 int contactFeed=tq(tq(blue_colour(blue,700,11750,16500),36000-tq(white,6500)),786);
 int modalWet=modalMix-tq(tq(modalMix,vocalMix),14000);
 int maxH=(int)(966367641u/inc);if(maxH>MODES)maxH=MODES;
 unsigned table=0;while(table<7&&(uint64_t)inc*glottal_harmonics[table]>966367641ull)table++;
 int beat=40+tq(green,260);uint32_t choirStep=inc-(uint32_t)(((uint64_t)inc*(unsigned)beat)>>16);
 if(s->fresh){
  /* pitch() guarantees at most 920 samples of delay. Clear the reachable
   * tail for immediate bends, including interpolation margin. */
  for(int n=DELAY-928;n<DELAY;n++)s->d[n]=0;
  int fill=(delay>>16)+4;if(fill>DELAY)fill=DELAY;
  uint32_t phase=0,rng=123u+(uint32_t)s->seed*7919u;
  for(int n=DELAY-fill;n<DELAY;n++){
   int32_t tri=phase<816043786u?tq((int32_t)(phase>>9),172463):tq((int32_t)((0xffffffffu-phase)>>9),40454);
   rng=rng*1664525u+1013904223u;s->d[n]=tq(tri-ONE/2,17039)+(int32_t)(rng>>18)-8192;phase+=inc;
  }
  s->modalCached=s->vocalCached=0;s->phase=s->write=0;s->choirPhase=(uint32_t)s->seed*328000000u;
  s->low=s->dc=s->hpIn=s->hpOut=s->postIn=s->postOut=s->previous=s->glottalLow=0;
  for(int m=0;m<MODES;m++){s->offset[m]=0;s->lfo[m]=(uint32_t)(m*505000000u+s->seed*683000000u);s->amp[m]=partial_weight[m];}
  for(int k=0;k<4;k++){s->formant[k].x1=s->formant[k].x2=s->formant[k].y1=s->formant[k].y2=0;}
  s->fresh=0;int note=0;uint32_t diff=0xffffffffu;
  for(int n=0;n<128;n++){uint32_t d=inc>midi_increment[n]?inc-midi_increment[n]:midi_increment[n]-inc;if(d<diff){diff=d;note=n;}}
  tan_note_midi[i]=(int16_t)note;
 }
 /* The firmware applies the sound's T4 LFO to p[2] before render. */
 int position=vowel_position(white);
 int opening=32767-ease15((position-22000)*32767/9000);
 tan_vowel_position[i]=(int16_t)position;if(vocalMix&&maxH&&opening)set_formants(s,position,green);
 if(!vocalMix||!maxH||!opening){
  if(!vocalMix||!maxH)s->vocalCached=0;
  s->glottalLow=0;for(int k=0;k<4;k++){Formant*q=&s->formant[k];q->x1=q->x2=q->y1=q->y2=0;}
 }
 int breathRise=ease15(s->age>=28665u?32767:(int)(s->age*32767u/28665u));
 int glottalAlpha=blue_colour(blue,5000,26500,9000);
 int glottalEdge=blue_colour(blue,0,0,65535);
 int vocalGain=blue_colour(blue,52000,46250,38000);
 int humGain=blue_colour(blue,30,26,20);
 int humSecond=blue_colour(blue,1000,8192,23000);
 int humThird=blue_colour(blue,0,2458,15000);
 int humFourth=blue_colour(blue,0,0,9000),humFifth=blue_colour(blue,0,0,4500);
 static const int16_t darkColour[MODES]={22000,7500,3500,2000,1250,900,650,500,400,320,260,220};
 for(int m=0;m<MODES;m++){
  int colour=blue_colour(blue,darkColour[m],22000+m*1150,tclamp(22000+m*6500,0,65000));
  int target=tq(tq(partial_weight[m],ampRise),32768+tq(sn(s->lfo[m]),1800));
  s->lfo[m]+=lfo_increment[m]*64u;
  int modalTarget=tq(target,sustain);
  s->amp[m]-=mul31(s->amp[m],partial_loss_clean[m]*64);
  if(s->amp[m]<modalTarget)s->amp[m]+=tq(modalTarget-s->amp[m],256);
  s->modalGain[m]=tclamp(qpos(s->amp[m],colour)>>8,0,32767);
  int det=tq(detune_ratio[s->seed*BANK_MODES+m],300+tq(green,6500));
  s->offsetStep[m]=(int32_t)(((int64_t)inc*det)>>23);
 }
 int nativeLevel=0;int gain=tq(32500,op1_voice_vel_gain(self));
 for(int n=0;n<32;n++){
  uint32_t sampleInc=pitch(4*n+3)*2u,pos=((s->write<<16)-(uint32_t)delay)&((DELAY<<16)-1);
  int a=(int)(pos>>16),f=(int)((pos&65535u)>>1);
  int32_t y=s->d[a]+qpos(s->d[(a+1)&(DELAY-1)]-s->d[a],f);s->low+=qpos(y-s->low,alpha);
  int32_t contact=soft_contact(s->low-218104);s->dc+=tq(contact-s->dc,49);
  int32_t feed=tq(sn_fast(s->phase),tq(stringFeed,ampRise));
  s->d[s->write]=tclamp(mul31(s->low,feedback)-qpos(contact,contactFeed)+feed,-10066330,10066330);
  s->write=(s->write+1)&(DELAY-1);
  int32_t string=s->low+tq(contact-s->dc,jaw*4),modal=0;
  if(!(n&1)){
   for(int m=0;m<maxH;m++){
    modal+=m16(sn_fast(s->phase*(unsigned)(m+1)+s->offset[m]),s->modalGain[m])>>7;
    s->offset[m]+=(uint32_t)s->offsetStep[m]*2u;
   }
   modal=tq(modal,18022);int32_t current=modal;modal=(s->modalCached+current)/2;s->modalCached=current;
  }else modal=s->modalCached;
  int32_t dry=tq(string+qpos(modal-string,modalWet),18022);
  int32_t voiced=0;
  if(vocalMix&&maxH){
   if(!(n&1)){
    /* A/AU never use the nasal oscillator bank; closed M never uses
     * formants. Skip these inaudible branches to pay for the wider colour. */
    if(opening){
     int glottal=wave(table,s->phase);glottal+=tq(wave(table,s->choirPhase)-glottal,4500);
     int32_t voiceInput=glottal*64;s->glottalLow+=qpos(voiceInput-s->glottalLow,glottalAlpha);
     voiceInput=s->glottalLow+qpos(voiceInput-s->glottalLow,glottalEdge)+tq(string,4500);
     for(int k=0;k<4;k++)voiced+=formant_tick(&s->formant[k],voiceInput);
     voiced=qpos(qpos(voiced,vocalGain),opening);
    }
    if(opening<32767){
     int32_t hum=sn_fast(s->phase)*humGain;
     if(maxH>=2)hum+=qpos(sn_fast(s->phase*2u)*humGain,humSecond);
     if(maxH>=3)hum+=qpos(sn_fast(s->phase*3u)*humGain,humThird);
     if(maxH>=4&&humFourth)hum+=qpos(sn_fast(s->phase*4u)*humGain,humFourth);
     if(maxH>=5&&humFifth)hum+=qpos(sn_fast(s->phase*5u)*humGain,humFifth);
     voiced+=qpos(hum,32767-opening);
    }
    voiced+=sn_fast(s->phase)*2;voiced=qpos(voiced,breathRise);
    int32_t current=voiced;voiced=(s->vocalCached+current)/2;s->vocalCached=current;
   }else voiced=s->vocalCached;
  }else if(vocalMix){
   /* Above the half-rate formant Nyquist range, preserve the correct
    * fundamental at the native string rate instead of folding the voice. */
   voiced=sn_fast(s->phase)*25;
  }
  int32_t input=qpos(dry,32767-vocalMix)+qpos(voiced,vocalMix);
  input+=tq(qpos(dry,vocalMix),tq(pluckWindow,5500));
  int32_t hp=input-s->hpIn+tq(s->hpOut,32684);s->hpIn=input;s->hpOut=hp;
  int32_t v=qpos(hp,gain)/256;
  int amplitude=tabs(v);if(amplitude>4000){int u=tclamp(tq(amplitude-4000,447392),0,32767);amplitude=4000+tq(1200,2*u-tq(u,u));v=v<0?-amplitude:amplitude;}
  /* Q12 state avoids DC bias from rounding the one-pole feedback. */
  int postInput=v*4096;int post=postInput-s->postIn+tq(s->postOut,32720);s->postIn=postInput;s->postOut=post;
  v=tclamp(post/4096,-5400,5400);
  out[4*n]=(int16_t)((3*s->previous+v)/4);out[4*n+1]=(int16_t)((s->previous+v)/2);
  out[4*n+2]=(int16_t)((s->previous+3*v)/4);out[4*n+3]=(int16_t)v;
  s->previous=v;s->phase+=sampleInc;s->choirPhase+=choirStep;
  int env=OP1_VOICE_ENV[4*n+3];if(env>nativeLevel)nativeLevel=env;
 }
 if(s->age<2646000u)s->age+=64;
 tan_voice_frame[i]=tan_frames;tan_voice_level[i]=(int16_t)nativeLevel;
}
static void sum_block(int16_t *bus,int fresh){(void)fresh;int peak=0;for(int n=0;n<64;n++){int a=tabs(bus[n]);if(a>peak)peak=a;}tan_energy=peak;tan_frames+=64;}
#if defined(__bfin__) || defined(TANPURA_TEST_INPUT)
static int engine_input(int page,int event,int knob,int delta)
{
 if(page!=OP1_ENG_T1||event!=OP1_ENG_TURN||knob<0||knob>=4)return 0;
 static int32_t remainder[4];
 static int previous_slot=-1,previous_fine=-1;
 int slot=OP1_SCREEN_SLOT&7;
 int fine=op1_shift_held();
 if(slot!=previous_slot||fine!=previous_fine){
  for(int i=0;i<4;i++)remainder[i]=0;
  previous_slot=slot;
  previous_fine=fine;
 }
 int detents=op1_eng_detents(&remainder[knob],delta);
 if(detents){
  int value=op1_synth_knobs(slot)[knob];
  /* About one HARMONY point per detent with Shift, three otherwise.
   * R246 already increases delta for fast turns. */
  int next=tclamp(value+detents*(fine?331:993),0,32767);
  if(next!=value)op1_engine_word_set(&ENGINE_tanpura.ext.voice,knob,next);
 }
 return 1;
}
#endif
const op1_engine_ext2_t ENGINE_tanpura={
 .ext={.voice={note_on,render,0,{0,0,0,0}},.block=sum_block},
#if defined(__bfin__) || defined(TANPURA_TEST_INPUT)
 .input=engine_input
#endif
};
