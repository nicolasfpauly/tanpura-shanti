#define main fluid_main
#include "../tests/fluid.c"
#undef main
int main(void){
 reset_notes();screen_booted=0;host_width=400;parameters[0]=32767;parameters[1]=28671;parameters[2]=12288;parameters[3]=32767;screen_init(0);tick(0);
 for(int v=0;v<6;v++)tan_note_serial[v]=(uint32_t)(v+1);tan_plucks+=6;
 for(int frame=0;frame<600;frame++){
  if(frame==300)parameters[2]=32767;
  tick(32767);
  if(frame==90)panel_ppm("build/echo-3s.ppm");
  if(frame==240)panel_ppm("build/echo-8s.ppm");
  if(frame==420)panel_ppm("build/echo-changed.ppm");
 }
 printf("echoes %d captures %u max points %u current writes %u / %d\n",echo_count,echo_captures,echo_max_points,echo_writes,echo_budget);
 return 0;
}
