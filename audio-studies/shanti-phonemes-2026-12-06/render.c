/* Listening studies, not an OP-1 release. Original six-voice native string DSP
 * plus a prototype voiced excitation, moving formants and a shared stereo room.
 * GPL-3.0-or-later; native DSP retains its original licence and permission. */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define SR 44100
#define PI 3.14159265358979323846
int32_t host_pitch[128]; int16_t host_env[128];
uint32_t host_voices[6][9]; int host_slot;
#include "../../native-rituel-rc11/tanpura/tanpura.c"

static double clampd(double x,double a,double b){return x<a?a:x>b?b:x;}
static double lerp(double a,double b,double t){return a+(b-a)*t;}
static double smooth(double x){x=clampd(x,0,1);return x*x*(3-2*x);}
typedef struct {double b0,b1,b2,a1,a2,z1,z2;} Filter;
static void band(Filter*q,double freq,double width){
 double w=2*PI*clampd(freq,90,10000)/SR,alpha=sin(w)*width/(2*freq),a=1+alpha;
 q->b0=alpha/a;q->b1=0;q->b2=-alpha/a;q->a1=-2*cos(w)/a;q->a2=(1-alpha)/a;
}
static double tick(Filter*q,double x){double y=q->b0*x+q->z1;q->z1=q->b1*x-q->a1*y+q->z2;q->z2=q->b2*x-q->a2*y;return y;}
static double blep(double t,double dt){if(t<dt){t/=dt;return 2*t-t*t-1;}if(t>1-dt){t=(t-1)/dt;return t*t+2*t+1;}return 0;}
static double saw(double p,double dt){return 2*p-1-blep(p,dt);}
typedef struct {int midi;double on,off,velocity;} Note;
typedef struct {const char*slug,*name;double sec,b,g,w,r,attack,release;int movement,notes;Note n[6];} Study;
/* Knob values use the proposed -100..+100 scale. Movement 0=held vowel,
 * 1=single AUM articulation, 2=slow per-note LFO. These are listening variants. */
static const Study studies[]={
 {"cordes-du-matin","Cordes du matin",25, 0,-45,-100,-100,.009,4.0,0,5,
  {{48,.25,10,.90},{55,2.5,12,.85},{60,5,14,.80},{55,7.5,16,.75},{60,10,18,.72}}},
 {"harmonium-de-nuit","Harmonium de nuit",29, 0,45,-65,-15,.45,7.0,0,5,
  {{48,.3,18,.82},{55,1.7,18.5,.76},{58,3.1,19,.70},{62,4.5,19.5,.68},{65,9.5,20,.63}}},
 {"cordes-de-velours","Cordes de velours",29, 60,65,-40,5,.22,7.0,0,5,
  {{48,.3,18,.80},{55,2.5,18.5,.76},{60,4.7,19,.74},{62,6.9,19.5,.68},{67,10.5,20,.65}}},
 {"a-lumiere","A — Lumiere",29, 35,35,-100,40,.85,7.0,0,5,
  {{48,.4,18,.74},{55,2.4,18.5,.70},{58,4.4,19,.66},{62,6.4,19.5,.64},{65,10.4,20,.58}}},
 {"au-suspension","AU — Suspension",29, 45,65,0,40,1.1,7.0,0,5,
  {{48,.4,18,.74},{55,2.4,18.5,.70},{58,4.4,19,.66},{62,6.4,19.5,.64},{65,10.4,20,.58}}},
 {"mm-bourdon","MM — Bourdon",29, 10,75,100,40,1.2,7.0,0,4,
  {{48,.4,18,.80},{55,3.0,19,.72},{60,5.6,20,.66},{67,9.8,20,.58}}},
 {"aum-lent","AUM — Une respiration",30, 40,35,-100,100,.55,7.5,1,2,
  {{48,.4,20,.90},{60,.43,20,.32}}},
 {"shanti-polyphonique","Shanti — Cinq cordes chantantes",36, 70,75,-100,100,.65,8.0,2,5,
  {{48,.4,23,.77},{51,3.3,23.5,.72},{55,6.2,24,.69},{58,9.1,24.5,.64},{62,12,25,.60}}}
};
typedef struct {int begun;double phase,phase2,lp,hum,pan;Filter f[4];double gain[4];} Singer;
/* Parallel resonators follow male-register A, O/U, and a closed-mouth nasal M.
 * The M state uses a low nasal resonance and a separate fundamental hum. */
