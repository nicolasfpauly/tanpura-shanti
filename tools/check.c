#include "engine.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <time.h>
static void u16(FILE *f,unsigned n){fputc(n&255,f);fputc((n>>8)&255,f);}
static void u32(FILE *f,unsigned n){u16(f,n&65535);u16(f,n>>16);}
int main(int argc,char **argv){
 struct {int16_t before;int16_t out[128];int16_t after;} b={1234,{0},2345};
 int16_t k[4];double sum=0;int max=0;
 for(int corner=0;corner<16;corner++){
  for(int i=0;i<4;i++)k[i]=(corner&(1<<i))?32767:0;
  for(int v=0;v<6;v++)rg_on(v,corner*17+v+1);
  for(int t=0;t<500;t++)for(int v=0;v<6;v++){
   uint32_t inc=(uint32_t)(pow(2.0,(v*17-50)/12.0)*440.0/44100.0*4294967296.0);
   rg_render(v,b.out,k,inc);assert(b.before==1234&&b.after==2345);
   for(int n=0;n<128;n++){int a=abs(b.out[n]);assert(a<=12000);if(a>max)max=a;sum+=(double)a*a;}
  }
 }
 for(int a=0;a<4;a++){for(int j=0;j<4;j++)k[j]=16000;for(int p=0;p<4;p++)for(int i=0;i<=192;i++){
  int32_t x,y;rg_geometry(k,32767,0xffffffffu,p,i,&x,&y);assert(x>5*1024&&x<315*1024);assert(y>30*1024&&y<148*1024);
 }}
 printf("PASS: 16 control corners, 6 voices, output canaries, bounded signal (peak %d), geometry bounds. Energy %.0f\n",max,sum);
 if(argc<2)return 0;
 const int presets[3][4]={{13500,14500,11000,19000},{27000,29000,30000,26000},{18000,27000,32767,32767}};
 const char *names[3]={"naturel","metal","drone"};
 for(int p=0;p<3;p++){
  char path[1024];snprintf(path,sizeof(path),"%s/%s.wav",argv[1],names[p]);FILE *f=fopen(path,"wb");assert(f);
  int seconds=18,total=seconds*44100;
  fwrite("RIFF",1,4,f);u32(f,36+total*2);fwrite("WAVEfmt ",1,8,f);u32(f,16);u16(f,1);u16(f,1);u32(f,44100);u32(f,88200);u16(f,2);u16(f,16);fwrite("data",1,4,f);u32(f,total*2);
  for(int i=0;i<4;i++)k[i]=presets[p][i];
  /* Audition score in the renderer ONLY; the plugin has no scheduler. */
  int notes[4]={55,60,60,48},next=0;int16_t mix[128],one[128];
  for(int v=0;v<6;v++)rg_on(v,v+1);
  int active[6]={0};uint32_t inc[6]={0};
  for(int t=0;t<total;t+=128){
   if(next<4&&t>=next*44100){active[next]=1;inc[next]=(uint32_t)(440*pow(2,(notes[next]-69)/12.0)/44100*4294967296.0);rg_on(next,next*17+1);next++;}
   for(int n=0;n<128;n++)mix[n]=0;
   for(int v=0;v<6;v++)if(active[v]){rg_render(v,one,k,inc[v]);for(int n=0;n<128;n++)mix[n]+=(int16_t)(one[n]/3);}
   for(int n=0;n<128&&t+n<total;n++)u16(f,(uint16_t)mix[n]);
  }
  fclose(f);printf("Rendered %s\n",path);
 }
 return 0;
}
