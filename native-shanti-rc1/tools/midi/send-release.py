"""Transfer the reviewed Shanti KNL and eight presets; no firmware."""
import argparse,binascii,hashlib,importlib.util,json,re,struct,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sp=importlib.util.spec_from_file_location('local_transport',ROOT.parent/'native/tools/midi/op1-send.py')
t=importlib.util.module_from_spec(sp);sp.loader.exec_module(t);t.BINARY=ROOT/'build/coremidi-bridge'
VERSION=json.loads((ROOT/'tanpura/plugin.json').read_text())['version']
RELEASE=ROOT/('dist/Tanpura-Shanti-'+VERSION)
REPORT=ROOT/'build/sysex-transfer.json'
def write(r):REPORT.write_text(json.dumps(r,indent=2)+'\n')
def inventory(c):
 data=bytearray()
 while True:
  st,p=c.ask(7,struct.pack('<I',len(data)));assert st==0 and len(p)>=4
  total=struct.unpack_from('<I',p)[0];assert total<262144
  data.extend(p[4:])
  if len(data)>=total:break
  assert len(p)>4
 text=data.decode('utf8','replace');lines=text.splitlines()
 return {'header':lines[0],'tanpura':[l for l in lines if '\ttanpura\t' in l]}
def presets(c):
 at=0;rows=[]
 for _ in range(2048):
  st,p=c.ask(14,b'\0'+struct.pack('<I',at),timeout=4,tries=3);assert st==0 and len(p)>=5
  last=struct.unpack_from('<I',p)[0];more=p[4]
  rows.extend(l for l in p[5:].decode('utf8','replace').splitlines() if l.startswith('tanpura\t'))
  if not more:return rows
  assert last>at;at=last
 raise RuntimeError('Preset list did not finish')
def core(inv):
 m=re.search(r'\bcore\s+([0-9a-f]+)\s+([0-9a-f]+)\s+([0-9a-f]+)',inv['header']);assert m
 return m.group(3)
def inspect(c):
 caps=c.hello();inv=inventory(c);names=presets(c) if caps&32 else []
 result={'caps':caps,'inventory':inv,'presets':names,'coreCRC':core(inv)}
 print(json.dumps({'device':result}),flush=True);return result
def files(plugin_only=False):
 assert not (ROOT/'DO_NOT_INSTALL.md').exists(),'Quarantined after physical boot hang. Restore RC9 instead.'
 release=json.loads((ROOT/'build/release.json').read_text());knl=(RELEASE/'tanpura.knl').read_bytes()
 assert hashlib.sha256(knl).hexdigest()==release['sha256'] and len(knl)==release['bytes']
 out=[('plugins/tanpura.knl',knl)]
 if plugin_only:return out
 manifest=json.loads((ROOT/'build/presets-validation.json').read_text())
 assert manifest['count']==8 and manifest['version']==VERSION
 for row in manifest['presets']:
  data=(RELEASE/row['file']).read_bytes()
  assert hashlib.sha256(data).hexdigest()==row['sha256']
  assert row['file']=='presets/tanpura/'+row['name']+'.aif'
  out.append(('presets/synth/tanpura/'+row['name']+'.aif',data))
 return out
def commit(c,r):
 deadline=time.monotonic()+180;asked=False
 while time.monotonic()<deadline:
  st,_=c.ask(5,timeout=2)
  if st==0:r['state']='committed-restarting';write(r);print('COMMITTED_RESTARTING',flush=True);return
  if st==2 and asked:r['state']='cancelled-on-device';write(r);print('CANCELLED',flush=True);return
  assert st==9,('COMMIT',st)
  if not asked:r['state']='waiting-T1';write(r);print('WAIT_T1: '+str(len(r['files']))+' file(s) received and CRC checked; press T1 on OP-1 to apply, T2 cancels.',flush=True);asked=True
  time.sleep(.4)
 print('STAGED_WAITING_T1',flush=True)
def main():
 p=argparse.ArgumentParser();p.add_argument('--send',action='store_true');p.add_argument('--plugin-only',action='store_true');p.add_argument('--verify',action='store_true');p.add_argument('--commit-only',action='store_true');a=p.parse_args()
 c=t.Connection()
 try:
  before=inspect(c)
  if a.verify:
   r=json.loads(REPORT.read_text());expected=json.loads((ROOT/'build/loader-report.json').read_text())
   row=[x.split('\t') for x in before['inventory']['tanpura']];assert len(row)==1
   row=row[0];assert row[4]==VERSION and int(row[6])==expected['file_size'] and int(row[7],16)==expected['crc32'] and row[8]=='loaded',row
   assert before['coreCRC']==r['before']['coreCRC'],'core changed'
   expected_presets=set(r.get('expectedPresets',r['before']['presets']))
   assert set(before['presets'])==expected_presets,('preset inventory mismatch',sorted(expected_presets-set(before['presets'])),sorted(set(before['presets'])-expected_presets))
   r.update(state='verified-installed',after=before,pluginHeaderCRCMatched=True,coreUnchanged=True,presetsPresent=before['presets']);write(r)
   print('VERIFIED: Shanti '+VERSION+' loaded; all previous presets retained and new presets present; core CRC unchanged.',flush=True);return
  if a.commit_only:commit(c,json.loads(REPORT.read_text()));return
  if not a.send:
   (ROOT/'build/sysex-before.json').write_text(json.dumps(before,indent=2));return
  assert before['caps']&19==19,'plugin/preset transfer unsupported'
  datafiles=files(a.plugin_only)
  new_presets=['tanpura\t'+Path(path).stem+'\tp' for path,_ in datafiles if path.endswith('.aif')]
  r={'version':VERSION,'state':'sending','before':before,'expectedPresets':sorted(set(before['presets']+new_presets)),'firmwareSent':False,'files':[]};write(r)
  st,_=c.ask(6);assert st==0,('ABORT',st)
  for path,data in datafiles:
   assert path=='plugins/tanpura.knl' or path in {'presets/synth/tanpura/'+n+'.aif' for n in ['cordes','harmonium','velours','vowel a','vowel au','vowel mm','aum','shanti']}
   st,_=c.ask(2,struct.pack('<II',len(data),binascii.crc32(data))+path.encode()+b'\0');assert st==0,('BEGIN',path,st)
   off=last=0;start=time.monotonic()
   while off<len(data):
    count=min(64,len(data)-off);st,payload=c.ask(3,struct.pack('<I',off)+data[off:off+count]);assert st in [0,5] and len(payload)>=4,(path,off,st)
    nextoff=struct.unpack_from('<I',payload)[0];assert 0<=nextoff<=len(data)
    if st==0:assert nextoff==off+count
    off=nextoff
    if off-last>=16384 or off==len(data):print(f'RECEIVED {path}: {off}/{len(data)}',flush=True);last=off
   st,_=c.ask(4,timeout=3);assert st==0,('END',path,st)
   entry={'path':path,'bytes':len(data),'crc32':f'{binascii.crc32(data):08x}','sha256':hashlib.sha256(data).hexdigest(),'deviceCRCVerified':True,'seconds':round(time.monotonic()-start,1)}
   r['files'].append(entry);write(r);print(json.dumps({'staged':entry}),flush=True)
  commit(c,r)
 finally:c.close()
if __name__=='__main__':main()