static const double ff[4][4]={{690,1150,2550,3350},{440,850,2600,3200},{310,650,2300,3100},{255,1120,2250,3100}};
static const double gg[4][4]={{1.0,.88,.42,.16},{1.0,.60,.25,.09},{1.0,.37,.16,.06},{1.0,.065,.018,.007}};
static void set_vowel(Singer*v,double position,double body,int id,double t){
 double q=clampd(position,0,1)*3;int a=(int)q;if(a>2)a=2;double mix=smooth(q-a);
 double scale=lerp(1.12,.88,body)*(1+.009*sin(id*2.13));
 for(int k=0;k<4;k++){
  double f=lerp(ff[a][k],ff[a+1][k],mix)*scale;
  f*=1+.0025*sin(t*.63+id+k*.7);
  band(&v->f[k],f,(k==0?85:k==1?110:k==2?170:260)*lerp(1.1,.83,body));
  v->gain[k]=lerp(gg[a][k],gg[a+1][k],mix);
 }
}
static double vowel_position(const Study*s,double age,int id){
 if(s->movement==1){if(age<3.5)return 0;if(age<9.5)return smooth((age-3.5)/6)*.58;return lerp(.58,1,smooth((age-9.5)/6.5));}
 if(s->movement==2){double period=8.7+.31*id;return .5-.5*cos(2*PI*age/period);}
 return (s->w+100)/200;
}
static double amp_env(const Study*s,const Note*n,double t){
 double age=t-n->on;if(age<0)return 0;double e=smooth(age/s->attack);
 if(t>n->off)e*=exp(-6.9*(t-n->off)/s->release);
 return e*n->velocity;
}
/* Small shared algorithmic room. Deliberately modest; no chorus, pitch shifter,
 * convolution or external samples. The direct sound remains in the centre. */
