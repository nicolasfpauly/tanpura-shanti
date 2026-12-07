#define main prior_main
#ifdef BASELINE
#include "../../native-remanence-rc1/tests/host.c"
#else
#include "host.c"
#endif
#undef main
int main(void){parameters[0]=32767;parameters[1]=12288;parameters[2]=28671;parameters[3]=16384;for(int v=0;v<6;v++)tan_note_serial[v]=tan_voice_level[v]=0;screen_init(0);screen_update(0,23);tan_plucks++;tan_note_serial[0]++;unsigned peak=0;for(int t=0;t<30;t++){tan_frames+=2205;tan_voice_frame[0]=tan_frames;tan_voice_level[0]=0;screen_update(0,34);if(feedback_mass>peak)peak=feedback_mass;}printf("missed-short-envelope peak-history=%u\n",peak);return 0;}
