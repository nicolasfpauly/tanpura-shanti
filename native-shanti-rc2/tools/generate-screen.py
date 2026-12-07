"""Assemble the approved Figma assets at their original 320x160 slots.
Lettering and numbers are intentionally supplied by the native R246 font.
"""
from pathlib import Path
import xml.etree.ElementTree as E
import re,io,json,hashlib
import cairosvg
from PIL import Image
r=Path(__file__).resolve().parents[1];E.register_namespace('','http://www.w3.org/2000/svg')
(r/'build').mkdir(exist_ok=True)
ns='{http://www.w3.org/2000/svg}'
root=E.Element(ns+'svg',width='320',height='160',viewBox='0 0 320 160')
static=E.SubElement(root,ns+'g',id='static-art');live=E.SubElement(root,ns+'g',id='live-art')
slots=[('hand',22,19.3007),('rice-bowl',39.115,63.4559),('lamp-base',266.95,139.45),('lamp-bowl',258.25,127.95),('lamp-wick',284.95,126.95),('lamp-flame',281.76,112)]
for name,x,y in slots:
 asset=E.parse(r/f'design/assets/{name}.svg').getroot()
 if name=='rice-bowl':
  # R246's stroke renderer can join these separate contours inside one path.
  source=asset.find(ns+'path')
  paths=re.findall(r'M[^M]+',source.attrib['d'])
  assert len(paths)==2
  asset.remove(source)
  for path in paths:
   E.SubElement(asset,ns+'path',{**source.attrib,'d':path})
 group=E.SubElement(live if name=='lamp-flame' else static,ns+'g',id=name,transform=f'translate({x} {y})',fill='none')
 for child in asset:
  group.append(child)
  for node in child.iter():
   node.attrib.pop('id',None)
   if node.tag.endswith('path') and not node.get('fill'):node.set('fill','none')
   if node.get('stroke'):node.set('stroke-linecap','round');node.set('stroke-linejoin','round')
   if name=='lamp-flame' and node.get('fill') and node.get('fill')!='none':node.set('id','flame-fill')
E.SubElement(static,ns+'path',d='M244 22H298.065845V40.021948H244Z',fill='#19db8b')
# R246 SVG numbers accept at most four decimals; original assets stay untouched.
for node in root.iter():
 for key in ('d','transform','stroke-width'):
  if key in node.attrib:node.set(key,re.sub(r'-?\d+\.\d+',lambda m:f'{float(m[0]):.4f}'.rstrip('0').rstrip('.'),node.get(key)))
(r/'tanpura/tanpura.svg').write_bytes(E.tostring(root))
# Exact Figma Om silhouette, high-resolution anti-aliased alpha; never the
# reference screenshot. The native compositor uses its coverage and red palette.
src=r/'design/assets/om.svg';png=cairosvg.svg2png(url=str(src),output_width=512,output_height=512)
im=Image.open(io.BytesIO(png)).convert('RGBA').getchannel('A').resize((128,128),Image.Resampling.LANCZOS)
v=[min(15,(x+8)//17) for x in im.getdata()];packed=[v[i]*16+v[i+1] for i in range(0,len(v),2)]
code='/* Figma Om silhouette coverage, 128x128, packed alpha nibbles. */\nstatic const uint8_t om_mask[8192]={\n'+',\n'.join(','.join(str(x) for x in packed[i:i+32]) for i in range(0,len(packed),32))+'\n};\n'
code+='static int om_at(int x,int y){if(x<96||x>=224||y<16||y>=144)return 0;int k=(y-16)*128+x-96;return ((om_mask[k>>1]>>((k&1)?0:4))&15)*17;}\n'
(r/'tanpura/om.h').write_text(code)
(r/'build/assets-validation.json').write_text(json.dumps(dict(slots=slots,om=[249,60,44,42.1129],font='R246 native Text, labels and numerals',assets={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (r/'design/assets').glob('*.svg')}),indent=2)+'\n')
print('Native screen assembled; original Figma assets, stock TE fonts')
