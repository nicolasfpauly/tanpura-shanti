from pathlib import Path
import math
r=Path(__file__).resolve().parents[1]
def arr(n,t,a):return 'static const '+t+' '+n+'['+str(len(a))+']={\n'+','.join(str(round(x)) for x in a)+'};\n'
s='/* Original coefficients for the v31 harmonic-cloud fixed-point port. */\n'
s+=arr('contact_lut','int32_t',[(x*x/(.09+x))*2**23 for x in [i/512 for i in range(1025)]])
norm=sum(1/(m+1)**1.38 for m in range(28))
s+=arr('partial_weight','int32_t',[2**23*(.4+.6*abs(math.sin((m+1)*math.pi*.22)))/((m+1)**1.38*norm) for m in range(28)])
s+=arr('detune_ratio','int32_t',[(2**(math.sin(m*2.399+i)*3.5/1200)-1)*2**23 for i in range(4) for m in range(28)])
s+=arr('lfo_increment','uint32_t',[(.025+.0047*m)/44100*2**32 for m in range(28)])
s+=arr('partial_loss_clean','int32_t',[(1-math.exp(-math.log(1000)/(44100*(2.4/(1+.13*m)))))*2**31 for m in range(28)])
s+=arr('partial_loss_cloud','int32_t',[(1-math.exp(-math.log(1000)/(44100*(18+7*math.sin(m*1.31+i)))))*2**31 for i in range(4) for m in range(28)])
s+=arr('pow_half','int32_t',[2**((i/16-1)*.5)*32768 for i in range(33)])
s+=arr('pm_depth','int32_t',[47849548+m*232411082//27 for m in range(28)])
s+=arr('body_weight','int16_t',[32767/(1+.08*m) for m in range(8)])
s+=arr('body_initial','int32_t',[.012/math.sqrt(m+1)*2**23 for m in range(8)])
s+=arr('midi_increment','uint32_t',[440*2**((m-69)/12)/44100*2**32 for m in range(128)])
(r/'tanpura/dsp_tables.h').write_text(s)
