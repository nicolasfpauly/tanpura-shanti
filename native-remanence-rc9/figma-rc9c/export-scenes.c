#include "../tests/host.c"
int main(void){
 const int vals[6][4]={{69,100,69,98},{69,100,69,-100},{-70,-25,-100,100},{100,-25,75,0},{0,100,0,50},{40,-50,40,100}};
 const int poly[6]={6,0,0,0,3,4};
 printf("[");
 for(int s=0;s<6;s++){
  for(int k=0;k<4;k++)parameters[k]=(int16_t)((vals[s][k]+100)*32767/200);
  host_width=320;screen_booted=0;screen_init(0);
  for(int n=0;n<180;n++){
   if(n==60&&poly[s]){tan_plucks++;for(int v=0;v<poly[s];v++)tan_note_serial[v]++;}
   tan_frames+=1470;tan_energy=poly[s]?3500:0;
   for(int v=0;v<6;v++){tan_voice_frame[v]=tan_frames;tan_voice_level[v]=(int16_t)(v<poly[s]?24000:0);}
   memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);
  }
  printf("%s{\"scene\":%d,\"id\":%d,\"controls\":[%d,%d,%d,%d],\"poly\":%d,\"pins\":[",s?",":"",s,atlas_id(parameters),vals[s][0],vals[s][1],vals[s][2],vals[s][3],poly[s]);
  for(int i=0;i<171;i++)printf("%s%d",i?",":"",active_pins[i]);printf("],\"red\":[");
  int count=0;for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;){int first=y,level=smoke_level(x*FB_H+y);y++;while(y<FB_H&&smoke_level(x*FB_H+y)==level)y++;int red=level<=smoke_gate?0:red_level[level];if(!remanence_q||!red)continue;printf("%s[%d,%d,%d,%d]",count++?",":"",x,first,y-first,red);}
  printf("]}");
 }
 printf("]\n");
}
