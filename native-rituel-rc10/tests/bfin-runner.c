#include <stdlib.h>
#include <string.h>
#include "sim-main.h"
#include "bfin-sim.h"
#include "dv-bfin_cec.h"
#include "dv-bfin_mmu.h"
static unsigned char ram[64*1024*1024],l1[4*1024*1024];
static struct sim_state state;static SIM_CPU processor;static struct bfin_cpu_state arch;
static int fault;static uint32_t faultpc,faultaddr;
static unsigned char*mem(uint32_t a,unsigned n){if(a<sizeof ram&&n<=sizeof ram-a)return ram+a;if(a>=0xff800000u&&(uint64_t)a+n<=0xffc00000ull)return l1+(a-0xff800000u);fault=1;faultaddr=a;return 0;}
unsigned sim_core_read_buffer(SIM_DESC sd,sim_cpu*c,unsigned m,void*b,address_word a,unsigned n){unsigned char*p=mem(a,n);if(p)memcpy(b,p,n);else memset(b,0,n);return n;}
unsigned sim_core_write_buffer(SIM_DESC sd,sim_cpu*c,unsigned m,const void*b,address_word a,unsigned n){unsigned char*p=mem(a,n);if(p)memcpy(p,b,n);return n;}
void mmu_check_addr(SIM_CPU*c,bu32 a,bool w,bool i,int s){}void mmu_check_cache_addr(SIM_CPU*c,bu32 a,bool w,bool i){}
void mmu_process_fault(SIM_CPU*c,bu32 a,bool w,bool i,bool u,bool m){fault=1;faultaddr=a;}
void bfin_trace_queue(SIM_CPU*c,bu32 s,bu32 d,int h){}
void cec_exception(SIM_CPU*c,int e){fprintf(stderr,"exception %d at %08x\n",e,arch.pc);abort();}
void cec_hwerr(SIM_CPU*c,int e){cec_exception(c,e);}void cec_latch(SIM_CPU*c,int e){}void cec_return(SIM_CPU*c,int e){}
bool cec_is_user_mode(SIM_CPU*c){return false;}void cec_require_supervisor(SIM_CPU*c){}bu32 cec_cli(SIM_CPU*c){return 0;}void cec_sti(SIM_CPU*c,bu32 i){}void cec_push_reti(SIM_CPU*c){}void cec_pop_reti(SIM_CPU*c){}
void runner_reset(void){memset(ram,0,sizeof ram);memset(l1,0,sizeof l1);memset(&arch,0,sizeof arch);state.cpu=&processor;processor.state=&state;processor.arch_data=&arch;state.environment=OPERATING_ENVIRONMENT;}
void runner_write(uint32_t a,const void*b,unsigned n){sim_core_write_buffer(&state,&processor,1,b,a,n);}void runner_read(uint32_t a,void*b,unsigned n){sim_core_read_buffer(&state,&processor,0,b,a,n);}
unsigned long long runner_call(uint32_t address,uint32_t argument,unsigned long long limit){
 SIM_CPU*cpu=&processor;arch.pc=address;arch.dpregs[0]=argument;arch.dpregs[14]=0x03fff000;arch.rets=0x03fffffe;arch.syscfg=2;fault=0;
 unsigned long long count=0;
 while(arch.pc!=0x03fffffe&&count<limit&&!fault){
  uint32_t pc=arch.pc;arch.did_jump=false;uint32_t len=interp_insn_bfin(cpu,pc);
  if(!arch.did_jump){for(int i=0;i<2;i++)if(arch.lc[i]&&pc==arch.lb[i]){arch.lc[i]--;if(arch.lc[i]){arch.pc=arch.lt[i];arch.did_jump=true;break;}}}
  if(!arch.did_jump)arch.pc=pc+len;count++;
 }
 if(fault||count==limit){fprintf(stderr,"runner failure fault=%d pc=%08x address=%08x count=%llu\n",fault,arch.pc,faultaddr,count);return 0;}
 return count;
}
