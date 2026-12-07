/* v45 image feedback. Two 240 x 120 luminance buffers at 10 Hz. Integer affine
 * bilinear warp, guaranteed finite decay, cached foreground injection. No heap,
 * no recursion, no dynamic topology and no operations in the audio callback. */
#define FB_W 240
#define FB_H 120
#define FB_N (FB_W*FB_H)
#define BG_MAX 160
static uint8_t feedback[FB_N],feedback_next[FB_N],feedback_seed[FB_N];
static uint16_t feedback_rgb[256],bg_pixel[BG_MAX];
static uint8_t bg_value[BG_MAX];static int bg_count;
static unsigned feedback_mass,feedback_steps;
static int feedback_last=-100,feedback_tail=-20000;
static int optical_env,base_q=22282,heat_q,last_ink=-1;
static uint32_t optical_serial[6];static int optical_start[6];
static int wave16(unsigned p){return rg_sine[(p&65535u)>>6];}
static int screen_bipolar(int v){return tclamp(v*2-32768,-32767,32767);}
static void feedback_reset(void){
 for(int i=0;i<FB_N;i++)feedback[i]=feedback_next[i]=feedback_seed[i]=0;
 feedback_mass=feedback_steps=0;feedback_last=-100;feedback_tail=-20000;
 for(int i=0;i<6;i++){optical_serial[i]=tan_note_serial[i];optical_start[i]=-20000;}
}
static void ink_palette(int red){
 int r=screen_bipolar(red);base_q=r<0?22282+tq(r,15073):min(32767,22282+tq(r,26214));
 heat_q=tclamp((r-18022)*32767/14745,0,32767);
 for(int v=0;v<256;v++){int g=tq(v,32767-tq(heat_q,28508)),b=tq(v,32767-tq(heat_q,28835));rgb[v]=(uint16_t)(((v>>3)<<11)|((g>>2)<<5)|(b>>3));}
 last_ink=red;
}
static void index_field(void){
 for(int i=0;i<FB_N;i++)feedback_seed[i]=0;
 for(unsigned i=0;i<grain_count;i++){int k=grain_index[i],y=k/320,x=k-y*320,j=(y*3/4)*FB_W+x*3/4;if(base[k]>feedback_seed[j])feedback_seed[j]=base[k];}
}
static int optical_target(void){
 int target=0;
 for(int v=0;v<6;v++){
  if(optical_serial[v]!=tan_note_serial[v]){optical_serial[v]=tan_note_serial[v];optical_start[v]=clock_ms;}
  if((uint32_t)(tan_frames-tan_voice_frame[v])<8820u){int age=tclamp(clock_ms-optical_start[v],0,650),attack=smooth(age*32767/650);target=max(target,tq(tan_voice_level[v],attack));}
 }
 return tclamp(target,0,32767);
}
static void feedback_step(void){
 if(clock_ms-feedback_last<100)return;feedback_last=clock_ms;feedback_steps++;
 /* Inverse scale 1 / 1.0055, gentle alternating turn like the approved soft mode. */
 int a=4074,b=tq(wave16((unsigned)clock_ms*1773u/1000u),3);
 int drift_x=tq(wave16((unsigned)clock_ms*2190u/1000u),450),drift_y=tq(wave16((unsigned)clock_ms*1773u/1000u),370);
 unsigned mass=0;
 for(int y=0;y<FB_H;y++){
  int sx=120*4096+a*(-120)+b*(y-60)-drift_x;
  int sy=60*4096-b*(-120)+a*(y-60)-drift_y;
  for(int x=0;x<FB_W;x++,sx+=a,sy-=b){
   int ix=sx>>12,iy=sy>>12,v=0;
   if(ix>=0&&ix<FB_W-1&&iy>=0&&iy<FB_H-1){
    int fx=(sx>>4)&255,fy=(sy>>4)&255,k=iy*FB_W+ix;
    int top=feedback[k]*(256-fx)+feedback[k+1]*fx,bot=feedback[k+FB_W]*(256-fx)+feedback[k+FB_W+1]*fx;
    v=(top*(256-fy)+bot*fy+32768)>>16;v=max(0,v-max(1,v>>6));
   }
   int k=y*FB_W+x;
   if(optical_env>64){v=min(175,v+tq(feedback_seed[k],tq(optical_env,2600)));feedback_tail=clock_ms;}
   feedback_next[k]=(uint8_t)v;mass+=(unsigned)v;
  }
 }
 for(int k=0;k<FB_N;k++)feedback[k]=feedback_next[k];feedback_mass=mass;
 if(optical_env==0&&clock_ms-feedback_tail>12000){for(int k=0;k<FB_N;k++)feedback[k]=0;feedback_mass=0;}
 int tint=wave16((unsigned)clock_ms*887u/1000u);
 int rr=6000+tq(tint,3600),gg=10000-tq(tint,3000);
 for(int v=0;v<256;v++){int r=tq(v,rr),g=tq(v,gg);feedback_rgb[v]=(uint16_t)(((r>>3)<<11)|((g>>2)<<5)|(v>>3));}
}
static void paint_psyche(void){
 paint_calls++;visited_grains=0;bg_count=0;
 int target=optical_target();optical_env+=tq(target-optical_env,target>optical_env?3277:1475);if(target==0&&optical_env<24)optical_env=0;
 feedback_step();
 unsigned slow=(unsigned)clock_ms*3700u/1000u;
 int floor=max(3277,tq(base_q,7209)),peak=base_q,step=max(1,(int)(grain_count+159)/160);
 for(unsigned i=0;i<grain_count;i++){
  int k=grain_index[i],p=owner[k],wave=16384+wave16((unsigned)arcs[k]*339u-slow+(unsigned)p*7301u)/2;
  int field=tq(wave,wave),level=floor+tq(peak-floor,field),intensity=base_q+tq(level-base_q,optical_env);
  image[k]=(uint8_t)tclamp(tq(base[k],intensity),0,255);
  if(optical_env>4096&&i%(unsigned)step==0&&wave>23000&&bg_count<BG_MAX){bg_pixel[bg_count]=(uint16_t)k;bg_value[bg_count++]=(uint8_t)tq(255,optical_env);}
 }
 for(int i=0;i<dot_count;i++)image[dot_y[i]*320+dot_x[i]]=255;
}
