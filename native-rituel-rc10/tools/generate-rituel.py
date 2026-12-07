from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,hashlib
r=Path(__file__).resolve().parents[1];cat=json.loads((r.parent/'native-remanence-rc9/preview-rituel-fusion/catalogue.json').read_text())
ids=sorted(map(int,cat['shapes']));index={sid:i for i,sid in enumerate(ids)}
def arr(name,typ,data):return 'static const '+typ+' '+name+'['+str(len(data))+']={\n'+','.join(('\n' if i%24==0 else '')+str(v) for i,v in enumerate(data))+'\n};\n'
tiles=[bytes(32)];seen={tiles[0]:0};maps=[];meta=[];offsets=[];pins=[];pinofs=[];grids=[]
for sid in ids:
 a=list(Image.open(r/f'build/shape-{sid}.png').convert('RGBA').getchannel('A').getdata());nz=[k for k,v in enumerate(a) if v];x0=min(k%320 for k in nz)//8;x1=max(k%320 for k in nz)//8;y0=min(k//320 for k in nz)//8;y1=max(k//320 for k in nz)//8
 offsets.append(len(maps));meta.extend([x0,y0,x1-x0+1,y1-y0+1])
 for by in range(y0,y1+1):
  for bx in range(x0,x1+1):
   v=[(a[(by*8+y)*320+bx*8+x]+8)//17 for y in range(8) for x in range(8)];key=bytes(v[i]*16+v[i+1] for i in range(0,64,2))
   if key not in seen:seen[key]=len(tiles);tiles.append(key)
   maps.append(seen[key])
 pts=cat['shapes'][str(sid)]['points'];pinofs.append(len(pins));pins.extend(int(y)*320+int(x) for x,y in pts);pinofs.append(len(pts))
 for row in range(9):
  for col in range(9):
   x=96+col*16;y=16+row*16
   near=any((px-x)**2+(py-y)**2<49 for px,py in pts)
   if not near:
    for dy in range(-7,8):
     for dx in range(-7,8):
      if dx*dx+dy*dy<=43 and 0<=x+dx<320 and 0<=y+dy<160 and a[(y+dy)*320+x+dx]>8:near=True;break
     if near:break
   grids.append(0 if near else 1)
fig=Image.open(r/'build/figma.png').convert('RGB');fig.save(r/'design/figma-final.png');static=[];red=[]
for y in range(160):
 for x in range(320):
  rr,g,b=fig.getpixel((x,y));k=y*320+x
  if 88<=x<=232:continue
  if x<85 and b>rr*1.4 and b>g*1.15 and b>12:continue
  if 19<=x<=83 and 100<=y<=151:continue
  if rr>g*1.8 and rr>b*1.1 and rr>5:red.extend([k,rr]);continue
  color=((rr>>3)<<11)|((g>>2)<<5)|(b>>3)
  if color:static.extend([k,color])
# Numeric labels: very thin screen-sized outlines, generated offline.
font=ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',58*4,index=5);digits=[]
for d in range(10):
 im=Image.new('L',(240,320));ImageDraw.Draw(im).text((0,0),str(d),font=font,fill=255);box=im.getbbox();im=im.crop(box).resize((25,43),Image.Resampling.LANCZOS);digits.extend((v+8)//17 for v in im.getdata())
header='/* Figma 16:9460; HARMONY / PEACE / ghee diya. Offline AA resources. */\n#define RIT_SHAPES '+str(len(ids))+'\n#define RIT_STATIC_COUNT '+str(len(static)//2)+'\n#define RIT_RED_COUNT '+str(len(red)//2)+'\n'
header+=arr('rit_lookup','uint8_t',[index[sid] for row in cat['lookup'] for sid in row])+arr('rit_offsets','uint16_t',offsets)+arr('rit_meta','uint8_t',meta)+arr('rit_maps','uint16_t',maps)+arr('rit_tiles','uint8_t',[v for t in tiles for v in t])+arr('rit_pinmeta','uint16_t',pinofs)+arr('rit_pins','uint16_t',pins)+arr('rit_grid','uint8_t',grids)+arr('rit_static','uint16_t',static)+arr('rit_red','uint16_t',red)+arr('rit_digits','uint8_t',digits)
(r/'tanpura/rituel_assets.h').write_text(header)
report={'shapes':len(ids),'nineByNineDistinct':len(set(cat['lookup'][4])),'tiles':len(tiles),'tileMapBytes':len(maps)*2,'staticPixels':len(static)//2,'redPixels':len(red)//2,'fixedGrid':9,'pitch':16,'grainMaximum':45,'figma':'16:9460','audioSourceSha256':hashlib.sha256((r/'tanpura/tanpura.c').read_bytes()).hexdigest()}
(r/'build/rituel-assets.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
