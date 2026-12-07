/* Winamp image feedback: bilinear zoom/turn of the previous image.
 * The fixed white drawing is never warped. Only its red echoes move. */
#include "om.h"
#define FB_W 240
#define FB_H 120
#define FB_N (FB_W*FB_H)
static uint8_t feedback_buffers[2][FB_N+1],om_seed[FB_N],om_fill[FB_N],om_outline[FB_N],decay_lut[256];
static uint32_t seed_words[FB_N/4];
#define feedback_seed ((uint8_t*)seed_words)
static uint8_t *feedback=feedback_buffers[0],*feedback_next=feedback_buffers[1];
static uint16_t feedback_rgb[256],smoke_x[FB_W+1],smoke_y[FB_H+1];
static uint16_t sample_x[FB_W],sample_y[FB_H];
static uint8_t sample_wx[FB_W],sample_wy[FB_H],red_level[32];
static uint32_t smoke_runs[FB_N];static unsigned smoke_run_count;
static int smoke_dirty=1,flow_phase,flow_a,flow_b,flow_dx,flow_dy,flow_elapsed,flow_credit;
static unsigned flow_mass,feedback_commits;
static unsigned feedback_mass,feedback_steps,smoke_hist[32],smoke_pixels,smoke_wordstores;
static int optical_env,remanence_q,last_ink=-1,smoke_budget=58000,smoke_target_budget=58000,smoke_gate,om_glow;
static uint32_t optical_serial[6],optical_frame[6],optical_plucks;
static int optical_start[6],optical_seen[6],optical_fallback=-20000,visual_last,decay_credit,cached_decay=-1;
static int smoke_map_width,smoke_map_height,source_credit;
static void map_smoke(void){
 if(smoke_map_width==panel_width&&smoke_map_height==panel_height)return;
 smoke_map_width=panel_width;smoke_map_height=panel_height;smoke_dirty=1;
 for(int x=0;x<=FB_W;x++)smoke_x[x]=device_x[x*4/3];
 for(int y=0;y<=FB_H;y++)smoke_y[y]=device_y[y*4/3];
}
static void history_clear(void){
 for(int i=0;i<=FB_N;i++)feedback_buffers[0][i]=feedback_buffers[1][i]=0;
 feedback_mass=0;decay_credit=0;source_credit=0;flow_phase=flow_credit=0;smoke_run_count=0;smoke_dirty=1;smoke_pixels=smoke_wordstores=0;smoke_gate=0;
}
static void feedback_reset(void){
 history_clear();feedback_steps=0;optical_plucks=tan_plucks;optical_fallback=-20000;visual_last=clock_ms;cached_decay=-1;
 for(int x=0,pos=0,phase=0;x<FB_W;x++){sample_x[x]=(uint16_t)pos;sample_wx[x]=(uint8_t)(3-phase);pos++;if(++phase==3){phase=0;pos++;}}
 for(int y=0,pos=0,phase=0;y<FB_H;y++){sample_y[y]=(uint16_t)pos;sample_wy[y]=(uint8_t)(3-phase);pos++;if(++phase==3){phase=0;pos++;}}
 for(int v=0;v<256;v++){int crest=max(0,rg_sine[(v*1024/76)&1023]);int light=tclamp(v*v/2048+tq(crest,v*14/255),0,31);feedback_rgb[v]=(uint16_t)(light<<11);}
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){
  int px=sample_x[x],py=sample_y[y],v=om_at(px,py),edge=255,outer=0;
  for(int dx=-2;dx<=2;dx+=2)for(int dy=-2;dy<=2;dy+=2){int a=om_at(px+dx,py+dy);edge=min(edge,a);outer=max(outer,a);}
  om_outline[x*FB_H+y]=(uint8_t)max(0,outer-v);
  om_fill[x*FB_H+y]=(uint8_t)v;om_seed[x*FB_H+y]=(uint8_t)(v-edge);feedback_seed[x*FB_H+y]=0;
 }
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_frame[i]=tan_voice_frame[i];optical_start[i]=optical_seen[i]=-20000;}
}
static void ink_palette(int red){
 remanence_q=red==32767?32767:tq(red,red);
 for(int v=0;v<32;v++)red_level[v]=(uint8_t)(remanence_q==32767?v:tq(v,remanence_q));
 if(!last_ink&&red)smoke_dirty=1;
 if(!remanence_q){history_clear();optical_env=0;}last_ink=red;
}
static int smoke_voice_count(void){
 int count=0;for(int v=0;v<6;v++)if((uint32_t)(tan_frames-tan_voice_frame[v])<256u&&tan_note_serial[v]&&tan_voice_level[v]>64)count++;
 return count;
}
static void index_field(void){
 for(int i=0;i<171;i++)active_pins[i]=0;
 for(int i=0;i<dot_count;i++){
  int col=(dot_x[i]-16)/16,row=(dot_y[i]-16)/16;
  int central=i<core_dot_count&&(!framed_core||(tabs(dot_x[i]-160)<=32&&tabs(dot_y[i]-80)<=32));
  if(col>=0&&col<19&&row>=0&&row<9)active_pins[row*19+col]=(uint8_t)(central?2:1);
 }
 /* Inject only the cached white ink, never the coloured pins. Like the
  * original image feedback, keep the strongest coverage in each 3/4-scale cell.
  * Division by 320 is exact for all 51200 source offsets via the small product. */
 for(unsigned i=0;i<FB_N/4;i++)seed_words[i]=0;
 for(unsigned i=0;i<grain_count;i++){
  unsigned k=grain_index[i],y=((k>>6)*205)>>10,x=k-y*320;
  unsigned j=((x*3)>>2)*FB_H+((y*3)>>2);int v=(base[k]*3)>>2;
  if(v>feedback_seed[j])feedback_seed[j]=(uint8_t)v;
 }
}
static void poll_optical_notes(void){
 uint32_t sequence=tan_plucks;if(sequence!=optical_plucks){optical_plucks=sequence;optical_fallback=clock_ms;}
 for(int v=0;v<6;v++){
  uint32_t serial=tan_note_serial[v],frame=tan_voice_frame[v];
  if(serial!=optical_serial[v]){optical_serial[v]=serial;optical_start[v]=clock_ms;optical_seen[v]=clock_ms;}
  if(frame!=optical_frame[v]){optical_frame[v]=frame;optical_seen[v]=clock_ms;}
 }
}
static int event_envelope(int age){if(age<0||age>=2400)return 0;if(age<100)return smooth(age*32767/100)*3/4;if(age<500)return 24575;return (2400-age)*24575/1900;}
static int optical_target(void){
 int target=event_envelope(clock_ms-optical_fallback);
 for(int v=0;v<6;v++){target=max(target,event_envelope(clock_ms-optical_start[v]));if(clock_ms-optical_seen[v]<150&&optical_serial[v])target=max(target,tan_voice_level[v]);}
 return tclamp(target,0,32767);
}
static int optical_notes_active(void){
 if(clock_ms-optical_fallback<2400)return 1;
 for(int v=0;v<6;v++)if(clock_ms-optical_start[v]<2400||(clock_ms-optical_seen[v]<150&&tan_voice_level[v]>0&&optical_serial[v]))return 1;
 return 0;
}
static void feedback_step(int elapsed){
 feedback_steps++;flow_credit+=elapsed;
 /* Two bounded half-width advection jobs, then one cache job. Only completed
  * images are shown. Expensive work is spread across GUI frames, not audio. */
 if(flow_phase==2){smoke_dirty=1;feedback_commits++;flow_phase=0;return;}
 if(flow_phase==0){
  flow_elapsed=tclamp(flow_credit,1,150);flow_credit=0;flow_mass=0;
  int interval=80+tq(remanence_q,70);decay_credit+=flow_elapsed;int decay=decay_credit/interval;decay_credit%=interval;
  if(decay!=cached_decay){for(int v=0;v<256;v++)decay_lut[v]=(uint8_t)max(0,v-decay*max(1,v>>6));cached_decay=decay;}
  int wave=rg_sine[(((uint32_t)clock_ms%27000u)*1024u/27000u)&1023];
  int zoom=28+tq(optical_env,22);flow_a=4096-max(1,flow_elapsed*zoom/100);flow_b=flow_elapsed*(10+(wave>>12))/100;
  flow_dx=tq(rg_sine[(((uint32_t)clock_ms%19000u)*1024u/19000u)&1023],flow_elapsed*6);
  flow_dy=tq(rg_sine[(((uint32_t)clock_ms%23000u)*1024u/23000u)&1023],flow_elapsed*4);
 }
 int age=tclamp(clock_ms-optical_fallback,0,700),attack=(700-age)*32767/700;
 int inject=min(16000,(tq(remanence_q,650)+tq(optical_env,1600)+tq(attack,6500))*flow_elapsed/50);
 int omDrive=min(12000,(tq(remanence_q,1700)+tq(optical_env,2800))*flow_elapsed/50);
 int first=flow_phase*(FB_W/2),last=first+FB_W/2;
 for(int x=first;x<last;x++){
  int sx=120*4096+flow_a*(x-120)+flow_b*(-60)-flow_dx,sy=60*4096-flow_b*(x-120)+flow_a*(-60)-flow_dy;
  for(int y=0;y<FB_H;y++,sx+=flow_b,sy+=flow_a){
   int ix=sx>>12,iy=sy>>12,v=0;
   if(ix>=0&&ix<FB_W-1&&iy>=0&&iy<FB_H-1){
    int k=ix*FB_H+iy,fx=(sx>>4)&255,fy=(sy>>4)&255;
    int top=feedback[k]+(((feedback[k+FB_H]-feedback[k])*fx+128)>>8);
    int bot=feedback[k+1]+(((feedback[k+FB_H+1]-feedback[k+1])*fx+128)>>8);
    v=decay_lut[top+(((bot-top)*fy+128)>>8)];
   }
   int k=x*FB_H+y;v=min(200,v+((feedback_seed[k]*inject+om_seed[k]*omDrive)>>15));feedback_next[k]=(uint8_t)v;flow_mass+=(unsigned)v;
  }
 }
 flow_phase++;
 if(flow_phase==2){uint8_t*swap=feedback;feedback=feedback_next;feedback_next=swap;feedback_mass=flow_mass;}
}
static void paint_psyche(void){
 paint_calls++;int heavy=op1_gfx_heavy(),poly=smoke_voice_count();smoke_target_budget=heavy?28000:poly>=3?42000:58000;smoke_budget=smoke_target_budget;
 int elapsed=tclamp(clock_ms-visual_last,0,150);visual_last=clock_ms;
 if(!remanence_q){optical_env=0;return;}
 int candle=(rg_sine[(((uint32_t)clock_ms%1700u)*1024u/1700u)&1023]+rg_sine[(((uint32_t)clock_ms%4300u)*1024u/4300u)&1023])>>13;
 om_glow=5+tq(optical_env,2)+candle/4;
 int target=optical_target(),coefficient=min(32767,elapsed*(target>optical_env?170:55));optical_env+=tq(target-optical_env,coefficient);if(!target&&optical_env<24)optical_env=0;
 if(elapsed>0)feedback_step(elapsed);
}
/* A 32-bit store paints two adjacent native RGB565 smoke pixels. */
typedef uint32_t SmokeWord __attribute__((may_alias));
/* A static two-pixel outer rim quiets only the red background. It never
 * enters the feedback transport and never masks the white kolam or pins. */
