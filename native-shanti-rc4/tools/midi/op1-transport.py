#!/usr/bin/env python3
"""Local Hundekraft plugin transfer. Sends only plugins/shanti.knl, never firmware.
Uses the official SDK codec, <=96-byte USB MIDI messages, one ACK per packet.
"""
import argparse,binascii,importlib.util,json,os,select,struct,subprocess,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
SDK=Path(os.environ['HUNDEKRAFT_SDK'])/'ext/kennel'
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
  relevant=[s for s in text.splitlines() if '\tshanti\t' in s]
  print(json.dumps({'inventory_header':text.splitlines()[0],'tanpura':relevant}),flush=True)
  return relevant
