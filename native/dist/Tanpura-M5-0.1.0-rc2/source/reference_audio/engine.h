/* Tanpura/Rangoli prototype. GPL-3.0-or-later. */
#ifndef RANGOLI_ENGINE_H
#define RANGOLI_ENGINE_H
#include <stdint.h>
#define RG_VOICES 6
#define RG_BLOCK 128
void rg_on(int voice, uint32_t seed);
void rg_render(int voice, int16_t *out, const int16_t knobs[4], uint32_t increment);
int rg_level(int voice);
void rg_geometry(const int16_t knobs[4], int energy, uint32_t time, int path, int point, int32_t *x, int32_t *y);
#endif
