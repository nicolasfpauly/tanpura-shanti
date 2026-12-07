#include "host.c"
static void write_frame(FILE*f){
 unsigned char row[320*3];
 for(int y=0;y<177;y++){
  for(int x=0;x<320;x++){
   int yy=y-(177-panel_height)/2,xx=x*panel_width/320;
   uint16_t p=yy>=0&&yy<panel_height?raster_pixels[(panel_width-1-xx)*256+yy]:0;
   row[3*x]=(unsigned char)((p>>11)*255/31);row[3*x+1]=(unsigned char)(((p>>5)&63)*255/63);row[3*x+2]=(unsigned char)((p&31)*255/31);
  }fwrite(row,1,sizeof row,f);
 }
}
int main(int argc,char**argv){
 host_width=320;parameters[0]=8000;parameters[1]=12288;parameters[2]=0;parameters[3]=0;screen_init(0);
 FILE*f=fopen(argc>1?argv[1]:"build/om-film.rgb","wb");assert(f);
 for(int frame=0;frame<900;frame++){
  parameters[3]=(int16_t)(frame<90?frame*32767/90:32767);
  if(frame==180){parameters[0]=32767;parameters[2]=28671;}
  int active=(frame>=180&&frame<540)?((frame-180)/60+1):0;if(active>6)active=6;
  if(frame>=600&&frame<780)active=3;
  if(frame%60==0&&active){int v=frame/60%6;tan_note_serial[v]++;tan_plucks++;}
  tan_frames+=1470;tan_energy=active?3500:0;
  for(int v=0;v<6;v++){tan_voice_frame[v]=tan_frames;tan_voice_level[v]=(int16_t)(v<active?24000:0);}
  if(frame==420)parameters[1]=29000;if(frame==600)parameters[2]=22000;
  memset(raster_pixels,0,sizeof raster_pixels);screen_update(0,23);write_frame(f);
 }fclose(f);return 0;
}
