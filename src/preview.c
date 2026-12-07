/* Browser harness only. The fixed-point engine is identical to the native build.
 * Browser voice release approximates the stock OP-1 envelope; it is not an emulator. */
#include "engine.h"
static int16_t knobs[4]={13500,14500,11000,19000}, block[128];
static uint32_t pitch[6],age[6],clock;
static int notes[6],held[6],gain[6];
static float output[128];
void controls(int a,int b,int c,int d){knobs[0]=a;knobs[1]=b;knobs[2]=c;knobs[3]=d;}
void note(int midi,uint32_t inc){
 int v=0;for(int i=0;i<6;i++){if(!gain[i]){v=i;break;}if(age[i]<age[v])v=i;}
 notes[v]=midi;pitch[v]=inc;held[v]=1;gain[v]=32767;age[v]=++clock;rg_on(v,clock*7919u+13u);
}
void off(int midi){for(int i=0;i<6;i++)if(notes[i]==midi)held[i]=0;}
void panic(void){for(int i=0;i<6;i++){held[i]=0;gain[i]=0;pitch[i]=0;}}
float *process(void){
 for(int n=0;n<128;n++)output[n]=0;
 for(int v=0;v<6;v++)if(gain[v]){
  rg_render(v,block,knobs,pitch[v]);
  for(int n=0;n<128;n++){
   if(!held[v]){gain[v]-=1+(gain[v]>>16);if(gain[v]<0)gain[v]=0;}
   output[n]+=(float)block[n]*(float)gain[v]/1073741824.0f*0.45f;
  }
 }
 return output;
}
int energy(void){int a=0;for(int i=0;i<6;i++)if(gain[i]){int q=rg_level(i)*gain[i]>>15;if(q>a)a=q;}return a;}
static int32_t points[4*193*2];
int32_t *drawing(int a,int b,int c,int d,int en,uint32_t t){
 int16_t k[4]={(int16_t)a,(int16_t)b,(int16_t)c,(int16_t)d};
 for(int p=0;p<4;p++)for(int i=0;i<=192;i++)rg_geometry(k,en,t,p,i,&points[(p*193+i)*2],&points[(p*193+i)*2+1]);
 return points;
}
