/* Original offline sonic studies. GPL-3.0-or-later.
   This is a listening prototype, not an OP-1 build or a calibrated tanpura model. */
typedef unsigned int uint32_t;
typedef unsigned long size_t;
extern double sin(double),cos(double),pow(double,double),exp(double),sqrt(double),fmod(double,double);
static double fabs(double x){return x<0?-x:x;}
static double fmax(double a,double b){return a>b?a:b;}
static double fmin(double a,double b){return a<b?a:b;}
void *memset(void*p,int c,size_t n){unsigned char*s=p;for(size_t i=0;i<n;i++)s[i]=(unsigned char)c;return p;}
#define SR sr
static double sr=44100;
#define PI 3.14159265358979323846
#define N 2048
#define M 28
#define B 24
static double clip(double x,double a,double b){return x<a?a:x>b?b:x;}
static double mix(double a,double b,double x){return a+(b-a)*x;}
static double ease(double x){x=clip(x,0,1);return x*x*(3-2*x);}
typedef struct{double d[N],period,lp,dc,g,alpha,jaw,phase,inc,drive,age;int wp;} String;
static void string_init(String*s,double f,double x,int index){
 memset(s,0,sizeof(*s));s->inc=2*PI*f/SR;s->alpha=x<0?mix(.88,.69,-x):mix(.88,.96,x);s->period=SR/f-(1-s->alpha)/s->alpha;
 double life=x<0?mix(13,1.8,-x):mix(13,32,x);s->g=pow(.001,1/(f*life));s->jaw=x<0?.55*(1+x):mix(.55,.24,x);s->drive=x>0?x*.00014:0;
 uint32_t rng=123u+index*7919u;for(int i=0;i<N;i++){double t=fmod(i/(SR/f),1.0),tri=t<.19?t/.19:(1-t)/.81;rng=rng*1664525u+1013904223u;double noise=(rng>>8)/16777216.0-.5;s->d[i]=.52*(tri-.5)+.012*noise;}
}
static double string_tick(String*s){
 double p=s->wp-s->period;while(p<0)p+=N;int a=(int)p;double y=mix(s->d[a],s->d[(a+1)%N],p-a);s->lp+=s->alpha*(y-s->lp);
 double contact=fmax(0,s->lp-.026);contact=contact*contact/(.09+contact);s->dc+=(contact-s->dc)*.0015;
 double feed=s->age<4?s->drive*ease(s->age/1.6)*(sin(s->phase)+.22*sin(2*s->phase)):0;
 s->d[s->wp]=clip(s->lp*s->g-s->jaw*.024*contact+feed,-1.2,1.2);s->wp=(s->wp+1)%N;s->phase+=s->inc;if(s->phase>2*PI)s->phase-=2*PI;s->age+=1.0/SR;
 return s->lp+s->jaw*4.0*(contact-s->dc);
}
typedef struct{double re,im,co,si,amp,decay,target,lre,lim,lco,lsi;} Osc;
typedef struct{String string;Osc osc[M];double age,x;int kind;} Voice;

static void voice_init(Voice*v,double f,double x,int kind,int index){
 memset(v,0,sizeof(*v));v->x=x;v->kind=kind;double cents=x==0?(index==2?.55:0):x>0?(index-1.5)*1.1*x:0;string_init(&v->string,f*pow(2,cents/1200),x,index);double norm=0;for(int m=0;m<M;m++)norm+=1/pow(m+1,1.38);
 for(int m=0;m<M;m++){
  Osc*o=&v->osc[m];double h=m+1,ratio=h;if(kind==2&&x>0)ratio=h*sqrt(1+.0011*x*h*h);if(kind==3&&x>0)ratio=h*pow(2,sin(m*2.399+index)*3.5*x/1200);
  double w=2*PI*f*ratio/SR;o->co=cos(w);o->si=sin(w);o->re=1;double life=x<0?2.4/(1+.13*m):18+7*sin(m*1.31+index);o->decay=pow(.001,1/(SR*life));o->target=(.4+.6*fabs(sin(h*PI*.22)))/(pow(h,1.38)*norm);o->amp=x>0?o->target*.015:o->target;
  double lw=2*PI*(.025+.0047*m)/SR;o->lco=cos(lw);o->lsi=sin(lw);o->lre=cos(index+m*.74);o->lim=sin(index+m*.74);
 }
}
static double osc_tick(Voice*v){
 double y=0,mod=sin(v->string.phase*2.003);for(int m=0;m<M;m++){
  Osc*o=&v->osc[m];double re=o->re*o->co-o->im*o->si;o->im=o->im*o->co+o->re*o->si;o->re=re;double lr=o->lre*o->lco-o->lim*o->lsi;o->lim=o->lim*o->lco+o->lre*o->lsi;o->lre=lr;
  if(v->x>0&&v->age<4){double target=o->target*ease(v->age/(.55+.045*m))*(1+.14*o->lim);o->amp+=(target-o->amp)*.0001;}else o->amp*=o->decay;
  double value=o->im;if(v->kind==3&&v->x>0){double a=(.07+.34*m/(M-1))*mod,aa=a*a;value=o->im*(1-aa*.5+aa*aa/24)+o->re*(a-a*aa/6);}y+=value*o->amp;
 }return y*.55;
}
typedef struct{double co,si,r,re,im,inject;} Mode;
typedef struct{double d[N],period,lp,g;int wp;} Sym;
typedef struct{Mode modes[B];Sym sym[4];int kind;double x;} Body;
static const double glass[B]={1,1.503,2.012,2.756,3.14,4.075,4.96,5.404,6.74,7.77,8.933,10.31,11.17,12.64,13.34,14.78,16.1,17.4,18.64,20.3,22.1,23.6,25.4,27.1};
static void body_init(Body*b,int kind,double x,double root){
 memset(b,0,sizeof(*b));b->kind=kind;b->x=x;
 for(int i=0;i<B;i++){double ratio=x>0&&kind==2?glass[i]:(i<12?i+1:(i-11)*1.5),cents=x>0?(kind==3?sin(i*2.4)*3.5:sin(i*1.6)*1.4):0,f=root*ratio*pow(2,cents/1200),life=x>0?(kind==2?28:35):x==0?1.4:.3;Mode*r=&b->modes[i];double w=2*PI*f/SR;r->co=cos(w);r->si=sin(w);r->r=pow(.001,1/(SR*life));r->inject=(1-r->r)*4.3;}
 const double ratios[4]={1,1.5,2,3};for(int i=0;i<4;i++){Sym*s=&b->sym[i];double f=root*ratios[i]*pow(2,(i%2?2.2:-1.8)*fmax(x,0)/1200);s->period=SR/f-.17647;s->g=pow(.001,1/(f*(x>0?36:2)));}
}
static double body_tick(Body*b,double input){
 if(b->kind==1&&b->x>0){double sum=0;for(int i=0;i<4;i++){Sym*s=&b->sym[i];double p=s->wp-s->period;while(p<0)p+=N;int a=(int)p;double r=mix(s->d[a],s->d[(a+1)%N],p-a);s->lp+=.85*(r-s->lp);s->d[s->wp]=clip(s->lp*s->g+input*.0045,-1,1);s->wp=(s->wp+1)%N;sum+=s->lp;}return sum*.7;}
 double sum=0;for(int i=0;i<B;i++){Mode*r=&b->modes[i];double re=(r->co*r->re-r->si*r->im)*r->r+input*r->inject;r->im=(r->si*r->re+r->co*r->im)*r->r;r->re=re;sum+=r->im/(1+.08*i);}return sum*.55;
}
