/* Winamp image feedback: bilinear zoom/turn of the previous image.
 * The fixed white drawing is never warped. Only its red echoes move. */
#include "om.h"
#define FB_W 240
#define FB_H 120
#define FB_N (FB_W*FB_H)
static uint8_t feedback_buffers[2][FB_N+1],feedback_seed[FB_N],om_seed[FB_N],om_fill[FB_N],decay_lut[256];
static uint8_t *feedback=feedback_buffers[0],*feedback_next=feedback_buffers[1];
static uint16_t feedback_rgb[256],smoke_x[FB_W+1],smoke_y[FB_H+1];
static unsigned feedback_mass,feedback_steps,smoke_hist[32],smoke_pixels,smoke_wordstores;
static int optical_env,remanence_q,last_ink=-1,smoke_budget=58000,smoke_target_budget=58000,smoke_gate,om_glow;
static uint32_t optical_serial[6],optical_frame[6],optical_plucks;
static int optical_start[6],optical_seen[6],optical_fallback=-20000,visual_last,decay_credit,cached_decay=-1;
static int smoke_map_width,smoke_map_height,source_credit;
static void map_smoke(void){
 if(smoke_map_width==panel_width&&smoke_map_height==panel_height)return;
 smoke_map_width=panel_width;smoke_map_height=panel_height;
 for(int x=0;x<=FB_W;x++)smoke_x[x]=device_x[x*4/3];
 for(int y=0;y<=FB_H;y++)smoke_y[y]=device_y[y*4/3];
}
static void history_clear(void){
 for(int i=0;i<=FB_N;i++)feedback_buffers[0][i]=feedback_buffers[1][i]=0;
 feedback_mass=0;decay_credit=0;source_credit=0;smoke_pixels=smoke_wordstores=0;smoke_gate=0;
}
static void feedback_reset(void){
 history_clear();feedback_steps=0;optical_plucks=tan_plucks;optical_fallback=-20000;visual_last=clock_ms;cached_decay=-1;
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){
  int px=x*4/3,py=y*4/3,v=om_at(px,py),edge=255;
  for(int dx=-2;dx<=2;dx+=2)for(int dy=-2;dy<=2;dy+=2)edge=min(edge,om_at(px+dx,py+dy));
  om_fill[x*FB_H+y]=(uint8_t)v;om_seed[x*FB_H+y]=(uint8_t)(v-edge);feedback_seed[x*FB_H+y]=0;
 }
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_frame[i]=tan_voice_frame[i];optical_start[i]=optical_seen[i]=-20000;}
}
static void ink_palette(int red){
 remanence_q=red==32767?32767:tq(red,red);
 for(int v=0;v<256;v++){
  int crest=max(0,rg_sine[(v*1024/76)&1023]);
  int light=tclamp(v*v/2048+tq(crest,v*14/255),0,31);
  feedback_rgb[v]=(uint16_t)((remanence_q==32767?light:tq(light,remanence_q))<<11);
 }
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
 /* Area averaged line coverage, no dots are ever injected into feedback. */
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){
  int px=x*4/3,py=y*4/3,k=py*320+px,wx=3-(x%3),wy=3-(y%3);
  int a=base[k]*wx+base[min(319,px+1)+py*320]*(4-wx);
  int b=base[min(159,py+1)*320+px]*wx+base[min(159,py+1)*320+min(319,px+1)]*(4-wx);
  feedback_seed[x*FB_H+y]=(uint8_t)((a*wy+b*(4-wy)+8)/16);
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
 feedback_steps++;
 int interval=80+tq(remanence_q,70);decay_credit+=elapsed;int decay=decay_credit/interval;decay_credit%=interval;
 if(decay!=cached_decay){for(int v=0;v<256;v++)decay_lut[v]=(uint8_t)max(0,v-decay*max(1,v>>6));cached_decay=decay;}
 /* Inverse affine map. All coordinates Q12; four density reads and three
  * multiplies per cell, no transcendental functions or heap in the loop. */
 int wave=rg_sine[(((uint32_t)clock_ms%27000u)*1024u/27000u)&1023];
 int zoom=28+tq(optical_env,22),a=4096-max(1,elapsed*zoom/100);
 int b=elapsed*(10+(wave>>12))/100;
 int dx=tq(rg_sine[(((uint32_t)clock_ms%19000u)*1024u/19000u)&1023],elapsed*6);
 int dy=tq(rg_sine[(((uint32_t)clock_ms%23000u)*1024u/23000u)&1023],elapsed*4);
 int age=tclamp(clock_ms-optical_fallback,0,700),attack=(700-age)*32767/700;
 int idle=tq(remanence_q,650),playing=tq(optical_env,1600)+tq(attack,6500),inject=idle+playing;
 int omDrive=tq(remanence_q,1700)+tq(optical_env,2800);
 source_credit+=elapsed;int source_elapsed=source_credit>=100?source_credit:0;if(source_elapsed)source_credit%=100;
 inject=min(16000,inject*source_elapsed/50);omDrive=min(12000,omDrive*source_elapsed/50);
 int candle=(rg_sine[(((uint32_t)clock_ms%1700u)*1024u/1700u)&1023]+rg_sine[(((uint32_t)clock_ms%4300u)*1024u/4300u)&1023])>>13;
 om_glow=tq(remanence_q,5+tq(optical_env,2)+candle/4);
 unsigned mass=0;
 for(int x=0;x<FB_W;x++){
  int sx=120*4096+a*(x-120)+b*(-60)-dx,sy=60*4096-b*(x-120)+a*(-60)-dy;
  for(int y=0;y<FB_H;y++,sx+=b,sy+=a){
   int ix=sx>>12,iy=sy>>12,v=0;
   if(ix>=0&&ix<FB_W-1&&iy>=0&&iy<FB_H-1){
    int k=ix*FB_H+iy,fx=(sx>>4)&255,fy=(sy>>4)&255;
    int top=feedback[k]+(((feedback[k+FB_H]-feedback[k])*fx+128)>>8);
    int bot=feedback[k+1]+(((feedback[k+FB_H+1]-feedback[k+1])*fx+128)>>8);
    v=top+(((bot-top)*fy+128)>>8);v=decay_lut[v];
   }
   int k=x*FB_H+y;
   v=min(200,v+((feedback_seed[k]*inject+om_seed[k]*omDrive)>>15));
   feedback_next[k]=(uint8_t)v;mass+=(unsigned)v;
  }
 }
 uint8_t*swap=feedback;feedback=feedback_next;feedback_next=swap;feedback_mass=mass;
}
static void paint_psyche(void){
 paint_calls++;int heavy=op1_gfx_heavy(),poly=smoke_voice_count();smoke_target_budget=heavy?28000:poly>=3?42000:58000;smoke_budget=smoke_target_budget;
 int elapsed=tclamp(clock_ms-visual_last,0,150);visual_last=clock_ms;
 if(!remanence_q){optical_env=0;return;}
 int target=optical_target(),coefficient=min(32767,elapsed*(target>optical_env?170:55));optical_env+=tq(target-optical_env,coefficient);if(!target&&optical_env<24)optical_env=0;
 if(elapsed>0)feedback_step(elapsed);
}
/* A 32-bit store paints two adjacent native RGB565 smoke pixels. */
typedef uint32_t SmokeWord __attribute__((may_alias));
static int smoke_level(int k){return min(31,(feedback_rgb[feedback[k]]>>11)+((om_fill[k]*om_glow+127)>>8));}
static void draw_smoke(uint16_t*pixels){
 smoke_pixels=smoke_wordstores=0;if(!feedback_mass||!remanence_q)return;
 for(int i=0;i<32;i++)smoke_hist[i]=0;
 for(int x=0;x<FB_W;x++){
  int width=smoke_x[x+1]-smoke_x[x];
  for(int y=0;y<FB_H;y++){int red=smoke_level(x*FB_H+y);smoke_hist[red]+=(unsigned)(width*(smoke_y[y+1]-smoke_y[y]));}
 }
 /* Never blank the entire cloud if its hottest, uniform span exceeds the
  * soft pixel target: solid runs are cheap packed stores, unlike noisy pixels. */
 int brightest=31;while(brightest>0&&!smoke_hist[brightest])brightest--;
 smoke_budget=max(smoke_target_budget,brightest?(int)smoke_hist[brightest]:0);
 unsigned area=0;for(int i=1;i<32;i++)area+=smoke_hist[i];int gate=0;
 while(area>(unsigned)smoke_budget&&gate<31)area-=smoke_hist[++gate];
 smoke_gate=max(gate,smoke_gate?smoke_gate-1:0);
 uint16_t shade[32];for(int i=0;i<32;i++)shade[i]=i<=smoke_gate?0:(uint16_t)(((i-smoke_gate)*31/(31-smoke_gate))<<11);
 unsigned count=0,words=0;
 for(int x=0;x<FB_W;x++){
  int left=smoke_x[x],right=smoke_x[x+1];
  for(int y=0;y<FB_H;){
   int first=y;uint16_t color=shade[smoke_level(x*FB_H+y)];y++;
   while(y<FB_H&&shade[smoke_level(x*FB_H+y)]==color)y++;
   if(!color)continue;
   int top=smoke_y[first],bottom=smoke_y[y];uint32_t pair=(uint32_t)color|((uint32_t)color<<16);
   for(int xx=left;xx<right;xx++){
    uint16_t*dst=pixels+(panel_width-1-xx)*256+top;int n=bottom-top;
    count+=(unsigned)n;if(n&&((uintptr_t)dst&3u)){*dst++=color;n--;}
    while(n>=2){*(SmokeWord*)dst=pair;dst+=2;n-=2;words++;}if(n)*dst=color;
   }
  }
 }
 smoke_pixels=count;smoke_wordstores=words;device_writes+=count;
}
