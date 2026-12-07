#define main ignored_main
#include "../visual_sources/raster-reference/host.c"
#undef main
int main(int argc,char**argv){screen_init(0);assert(argc==2);assert(build(atoi(argv[1])));printf("[");
 for(int i=0;i<span_count;i++){Span*s=&spans[i];printf("%s[%d,%d,%d,%d,%d,%d,%d,%d,%d,%d]",i?",":"",s->ax,s->ay,s->bx,s->by,s->cx,s->cy,s->dx,s->dy,s->curve,s->path);}printf("]\n");}
