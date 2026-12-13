/* Host platform shim only. Native build uses the unmodified official SDK. */
#ifndef OP1_PLUGIN_H
#define OP1_PLUGIN_H
#include <stdint.h>
#define OP1_BLOCK 128
#define OP1_VOICES 6
extern int32_t host_pitch[128];
extern uint32_t host_voices[6][9];
extern int host_slot;
extern int16_t host_env[128];
#define OP1_VOICE_ENV host_env
#define OP1_PITCH_INC host_pitch
#define OP1_SCREEN_SLOT host_slot
static inline int op1_voice_index(const void*p){return (int)(((const uint32_t*)p-host_voices[0])/9);}
static inline int op1_voice_vel_gain(const void*p){(void)p;return 32767;}
static inline int16_t op1_sat16(int32_t x){return x>32767?32767:x< -32768?-32768:(int16_t)x;}
typedef struct {void(*note_on)(void*,const int16_t*);void(*render)(void*,int16_t*,const int16_t*);void(*note_off)(void*);uint8_t press[4];} op1_engine_t;
typedef struct {op1_engine_t voice;int(*finished)(void*);void(*block)(int16_t*,int);} op1_engine_sum_t;
typedef struct {void(*init)(void*);void(*update)(void*,int);} op1_screen_t;
typedef struct {op1_engine_t voice;int(*finished)(void*);void(*block)(int16_t*,int);const op1_screen_t*t2;} op1_engine_ext_t;
typedef struct {op1_engine_ext_t ext;int(*input)(int,int,int,int);const op1_screen_t*t4;void(*service)(int,int32_t);} op1_engine_ext2_t;
enum { OP1_ENG_T1=0, OP1_ENG_TURN=1, OP1_ENG_DETENT=1024 };
static inline int op1_eng_detents(int32_t *acc,int delta){
 *acc+=delta;int detents=*acc/OP1_ENG_DETENT;*acc-=detents*OP1_ENG_DETENT;return detents;
}
int op1_shift_held(void);
int op1_engine_word_set(const op1_engine_t*,int,int);
void op1_engine_shift(const op1_engine_t*,int,int);
void op1_engine_knob_steps(const op1_engine_t*,int,int);
void op1_synth_knobs_live(int,int16_t*);
const int16_t*op1_synth_knobs(int);
void*op1_raster(void);
int op1_panel_rows(const void*);
int op1_raster_live(const void*);
int op1_gfx_heavy(void);
void op1_screen_hash(void*,uint32_t);
#endif
