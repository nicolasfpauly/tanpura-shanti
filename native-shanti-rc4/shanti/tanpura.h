/* Tanpura harmonic cloud. GPL-3.0-or-later with the OP-1 firmware permission; see LICENSE. */
#ifndef TANPURA_H
#define TANPURA_H
#include <stdint.h>
#include "op1_plugin.h"
extern const op1_engine_ext2_t ENGINE_tanpura;
extern const op1_screen_t SCREEN_tanpura;
extern volatile uint32_t tan_plucks,tan_frames;
extern volatile int32_t tan_energy;
extern volatile int16_t tan_controls[4];
extern volatile uint32_t tan_note_serial[6],tan_voice_frame[6];
extern volatile int16_t tan_note_midi[6],tan_voice_level[6];
/* Exact Q15 product using only native 32-bit multiplies, no __muldi3. */
static inline int32_t tqsmall(int32_t a,int32_t b){
 uint32_t low=((uint32_t)a&65535u)*(uint32_t)(b<0?-b:b);
 int32_t tail=b<0?-(int32_t)(low>>15)-(int32_t)((low&32767u)!=0):(int32_t)(low>>15);
 return (int32_t)((uint32_t)((a>>16)*b)*2u+(uint32_t)tail);
}
static inline int32_t tq(int32_t a,int32_t b){
 if(b>=-65535&&b<=65535)return tqsmall(a,b);
 if(a>=-65535&&a<=65535)return tqsmall(b,a);
 int32_t ah=a>>16,bh=b>>16;uint32_t al=(uint32_t)a&65535u,bl=(uint32_t)b&65535u;
 return (int32_t)((uint32_t)(ah*bh)*131072u+((uint32_t)(ah*(int32_t)bl)+(uint32_t)(bh*(int32_t)al))*2u+((al*bl)>>15));
}
static inline int32_t tclamp(int32_t x,int32_t lo,int32_t hi){return x<lo?lo:x>hi?hi:x;}
static inline int32_t tabs(int32_t x){return x<0?-x:x;}
static inline int32_t tedge(int32_t x){int32_t a=tclamp((tabs(x)-11469)*20/13,0,32767);return tq(tq(a,a),98304-2*a);}
#endif
