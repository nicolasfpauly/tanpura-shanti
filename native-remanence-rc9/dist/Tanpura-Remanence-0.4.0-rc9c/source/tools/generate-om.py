"""Rasterise the user's supplied Om reference into the native packed mask.
Requires ffmpeg and the supplied red-on-light reference; no downloaded artwork.
"""
from pathlib import Path
import argparse,subprocess
r=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('reference',type=Path);a=p.parse_args()
d=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(a.reference),'-vf','scale=128:128:flags=area','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'])
v=[min(15,(max(0,d[i]-max(d[i+1],d[i+2]))+8)//17) for i in range(0,len(d),3)]
assert len(v)==16384
packed=bytes((v[i]<<4)|v[i+1] for i in range(0,len(v),2))
s='/* User-provided Om reference, 128x128 coverage, packed nibbles. */\nstatic const uint8_t om_mask[8192]={\n'+',\n'.join(','.join(str(x) for x in packed[i:i+32]) for i in range(0,len(packed),32))+'\n};\nstatic int om_at(int x,int y){if(x<96||x>=224||y<16||y>=144)return 0;int k=(y-16)*128+x-96;return ((om_mask[k>>1]>>((k&1)?0:4))&15)*17;}\n'
(r/'tanpura/om.h').write_text(s)
