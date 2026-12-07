/* Persistent powder on a quarter-resolution field. Fixed sparse grains replace
 * solid enlarged cells: bounded framebuffer writes, independent of history age.
 * The whole field survives kolam edits and lazy SVG/page reloads. */
#define FB_SHIFT 2
#define FB_CELL (1<<FB_SHIFT)
#define FB_W (320/FB_CELL)
#define FB_H (160/FB_CELL)
#define FB_N (FB_W*FB_H)
#define BG_MAX 48
static uint8_t feedback_buffers[2][FB_N],feedback_seed[FB_N],flow_weight[FB_N],flow_weight_y[FB_N],decay_lut[256];
static uint8_t *feedback=feedback_buffers[0],*feedback_next=feedback_buffers[1];
#define POWDER_DETAIL 4
static uint32_t powder_position[FB_N][POWDER_DETAIL];
static int powder_detail=POWDER_DETAIL,powder_width,powder_height;
static unsigned powder_map_builds;
static uint16_t flow_neighbour[FB_N],flow_neighbour_y[FB_N],feedback_rgb[256],bg_pixel[BG_MAX],bg_color[BG_MAX];static uint8_t bg_value[BG_MAX];
static unsigned feedback_mass,feedback_steps;static int bg_count,optical_env,remanence_q,last_ink=-1;
static uint32_t optical_serial[6],optical_frame[6],optical_plucks;
static int optical_start[6],optical_seen[6],optical_fallback=-20000,visual_last,decay_credit,emit_credit,burst;
static unsigned emit_cursor,particle_cursor;
static int particle_count;
static uint8_t gamma_lut[256];
static int cached_decay=-1;
typedef struct{int32_t x,y;int16_t vx,vy;uint16_t age,life;uint8_t active;} Powder;
static Powder particles[BG_MAX];
static void history_clear(void){
 for(int i=0;i<FB_N;i++)feedback_buffers[0][i]=feedback_buffers[1][i]=0;
 for(int i=0;i<BG_MAX;i++)particles[i].active=0;
 feedback_mass=0;particle_count=bg_count=emit_credit=burst=decay_credit=0;
}
static void feedback_reset(void){
 history_clear();feedback_steps=0;optical_plucks=tan_plucks;optical_fallback=-20000;visual_last=clock_ms;cached_decay=-1;emit_cursor=particle_cursor=0;
 for(int v=0;v<256;v++)gamma_lut[v]=(uint8_t)sqrt_i((unsigned)v*255u);
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){
  int dx=x-FB_W/2,dy=y-FB_H/2,k=x*FB_H+y;
  /* A gentle curling field with smooth spatial irregularity; no corner ray. */
  int vx=-dy/5+dx/32+(rg_sine[(x*19+y*7)&1023]>>14);
  int vy=dx/10+dy/32+(rg_sine[(x*5+y*23+307)&1023]>>14);
  int sx=vx<0?-1:vx>0?1:0,sy=vy<0?-1:vy>0?1:0;
  flow_neighbour[k]=(uint16_t)(tclamp(x-sx,0,FB_W-1)*FB_H+y);
  flow_neighbour_y[k]=(uint16_t)(x*FB_H+tclamp(y-sy,0,FB_H-1));
  flow_weight[k]=(uint8_t)tabs(vx);flow_weight_y[k]=(uint8_t)tabs(vy);feedback_seed[k]=0;
 }
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_frame[i]=tan_voice_frame[i];optical_start[i]=optical_seen[i]=-20000;}
}
static void ink_palette(int red){
 remanence_q=red==32767?32767:tq(tq(red,red),red);
 for(int v=0;v<256;v++){int light=tq(gamma_lut[v],remanence_q);feedback_rgb[v]=(uint16_t)((light>>3)<<11);}
 if(!remanence_q){history_clear();optical_env=0;}last_ink=red;
}
/* Cache one blue-noise-like, stable 2x2 group per 4x4 source cell.
 * Four bright grains rather than a solid 4x4 block; overload keeps two grains. */