static int smoke_level(int k){
 int echo=feedback_rgb[feedback[k]]>>11;
 echo-=(echo*om_outline[k]*5+1024)>>11;
 return min(31,echo+((om_fill[k]*om_glow+127)>>8));
}
static void cache_smoke(void){
 smoke_run_count=0;for(int i=0;i<32;i++)smoke_hist[i]=0;
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;){
  int first=y,level=smoke_level(x*FB_H+y);y++;
  while(y<FB_H&&smoke_level(x*FB_H+y)==level)y++;
  if(!level)continue;
  smoke_hist[level]+=(unsigned)((smoke_x[x+1]-smoke_x[x])*(smoke_y[y]-smoke_y[first]));
  smoke_runs[smoke_run_count++]=(unsigned)x|((unsigned)first<<8)|((unsigned)y<<15)|((unsigned)level<<22);
 }
 smoke_dirty=0;
}
static void draw_smoke(uint16_t*pixels){
 smoke_pixels=smoke_wordstores=0;if(!remanence_q)return;
 if(smoke_dirty)cache_smoke();
 unsigned area=0;int brightest=0;
 for(int i=1;i<32;i++)if(red_level[i]){area+=smoke_hist[i];if(smoke_hist[i])brightest=i;}
 smoke_budget=max(smoke_target_budget,brightest?(int)smoke_hist[brightest]:0);int gate=0;
 while(area>(unsigned)smoke_budget&&gate<31){gate++;if(red_level[gate])area-=smoke_hist[gate];}
 smoke_gate=gate;uint16_t shade[32];for(int i=0;i<32;i++)shade[i]=i<=gate?0:(uint16_t)(red_level[i]<<11);
 unsigned count=0,words=0;
 for(unsigned i=0;i<smoke_run_count;i++){
  uint32_t run=smoke_runs[i];uint16_t color=shade[(run>>22)&31];if(!color)continue;
  int x=run&255,first=(run>>8)&127,last=(run>>15)&127;
  int left=smoke_x[x],right=smoke_x[x+1],top=smoke_y[first],bottom=smoke_y[last];uint32_t pair=(uint32_t)color|((uint32_t)color<<16);
  for(int xx=left;xx<right;xx++){
   uint16_t*dst=pixels+(panel_width-1-xx)*256+top;int n=bottom-top;
   count+=(unsigned)n;if(n&&((uintptr_t)dst&3u)){*dst++=color;n--;}
   while(n>=2){*(SmokeWord*)dst=pair;dst+=2;n-=2;words++;}if(n)*dst=color;
  }
 }
 smoke_pixels=count;smoke_wordstores=words;device_writes+=count;
}
