/* Continuous red powder behind a constant white kolam. Persistent particles keep
 * world positions across geometry edits. Two-tap radial history runs per shown
 * frame; immutable neighbours/weights replace the former affine/bilinear work. */
#define FB_W 160
#define FB_H 80
#define FB_N (FB_W*FB_H)
#define BG_MAX 96
static uint8_t feedback[FB_N],feedback_next[FB_N],feedback_seed[FB_N],flow_weight[FB_N],decay_lut[256];
static uint16_t flow_neighbour[FB_N],feedback_rgb[256],bg_pixel[BG_MAX];static uint8_t bg_value[BG_MAX];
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
 for(int i=0;i<FB_N;i++)feedback[i]=feedback_next[i]=0;
 for(int i=0;i<BG_MAX;i++)particles[i].active=0;
 feedback_mass=0;particle_count=bg_count=emit_credit=burst=decay_credit=0;
}
static void feedback_reset(void){
 history_clear();feedback_steps=0;optical_plucks=tan_plucks;optical_fallback=-20000;visual_last=clock_ms;cached_decay=-1;emit_cursor=particle_cursor=0;
 for(int v=0;v<256;v++)gamma_lut[v]=(uint8_t)sqrt_i((unsigned)v*255u);
 for(int y=0;y<FB_H;y++)for(int x=0;x<FB_W;x++){
  int dx=x-80,dy=y-40,sx=dx<0?-1:dx>0?1:0,sy=dy<0?-1:dy>0?1:0,k=y*FB_W+x;
  int nx=tclamp(x-sx,0,FB_W-1),ny=tclamp(y-sy,0,FB_H-1);
  flow_neighbour[k]=(uint16_t)(ny*FB_W+nx);flow_weight[k]=(uint8_t)(max(tabs(dx),tabs(dy))/2);feedback_seed[k]=0;
 }
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_frame[i]=tan_voice_frame[i];optical_start[i]=optical_seen[i]=-20000;}
}
static void ink_palette(int red){
 remanence_q=red==32767?32767:tq(tq(red,red),red);
 for(int v=0;v<256;v++){int light=tq(gamma_lut[v],remanence_q);feedback_rgb[v]=(uint16_t)((light>>3)<<11);}
 if(!remanence_q){history_clear();optical_env=0;}last_ink=red;
}
static void index_field(void){
 /* The emitter changes; existing powder/history is deliberately untouched. */
 for(int i=0;i<FB_N;i++)feedback_seed[i]=0;
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i],y=k/320,x=k-y*320,j=(y>>1)*FB_W+(x>>1);if(base[k]>feedback_seed[j])feedback_seed[j]=base[k];}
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
  p->x=x*256;p->y=y*256;p->vx=(int16_t)(((int)(h%17u)-8)*64);p->vy=(int16_t)(-64-(int)((h>>8)%7u)*64);p->age=0;p->life=(uint16_t)(1600+(h>>16)%1600u);p->active=1;return;
 }
}
static void feedback_step(int elapsed){
 feedback_steps++;
 int interval=80+tq(remanence_q,320);decay_credit+=elapsed;int decay=decay_credit/interval;decay_credit%=interval;
 if(decay!=cached_decay){for(int v=0;v<256;v++)decay_lut[v]=(uint8_t)max(0,v-decay*max(1,v>>6));cached_decay=decay;}
 int inject=tq(optical_env,min(6000,elapsed*75));unsigned mass=0;
 for(int k=0;k<FB_N;k++){
  int a=feedback[k],b=feedback[flow_neighbour[k]],v=a+(((b-a)*flow_weight[k]+128)>>8);
  v=min(255,decay_lut[v]+tq(feedback_seed[k],inject));feedback_next[k]=(uint8_t)v;mass+=(unsigned)v;
 }
 for(int k=0;k<FB_N;k++)feedback[k]=feedback_next[k];feedback_mass=mass;
}
static void paint_psyche(void){
 paint_calls++;int elapsed=tclamp(clock_ms-visual_last,0,150);visual_last=clock_ms;bg_count=0;
 if(!remanence_q){optical_env=0;burst=0;return;}
 int target=optical_target(),coefficient=min(32767,elapsed*(target>optical_env?218:82));optical_env+=tq(target-optical_env,coefficient);if(target==0&&optical_env<24)optical_env=0;
 if(elapsed>0)feedback_step(elapsed);
 if(optical_env>512){
  emit_credit+=elapsed*tq(48,remanence_q);
  int starts=emit_credit/1000;emit_credit%=1000;
  starts+=tq(burst,remanence_q);burst=0;
  for(int i=0;i<starts&&i<BG_MAX;i++)emit_particle();
 }
 particle_count=0;
 for(int i=0;i<BG_MAX;i++){
  Powder*p=&particles[i];if(!p->active)continue;
  p->age=(uint16_t)min(65535,p->age+elapsed);if(p->age>=p->life){p->active=0;continue;}
  p->x+=p->vx*elapsed/1000;p->y+=p->vy*elapsed/1000;int x=p->x>>8,y=p->y>>8;
  if(x<1||x>318||y<1||y>158){p->active=0;continue;}
  particle_count++;int light=(p->life-p->age)*240/p->life;
  bg_pixel[bg_count]=(uint16_t)(y*320+x);bg_value[bg_count++]=(uint8_t)light;
  int k=(y>>1)*FB_W+(x>>1),old=feedback[k],v=min(255,old+light*min(elapsed,100)/264);feedback[k]=(uint8_t)v;feedback_mass+=(unsigned)(v-old);
 }
}
