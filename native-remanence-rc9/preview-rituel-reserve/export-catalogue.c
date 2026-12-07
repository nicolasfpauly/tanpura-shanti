#include "../tests/host.c"
int main(void){const int styles[12]={0,1,2,3,4,6,8,10,12,14,16,18};printf("[");for(int stage=0;stage<5;stage++){printf("%s[",stage?",":"");for(int g=0;g<12;g++)printf("%s%d",g?",":"",atlas_lookup[(stage*24+styles[g])*33]);printf("]");}printf("]\n");}
