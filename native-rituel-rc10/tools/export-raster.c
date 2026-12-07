#define main ignored_main
#include "reference-host.c"
#undef main
int main(void){screen_init(0);for(int id=0;id<ATLAS_PARTS;id++){assert(build(id));char p[100];snprintf(p,sizeof p,"build/reference-%d.raw",id);FILE*f=fopen(p,"wb");assert(f);fwrite(base,1,PIXELS,f);fclose(f);printf("%d %d %d %d\n",id,dot_count,span_count,path_count);}return 0;}
