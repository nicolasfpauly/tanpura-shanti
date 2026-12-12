/* Native audio harness. T2 is outside the plugin and is represented here by
 * an explicit per-note envelope, never by a single shared gate. */
#include <assert.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "op1_plugin.h"
int32_t host_pitch[128];int16_t host_env[128];uint32_t host_voices[6][9];int host_slot;
#ifndef SHANTI_DSP
#define SHANTI_DSP "../shanti/tanpura.c"
#endif
#include SHANTI_DSP
#define SR 44100
#define PI 3.14159265358979323846
typedef struct{int note;double on,off,velocity;int active;} HNote;
typedef struct{int16_t p[4];double seconds,attack,release;int count;HNote note[6];} Patch;
typedef struct{int peak,clipped,maxjump,samples;double power,dc;} Stats;
static double clip(double x,double lo,double hi){return x<lo?lo:x>hi?hi:x;}
static double ease(double x){x=clip(x,0,1);return x*x*(3-2*x);}
static void reset_audio(void){
 memset(voices,0,sizeof voices);serial=0;tan_frames=tan_plucks=0;tan_energy=0;
 memset((void*)tan_note_serial,0,sizeof tan_note_serial);memset((void*)tan_voice_frame,0,sizeof tan_voice_frame);
 memset((void*)tan_voice_level,0,sizeof tan_voice_level);memset((void*)tan_note_midi,0,sizeof tan_note_midi);
 for(int i=0;i<6;i++)host_voices[i][0]=0xaabb0000u+i;
}
static double envelope(const Patch*p,const HNote*n,double t){
 double age=t-n->on;if(age<0)return 0;double e=ease(age/fmax(.001,p->attack));
 if(t>n->off)e*=exp(-6.907755*(t-n->off)/fmax(.001,p->release));
 return e*n->velocity;
}
static void stats(Stats*s,int x,int previous){
 int a=abs(x);if(a>s->peak)s->peak=a;if(a>=32767)s->clipped++;
 int delta=abs(x-previous);if(delta>s->maxjump)s->maxjump=delta;s->samples++;s->power+=(double)x*x;s->dc+=x;
}
static int render_patch(Patch*p,int16_t*record,int16_t*first,int ramp,Stats*metric){
 int total=(int)llround(p->seconds*SR),previous=0,first_previous=0;Stats single={0};
 for(int off=0;off<total;off+=64){
  int sum[64]={0},firstv[64]={0};double t=off/(double)SR;
  if(ramp){double u=t/p->seconds;for(int k=0;k<(ramp==2?1:4);k++)p->p[k]=(int16_t)lrint(32767*(.5-.5*cos(2*PI*u*(k+1))));}
  for(int i=0;i<p->count;i++){
   HNote*n=&p->note[i];if(t+64.0/SR<n->on||t>n->off+p->release+1)continue;
   if(!n->active){note_on(host_voices[i],p->p);n->active=1;}
   double f=440*pow(2,(n->note-69)/12.0);uint32_t inc=(uint32_t)llround(f*4294967296.0/88200.0);
   for(int j=0;j<128;j++){host_pitch[j]=(int32_t)inc;host_env[j]=(int16_t)lrint(32767*envelope(p,n,t+j/(SR*2.0)));}
   int16_t out[128];render(host_voices[i],out,p->p);
   assert(host_voices[i][0]==0xaabb0000u+(unsigned)i);
   for(int j=0;j<64;j++){
    int raw=((int)out[2*j]+out[2*j+1])/2;
    int value=(int)lrint(raw*envelope(p,n,(off+j)/(double)SR));sum[j]+=value;
    if(i==0)firstv[j]=raw;
   }
  }
  int16_t bus[64];for(int j=0;j<64;j++){bus[j]=op1_sat16(sum[j]);if(abs(sum[j])>=32767)metric->clipped++;}
  sum_block(bus,off==0);
  for(int j=0;j<64&&off+j<total;j++){
   stats(metric,bus[j],previous);previous=bus[j];stats(&single,firstv[j],first_previous);first_previous=firstv[j];
   if(record)record[off+j]=bus[j];if(first)first[off+j]=(int16_t)firstv[j];
  }
 }
 return total;
}
static void w16(FILE*f,uint16_t x){fputc(x&255,f);fputc(x>>8,f);}static void w32(FILE*f,uint32_t x){w16(f,x&65535);w16(f,x>>16);}
static void wav(const char*path,int16_t*data,int n){FILE*f=fopen(path,"wb");assert(f);fwrite("RIFF",1,4,f);w32(f,36+n*2);fwrite("WAVEfmt ",1,8,f);w32(f,16);w16(f,1);w16(f,1);w32(f,SR);w32(f,SR*2);w16(f,2);w16(f,16);fwrite("data",1,4,f);w32(f,n*2);fwrite(data,2,n,f);fclose(f);}
static void print_stats(const char*name,Stats*s){printf("%s peak=%d rms=%.3f dc=%.3f maxjump=%d clipped=%d samples=%d\n",name,s->peak,sqrt(s->power/s->samples),s->dc/s->samples,s->maxjump,s->clipped,s->samples);}
static Patch chord(int b,int g,int w,int r,double secs){
 Patch p={{b,g,w,r},secs,.025,.8,6,{{48,0,secs,1,0},{51,0,secs,.9,0},{55,0,secs,.85,0},{58,0,secs,.8,0},{62,0,secs,.75,0},{67,0,secs,.7,0}}};return p;
}
static void validate(void){
#ifndef SHANTI_COMPARE_BASELINE
 /* The faster unsigned-coefficient multiply must preserve every fixed-point
  * result, including negative audio values and coefficient endpoints. */
 uint32_t rng=19;
 for(unsigned coefficient=0;coefficient<=65535;coefficient++){
  for(int j=0;j<16;j++){
   rng=rng*1664525u+1013904223u;int32_t x=(int32_t)rng;
   assert(qpos(x,coefficient)==tq(x,(int32_t)coefficient));
  }
 }
 puts("Bounded Q15 multiply: 1048576 signed-input comparisons passed.");
#endif
 for(int mask=0;mask<16;mask++){
  reset_audio();Patch p=chord(mask&1?32767:0,mask&2?32767:0,mask&4?32767:0,mask&8?32767:0,1.8);Stats s={0};render_patch(&p,0,0,0,&s);
  char name[32];snprintf(name,sizeof name,"corner-%d",mask);print_stats(name,&s);assert(s.peak>20);assert(s.clipped==0);assert(fabs(s.dc/s.samples)<164);
 }
 const int pitch_cases[]={0,12,24,36,48,60,72,84,96,108,111,114,120,127};
 for(unsigned pn=0;pn<sizeof pitch_cases/sizeof pitch_cases[0];pn++){
  int note=pitch_cases[pn];
  reset_audio();Patch p=chord(32767,32767,16384,32767,1.5);p.count=1;p.note[0].note=note;Stats s={0};render_patch(&p,0,0,0,&s);
  char name[32];snprintf(name,sizeof name,"pitch-%d",note);print_stats(name,&s);assert(s.peak>20);assert(s.clipped==0);
 }
 for(int note=111;note<=127;note+=note==111?3:note==114?6:7){
  reset_audio();Patch p=chord(32767,32767,16384,16384,1.5);p.count=1;p.note[0].note=note;Stats s={0};render_patch(&p,0,0,0,&s);
  char name[32];snprintf(name,sizeof name,"pitch-midred-%d",note);print_stats(name,&s);assert(s.peak>20);assert(s.clipped==0);
 }
 reset_audio();Patch unison=chord(32767,32767,32767,32767,3);for(int i=0;i<6;i++){unison.note[i].note=48;unison.note[i].velocity=1;}
 Stats unison_stats={0};render_patch(&unison,0,0,0,&unison_stats);print_stats("six-note-unison",&unison_stats);assert(unison_stats.clipped==0);assert(fabs(unison_stats.dc/unison_stats.samples)<164);
 /* Adding an independently pitched voice must never reset/duck/retune C. */
 int n=SR*5;int16_t*a=calloc(n,2),*b=calloc(n,2),*mix=calloc(n,2);assert(a&&b&&mix);
 reset_audio();Patch p=chord(24575,24575,8192,32767,5);p.count=1;Stats s={0};render_patch(&p,0,a,0,&s);
 reset_audio();p=chord(24575,24575,8192,32767,5);p.count=6;for(int i=1;i<6;i++)p.note[i].on=i*.8;memset(&s,0,sizeof s);render_patch(&p,mix,b,0,&s);
 int differences=0,largest=0;for(int i=0;i<n;i++){if(a[i]!=b[i])differences++;int d=abs(a[i]-b[i]);if(d>largest)largest=d;}
 printf("voice-isolation differences=%d largest=%d\n",differences,largest);assert(differences==0);
 for(int i=0;i<6;i++)assert(tan_vowel_position[i]==0);
 /* Keep a note held while feeding the white control (the same input as T4). */
 const int16_t positions[]={8192,16384,24576,16384,8192};
 const int16_t phonemes[]={0,16384,32767,16384,0};
 for(unsigned j=0;j<sizeof positions/sizeof *positions;j++){
  p.p[2]=positions[j];
  for(int block=0;block<512;block++){
   int16_t out[128];render(host_voices[0],out,p.p);
   if(block>=256)assert(tan_vowel_position[0]==phonemes[j]);
  }
 }
 puts("Held A, AU and M at full red; a 25–75% white sweep traverses all three.");
 wav("build/shanti-isolation.wav",mix,n);
 /* Different host T2 releases leave other plugin voice states untouched. */
 reset_audio();p=chord(24575,24575,8192,32767,5);p.count=2;p.note[1].on=1;p.note[0].off=2;p.release=.3;memset(&s,0,sizeof s);render_patch(&p,mix,b,0,&s);
 double early=0,late=0;for(int i=SR*3;i<SR*4;i++)early+=(double)mix[i]*mix[i];for(int i=SR*4;i<SR*5;i++)late+=(double)mix[i]*mix[i];
 printf("independent-release later-note-rms=%.3f/%.3f\n",sqrt(early/SR),sqrt(late/SR));assert(early>SR*400.0&&late>SR*400.0);wav("build/shanti-independent-release.wav",mix,n);
 reset_audio();p=chord(0,0,0,0,12);memset(&s,0,sizeof s);render_patch(&p,0,0,1,&s);print_stats("continuous-knob-ramp",&s);assert(s.clipped==0);assert(fabs(s.dc/s.samples)<164);
 free(a);free(b);free(mix);puts("Shanti native audio: corners, independent voices/release and knob ramps passed.");
}
int main(int argc,char**argv){
 if(argc==1||!strcmp(argv[1],"--test")){validate();return 0;}
 assert(argc==4&&(!strcmp(argv[1],"--render")||!strcmp(argv[1],"--sweep")));FILE*f=fopen(argv[2],"r");assert(f);Patch p={0};int k[4];assert(fscanf(f,"%d %d %d %d %lf %lf %lf %d",&k[0],&k[1],&k[2],&k[3],&p.seconds,&p.attack,&p.release,&p.count)==8);assert(p.count>0&&p.count<=6);
 for(int i=0;i<4;i++)p.p[i]=(int16_t)k[i];for(int i=0;i<p.count;i++)assert(fscanf(f,"%d %lf %lf %lf",&p.note[i].note,&p.note[i].on,&p.note[i].off,&p.note[i].velocity)==4);fclose(f);
 reset_audio();int frames=(int)llround(p.seconds*SR);int16_t*out=calloc(frames,2);assert(out);Stats s={0};render_patch(&p,out,0,!strcmp(argv[1],"--sweep")?2:0,&s);print_stats(argv[3],&s);if(s.clipped){fprintf(stderr,"clipping: %s\n",argv[3]);return 2;}wav(argv[3],out,frames);free(out);return 0;
}
