/* GPL-3.0-or-later. Browser prototype of the selected harmonic-cloud study.
   Three bipolar timbral controls; the fourth controls only visual composition.
   Not a native Blackfin build or a calibrated acoustic reconstruction. */
#include "harmonic-core.c"
#define VOICES 8
typedef struct {
 Voice v; Body body;
 int active,held,note,stamp;
 double frequency,release,releaseStart,envelope,peakEnvelope,hpIn,hpOut;
} Played;
static Played voices[VOICES];
static float output[256];
static double controlsNow[3],controlsTarget[3],outEnergy;
static int stamp,envMode,configuredStamp=-1;
static double configuredX=99;
static double configuredControls[3]={99,99,99};
void init_rate(double rate){sr=clip(rate,32000,96000);}
void controls(int a,int b,int c,int d){
 (void)d;controlsTarget[0]=clip(a/32767.0*2-1,-1,1);
 controlsTarget[1]=clip(b/32767.0*2-1,-1,1);
 controlsTarget[2]=clip(c/32767.0*2-1,-1,1);
}
void envelope(int mode){envMode=mode<0?0:mode>2?2:mode;}
static double morph(void){return (controlsNow[0]+controlsNow[1]+controlsNow[2])/3;}
void panic(void){memset(voices,0,sizeof(voices));outEnergy=0;}
void note(int midi,double frequency){
 int slot=-1;for(int i=0;i<VOICES;i++)if(!voices[i].active){slot=i;break;}
 if(slot<0){slot=0;for(int i=1;i<VOICES;i++)if(voices[i].stamp<voices[slot].stamp)slot=i;}
 Played*p=&voices[slot];memset(p,0,sizeof(*p));p->active=p->held=1;
 p->note=midi;p->stamp=++stamp;p->frequency=clip(frequency,32,4500);
 double x=morph();voice_init(&p->v,p->frequency,x,3,stamp%4);
 body_init(&p->body,3,x,p->frequency*.5);
 if(x>0)for(int m=0;m<B;m++)p->body.modes[m].im=.012*x/sqrt(m+1);
}
void off(int midi){for(int i=0;i<VOICES;i++)if(voices[i].active&&voices[i].note==midi&&voices[i].held){voices[i].held=0;voices[i].releaseStart=voices[i].envelope;voices[i].release=0;}}
double energy(void){return outEnergy;}
int active_voices(void){int n=0;for(int i=0;i<VOICES;i++)n+=voices[i].active;return n;}
float *process(void){
 for(int k=0;k<3;k++)controlsNow[k]+=(controlsTarget[k]-controlsNow[k])*.075;
 double x=morph(),cloud=fmax(0,x),clean=fmax(0,-x);
 double resonance=controlsNow[2],attack=envMode==2?.7:envMode==1?.045:mix(.008,.35,cloud);
 attack*=pow(2,controlsNow[0]*.65);
 double releaseTime=envMode==2?7:envMode==1?mix(.4,5,cloud):x<0?mix(2.4,.25,clean):mix(2.4,3,cloud);
 releaseTime*=pow(2,resonance*.8);
 int update=fabs(x-configuredX)>0.0001||stamp!=configuredStamp;
 for(int k=0;k<3;k++)if(fabs(controlsNow[k]-configuredControls[k])>0.0001)update=1;
 double norm=0;if(update)for(int j=0;j<M;j++)norm+=1/pow(j+1,1.38);
 for(int i=0;i<VOICES;i++)if(update&&voices[i].active){
  Played*p=&voices[i];String*s=&p->v.string;p->v.x=x;
  s->jaw=.55*(1-clean)*(1-cloud*.56)*(1+.4*controlsNow[1]);
  s->alpha=controlsNow[0]<0?mix(.88,.69,-controlsNow[0]):mix(.88,.96,controlsNow[0]);
  s->g=pow(.001,1/(p->frequency*(x<0?mix(13,1.8,clean):mix(13,32,cloud))*pow(2,resonance*.5)));
  s->drive=cloud*.00014*(1+.35*controlsNow[0]);
  for(int m=0;m<M;m++){
   Osc*o=&p->v.osc[m];double h=m+1;
   double ratio=h*pow(2,sin(m*2.399+p->stamp%4)*3.5*cloud*(1+.6*controlsNow[1])/1200);
   double w=2*PI*p->frequency*ratio/SR;
   o->co=cos(w);o->si=sin(w);
   // Silence partials above Nyquist; do not fold them back onto lower notes.
   o->target=ratio*p->frequency<SR*.45?(.4+.6*fabs(sin(h*PI*.22)))/(pow(h,1.38)*norm):0;
   double life=x<0?2.4/(1+.13*m):18+7*sin(m*1.31+p->stamp%4);
   o->decay=pow(.001,1/(SR*life*pow(2,resonance*.5)));
   double lw=2*PI*(.025+.0047*m)*(1+.6*controlsNow[1])/SR;
   o->lco=cos(lw);o->lsi=sin(lw);
   if(!o->target)o->amp=0;
  }
 }
 if(update){configuredX=x;configuredStamp=stamp;for(int k=0;k<3;k++)configuredControls[k]=controlsNow[k];}
 double sumEnergy=0,hp=exp(-2*PI*18/SR);
 for(int n=0;n<128;n++){
  double sum=0;
  for(int i=0;i<VOICES;i++){
   Played*p=&voices[i];if(!p->active)continue;Voice*v=&p->v;
   // Continuous excitation in the cloud; the amplitude envelope still owns note-off.
   if(p->held&&cloud>.02&&v->string.age>3.5)v->string.age=3.5;
   double string=string_tick(&v->string);
   double age=v->age;if(p->held&&cloud>0&&v->age>3.5)v->age=3.5;
   double modal=osc_tick(v);v->age=age;
   double source=mix(string,modal,x<0?clean*.9:cloud*.94)*.55;
   double body=body_tick(&p->body,source);
   double input=source*(1-cloud*.42)+body*(cloud>0?1.5*cloud:.14);
   double filtered=input-p->hpIn+hp*p->hpOut;p->hpIn=input;p->hpOut=filtered;
   double a=ease(v->age/attack);
   if(p->held)p->envelope=a;
   else{p->release+=1.0/SR;p->envelope=p->releaseStart*(1-ease(p->release/releaseTime));}
   // The clipped study normalised each stage; use a smooth equivalent gain here.
   double gain=x<0?mix(1.613,4.037,clean):mix(1.613,1.358,cloud);
   sum+=filtered*p->envelope*gain;
   v->age+=1.0/SR;
   if((!p->held&&p->release>=releaseTime)||v->age>60){p->active=0;p->envelope=0;}
  }
  // Gentle bounded saturation before the browser's safety compressor.
  double y=sum*.65;y=y/(1+.18*fabs(y));
  output[n]=output[n+128]=(float)y;sumEnergy+=y*y;
 }
 outEnergy=outEnergy*.8+sqrt(sumEnergy/128)*.2;return output;
}
