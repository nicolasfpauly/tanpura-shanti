"""Isolated native SVG proof; preserve original NAND, OTP and user's emulator state.
No .knl, no native audio plugin: replaces one stock screen's SVG in a private copy.
All original nodes remain present for the stock callback; a final black cover and
our fixed kolam follow them in paint order. File length/tags remain unchanged; data ECC is recomputed.
"""
from pathlib import Path
import struct,json,re,shutil,hashlib,xml.etree.ElementTree as ET
source=Path('/Users/nicolasfranckpauly/Documents/Creative Lab/Teenage Engineering/OP-1/Emulation/OP-1 - Firmware 246')
root=Path('/private/tmp/kolam-native-proof');root.mkdir(exist_ok=True)
PAGES=262144;DATA=PAGES*2048
with (source/'nand_246.bin').open('rb') as f:
 f.seek(DATA);oob=f.read();chunks={};header=None
 for p in range(132*64,PAGES):
  seq,obj,ch,size=struct.unpack_from('<4I',oob,p*64+4)
  if obj==335 and 0<ch<100:
   f.seek(p*2048);chunks[ch]=(p,f.read(size),size)
  if (obj&0xfffffff)==335 and ch&0x80000000:header=p
 original=b''.join(chunks[k][1] for k in sorted(chunks));assert len(original)==43767
# Preserve every stock node for its native callback, compressing only the
# obscured stock artwork to leave room for the new screen proof.
s=original.decode()
s=re.sub(r'<\?.*?\?>|<!--.*?-->|<!DOCTYPE[^>]*>','',s,flags=re.S)
s=re.sub(r'>\s+<','><',s);s=re.sub(r'\s+',' ',s)
s=re.sub(r'-?\d+\.\d+',lambda m:format(float(m[0]),'.2f').rstrip('0').rstrip('.'),s)
s='<?xml version="1.0" encoding="utf-8"?>\n'+s.strip()
proof=Path('build/kolam-native.svg').read_text();body=proof.split('>',1)[1].rsplit('</svg>',1)[0].replace('<rect width="320" height="160" fill="#000000"/>','<path fill="#000000" d="M0 0L320 0L320 160L0 160Z"/>')
s=s.rsplit('</svg>',1)[0]+body+'</svg>'
assert len(s.encode())<=len(original),(len(s.encode()),len(original))
patched=s.encode()+b' '*(len(original)-len(s.encode()))
# Clone first, then patch only the private SVG pages. OOB tags stay intact; data ECC is updated below.
image=root/'nand_kolam.bin';shutil.copyfile(source/'nand_246.bin',image)
def ecc256(data):
 a=b=0
 for i,byte in enumerate(data):
  for bit in range(8):
   if byte&(1<<bit):a^=i*8+bit;b^=(i*8+bit)^2047
 return struct.pack('<HH',a,b)
# The virtual NAND stores Blackfin data ECC in OOB[32:64], in addition to tags.
# Validate the algorithm against the unmodified pages before writing anything.
for k,(page,old,size) in chunks.items():
 with (source/'nand_246.bin').open('rb') as f:f.seek(page*2048);original_page=f.read(2048)
 assert b''.join(ecc256(original_page[i:i+256]) for i in range(0,2048,256))==oob[page*64+32:page*64+64]
with image.open('r+b') as f:
 for k,(page,old,size) in chunks.items():
  f.seek(page*2048);data=bytearray(f.read(2048));data[:size]=patched[(k-1)*2048:(k-1)*2048+size]
  f.seek(page*2048);f.write(data)
  f.seek(DATA+page*64+32);f.write(b''.join(ecc256(data[i:i+256]) for i in range(0,2048,256)))
shutil.copyfile(source/'otp.bin',root/'otp.bin')
# Native emulator resolves ./gui; use the immutable delivered UI assets.
if not (root/'gui').exists():(root/'gui').symlink_to(source/'Native/gui',target_is_directory=True)
(root/'input.txt').write_text('wait 45000\ntap synth\ntap s5\nwait 2000\nscreenshot '+str(Path('build/native-kolam-full.ppm').resolve())+'\nquit\n')
Path('build/native-proof.json').write_text(json.dumps({'sourceNand':str(source/'nand_246.bin'),'privateCopy':str(image),'targetScreen':'dsynth.svg','originalSize':len(original),'replacementSize':len(s.encode()),'proofSvgSha256':hashlib.sha256(proof.encode()).hexdigest(),'mode':'snapshot; no writes saved','scope':'native static screen proof only; not a Hundekraft plugin or audio check'},indent=2))
print('Native screen proof prepared',len(s.encode()),'bytes; original image untouched.')
