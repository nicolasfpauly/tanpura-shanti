/* Note-only image history. Red: off at -100, faint white at 0, strong red at +100.
 * 160 x 80 integer history, 10 Hz, maximum 96 moving powder grains.
 * This runs exclusively in displayed GUI frames; the DSP is unchanged. */
#define FB_W 160
#define FB_H 80
#define FB_N (FB_W*FB_H)
#define BG_MAX 96
static uint8_t feedback[FB_N],feedback_next[FB_N],feedback_seed[FB_N];
static uint16_t feedback_rgb[256],bg_pixel[BG_MAX];static uint8_t bg_value[BG_MAX];
static int bg_count,feedback_last=-100,feedback_tail=-20000;
static unsigned feedback_mass,feedback_steps;
static int optical_env,base_q=22282,heat_q,remanence_q,last_ink=-1;
static uint32_t optical_serial[6],optical_frame[6],optical_plucks;
static int optical_start[6],optical_seen[6],optical_fallback=-20000;
static int wave16(unsigned p){return rg_sine[(p&65535u)>>6];}
static int screen_bipolar(int v){return tclamp(v*2-32768,-32767,32767);}
static void history_clear(void){
 for(int i=0;i<FB_N;i++)feedback[i]=feedback_next[i]=0;
 feedback_mass=0;bg_count=0;feedback_last=clock_ms-100;feedback_tail=-20000;
}
static void feedback_geometry_changed(void){history_clear();}
static void feedback_reset(void){
 history_clear();feedback_steps=0;optical_plucks=tan_plucks;optical_fallback=-20000;
 for(int i=0;i<FB_N;i++)feedback_seed[i]=0;
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_frame[i]=tan_voice_frame[i];optical_start[i]=optical_seen[i]=-20000;}
}
static void ink_palette(int red){
 int r=screen_bipolar(red),positive=max(0,r);base_q=r<0?22282+tq(r,15073):min(32767,22282+tq(r,26214));
 remanence_q=tq(red,red);heat_q=tclamp((r-18022)*32767/14745,0,32767);
 for(int v=0;v<256;v++){
  int g=tq(v,32767-tq(heat_q,28508)),b=tq(v,32767-tq(heat_q,28835));rgb[v]=(uint16_t)(((v>>3)<<11)|((g>>2)<<5)|(b>>3));
  /* Lift weak history above RGB565's quantisation floor; calculated only on
   * a red-knob change, never in a pixel or audio loop. */
  int light=tq(sqrt_i((unsigned)v*255u),remanence_q),fg=tq(light,32767-tq(positive,28508)),fb=tq(light,32767-tq(positive,28835));
  feedback_rgb[v]=(uint16_t)(((light>>3)<<11)|((fg>>2)<<5)|(fb>>3));
 }
 if(!remanence_q){history_clear();optical_env=0;}last_ink=red;
}
static void index_field(void){
 for(int i=0;i<FB_N;i++)feedback_seed[i]=0;
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i],y=k/320,x=k-y*320,j=(y>>1)*FB_W+(x>>1);if(base[k]>feedback_seed[j])feedback_seed[j]=base[k];}
}
static void poll_optical_notes(void){
 uint32_t sequence=tan_plucks;if(sequence!=optical_plucks){optical_plucks=sequence;optical_fallback=clock_ms;}
 for(int v=0;v<6;v++){
  uint32_t serial=tan_note_serial[v],frame=tan_voice_frame[v];
  if(serial!=optical_serial[v]){optical_serial[v]=serial;optical_start[v]=clock_ms;optical_seen[v]=clock_ms;}
  if(frame!=optical_frame[v]){optical_frame[v]=frame;optical_seen[v]=clock_ms;}
 }
}
static int event_envelope(int age){
 if(age<0||age>=1800)return 0;
 if(age<80)return smooth(age*32767/80)*3/4;
 if(age<350)return 24575;
 return (1800-age)*24575/1450;
}
static int optical_target(void){
 int target=event_envelope(clock_ms-optical_fallback);
 for(int v=0;v<6;v++){
  target=max(target,event_envelope(clock_ms-optical_start[v]));
  if(clock_ms-optical_seen[v]<150&&optical_serial[v])target=max(target,tan_voice_level[v]);
 }
 return tclamp(target,0,32767);
}
static int optical_notes_active(void){
 if(clock_ms-optical_fallback<1800)return 1;
 for(int v=0;v<6;v++)if(clock_ms-optical_start[v]<1800||(clock_ms-optical_seen[v]<150&&tan_voice_level[v]>0&&optical_serial[v]))return 1;
 return 0;
}
static void feedback_step(void){
 if(!remanence_q||clock_ms-feedback_last<100)return;feedback_last=clock_ms;feedback_steps++;
 int a=4065,b=tq(wave16((unsigned)clock_ms*1773u/1000u),5);
 int drift_x=tq(wave16((unsigned)clock_ms*2190u/1000u),450),drift_y=tq(wave16((unsigned)clock_ms*1773u/1000u),370);
 int inject=tq(optical_env,7500);unsigned mass=0;
 for(int y=0;y<FB_H;y++){
  int sx=80*4096+a*(-80)+b*(y-40)-drift_x,sy=40*4096-b*(-80)+a*(y-40)-drift_y;
  for(int x=0;x<FB_W;x++,sx+=a,sy-=b){
   int ix=sx>>12,iy=sy>>12,v=0;
   if(ix>=0&&ix<FB_W-1&&iy>=0&&iy<FB_H-1){
    int fx=(sx>>4)&255,fy=(sy>>4)&255,k=iy*FB_W+ix;
    int top=feedback[k]*(256-fx)+feedback[k+1]*fx,bot=feedback[k+FB_W]*(256-fx)+feedback[k+FB_W+1]*fx;
    v=(top*(256-fy)+bot*fy+32768)>>16;v=max(0,v-max(1,v>>6));
   }
   int k=y*FB_W+x;
   if(optical_env>64){v=min(255,v+tq(feedback_seed[k],inject));feedback_tail=clock_ms;}
   feedback_next[k]=(uint8_t)v;mass+=(unsigned)v;
  }
 }
 for(int k=0;k<FB_N;k++)feedback[k]=feedback_next[k];feedback_mass=mass;
 if(optical_env==0&&clock_ms-feedback_tail>12000)history_clear();
}
static void paint_psyche(void){
 paint_calls++;visited_grains=0;bg_count=0;
 int target=remanence_q?optical_target():0;
 optical_env+=tq(target-optical_env,target>optical_env?9831:2622);if(target==0&&optical_env<24)optical_env=0;
 feedback_step();
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i];image[k]=(uint8_t)tclamp(tq(base[k],base_q),0,255);}
 if(remanence_q&&optical_env>512&&grain_count){
  int budget=max(1,tq(BG_MAX,remanence_q)),stride=max(1,grain_count/budget),travel=clock_ms/90;
  for(int n=0;n<budget&&bg_count<BG_MAX;n++){
   unsigned i=((unsigned)n*(unsigned)stride+(unsigned)travel)%grain_count,k=grain_index[i],h=hash(i+997);
   int y=(int)k/320,x=(int)k-y*320,age=(clock_ms+(int)(h%1600u))%1600;
   int distance=1+age/320,dx=(int)(h%3u)-1,dy=(int)((h>>8)%3u)-1;if(!dx&&!dy)dy=-1;
   int px=x+dx*distance,py=y+dy*distance;
   if(px<1||px>318||py<1||py>158)continue;
   int light=tq(255-age*128/1600,optical_env);if(light<16)continue;
   bg_pixel[bg_count]=(uint16_t)(py*320+px);bg_value[bg_count++]=(uint8_t)light;
   int j=(py>>1)*FB_W+(px>>1),old=feedback[j],value=min(255,old+light/5);feedback[j]=(uint8_t)value;feedback_mass+=(unsigned)(value-old);
  }
 }
 for(int i=0;i<dot_count;i++)image[dot_y[i]*320+dot_x[i]]=255;
}
