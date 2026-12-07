/* R246 stock Text ABI, matching the unmodified Hundekraft SDK op1_synth.h.
 * Lowercase selects letters; uppercase selects the firmware's icon glyphs. */
#define RIT_TEXT_SIZE 0xA4
#if defined(__bfin__) && !defined(RIT_RENDER_HOST)
#define RIT_NATIVE_UI 1
#define rt_ctor(o,x,y,s,c) (((void*(*)(void*,int32_t,int32_t,int32_t,const uint8_t*,int32_t))0x01A61904)((o),(x),(y),(s),(c),1))
#define rt_set(o,s) (((void(*)(void*,const char*))0x01A61AAC)((o),(s)))
#define rt_draw(o,r,m) (((void(*)(void*,void*,const int32_t*))0x01A6259C)((o),(r),(m)))
#else
#define RIT_NATIVE_UI 0
static void rt_ctor(void*o,int x,int y,int s,const uint8_t*c){(void)o;(void)x;(void)y;(void)s;(void)c;}
static void rt_set(void*o,const char*s){(void)o;(void)s;}
static void rt_draw(void*o,void*r,const int32_t*m){(void)o;(void)r;(void)m;}
#endif
static uint32_t native_text[3][RIT_TEXT_SIZE/4];
static int32_t rt_identity[9]={1024,0,0,0,1024,0,0,0,1024};
static const uint8_t rt_black[4]={0,0,0,255};
static const uint8_t rt_green[4]={25,219,139,255},rt_blue[4]={84,132,209,255};
