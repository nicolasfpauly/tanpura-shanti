#!/usr/bin/env python3
"""Local Hundekraft plugin transfer. Sends only plugins/tanpura.knl, never firmware.
Uses the official SDK codec, <=96-byte USB MIDI messages, one ACK per packet.
"""
import argparse,binascii,importlib.util,json,select,struct,subprocess,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
SDK=ROOT/'sdk/hundekraft-3.3.2-source/ext/kennel'
spec=importlib.util.spec_from_file_location('official_op1push',SDK/'tools/op1push.py');wire=importlib.util.module_from_spec(spec);spec.loader.exec_module(wire);wire.selftest()
BINARY=ROOT/'build/coremidi-bridge'
class Connection:
 def __init__(self):
  ports=subprocess.run([str(BINARY)],capture_output=True,text=True,check=True).stdout.splitlines();src=[];dst=[]
  for s in ports:
   row=s.split('\t',3)
   if len(row)==4 and row[3]=='OP-1':(src if row[0]=='SOURCE' else dst).append(row)
  if len(src)!=1 or len(dst)!=1:raise RuntimeError('Il faut un seul OP-1 MIDI connecté. Ports: '+str(ports))
  self.proc=subprocess.Popen([str(BINARY),src[0][1],dst[0][1]],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,bufsize=0)
  self.buf=bytearray();self.seq=1000
  ready=self.line(4)
  if not ready or not ready.startswith('READY'):self.close();raise RuntimeError('Transport MIDI non prêt: '+str(ready))
 def close(self):
  if hasattr(self,'proc'):
   self.proc.terminate()
   try:self.proc.wait(timeout=2)
   except subprocess.TimeoutExpired:self.proc.kill()
 def line(self,timeout):
  end=time.monotonic()+timeout
  while time.monotonic()<end:
   i=self.buf.find(b'\n')
   if i>=0:out=bytes(self.buf[:i]).decode();del self.buf[:i+1];return out
   if select.select([self.proc.stdout],[],[],max(0,end-time.monotonic()))[0]:
    data=self.proc.stdout.read(4096)
    if not data:return None
    self.buf.extend(data)
  return None
 def ask(self,cmd,payload=b'',timeout=1.5,tries=4):
  self.seq=(self.seq+1)&16383;seq=self.seq;message=wire.build(cmd,seq,payload);assert len(message)<=96
  for retry in range(tries):
   self.proc.stdin.write(message.hex().encode()+b'\n');self.proc.stdin.flush();end=time.monotonic()+timeout
   while time.monotonic()<end:
    s=self.line(max(0,end-time.monotonic()))
    if s is None:break
    if not s.startswith('RX '):continue
    reply=wire.parse_reply(bytes.fromhex(s[3:]))
    if reply and reply[:2]==(cmd,seq):return reply[2],reply[3]
  raise RuntimeError('Pas de réponse SysEx à la commande '+str(cmd))
 def hello(self):
  st,data=self.ask(1);assert st==0 and len(data)>=5
  version=struct.unpack_from('<I',data)[0];caps=data[4];assert version==1 and caps&3==3
  print(json.dumps({'hello_protocol':version,'capabilities':caps,'device':'OP-1'}),flush=True);return caps
 def inventory(self):
  data=bytearray()
  while True:
   st,part=self.ask(7,struct.pack('<I',len(data)));assert st==0 and len(part)>=4
   total=struct.unpack_from('<I',part)[0];assert total<262144
   data.extend(part[4:])
   if len(data)>=total:break
   if len(part)==4:raise RuntimeError('Inventaire arrêté')
  text=data.decode('utf-8','replace');(ROOT/'build/op1-inventory-latest.txt').write_text(text)
  relevant=[s for s in text.splitlines() if '\ttanpura\t' in s]
  print(json.dumps({'inventory_header':text.splitlines()[0],'tanpura':relevant}),flush=True)
  return relevant

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--send',action='store_true');ap.add_argument('--commit-only',action='store_true');a=ap.parse_args()
 c=Connection()
 try:
  c.hello();before=c.inventory()
  if not(a.send or a.commit_only):return
  file=ROOT/'dist/Tanpura-M1-0.1.0-rc3/tanpura.knl';data=file.read_bytes();path='plugins/tanpura.knl'
  report=json.loads((ROOT/'build/loader-report.json').read_text());assert len(data)==96960 and report['type_name']=='tanpura'
  if not a.commit_only:
   # Same clean-start step as the official sender: discard only a pending transfer.
   st,_=c.ask(6);assert st==0,('ABORT',st)
   payload=struct.pack('<II',len(data),binascii.crc32(data))+path.encode()+b'\0'
   st,_=c.ask(2,payload);assert st==0,('BEGIN',st)
   off=0;last=0;start=time.monotonic()
   while off<len(data):
    count=min(64,len(data)-off);st,p=c.ask(3,struct.pack('<I',off)+data[off:off+count]);assert st in (0,5) and len(p)>=4,('DATA',st,off)
    written=struct.unpack_from('<I',p)[0];assert off<=written<=len(data);off=written
    if off-last>=16384 or off==len(data):print(f'RECEIVED {off}/{len(data)} bytes',flush=True);last=off
   st,_=c.ask(4,timeout=3);assert st==0,('END',st)
   print(json.dumps({'staged':path,'bytes':len(data),'wire_crc32':f'{binascii.crc32(data):08x}','device_crc_verified':True,'seconds':round(time.monotonic()-start,1)}),flush=True)
  asked=False;deadline=time.monotonic()+180
  while time.monotonic()<deadline:
   st,_=c.ask(5,timeout=2)
   if st==0:print('COMMITTED: OP-1 restarting',flush=True);return
   if st==2 and asked:print('CANCELLED on OP-1',flush=True);return
   assert st==9,('COMMIT',st)
   if not asked:print('WAIT_KEY: press T1 on the OP-1 to apply; T2 cancels.',flush=True);asked=True
   time.sleep(.4)
  print('STAGED_WAITING_CONFIRMATION: run --commit-only to continue',flush=True)
 finally:c.close()
if __name__=='__main__':main()
