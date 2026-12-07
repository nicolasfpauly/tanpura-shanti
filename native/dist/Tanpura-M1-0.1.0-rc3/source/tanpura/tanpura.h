/* Tanpura M5. GPL-3.0-or-later with the OP-1 firmware permission; see LICENSE. */
#ifndef TANPURA_H
#define TANPURA_H
#include <stdint.h>
#include "op1_plugin.h"
extern const op1_engine_sum_t ENGINE_tanpura;
extern const op1_screen_t SCREEN_tanpura;
extern volatile uint32_t tan_plucks,tan_frames;
extern volatile int32_t tan_energy;
extern volatile int16_t tan_controls[4];
static inline int32_t tq(int32_t a,int32_t b){return (int32_t)(((int64_t)a*b)>>15);}
static inline int32_t tclamp(int32_t x,int32_t lo,int32_t hi){return x<lo?lo:x>hi?hi:x;}
static inline int32_t tabs(int32_t x){return x<0?-x:x;}
static inline int32_t tedge(int32_t x){int32_t a=tclamp((tabs(x)-11469)*20/13,0,32767);return tq(tq(a,a),98304-2*a);}
#endif
