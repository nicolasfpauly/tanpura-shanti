#define main prior_main
#include "host.c"
#undef main
int main(void){
 for(int setting=0;setting<2;setting++){
  screen_init(0);for(int v=0;v<6;v++){tan_note_serial[v]=0;tan_voice_level[v]=0;}parameters[0]=24000;parameters[1]=18000;parameters[2]=22000;parameters[3]=setting?32767:16384;tan_frames=9000;
  screen_update(0,23);int old=last_id,previous=clock_ms;parameters[1]=19000;screen_update(0,23);assert(last_id!=old);int start=transition_start;
  for(int f=0;f<12&&clock_ms-start<240;f++)screen_update(0,23);
  assert(clock_ms>previous);assert(clock_ms-start>=240);assert(tclamp((clock_ms-transition_start)/15,0,16)==16);assert(tan_frames==9000);
  printf("red %d: transition complete after %d GUI ms with audio counter stopped\n",setting?100:0,clock_ms-start);
 }
 return 0;
}
