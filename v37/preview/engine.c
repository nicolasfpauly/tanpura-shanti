/* Browser host of the actual RC2 DSP, GPL-3.0-or-later.
 * The preview envelope below is a host approximation, not R246's T2 timing. */
#include "op1_plugin.h"
int32_t host_pitch[128];int16_t host_env[128];uint32_t host_voices[6][9];int host_slot;
#include "tanpura.c"
typedef struct{int active,held,midi,stamp;uint32_t increment;double env,age,releaseStart,releaseAge;} HostVoice;
static HostVoice hostVoice[6];static int nextStamp,envMode;
static int16_t parameters[8]={16384,16384,16384,0},buffer[128];
static float result[256];static double level;
static double smooth(double x){if(x<0)x=0;if(x>1)x=1;return x*x*(3-2*x);}
void init_rate(double rate){(void)rate;}
void controls(int a,int b,int c,int d){parameters[3]=(int16_t)tclamp(d,0,32767);parameters[0]=(int16_t)tclamp(a,0,32767);parameters[1]=(int16_t)tclamp(b,0,32767);parameters[2]=(int16_t)tclamp(c,0,32767);}
void envelope(int mode){envMode=tclamp(mode,0,2);}
void note(int midi,double frequency){
 int slot=-1;for(int i=0;i<6;i++)if(!hostVoice[i].active){slot=i;break;}
 if(slot<0){slot=0;for(int i=1;i<6;i++)if(hostVoice[i].stamp<hostVoice[slot].stamp)slot=i;}
 HostVoice*p=&hostVoice[slot];p->active=p->held=1;p->midi=midi;p->stamp=++nextStamp;p->age=p->releaseAge=p->env=0;
 if(frequency<24)frequency=24;if(frequency>7000)frequency=7000;
 p->increment=(uint32_t)(frequency/88200*4294967296.0);note_on(host_voices[slot],parameters);
}
void off(int midi){for(int i=0;i<6;i++)if(hostVoice[i].active&&hostVoice[i].held&&hostVoice[i].midi==midi){hostVoice[i].held=0;hostVoice[i].releaseStart=hostVoice[i].env;hostVoice[i].releaseAge=0;}}
void panic(void){for(int i=0;i<6;i++)hostVoice[i].active=hostVoice[i].held=0;level=0;}
double energy(void){return level;}
int active_voices(void){int count=0;for(int i=0;i<6;i++)count+=hostVoice[i].active;return count;}
float*process(void){
 for(int n=0;n<256;n++)result[n]=0;
 const double attack[3]={.012,.045,.7},release[3]={2.4,.8,7};
 for(int half=0;half<2;half++){
  for(int i=0;i<6;i++){
   HostVoice*p=&hostVoice[i];if(!p->active)continue;
   for(int n=0;n<128;n++){host_pitch[n]=(int32_t)p->increment;host_env[n]=(int16_t)(p->env*32767);}
   render(host_voices[i],buffer,parameters);
   for(int n=0;n<64;n++){
    if(p->held)p->env=smooth(p->age/attack[envMode]);
    else{p->releaseAge+=1.0/44100;p->env=p->releaseStart*(1-smooth(p->releaseAge/release[envMode]));if(p->releaseAge>=release[envMode])p->active=0;}
    double sample=(buffer[2*n]+buffer[2*n+1])*(.5/32768)*p->env;
    result[half*64+n]+=(float)sample;p->age+=1.0/44100;
   }
  }
  tan_frames+=64;
 }
 double sum=0;for(int n=0;n<128;n++){double x=result[n];sum+=x*x;result[n+128]=result[n];}
 level=level*.8+sum/128*.2;return result;
}
