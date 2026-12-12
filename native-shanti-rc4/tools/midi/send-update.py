#!/usr/bin/env python3
"""Install only the reviewed Shanti colour-update KNL. Never write presets or firmware."""
import argparse,hashlib,importlib.util,json,re,shutil,struct,time,zlib
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('transport',ROOT/'tools/midi/op1-transport.py')
t=importlib.util.module_from_spec(spec);spec.loader.exec_module(t)
REPORT=ROOT/'build/sysex-transfer.json'

def save(r):REPORT.write_text(json.dumps(r,indent=2)+'\n')
def inspect(c):
    caps=c.hello();raw=bytearray()
    while True:
        st,p=c.ask(7,struct.pack('<I',len(raw)));assert st==0 and len(p)>=4
        total=struct.unpack_from('<I',p)[0];assert total<262144
        raw.extend(p[4:])
        if len(raw)>=total:break
        assert len(p)>4
    lines=raw.decode().splitlines();rows=[];at=0
    for _ in range(2048):
        st,p=c.ask(14,b'\0'+struct.pack('<I',at),timeout=4,tries=3);assert st==0 and len(p)>=5
        last=struct.unpack_from('<I',p)[0];more=p[4];rows.extend(p[5:].decode().splitlines())
        if not more:break
        assert last>at;at=last
    else:raise RuntimeError('Preset list incomplete')
    m=re.search(r'core\s+[0-9a-f]+\s+[0-9a-f]+\s+([0-9a-f]+)',lines[0]);assert m
    result=dict(caps=caps,coreCRC=m[1],header=lines[0],inventory=lines[1:],presets=rows)
    print(json.dumps({k:v for k,v in result.items() if k not in ('presets','inventory')})+' presets='+str(len(rows)),flush=True)
    for line in result['inventory']:
        if line.startswith(('synth\ttanpura\t','synth\tshanti\t')):print(line,flush=True)
    return result

def commit(c,r):
    end=time.monotonic()+180
    while time.monotonic()<end:
        st,_=c.ask(5)
        if st==0:r['state']='committed-restarting';save(r);print('COMMITTED_RESTARTING',flush=True);return
        if st==2 and r.get('state')=='waiting-T1':r['state']='cancelled';save(r);return
        assert st==9,('COMMIT',st)
        if r.get('state')!='waiting-T1':
            r['state']='waiting-T1';save(r);print('WAIT_T1: shanti.knl received and CRC verified; update staged. No presets or firmware sent.',flush=True)
        time.sleep(.4)
    print('STAGED_WAITING_T1',flush=True)

def main():
    p=argparse.ArgumentParser();p.add_argument('--send',action='store_true');p.add_argument('--verify',action='store_true');p.add_argument('--commit-only',action='store_true');a=p.parse_args()
    validation=json.loads((ROOT/'build/validation.json').read_text());raw=(ROOT/'build/shanti.knl').read_bytes()
    assert hashlib.sha256(raw).hexdigest()==validation['sha256']
    c=t.Connection()
    try:
        before=inspect(c)
        if a.verify:
            r=json.loads(REPORT.read_text());matches=[x.split('\t') for x in before['inventory'] if x.startswith('synth\tshanti\t')]
            assert len(matches)==1
            row=matches[0];assert row[3]=='plugins/shanti.knl' and row[4]==validation['version'] and row[8]=='loaded'
            assert int(row[6])==len(raw) and int(row[7],16)==validation['crc32']
            assert not any(x.startswith('synth\ttanpura\t') for x in before['inventory'])
            assert before['coreCRC']==r['before']['coreCRC']
            assert sorted(before['presets'])==sorted(r['before']['presets'])
            r.update(state='verified-installed',after=before,verifiedAt=datetime.now(timezone.utc).isoformat(),presetsUnchanged=True,coreUnchanged=True)
            save(r);print('VERIFIED: Shanti loaded, presets and core unchanged.',flush=True);return
        if a.commit_only:commit(c,json.loads(REPORT.read_text()));return
        if not a.send:
            (ROOT/'build/device-live.json').write_text(json.dumps(before,indent=2)+'\n');return
        assert before['caps']&19==19
        old=[x.split('\t') for x in before['inventory'] if x.startswith('synth\tshanti\t')];assert len(old)==1
        row=old[0];assert row[3]=='plugins/shanti.knl' and row[4]=='0.7.1-rc1' and int(row[6])==109880 and int(row[7],16)==0xa43aa7f7 and row[8]=='loaded'
        previous=(ROOT/'reference/shanti-0.7.1.knl').read_bytes()
        assert hashlib.sha256(previous).hexdigest()==validation['baselineSHA256']
        r=dict(state='sending',before=before,version=validation['version'],sha256=validation['sha256'],backup=str(ROOT/'reference/shanti-0.7.1.knl'),backupMethod='Retained local file matches live size and header CRC; backup verified at the previous release.',presetsSent=False,firmwareSent=False,stagedDeletes=[])
        save(r)
        st,_=c.ask(6);assert st==0
        path='plugins/shanti.knl';crc=zlib.crc32(raw)&0xffffffff
        st,_=c.ask(2,struct.pack('<II',len(raw),crc)+path.encode()+b'\0');assert st==0
        for offset in range(0,len(raw),64):
            chunk=raw[offset:offset+64];st,data=c.ask(3,struct.pack('<I',offset)+chunk)
            assert st in (0,5) and len(data)>=4 and struct.unpack_from('<I',data)[0]==offset+len(chunk)
        st,_=c.ask(4);assert st==0
        r.update(deviceCRCVerified=True,bytes=len(raw));save(r)
        commit(c,r)
    finally:c.close()
if __name__=='__main__':main()
