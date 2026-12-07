#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
#include "../tanpura/geometry.h"
int main(void){int b,g,w;while(scanf("%d %d %d",&b,&g,&w)==3){
 int16_t k[4]={(b+100)*32767/200,(g+100)*32767/200,(w+100)*32767/200,0};
 int id=kolam_id(k);if(!generate_geometry(id))return 2;
 printf("{\"family\":%d,\"phase\":%d,\"paths\":%d,\"points\":[",current_family,current_phase,path_count);
 for(int i=0;i<dot_count;i++)printf("%s[%d,%d]",i?",":"",dot_x[i],dot_y[i]);
 printf("],\"spans\":[");for(int i=0;i<span_count;i++){Span*s=&spans[i];printf("%s[%d,%d,%d,%d,%d,%d,%d,%d,%d,%d]",i?",":"",s->ax,s->ay,s->bx,s->by,s->cx,s->cy,s->dx,s->dy,s->curve,s->path);}puts("]}");
 }return 0;}
