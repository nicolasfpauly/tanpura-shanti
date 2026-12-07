#include "/Users/nicolasfranckpauly/.codex/visualizations/2026/12/04/01a24086-2756-7313-ace8-6aa0c67b0ea2/Tanpura/native-shanti-rc1/tanpura/tanpura.c"

static const uint32_t settings[][10]={
{0,0,0,0,6370030,7575285,9544261,11350103,14300233,17005939},
{16384,16384,16384,0,6370030,7575285,9544261,11350103,14300233,17005939},
{16384,16384,0,16384,6370030,7575285,9544261,11350103,14300233,17005939},
{16384,16384,16384,16384,6370030,7575285,9544261,11350103,14300233,17005939},
{16384,16384,32767,16384,6370030,7575285,9544261,11350103,14300233,17005939},
{32767,32767,0,32767,6370030,7575285,9544261,11350103,14300233,17005939},
{32767,32767,16384,32767,6370030,7575285,9544261,11350103,14300233,17005939},
{32767,32767,32767,32767,6370030,7575285,9544261,11350103,14300233,17005939},
{32767,0,0,32767,6370030,7575285,9544261,11350103,14300233,17005939},
{0,32767,32767,32767,6370030,7575285,9544261,11350103,14300233,17005939},
{32767,32767,0,32767,3185015,4772130,6370030,7575285,9544261,12740059},
{32767,32767,0,32767,25480119,30301139,38177043,45400411,57200933,68023757},
{32767,32767,0,32767,203840952,215961966,228803732,242409110,256823506,272095026},
{32767,32767,32767,32767,457607465,484818220,513647012,544190053,576549277,610832681}
};
volatile uint32_t audio_cost[8];
static int16_t outbuf[128],bus[64],k[8];
static unsigned cycles(void){unsigned c;__asm__ volatile("%0 = CYCLES;":"=d"(c));return c;}
void bench(unsigned argument){
 unsigned setting=argument>>4,poly=(argument&15)+1;
 for(unsigned i=0;i<4;i++)k[i]=(int16_t)settings[setting][i];
 for(unsigned n=0;n<128;n++)((int16_t*)OP1_VOICE_ENV)[n]=32767;
 for(unsigned v=0;v<6;v++)((int16_t*)OP1_VOICE_VEL)[v]=32512;
 unsigned begin=cycles();for(unsigned v=0;v<poly;v++)note_on(OP1_VOICE(v),k);audio_cost[0]=cycles()-begin;
 for(unsigned b=0;b<96;b++){
  unsigned used=0;
  for(unsigned v=0;v<poly;v++){
   for(unsigned n=0;n<128;n++)((int32_t*)OP1_PITCH_INC)[n]=(int32_t)settings[setting][4+v];
   begin=cycles();render(OP1_VOICE(v),outbuf,k);used+=cycles()-begin;
  }
  begin=cycles();sum_block(bus,0);used+=cycles()-begin;
  if(!b)audio_cost[1]=used;
  if(b>=32){audio_cost[2]+=used;if(used>audio_cost[3])audio_cost[3]=used;}
 }
 audio_cost[2]/=64;
 /* Retrigger all slots at once, as a six-note chord can do on the hardware. */
 begin=cycles();for(unsigned v=0;v<poly;v++)note_on(OP1_VOICE(v),k);audio_cost[4]=cycles()-begin;
 for(unsigned v=0;v<poly;v++){
  for(unsigned n=0;n<128;n++)((int32_t*)OP1_PITCH_INC)[n]=(int32_t)settings[setting][4+v];
  begin=cycles();render(OP1_VOICE(v),outbuf,k);audio_cost[5]+=cycles()-begin;
 }
}
