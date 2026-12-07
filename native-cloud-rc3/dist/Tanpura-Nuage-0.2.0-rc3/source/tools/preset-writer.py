#!/usr/bin/env python3
"""Original Tanpura M1 rc3 presets; AIFC writer/validation adapted from Hundekraft MBIRA.
Writer reference: Copyright (C) 2026 Hundekraft (MBIRA presets.py).
Original Tanpura sound settings: Copyright (C) 2026 Nicolas Franck Pauly.
GPL-3.0-or-later with the OP-1 firmware permission; see LICENSE and NOTICE.
"""
import argparse,hashlib,json,struct,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
# name, knobs, family, ADSR raw firmware words, octave, description
PRESETS=[
 ('naturel',[16384]*4,0,[64,16320,32767,6000],0,'Tanpura au centre ; kolam Gouttes.'),
 ('rotation',[16384]*4,1,[64,16320,32767,6000],0,'Même son que Naturel ; kolam Rotation.'),
 ('ornements',[16384]*4,2,[64,16320,32767,6000],0,'Même son que Naturel ; kolam Ornements.'),
 ('aere',[22937,2458,6553,20479],2,[1200,16320,30000,6000],0,'Réglage Aéré de la preview ; attaque assouplie.'),
 ('abysse',[4000,1600,2400,0],1,[3000,16320,32767,4300],-1,'Réglage Abysse de la preview ; registre grave.'),
 ('furie',[32767,32767,31000,32767],2,[64,16320,26000,6000],0,'Réglage Furie de la preview ; trois potards proches du maximum.'),
 ('adsr long',[11141,14745,24575,29982],1,[6000,16320,32767,4300],-1,'Attaque et relâchement longs ; à comparer à adsr court.'),
 ('adsr court',[11141,14745,24575,29982],1,[64,10000,18000,16320],-1,'Même timbre et kolam que adsr long ; enveloppe plus brève et sustain réduit.')
]
def chunk(cid,data):return cid+struct.pack('>I',len(data))+data+(b'\0' if len(data)&1 else b'')
def aifc(meta):
 comm=struct.pack('>hIh',1,0,16)+bytes.fromhex('400eac44000000000000')+b'sowt'+b')Signed integer (little-endian) linear PCM'
 js=json.dumps(meta,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()+b'\n'
 body=chunk(b'FVER',bytes.fromhex('a2805140'))+chunk(b'COMM',comm)+chunk(b'APPL',b'op-1'+js)+chunk(b'SSND',bytes(8))
 return b'FORM'+struct.pack('>I',len(body)+4)+b'AIFC'+body

def parse(data):
 assert data[:4]==b'FORM' and data[8:12]==b'AIFC';assert struct.unpack_from('>I',data,4)[0]+8==len(data)
 pos=12;chunks={}
 while pos<len(data):
  cid=data[pos:pos+4];size=struct.unpack_from('>I',data,pos+4)[0];assert pos+8+size<=len(data)
  chunks[cid]=data[pos+8:pos+8+size];pos+=8+size+(size&1)
 assert pos==len(data) and set(chunks)=={b'FVER',b'COMM',b'APPL',b'SSND'}
 assert chunks[b'APPL'][:4]==b'op-1';assert struct.unpack_from('>hIh',chunks[b'COMM'])==(1,0,16)
 assert chunks[b'SSND']==bytes(8)
 return json.loads(chunks[b'APPL'][4:])

def metadata(p):
 name,knobs,family,adsr,octave,_=p
 assert len(knobs)==4 and all(0<=v<=32767 for v in knobs)
 assert all(lo<=v<=hi for v,(lo,hi) in zip(adsr,[(64,16320),(64,16320),(0,32767),(64,16320)]))
 # Red is preset word 3. The family is floor(word*3/32768).
 word=(2*family+1)*32768//6;assert word*3>>15==family
 return dict(type='tanpura',name=name,synth_version=2,octave=octave,
  knobs=knobs[:3]+[word,0x5300,0,0,0],adsr=adsr+[2048,5568,4000,4000],
  fx_type='delay',fx_active=False,fx_params=[8000,8000,8000,8000,0,0,0,0],
  lfo_type='tremolo',lfo_active=False,lfo_params=[16000,0,0,16000,0,0,0,0])

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--output',type=Path,default=ROOT/'dist/Tanpura-M1-Presets-rc3');a=ap.parse_args();out=a.output.resolve();folder=out/'tanpura';folder.mkdir(parents=True,exist_ok=True)
 rows=[];metas=[]
 for p in PRESETS:
  m=metadata(p);b=aifc(m);assert parse(b)==m;file=folder/(p[0]+'.aif');file.write_bytes(b);metas.append(m)
  rows.append(dict(file='tanpura/'+file.name,description=p[-1],family=['Gouttes','Rotation','Ornements'][p[2]],controls=p[1],adsr=p[3],sha256=hashlib.sha256(b).hexdigest()))
 assert {k for k in metas[6] if metas[6][k]!=metas[7][k]}=={'name','adsr'}
 assert all(m['type']=='tanpura' and m['knobs'][4]==0x5300 and not m['fx_active'] and not m['lfo_active'] for m in metas)
 readme='''Tanpura M1 — 8 presets — rc3

Pour OP-1 original / Hundekraft 3.3.2, avec tanpura.knl 0.1.0-rc3 (ADSR T2 natif).
Mapping M1 : croisements conservés, bleu = matrice, vert = détachement inversé,
blanc = évidement inversé, rouge = famille de kolam.

Installation :
1. Installer tanpura.knl avec le Workshop s’il ne l’est pas déjà.
2. Passer l’OP-1 en mode disque USB (Shift + COM, puis T3 / DISK).
3. Copier le dossier tanpura de ce paquet dans le dossier synth du disque OP-1,
   pour obtenir synth/tanpura/naturel.aif, etc.
4. Éjecter proprement le disque et laisser l’OP-1 synchroniser les presets.
5. Ouvrir le navigateur de presets synthé et choisir le dossier tanpura.

Le choix du kolam et l’ADSR sont sauvegardés dans chaque preset. Le rouge
change de kolam. Le LFO et l’effet T3 sont désactivés dans ces presets ;
la réverbération interne reste présente, avec sa résonance fixée au centre.

Les presets naturel, rotation et ornements ont le même son : ils servent à comparer les trois kolam.
Les presets adsr long et adsr court ont le même moteur et le même kolam, mais des ADSR différents :
adsr long : attaque et relâchement longs ; adsr court : enveloppe courte. La réverbération interne,
en aval de l’ADSR, peut continuer après le relâchement des voix.

Ces fichiers sont de vrais presets AIFC avec métadonnées OP-1, pas des samples.
Leurs aperçus audio sont vides : l’OP-1 les génère pendant la synchronisation.
Format, noms de moteur, valeurs et relecture des métadonnées vérifiés sur ordinateur.
Ils ne sont pas encore validés à l’écoute ni à l’import sur matériel.

'''
 readme+='\n'.join(p[0]+' — '+p[-1] for p in PRESETS)+'\n'
 (out/'LIRE-MOI.txt').write_text(readme)
 (out/'presets.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
 source=out/'source';source.mkdir(exist_ok=True);(source/'make-presets.py').write_bytes(Path(__file__).read_bytes())
 for name in ['LICENSE','NOTICE']:(out/name).write_bytes((ROOT/name).read_bytes())
 archive=out.parent/'Tanpura-M1-Presets-rc3.zip'
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
  for f in sorted(out.rglob('*')):
   if f.is_file():z.write(f,f.relative_to(out))
 with zipfile.ZipFile(archive) as z:assert z.testzip() is None;assert len([n for n in z.namelist() if n.endswith('.aif')])==8
 print(json.dumps(dict(archive=str(archive),presets=len(rows),files=[r['file'] for r in rows],roundtrip=True,ADSR_AB=True),indent=2))
if __name__=='__main__':main()