typedef struct {double d[8][4200],lp[8];int p[8];} Room;
static const int lengths[8]={1493,1789,2137,2521,2791,3251,3637,4093};
static void room_tick(Room*q,double in,double*left,double*right){
 double y[8],sum=0;for(int i=0;i<8;i++){y[i]=q->d[i][q->p[i]];q->lp[i]+=.38*(y[i]-q->lp[i]);sum+=q->lp[i];}
 for(int i=0;i<8;i++){double fb=.25*sum-q->lp[i];double g=pow(.001,lengths[i]/(SR*2.65));q->d[i][q->p[i]]=in*(i&1?-.24:.24)+g*fb;q->p[i]=(q->p[i]+1)%lengths[i];}
 *left=(y[0]+y[2]+y[4]+y[6])*.65;*right=(y[1]+y[3]+y[5]+y[7])*.65;
}
static void w16(FILE*f,uint16_t n){fputc(n&255,f);fputc(n>>8,f);}
static void w32(FILE*f,uint32_t n){w16(f,n&65535);w16(f,n>>16);}
static void write_float_wav(const char*path,float*x,int frames){
 FILE*f=fopen(path,"wb");if(!f){perror(path);exit(1);}fwrite("RIFF",1,4,f);w32(f,36+frames*8);fwrite("WAVEfmt ",1,8,f);w32(f,16);w16(f,3);w16(f,2);w32(f,SR);w32(f,SR*8);w16(f,8);w16(f,32);fwrite("data",1,4,f);w32(f,frames*8);fwrite(x,8,frames,f);fclose(f);
}
static void make_study(const Study*s){
 int frames=(int)(s->sec*SR);float*out=calloc((size_t)frames*2,sizeof(float));Room*room=calloc(1,sizeof(Room));Singer singers[6]={0};
 memset(voices,0,sizeof voices);tan_frames=0;serial=0;memset((void*)tan_voice_level,0,sizeof tan_voice_level);memset((void*)tan_voice_frame,0,sizeof tan_voice_frame);
 double blue=(s->b+100)/200,green=(s->g+100)/200,red=(s->r+100)/200;
 int16_t p[4]={(int16_t)((.39+.31*red)*32767),(int16_t)((.02+.28*green)*32767),(int16_t)((.72-.46*blue)*32767),(int16_t)((.28+.64*red)*32767)};
 double vocal_mix=pow(red,1.12)*.94;
 if(s->movement==1)vocal_mix=.985;
 double voicebuf[6][64],voicedbuf[6][64];int16_t native[128],bus[64]={0};
 for(int offset=0;offset<frames;offset+=64){
  double t=offset/(double)SR;int count=frames-offset<64?frames-offset:64;
  memset(voicebuf,0,sizeof voicebuf);memset(voicedbuf,0,sizeof voicedbuf);
  for(int i=0;i<s->notes;i++){
   const Note*n=&s->n[i];Singer*v=&singers[i];if(t+64.0/SR<n->on||t>n->off+s->release+1)continue;
   double f=440*pow(2,(n->midi-69)/12.0);
   if(!v->begun){note_on(host_voices[i],p);v->begun=1;v->phase=.031*i;v->phase2=.17+.11*i;v->pan=(i-2)*.065;}
   double env=amp_env(s,n,t);uint32_t inc=(uint32_t)llround(f*4294967296.0/88200);
   for(int j=0;j<128;j++){host_pitch[j]=(int32_t)inc;host_env[j]=(int16_t)(clampd(env,0,1)*32767);}
   render(host_voices[i],native,p);
   double age=fmax(0,t-n->on),position=vowel_position(s,age,i);
   set_vowel(v,position,green,i,t);
   double opening=1-smooth((position-.72)/.28);
   double cents=(green*3.2*sin(.63*age+i*1.7)+.55*sin(age*3.7+i))*(.3+.7*red);
   double dt=f*pow(2,cents/1200)/SR,dt2=f*pow(2,(-1.4-3.5*green)/1200)/SR;
   double tonal=lerp(.67,1,blue),vocal_rise=smooth(age/(.16+.7*red));
   for(int j=0;j<count;j++){
    double a=(offset+j)/(double)SR,amp=amp_env(s,n,a);
    double string=((int)native[j*2]+native[j*2+1])/65536.0;
    voicebuf[i][j]=string*amp;
    double d=v->phase-.42;if(d<0)d+=1;
    double glottal=.72*saw(v->phase,dt)+.28*(saw(v->phase,dt)-saw(d,dt));
    glottal=.86*glottal+.14*saw(v->phase2,dt2);
    v->lp+=(1-exp(-2*PI*lerp(2400,4800,blue)/SR))*(glottal-v->lp);
    double source=v->lp*.85+string*.22,vocal=0;
    for(int k=0;k<4;k++)vocal+=tick(&v->f[k],source)*v->gain[k];
    double hum=sin(2*PI*v->phase)+.21*sin(4*PI*v->phase)+.06*sin(6*PI*v->phase);
    double glottal_base=sin(2*PI*v->phase)*.025;
    vocal=vocal*3.9*tonal*opening+hum*.24*(1-opening)+glottal_base;
    voicedbuf[i][j]=vocal*amp*vocal_rise*.23;
    v->phase+=dt;v->phase-=floor(v->phase);v->phase2+=dt2;v->phase2-=floor(v->phase2);
   }
  }
  sum_block(bus,0);
  for(int j=0;j<count;j++){
   double directL=0,directR=0;
   for(int i=0;i<s->notes;i++){
    double string=voicebuf[i][j];
    double y=string*(1-vocal_mix)+voicedbuf[i][j]*vocal_mix;
    /* An independent pluck stays audible at every new note in the chorus. */
    double age=(offset+j)/(double)SR-s->n[i].on;
    y+=string*vocal_mix*.16*exp(-fmax(0,age)/.25);
    double pan=singers[i].pan;
    directL+=y*sqrt((1-pan)*.5);directR+=y*sqrt((1+pan)*.5);
   }
   double dry=(directL+directR)*.5,l,r;room_tick(room,dry,&l,&r);
   double edge=smooth((offset+j)/(.02*SR))*smooth((frames-1-offset-j)/(.6*SR));
   out[2*(offset+j)]=(float)((directL*.92+l*.27)*edge);
   out[2*(offset+j)+1]=(float)((directR*.92+r*.27)*edge);
  }
 }
 double peak=0,energy=0;for(int n=0;n<frames*2;n++){if(!isfinite(out[n])){fprintf(stderr,"NONFINITE %s\n",s->slug);exit(2);}peak=fmax(peak,fabs(out[n]));energy+=out[n]*out[n];}
 char path[256];snprintf(path,sizeof path,"output/%s.raw.wav",s->slug);write_float_wav(path,out,frames);
 fprintf(stderr,"%s %gsec raw_peak=%.6f rms=%.6f\n",s->slug,s->sec,peak,sqrt(energy/(frames*2)));
 free(out);free(room);
}
int main(int argc,char**argv){
 for(int i=0;i<6;i++)host_voices[i][0]=0xaabb0000u+i;
 FILE*f=fopen("studies.json","w");fputs("{\"prototype\":true,\"hardware_tested\":false,\"sample_rate\":44100,\"note\":\"Native RC9c string plus prototype voiced source/formants and modest stereo room. No hardware change.\",\"studies\":[",f);
 for(int i=0;i<8;i++){
  const Study*s=&studies[i];if(argc==1||atoi(argv[1])==i+1)make_study(s);
  fprintf(f,"%s{\"name\":\"%s\",\"slug\":\"%s\",\"seconds\":%g,\"knobs\":[%g,%g,%g,%g],\"movement\":%d,\"notes\":[",i?",":"",s->name,s->slug,s->sec,s->b,s->g,s->w,s->r,s->movement);
  for(int j=0;j<s->notes;j++)fprintf(f,"%s{\"midi\":%d,\"on\":%g,\"off\":%g}",j?",":"",s->n[j].midi,s->n[j].on,s->n[j].off);
  fputs("]}",f);
 }
 fputs("]}\n",f);fclose(f);return 0;
}