static void map_powder(void){
 if(powder_width==panel_width&&powder_height==panel_height)return;
 powder_width=panel_width;powder_height=panel_height;powder_map_builds++;
 static const uint8_t sx[4]={0,2,0,2},sy[4]={0,2,2,0};
 for(int x=0;x<FB_W;x++)for(int y=0;y<FB_H;y++){
  int k=x*FB_H+y;unsigned jitter=hash((unsigned)k+71u);
  for(int i=0;i<POWDER_DETAIL;i++){
   int px=x*FB_CELL+sx[i]+((jitter>>(i*2))&1u),py=y*FB_CELL+sy[i]+((jitter>>(i*2+1))&1u);
   int xx=min(panel_width-1,device_x[px]),yy=min(panel_height-1,device_y[py]);
   powder_position[k][i]=(uint32_t)(panel_width-1-xx)*256u+(unsigned)yy;
  }
 }
}
static int powder_voice_count(void){
 int count=0;for(int v=0;v<6;v++)if((uint32_t)(tan_frames-tan_voice_frame[v])<256u&&tan_note_serial[v]&&tan_voice_level[v]>64)count++;
 return count;
}
static void index_field(void){
 /* The emitter changes; existing powder/history is deliberately untouched. */
 for(int i=0;i<FB_N;i++)feedback_seed[i]=0;
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i],y=k/320,x=k-y*320,j=(x>>FB_SHIFT)*FB_H+(y>>FB_SHIFT);if(base[k]>feedback_seed[j])feedback_seed[j]=base[k];}
}
static void poll_optical_notes(void){
 uint32_t sequence=tan_plucks;if(sequence!=optical_plucks){unsigned count=sequence-optical_plucks;optical_plucks=sequence;optical_fallback=clock_ms;burst=min(32,burst+(int)min(4,(int)count)*6);}
 for(int v=0;v<6;v++){
  uint32_t serial=tan_note_serial[v],frame=tan_voice_frame[v];
  if(serial!=optical_serial[v]){optical_serial[v]=serial;optical_start[v]=clock_ms;optical_seen[v]=clock_ms;}
  if(frame!=optical_frame[v]){optical_frame[v]=frame;optical_seen[v]=clock_ms;}
 }
}
static int event_envelope(int age){if(age<0||age>=1800)return 0;if(age<80)return smooth(age*32767/80)*3/4;if(age<350)return 24575;return (1800-age)*24575/1450;}
static int optical_target(void){
 int target=event_envelope(clock_ms-optical_fallback);
 for(int v=0;v<6;v++){target=max(target,event_envelope(clock_ms-optical_start[v]));if(clock_ms-optical_seen[v]<150&&optical_serial[v])target=max(target,tan_voice_level[v]);}
 return tclamp(target,0,32767);
}
static int optical_notes_active(void){
 if(clock_ms-optical_fallback<1800)return 1;
 for(int v=0;v<6;v++)if(clock_ms-optical_start[v]<1800||(clock_ms-optical_seen[v]<150&&tan_voice_level[v]>0&&optical_serial[v]))return 1;
 return 0;
}
static void emit_particle(void){
 if(!grain_count)return;
 for(int seek=0;seek<BG_MAX;seek++){
  unsigned slot=particle_cursor++%BG_MAX;Powder*p=&particles[slot];if(p->active)continue;
  unsigned h=hash(++emit_cursor*7919u+optical_plucks*997u),k=grain_index[h%grain_count];int y=(int)k/320,x=(int)k-y*320;
  p->x=x*256;p->y=y*256;p->vx=(int16_t)(((int)(h%9u)-4)*48);p->vy=(int16_t)(((int)((h>>8)%9u)-4)*32);p->age=0;p->life=(uint16_t)(1600+(h>>16)%1600u);p->active=1;return;
 }
}
static void feedback_step(int elapsed){
 feedback_steps++;
 int interval=80+tq(remanence_q,320);decay_credit+=elapsed;int decay=decay_credit/interval;decay_credit%=interval;
 if(decay!=cached_decay){for(int v=0;v<256;v++)decay_lut[v]=(uint8_t)max(0,v-decay*max(1,v>>6));cached_decay=decay;}
 int inject=tq(optical_env,min(6000,elapsed*75));unsigned mass=0;
 /* One slow breeze per frame, two tiny tables, no noise calculation per cell. */
 int wind=rg_sine[((uint32_t)clock_ms*1024u/31000u)&1023]>>12;uint8_t wx[16],wy[16];
 for(int i=0;i<16;i++){wx[i]=(uint8_t)max(0,i+(i*wind/32));wy[i]=(uint8_t)max(0,i-(i*wind/32));}
 unsigned rounding=(feedback_steps*37u)&255u;
 for(int k=0;k<FB_N;k++){
  int a=feedback[k],b=feedback[flow_neighbour[k]],c=feedback[flow_neighbour_y[k]];
  /* Unbiased subpixel rounding gives a fine irregular drift rather than steps. */
  rounding=(rounding+73u)&255u;
  int v=a+(((b-a)*wx[flow_weight[k]]+(c-a)*wy[flow_weight_y[k]]+(int)rounding)>>8);
  v=min(255,decay_lut[v]+((feedback_seed[k]*inject)>>15));feedback_next[k]=(uint8_t)v;mass+=(unsigned)v;
 }
 uint8_t*swap=feedback;feedback=feedback_next;feedback_next=swap;feedback_mass=mass;
}
static void paint_psyche(void){
 paint_calls++;powder_detail=op1_gfx_heavy()||powder_voice_count()>=3?2:POWDER_DETAIL;int elapsed=tclamp(clock_ms-visual_last,0,150);visual_last=clock_ms;bg_count=0;
 if(!remanence_q){optical_env=0;burst=0;return;}
 int target=optical_target(),coefficient=min(32767,elapsed*(target>optical_env?218:82));optical_env+=tq(target-optical_env,coefficient);if(target==0&&optical_env<24)optical_env=0;
 if(elapsed>0)feedback_step(elapsed);
 if(optical_env>512){
  emit_credit+=elapsed*tq(24,remanence_q);
  int starts=emit_credit/1000;emit_credit%=1000;
  starts+=tq(burst,remanence_q)/2;burst=0;
  for(int i=0;i<starts&&i<BG_MAX;i++)emit_particle();
 }
 particle_count=0;
 int breeze_x=rg_sine[((uint32_t)clock_ms*1024u/27000u)&1023]>>9;
 int breeze_y=rg_sine[(((uint32_t)clock_ms*1024u/35000u)+211u)&1023]>>10;
 for(int i=0;i<BG_MAX;i++){
  Powder*p=&particles[i];if(!p->active)continue;
  p->age=(uint16_t)min(65535,p->age+elapsed);if(p->age>=p->life){p->active=0;continue;}
  int curl_x=-((p->y>>8)-80),curl_y=((p->x>>8)-160)/2;
  p->x+=(p->vx+breeze_x+curl_x)*elapsed/1000;p->y+=(p->vy+breeze_y+curl_y)*elapsed/1000;int x=p->x>>8,y=p->y>>8;
  if(x<1||x>318||y<1||y>158){p->active=0;continue;}
  particle_count++;int light=(p->life-p->age)*240/p->life;
  int fresh=p->age<900?32767:p->age<1600?(1600-p->age)*32767/700:0;
  int white=tq(tq(light,remanence_q),tq(optical_env,fresh));
  bg_pixel[bg_count]=(uint16_t)(y*320+x);bg_value[bg_count]=(uint8_t)light;
  bg_color[bg_count++]=(uint16_t)(feedback_rgb[light]|((white>>2)<<5)|(white>>3));
  int k=(x>>FB_SHIFT)*FB_H+(y>>FB_SHIFT),old=feedback[k],v=min(255,old+light*min(elapsed,100)/264);feedback[k]=(uint8_t)v;feedback_mass+=(unsigned)(v-old);
 }
}
