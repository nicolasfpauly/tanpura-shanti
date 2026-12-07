#include "/Users/nicolasfranckpauly/.codex/visualizations/2026/12/04/01a24086-2756-7313-ace8-6aa0c67b0ea2/Tanpura/native-remanence-rc9/tanpura/tanpura.c"

volatile uint32_t costs[12];
static int16_t outbuf[128],k[8];
static unsigned cycles(void){unsigned c;__asm__ volatile("%0 = CYCLES;":"=d"(c));return c;}
void bench(unsigned position){
 for(int i=0;i<4;i++)k[i]=position==0?0:position==1?16384:32767;
 for(int i=0;i<128;i++)((int16_t*)OP1_VOICE_ENV)[i]=32767;
 for(int v=0;v<6;v++){((int16_t*)OP1_VOICE_VEL)[v]=32512;note_on(OP1_VOICE(v),k);}
 for(int poly=1;poly<=6;poly++){
  uint32_t sum=0,max=0;
  for(int b=0;b<16;b++){
   uint32_t start=cycles();
   for(int v=0;v<poly;v++){
    for(int n=0;n<128;n++)((int32_t*)OP1_PITCH_INC)[n]=12740839+v*3185209;
    render(OP1_VOICE(v),outbuf,k);
   }
   tan_frames+=64;unsigned used=cycles()-start;if(used>max)max=used;sum+=used;
  }
  costs[(poly-1)*2]=sum/16;costs[(poly-1)*2+1]=max;
 }
}
