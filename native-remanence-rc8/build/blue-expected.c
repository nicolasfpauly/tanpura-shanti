#include "/Users/nicolasfranckpauly/.codex/visualizations/2026/12/04/01a24086-2756-7313-ace8-6aa0c67b0ea2/Tanpura/native-remanence-rc7/tests/host.c"
#define INVERT 1

static unsigned h=2166136261u;
int main(void){
 const int blue[5]={0,8192,16384,24576,32767},count[3]={1,4,6};
 for(int q=0;q<5;q++)for(int z=0;z<3;z++){
  memset(voices,0,sizeof voices);reset:;
  serial=tan_frames=tan_plucks=0;for(int v=0;v<6;v++){tan_voice_frame[v]=tan_note_serial[v]=tan_voice_level[v]=0;host_voices[v][0]=0xaabb0000u+(unsigned)v;}
  parameters[0]=INVERT?32767-blue[q]:blue[q];parameters[1]=17384;parameters[2]=INVERT?11767:21000;parameters[3]=25000;
  for(int v=0;v<count[z];v++)note_on(host_voices[v],parameters);
  h=2166136261u;
  for(int b=0;b<1000;b++){
   int16_t bus[64]={0};for(int v=0;v<count[z];v++){
    double f=130.81278265*pow(2,v*3/12.0);for(int n=0;n<128;n++){host_pitch[n]=(uint32_t)(f/88200*4294967296.0);host_env[n]=32767;}
    int16_t out[128];render(host_voices[v],out,parameters);
    for(int n=0;n<128;n++)h=(h^(uint16_t)out[n])*16777619u;
   }sum_block(bus,b==0);
  }
  printf("%d %d %08x\n",blue[q],count[z],h);
 }
 return 0;
}
