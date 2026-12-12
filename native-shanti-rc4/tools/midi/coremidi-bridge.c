/* Local USB-MIDI transport. No firmware changes; protocol handled by op1-send.py. */
#include <CoreMIDI/CoreMIDI.h>
#include <CoreFoundation/CoreFoundation.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void name(MIDIObjectRef o,char*b,size_t n){CFStringRef s=NULL;b[0]=0;if(MIDIObjectGetStringProperty(o,kMIDIPropertyDisplayName,&s)==noErr&&s){CFStringGetCString(s,b,n,kCFStringEncodingUTF8);CFRelease(s);}}
static unsigned char sysex[1024];static unsigned used;
static void receive(const MIDIPacketList*list,void*ctx,void*src){(void)ctx;(void)src;const MIDIPacket*p=&list->packet[0];for(unsigned k=0;k<list->numPackets;k++){
 for(unsigned i=0;i<p->length;i++){unsigned char b=p->data[i];if(b>=0xf8)continue;if(b==0xf0)used=0;if(used<sizeof sysex)sysex[used++]=b;else used=0;if(b==0xf7&&used){flockfile(stdout);printf("RX ");for(unsigned j=0;j<used;j++)printf("%02x",sysex[j]);printf("\n");fflush(stdout);funlockfile(stdout);used=0;}}
 p=MIDIPacketNext(p);}}
int main(int argc,char**argv){
 MIDIClientRef client=0;OSStatus e=MIDIClientCreate(CFSTR("Tanpura local transfer"),NULL,NULL,&client);if(e){fprintf(stderr,"MIDIClientCreate: %d\n",(int)e);return 2;}
 if(argc==1){for(unsigned t=0;t<2;t++){unsigned n=t?MIDIGetNumberOfDestinations():MIDIGetNumberOfSources();for(unsigned i=0;i<n;i++){MIDIEndpointRef ep=t?MIDIGetDestination(i):MIDIGetSource(i);char b[512];name(ep,b,sizeof b);SInt32 uid=0;MIDIObjectGetIntegerProperty(ep,kMIDIPropertyUniqueID,&uid);printf("%s\t%u\t%d\t%s\n",t?"DEST":"SOURCE",i,(int)uid,b);}}MIDIClientDispose(client);return 0;}
 if(argc!=3)return 3;unsigned si=(unsigned)strtoul(argv[1],0,10),di=(unsigned)strtoul(argv[2],0,10);if(si>=MIDIGetNumberOfSources()||di>=MIDIGetNumberOfDestinations())return 4;
 MIDIEndpointRef source=MIDIGetSource(si),dest=MIDIGetDestination(di);char a[512],b[512];name(source,a,sizeof a);name(dest,b,sizeof b);
 if(!strstr(a,"OP-1")||!strstr(b,"OP-1")){fprintf(stderr,"Refusing non OP-1 endpoints\n");return 5;}
 MIDIPortRef input=0,output=0;e=MIDIInputPortCreate(client,CFSTR("Tanpura replies"),receive,NULL,&input);if(e)return 6;e=MIDIOutputPortCreate(client,CFSTR("Tanpura send"),&output);if(e)return 7;e=MIDIPortConnectSource(input,source,NULL);if(e)return 8;
 printf("READY %s\n",b);fflush(stdout);char line[2048];while(fgets(line,sizeof line,stdin)){
  unsigned char bytes[96];size_t n=strcspn(line,"\r\n");if(n%2||n/2>96){fprintf(stderr,"Bad message length\n");continue;}unsigned count=0;for(size_t i=0;i<n;i+=2){char hex[3]={line[i],line[i+1],0};bytes[count++]=(unsigned char)strtoul(hex,0,16);}
  if(count<9||memcmp(bytes,"\xf0\x00\x20\x76\x7d",5)||bytes[count-1]!=0xf7){fprintf(stderr,"Refusing other MIDI message\n");continue;}
  unsigned cmd=bytes[5];if(!(cmd==1||cmd==2||cmd==3||cmd==4||cmd==5||cmd==6||cmd==7||cmd==10||cmd==12||cmd==14)){fprintf(stderr,"Refusing command %u\n",cmd);continue;}
  unsigned char storage[512];MIDIPacketList*pl=(MIDIPacketList*)storage;MIDIPacket*packet=MIDIPacketListInit(pl);packet=MIDIPacketListAdd(pl,sizeof storage,packet,0,count,bytes);if(!packet)return 9;e=MIDISend(output,dest,pl);if(e){fprintf(stderr,"MIDISend: %d\n",(int)e);return 10;}
 }
 MIDIPortDisconnectSource(input,source);MIDIPortDispose(input);MIDIPortDispose(output);MIDIClientDispose(client);return 0;
}
