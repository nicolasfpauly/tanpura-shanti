/* Actual DSP with a per-voice, post-render envelope model. This is not the
 * firmware ADSR implementation; it exercises the callback contract and note order. */
#include "host.c"
static int16_t mix_audio[44100*18];
int main(void){
 const double midi[4]={48,55,63,70},starts[4]={0,2,4,6},ends[4]={8,10,12,14};
 double before=0,after=0,tail=0;int peak=0,clipped=0;
 parameters[0]=29490;parameters[1]=16384;parameters[2]=20000;parameters[3]=29490;
 for(int v=0;v<6;v++)host_voices[v][0]=0xaabb0000u+(unsigned)v;
 for(int b=0;b<12403;b++){
  double time=b*64/44100.0;int sum[64]={0};
  for(int v=0;v<4;v++){
   int first=(int)round(starts[v]*44100/64);
   if(b==first){TVoice old=voices[0];note_on(host_voices[v],parameters);if(v)assert(!memcmp(&old,&voices[0],sizeof old));}
   if(b<first)continue;
   double freq=440*pow(2,(midi[v]-69)/12),age=time-starts[v];
   for(int n=0;n<128;n++){
    host_pitch[n]=(uint32_t)(freq/88200*4294967296.0);
    double when=time+n/88200.0,env=fmin(1,fmax(0,(when-starts[v])/.008));
    if(when>ends[v])env*=exp(-(when-ends[v])*2.0);
    host_env[n]=(int16_t)round(env*32767);
   }
   int16_t out[128];render(host_voices[v],out,parameters);
   assert(host_voices[v][0]==0xaabb0000u+(unsigned)v);
   for(int n=0;n<64;n++){
    int a=((int)out[2*n]+out[2*n+1])/2;int sample=a*host_env[2*n+1]/32767;sum[n]+=sample;
    if(v==0&&time>=1.7&&time<1.9)before+=(double)sample*sample;
    if(v==0&&time>=2.1&&time<2.3)after+=(double)sample*sample;
    if(v==0&&time>=8.1&&time<8.3)tail+=(double)sample*sample;
   }
  }
  int16_t bus[64];for(int n=0;n<64;n++){peak=max(peak,tabs(sum[n]));clipped+=tabs(sum[n])>=32767;bus[n]=op1_sat16(sum[n]);if(b*64+n<44100*18)mix_audio[b*64+n]=bus[n];}sum_block(bus,b==0);
 }
 assert(before>1e7&&after>before*.5&&tail>1e6&&clipped==0);
 wav("build/cordes-superposees.wav",mix_audio,44100*18);
 printf("C3 at 0s, G3 at 2s, Eb4 at 4s, Bb4 at 6s; each key releases at 8/10/12/14s.\n");
 printf("C3 stem energy after G/before G %.4f; released C3 tail energy %.0f; peak %d, clipped samples %d.\n",after/before,tail,peak,clipped);
 puts("Four independent starts, pitches and releases; older state unchanged at new note-on. Per-voice native T2 contract preserved.");
 return 0;
}
