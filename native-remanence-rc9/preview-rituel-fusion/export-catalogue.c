#include "../tests/host.c"
int main(void){
 const int specs[24][2]={{0,0},{2,0},{4,0},{6,0},{8,0},{10,0},{20,0},{23,0},{16,7},{18,9},{20,11},{23,13},{4,15},{8,16},{12,18},{16,20},{20,22},{23,24},{4,26},{10,28},{15,30},{18,32},{21,29},{23,32}};
 printf("[");for(int stage=0;stage<5;stage++){printf("%s[",stage?",":"");for(int g=0;g<24;g++){
 int id=atlas_lookup[(stage*24+specs[g][0])*33+specs[g][1]];assert(build(id));
 printf("%s{\"id\":%d,\"points\":[",g?",":"",id);
 for(int i=0;i<dot_count;i++)printf("%s[%d,%d]",i?",":"",dot_x[i],dot_y[i]);printf("]}");
 }printf("]");}printf("]\n");}
