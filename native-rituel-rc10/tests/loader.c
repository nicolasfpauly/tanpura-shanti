/* Exercise the official SDK C loader, without executing Blackfin instructions. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>
#include <string.h>
#include "kn_load.h"
static uint8_t file[1048576],image[2097152];
int main(int argc,char**argv){
 assert(argc==4);FILE*f=fopen(argv[1],"rb");assert(f);unsigned size=(unsigned)fread(file,1,sizeof file,f);fclose(f);
 kn_info in;const char *err=0;if(kn_parse(file,size,1,&in,&err)){fprintf(stderr,"parse: %s\n",err);return 1;}
 assert(!strcmp(in.type_name,"tanpura"));assert(in.flags==KN_FLAG_SUM);assert(in.n_imports==2);
 assert(kn_imports(file,&in,"_op1_engine_knob_steps"));assert(kn_imports(file,&in,"_op1_screen_hash"));
 assert(!kn_imports(file,&in,"_op1_gfx_heavy"));
 kn_export exports[]={{"_op1_engine_knob_steps",0x01E00100},{"_op1_screen_hash",0x01E00200},{"_op1_gfx_heavy",0x01E00300}};
 uint32_t base=(uint32_t)strtoul(argv[2],0,0),used=0;
 if(kn_relocate_far(file,&in,image,base,sizeof image,exports,3,&err,&used)){fprintf(stderr,"relocate: %s\n",err);return 2;}
 for(int i=0;i<2;i++){uint32_t p;memcpy(&p,image+in.entry_offset+i*4,4);assert(p>=base&&p<base+in.text_size&&!(p&1));}
 for(int i=5;i<=5;i++){uint32_t p;memcpy(&p,image+in.entry_offset+i*4,4);assert(p>=base&&p<base+in.text_size&&!(p&1));}
 uint32_t noteoff,finished;memcpy(&noteoff,image+in.entry_offset+8,4);memcpy(&finished,image+in.entry_offset+16,4);assert(noteoff==0&&finished==0);
 f=fopen(argv[3],"wb");assert(f);assert(fwrite(image,1,used,f)==used);fclose(f);
 printf("SDK C loader: %s, CRC valid, relocated at 0x%08x, %u bytes\n",in.type_name,base,used);return 0;
}
