from pathlib import Path
import re,xml.etree.ElementTree as ET
p=Path('build/kolam-native.svg');s=p.read_text();r=ET.fromstring(s)
assert r.attrib['viewBox']=='0 0 320 160'
assert len(s.encode())<8192
assert not re.search(r'\d\.\d{5,}',s)
assert all(n.tag.rsplit('}',1)[-1] in ['svg','rect','path'] for n in r.iter())
for n in r.iter():
 if 'd' in n.attrib:assert not re.search('[ABDHQSTVabdhqstv]',n.attrib['d'])
print('PASS native SVG subset, precision and 8 KiB target',len(s.encode()))
