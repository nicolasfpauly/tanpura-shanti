/* Host preview of the actual native C renderer. Not an emulator capture. */
#define main old_host_test_main
#include "../tests/host.c"
#undef main
static void bounds(int *xmin,int*ymin,int*xmax,int*ymax){*xmin=panel_width;*ymin=panel_height;*xmax=*ymax=0;for(int y=0;y<panel_height;y++)for(int x=0;x<panel_width;x++)if(image[y*panel_width+x]>16){if(x<*xmin)*xmin=x;if(x>*xmax)*xmax=x;if(y<*ymin)*ymin=y;if(y>*ymax)*ymax=y;}}
int main(void){
 host_width=320;screen_init(0);
 for(int f=0;f<3;f++){
  parameters[0]=parameters[1]=parameters[2]=32767;parameters[3]=(2*f+1)*32768/6;tan_frames+=1470;screen_update(0,33);
  int x0,y0,x1,y1;bounds(&x0,&y0,&x1,&y1);assert(x0>=1&&y0>=1&&x1<319&&y1<155);assert(x1-x0>270&&y1-y0>135);assert(abs(y0+y1-155)<4);assert(abs(x0+x1-319)<4);
  char name[200];snprintf(name,sizeof name,"build/wide-family-%d.ppm",f);saveppm(name);
  printf("family %d: grid %dx%d, ink [%d,%d]..[%d,%d], coverage %.1f%% x %.1f%%\n",f,cols,rows,x0,y0,x1,y1,(x1-x0)*100./320,(y1-y0)*100./156);
 }
 for(int f=0;f<3;f++)for(int green=0;green<=32767;green+=16383){
  parameters[1]=green;parameters[2]=16384;int prev=-1,changes=0;
  for(int blue=0;blue<33;blue++){parameters[0]=blue*32767/32;int id=atlas_id(parameters,f);if(id!=prev)changes++;prev=id;}
  printf("blue sweep, family %d matrix word %d: %d/33 topology changes, plus continuous curve variation\n",f,green,changes);
 }
 parameters[0]=19500;parameters[1]=26000;parameters[2]=23000;parameters[3]=27306;tan_energy=4000;
 for(int i=0;i<90;i++){
  if(i%15==0)tan_plucks++;tan_frames+=1470;screen_update(0,33);char file[200];snprintf(file,sizeof file,"build/motion/%03d.ppm",i);saveppm(file);
 }
 // Motion cannot alter point coordinates; many-frame difference is local and nonzero.
 puts("90 native-renderer motion frames saved.");return 0;
}
