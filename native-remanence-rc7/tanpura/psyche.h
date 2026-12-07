/* Continuous red smoke: half-resolution image feedback, gently curling flow.
 * No particles, no stippling, no snapshot points. Dense native spans use aligned
 * word stores; brightness gating bounds optional background bandwidth. */
#define FB_SHIFT 1
#define FB_CELL 2
#define FB_W 160
#define FB_H 80
#define FB_N (FB_W*FB_H)
static uint8_t feedback_buffers[2][FB_N+1],feedback_seed[FB_N],flow_weight[FB_N],flow_weight_y[FB_N],decay_lut[256];
static uint8_t *feedback=feedback_buffers[0],*feedback_next=feedback_buffers[1];
static uint8_t smoke_curve[256];
static uint16_t flow_neighbour[FB_N],flow_neighbour_y[FB_N],feedback_rgb[256];
static unsigned feedback_mass,feedback_steps,smoke_hist[32],smoke_pixels,smoke_wordstores;
static int optical_env,remanence_q,last_ink=-1,smoke_budget=58000,smoke_target_budget=58000,smoke_gate;
static uint32_t optical_serial[6],optical_frame[6],optical_plucks;
static int optical_start[6],optical_seen[6],optical_fallback=-20000,visual_last,decay_credit,cached_decay=-1;
static void history_clear(void){
 for(int i=0;i<=FB_N;i++)feedback_buffers[0][i]=feedback_buffers[1][i]=0;
 feedback_mass=0;decay_credit=0;smoke_pixels=smoke_wordstores=0;smoke_gate=0;
}
static void feedback_reset(void){
 history_clear();feedback_steps=0;optical_plucks=tan_plucks;optical_fallback=-20000;visual_last=clock_ms;cached_decay=-1;
 for(int v=0;v<256;v++)smoke_curve[v]=(uint8_t)min(255,sqrt_i((unsigned)v*255u));
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){
  int dx=x-FB_W/2,dy=y-FB_H/2,k=x*FB_H+y;
  int vx=-dy/5+dx/32+(rg_sine[(x*9+y*3)&1023]>>14);
  int vy=dx/10+dy/32+(rg_sine[(x*3+y*11+307)&1023]>>14);
  int sx=vx<0?-1:vx>0?1:0,sy=vy<0?-1:vy>0?1:0;
  flow_neighbour[k]=(uint16_t)((x-sx<0||x-sx>=FB_W)?FB_N:(x-sx)*FB_H+y);
  flow_neighbour_y[k]=(uint16_t)((y-sy<0||y-sy>=FB_H)?FB_N:x*FB_H+y-sy);
  flow_weight[k]=(uint8_t)tabs(vx);flow_weight_y[k]=(uint8_t)tabs(vy);feedback_seed[k]=0;
 }
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_frame[i]=tan_voice_frame[i];optical_start[i]=optical_seen[i]=-20000;}
}
static void ink_palette(int red){
 remanence_q=red==32767?32767:tq(red,red);
 for(int v=0;v<256;v++){
  /* Soft opacity with smooth low values; never a white or green smoke pixel. */
  int light=tq(smoke_curve[v],remanence_q);feedback_rgb[v]=(uint16_t)((light>>3)<<11);
 }
 if(!remanence_q){history_clear();optical_env=0;}last_ink=red;
}
static int smoke_voice_count(void){
 int count=0;for(int v=0;v<6;v++)if((uint32_t)(tan_frames-tan_voice_frame[v])<256u&&tan_note_serial[v]&&tan_voice_level[v]>64)count++;
 return count;
}
static void index_field(void){
 /* Only the new source changes: old smoke retains its image and position. */
 for(int i=0;i<FB_N;i++)feedback_seed[i]=0;
 for(unsigned i=0;i<grain_count;i++){
  int k=grain_index[i],y=k/320,x=k-y*320,fx=x>>1,fy=y>>1,j=fx*FB_H+fy,v=base[k],soft=v*3/8;
  if(v>feedback_seed[j])feedback_seed[j]=(uint8_t)v;
  if(fx&&soft>feedback_seed[j-FB_H])feedback_seed[j-FB_H]=(uint8_t)soft;
  if(fx<FB_W-1&&soft>feedback_seed[j+FB_H])feedback_seed[j+FB_H]=(uint8_t)soft;
  if(fy&&soft>feedback_seed[j-1])feedback_seed[j-1]=(uint8_t)soft;
  if(fy<FB_H-1&&soft>feedback_seed[j+1])feedback_seed[j+1]=(uint8_t)soft;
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
 feedback_steps++;int interval=60+tq(remanence_q,620);decay_credit+=elapsed;int decay=decay_credit/interval;decay_credit%=interval;
 if(decay!=cached_decay){for(int v=0;v<256;v++)decay_lut[v]=(uint8_t)max(0,v-decay*max(1,v>>6));cached_decay=decay;}
 int inject=tq(optical_env,min(18000,elapsed*240));unsigned mass=0;
 int wind=rg_sine[(((uint32_t)clock_ms%28000u)*1024u/28000u)&1023]>>12;uint8_t wx[32],wy[32];
 for(int i=0;i<32;i++){wx[i]=(uint8_t)tclamp((i*(48+wind)*elapsed+528)/1056,0,112);wy[i]=(uint8_t)tclamp((i*(48-wind)*elapsed+528)/1056,0,112);}
 unsigned rounding=(feedback_steps*37u)&255u;
 for(int k=0;k<FB_N;k++){
  int a=feedback[k],b=feedback[flow_neighbour[k]],c=feedback[flow_neighbour_y[k]];
  rounding=(rounding+73u)&255u;
  int v=a+(((b-a)*wx[flow_weight[k]]+(c-a)*wy[flow_weight_y[k]]+(int)rounding)>>8);
  v=min(255,decay_lut[v]+((feedback_seed[k]*inject)>>15));feedback_next[k]=(uint8_t)v;mass+=(unsigned)v;
 }
 uint8_t*swap=feedback;feedback=feedback_next;feedback_next=swap;feedback_mass=mass;
}
static void paint_psyche(void){
 paint_calls++;int heavy=op1_gfx_heavy(),poly=smoke_voice_count();smoke_target_budget=heavy?28000:poly>=3?42000:58000;smoke_budget=smoke_target_budget;
 int elapsed=tclamp(clock_ms-visual_last,0,150);visual_last=clock_ms;
 if(!remanence_q){optical_env=0;return;}
 int target=optical_target(),coefficient=min(32767,elapsed*(target>optical_env?218:65));optical_env+=tq(target-optical_env,coefficient);if(!target&&optical_env<24)optical_env=0;
 if(elapsed>0)feedback_step(elapsed);
}
/* A 32-bit store paints two adjacent native RGB565 smoke pixels. */
typedef uint32_t SmokeWord __attribute__((may_alias));
static void draw_smoke(uint16_t*pixels){
 smoke_pixels=smoke_wordstores=0;if(!feedback_mass||!remanence_q)return;
 for(int i=0;i<32;i++)smoke_hist[i]=0;
 for(int x=0;x<FB_W;x++){
  int width=device_x[x*2+2]-device_x[x*2];
  for(int y=0;y<FB_H;y++){int red=feedback_rgb[feedback[x*FB_H+y]]>>11;smoke_hist[red]+=(unsigned)(width*(device_y[y*2+2]-device_y[y*2]));}
 }
 /* Never blank the entire cloud if its hottest, uniform span exceeds the
  * soft pixel target: solid runs are cheap packed stores, unlike noisy pixels. */
 smoke_budget=max(smoke_target_budget,(int)smoke_hist[31]);
 unsigned area=0;for(int i=1;i<32;i++)area+=smoke_hist[i];int gate=0;
 while(area>(unsigned)smoke_budget&&gate<31)area-=smoke_hist[++gate];
 smoke_gate=max(gate,smoke_gate?smoke_gate-1:0);
 uint16_t shade[32];for(int i=0;i<32;i++)shade[i]=i<=smoke_gate?0:(uint16_t)(((i-smoke_gate)*31/(31-smoke_gate))<<11);
 unsigned count=0,words=0;
 for(int x=0;x<FB_W;x++){
  int left=device_x[x*2],right=device_x[x*2+2];
  for(int y=0;y<FB_H;){
   int first=y;uint16_t color=shade[feedback_rgb[feedback[x*FB_H+y]]>>11];y++;
   while(y<FB_H&&shade[feedback_rgb[feedback[x*FB_H+y]]>>11]==color)y++;
   if(!color)continue;
   int top=device_y[first*2],bottom=device_y[y*2];uint32_t pair=(uint32_t)color|((uint32_t)color<<16);
   for(int xx=left;xx<right;xx++){
    uint16_t*dst=pixels+(panel_width-1-xx)*256+top;int n=bottom-top;
    count+=(unsigned)n;if(n&&((uintptr_t)dst&3u)){*dst++=color;n--;}
    while(n>=2){*(SmokeWord*)dst=pair;dst+=2;n-=2;words++;}if(n)*dst=color;
   }
  }
 }
 smoke_pixels=count;smoke_wordstores=words;device_writes+=count;
}
