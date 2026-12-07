from pathlib import Path
import math
root=Path(__file__).resolve().parents[1]
old=root/'reference_audio'
s=(old/'engine.c').read_text().split('/* A woven, dot-centred')[0]
# 64 frames at 44.1 kHz, upsampled for R246's 128-frame 88.2 kHz voice bus.
s=s.replace('"engine.h"','"waveguide.h"')
(root/'tanpura/waveguide.c').write_text(s)
(root/'tanpura/waveguide.h').write_text((old/'engine.h').read_text().replace('#define RG_BLOCK 128','#define RG_BLOCK 64'))
(root/'tanpura/sine.h').write_text('#ifndef RG_SINE_H\n#define RG_SINE_H\n'+(old/'sine.h').read_text()+'\n#endif\n')
soft=[round(32768*(i/128)/(1+i/128)) for i in range(2049)]
(root/'tanpura/soft.h').write_text('/* x/(1+abs(x)), Q15, input steps 1/128, range +/-16. */\nstatic const int16_t soft_lut[2049]={'+','.join(map(str,soft))+'};\n')
