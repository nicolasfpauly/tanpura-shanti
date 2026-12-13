/* Native procedural port of curation/generator/kolam-engine.js. Fixed point.
 * Rule catalogue contains family/phase choices, never drawing contours.
 * Masks, gates, closed walks and ornaments are built on the instrument. */
#include "curation.h"
#define MAX_SPANS 768
#define MAX_DOTS 81
typedef struct{int16_t x,y;uint8_t state;} Gate;
typedef struct{int32_t ax,ay,bx,by,cx,cy,dx,dy;uint8_t curve,path;} Span;
typedef struct{int x,y;} KP;
static uint8_t cells[81],states[361],seen[1369],proposal[361];
static Gate loop[MAX_SPANS];static Span spans[MAX_SPANS];
static int16_t dot_x[MAX_DOTS],dot_y[MAX_DOTS];
static int cols,rows,span_count,dot_count,path_count;
static uint8_t removed_cells[81],rim_cells[81];
static int current_family,current_phase,current_support,current_white;
static int ga(int a){return a<0?-a:a;}
static int has(int x,int y){return x>=0&&y>=0&&x<cols&&y<rows&&cells[y*cols+x];}
static int active_gate(int x,int y){return x%2==0?has(x/2-1,(y-1)/2)&&has(x/2,(y-1)/2):has((x-1)/2,y/2-1)&&has((x-1)/2,y/2);}
static int state_at(int x,int y){return active_gate(x,y)?states[y*(2*cols+1)+x]:(x%2==0?2:1);}
static int degree(int x,int y){return has(x-1,y)+has(x+1,y)+has(x,y-1)+has(x,y+1);}
static int base_on(int x,int y,int n,int shape){
 int r=(n-1)/2,ax=ga(x),ay=ga(y);
 if(shape==3)return (ax<=r-1&&ay<=r-1&&(ax<r-1||ay<r-1))||((!x||!y)&&ax+ay==r);
 if(shape==2)return n<=2||ax<r||ay<r;
 if(shape==1)return n<=3||(ax<r&&ay<r)||!x||!y;
 return ax+ay<=r;
}
static int white_index(int v){return v>=85?6:v>=60?5:min(4,(v+100)*6/200);}
static int bipolar(int q){return (q*200+16383)/32767-100;}
static int kolam_id(const int16_t*k){
 int b=bipolar(k[0]),s=0,w=white_index(bipolar(32767-k[2]));
 for(int i=1;i<KOLAM_SUPPORTS;i++)if(b>=support_starts[i])s=i;
 int bank=s*7+w,n=recipe_counts[bank],g=min(n-1,(bipolar(k[1])+100)*n/201);
 return bank*24+g;
}
static void add_span(KP a,KP b,KP c,KP d,int curve){
 if(span_count<MAX_SPANS)spans[span_count++]=(Span){a.x,a.y,b.x,b.y,c.x,c.y,d.x,d.y,(uint8_t)curve,(uint8_t)path_count};
}
static KP midpoint(KP a,KP b){return (KP){(a.x+b.x)/2,(a.y+b.y)/2};}
static KP toward(KP a,KP b,int q){return (KP){a.x+(b.x-a.x)*q/10000,a.y+(b.y-a.y)*q/10000};}
static int winding(int len,int x,int y){int w=0;for(int i=0;i<len;i++){
 Gate a=loop[i],b=loop[(i+1)%len];int cross=(b.x-a.x)*(y-a.y)-(x-a.x)*(b.y-a.y);
 if(a.y<=y&&b.y>y&&cross>0)w++;if(a.y>y&&b.y<=y&&cross<0)w--;
 }return w;}
static void loop_spans(int len,int tips){
 int ox=(160-cols*8)*256,oy=(80-cols*8)*256;
 for(int z=0;z<len;z++){
  Gate a=loop[(z+len-1)%len],b=loop[z],c=loop[(z+1)%len];
  KP v={ox+b.x*2048,oy+b.y*2048},p={ox+a.x*2048,oy+a.y*2048},q={ox+c.x*2048,oy+c.y*2048};
  KP start=midpoint(p,v),end=midpoint(q,v),c1=toward(start,v,6300),c2=toward(end,v,6300);
  int tip=tips&&((b.x==cols&&(b.y==0||(tips>1&&b.y==2*cols)))||(tips>1&&b.y==cols&&(b.x==0||b.x==2*cols)));
  if(tip&&b.state){KP peak={v.x+(v.x-160*256)*2/(cols*8),v.y+(v.y-80*256)*2/(cols*8)};
   add_span(start,c1,midpoint(start,peak),peak,1);add_span(peak,midpoint(end,peak),c2,end,1);
  }else add_span(start,c1,c2,end,b.state!=0);
 }path_count++;
}
static int walks(int render,int tips){
 for(int i=0;i<1369;i++)seen[i]=0;int W=2*cols,KW=2*W+1,total=0;
 const int ox[4]={0,1,0,-1},oy[4]={-1,0,1,0},vx[4]={1,-1,-1,1},vy[4]={1,1,-1,-1};
 for(int j=0;j<rows;j++)for(int i=0;i<cols;i++)if(has(i,j))for(int d=0;d<4;d++){
  int x0=2*i+1+ox[d],y0=2*j+1+oy[d],dx0=vx[d],dy0=vy[d];if(seen[(2*x0+dx0)*KW+2*y0+dy0])continue;
  int x=x0,y=y0,dx=dx0,dy=dy0,len=0;
  do{int nx=x+dx,ny=y+dy;if(len>=MAX_SPANS||nx<0||ny<0||nx>W||ny>W)return 0;
   seen[(x+nx)*KW+y+ny]=1;int s=state_at(nx,ny);if(s==1)dy=-dy;else if(s==2)dx=-dx;
   loop[len++]=(Gate){(int16_t)nx,(int16_t)ny,(uint8_t)s};x=nx;y=ny;
  }while(!(x==x0&&y==y0&&dx==dx0&&dy==dy0));total+=len;
  if(render)loop_spans(len,tips);else{int enclosed=0;
   for(int j2=0;j2<rows&&!enclosed;j2++)for(int i2=0;i2<cols&&!enclosed;i2++)if(has(i2,j2)&&winding(len,2*i2+1,2*j2+1))enclosed=1;
   if(!enclosed)return 0;
  }
 }return render?total:1;
}
typedef struct{int x[4],y[4],count,priority;char label[8];} KGroup;
static KGroup groups[144];static uint8_t seed_states[361];
static void key_label(char*s,int x,int y){int i=0;if(x>=10)s[i++]=(char)('0'+x/10);s[i++]=(char)('0'+x%10);s[i++]=',';if(y>=10)s[i++]=(char)('0'+y/10);s[i++]=(char)('0'+y%10);s[i]=0;}
static int cmp_label(const char*a,const char*b){for(int i=0;i<8;i++){if(a[i]!=b[i])return (unsigned char)a[i]-(unsigned char)b[i];if(!a[i])return 0;}return 0;}
static KGroup make_orbit(int x,int y,int rotate){
 KGroup o={{x,rotate?2*cols-y:2*cols-x,2*cols-x,rotate?y:x},{y,rotate?x:y,2*cols-y,rotate?2*cols-x:2*cols-y},4,0,{0}};
 if(!rotate){o.x[2]=x;o.y[2]=2*cols-y;o.x[3]=2*cols-x;o.y[3]=2*cols-y;}
 int n=0;for(int i=0;i<4;i++){if(!active_gate(o.x[i],o.y[i]))continue;int dup=0;for(int j=0;j<n;j++)dup|=o.x[j]==o.x[i]&&o.y[j]==o.y[i];if(!dup){o.x[n]=o.x[i];o.y[n++]=o.y[i];}}o.count=n;
 for(int i=0;i<n;i++)for(int j=i+1;j<n;j++){char a[8],b[8];key_label(a,o.x[i],o.y[i]);key_label(b,o.x[j],o.y[j]);if(cmp_label(a,b)>0){int t=o.x[i];o.x[i]=o.x[j];o.x[j]=t;t=o.y[i];o.y[i]=o.y[j];o.y[j]=t;}}
 if(n)key_label(o.label,o.x[0],o.y[0]);return o;
}
static int island(int i,int j,int family,int phase){int r=(cols-1)/2,x=i-r,y=j-r,ax=ga(x),ay=ga(y);
 if(family==10)return ax+ay<=max(1,r/2);if(!x&&!y)return 100;
 if(phase>=2&&ax==max(1,r-1)&&ay==max(1,r-1))return 1+i+9*j;
 if(phase>=5&&r>=3&&((!x&&ay==r-1)||(!y&&ax==r-1)))return 1+i+9*j;return 0;
}
static void gate_program(int family,int phase){
 int W=2*cols+1,r=(cols-1)/2;for(int i=0;i<361;i++)states[i]=0;
 if(family>=6){
  if(family==10&&phase>3){gate_program(0,3);for(int i=0;i<361;i++)seed_states[i]=states[i];}
  for(int i=0;i<361;i++)states[i]=0;if(family!=6&&family!=10)return;
  for(int j=0;j<rows;j++)for(int i=0;i<cols;i++)if(has(i,j))for(int h=1;h>=0;h--){
   if(!has(i+h,j+1-h))continue;int x=2*i+1+h,y=2*j+2-h,k=y*W+x;
   if(island(i,j,family,phase)!=island(i+h,j+1-h,family,phase))states[k]=(uint8_t)(h?2:1);
   else if(family==10&&phase>3)states[k]=seed_states[k];
  }return;
 }
 int count=0;
 for(int j=0;j<rows;j++)for(int i=0;i<cols;i++)if(has(i,j))for(int h=1;h>=0;h--){
  if(!has(i+h,j+1-h))continue;int x=2*i+1+h,y=2*j+2-h,X=x-cols,Y=y-cols,ax=ga(X),ay=ga(Y),p=1000000;
  KGroup o=make_orbit(x,y,family>=2);int duplicate=0;
  for(int g=0;g<count;g++)if(!cmp_label(groups[g].label,o.label))duplicate=1;if(duplicate)continue;
  if(family==0){if(h&&ay==2)p=ax*500;else if(!h&&!ax&&ay==1)p=2200;else if(!h&&ay==1&&ax==2*max(1,r-1))p=3200;else if(h&&ay==4)p=4000+ax*500;else if(!h&&ax==2&&ay==5)p=7000;}
  else if(family==1){if(!h&&ay>=1)p=ay*1500+ax*275;}
  else if(family==2){if(ax+ay>=3)p=ga(ax+ay-5)*1500+max(ax,ay)*100;}
  else if(family==3){if(h&&X>0&&Y>0)p=ga(X-3)*1000+ga(Y-2)*1500;if(!h&&X<0&&Y>0)p=ga(X+2)*1500+ga(Y-3)*1000;}
  else if(family==4){if(h&&X>0&&Y>=0)p=X*1000+Y*350;if(!h&&Y>0&&X<=0)p=Y*1000-X*350;}
  else {if(h&&ax==3)p=ay*500+1000;else if(!h&&ay==3)p=ax*500+1000;else if(h&&ax==7)p=ay*500+5000;else if(!h&&ay==7)p=ax*500+5000;}
  if(p<1000000){o.priority=p;groups[count++]=o;}
 }
 for(int i=1;i<count;i++){KGroup g=groups[i];int j=i;while(j&&(groups[j-1].priority>g.priority||(groups[j-1].priority==g.priority&&cmp_label(groups[j-1].label,g.label)>0))){groups[j]=groups[j-1];j--;}groups[j]=g;}
 int limit=max(1,(count*(family==0?94:67)+99)/100),take=min(count,1+(phase*max(1,limit-1)+3)/7);
 for(int g=0;g<take;g++){
  for(int i=0;i<361;i++)proposal[i]=states[i];
  for(int j=0;j<groups[g].count;j++){int x=groups[g].x[j],y=groups[g].y[j],h=x%2==0,i0=h?x/2-1:(x-1)/2,j0=h?(y-1)/2:y/2-1;
   if(degree(i0,j0)<=1||degree(i0+h,j0+1-h)<=1)continue;
   int join=family==2||(family==3&&g%2==0)||(family==4&&g%3==1);states[y*W+x]=(uint8_t)(join?(h?1:2):(h?2:1));
  }if(!walks(0,0))for(int i=0;i<361;i++)states[i]=proposal[i];
 }
}
static unsigned ksroot(unsigned v){unsigned r=0,bit=1u<<30;while(bit>v)bit>>=2;while(bit){if(v>=r+bit){v-=r+bit;r=(r>>1)+bit;}else r>>=1;bit>>=2;}return r;}
static KP normal(KP p){int x=(p.x-160*256)/8,y=(p.y-80*256)/8,len=(int)ksroot((unsigned)(x*x+y*y));return (KP){len?x*65536/len:0,len?y*65536/len:0};}
static KP shift(KP p,KP u,int distance){return (KP){p.x+(int)((int64_t)u.x*distance/65536),p.y+(int)((int64_t)u.y*distance/65536)};}
static void petal(KP p,KP junction,int phase){
 int dx=p.x-junction.x,dy=p.y-junction.y,len=(int)ksroot((unsigned)(dx*dx+dy*dy));
 KP u={dx*65536/len,dy*65536/len},v={-u.y,u.x},head=shift(p,u,1357);int width=(480+phase*13)*256/100;
 KP b=shift(toward(junction,p,3200),v,width),c=shift(head,v,width*118/100),e=shift(head,v,-width*118/100),f=shift(toward(junction,p,3200),v,-width);
 add_span(junction,b,c,head,1);add_span(head,e,f,junction,1);path_count++;
}
static void petal_corners(int phase){int r=(cols-1)/2;
 for(int sx=-1;sx<=1;sx+=2)for(int sy=-1;sy<=1;sy+=2){int x[3]={sx*(r-1),sx*r,sx*(r-1)},y[3]={sy*r,sy*(r-1),sy*(r-1)};
  if(!has(x[0]+r,y[0]+r)||!has(x[1]+r,y[1]+r)||!has(x[2]+r,y[2]+r))continue;
  KP j={160*256+sx*(2*r-1)*2048,80*256+sy*(2*r-1)*2048};
  for(int i=0;i<3;i++){cells[(y[i]+r)*cols+x[i]+r]=0;petal((KP){160*256+x[i]*4096,80*256+y[i]*4096},j,phase);}
 }
}
static KP rim_points[40],nodes[80];static uint8_t sharp[80];
static int angle_before(KP a,KP b){int ax=a.x-160*256,ay=a.y-80*256,bx=b.x-160*256,by=b.y-80*256;int ah=ay<0?0:(!ay&&ax<0?2:1),bh=by<0?0:(!by&&bx<0?2:1);if(ah!=bh)return ah<bh;return ax*by-ay*bx>0;}
static void scallops(int phase){int r=(cols-1)/2,n=0;
 for(int j=0;j<cols;j++)for(int i=0;i<cols;i++)if(has(i,j)){
  int x=i-r,y=j-r,edge=0;const int dx[4]={1,0,-1,0},dy[4]={0,1,0,-1};
  for(int d=0;d<4;d++){int a=i+dx[d],b=j+dy[d];if(!has(a,b)&&(a<0||b<0||a>=cols||b>=cols||ga(a-r)+ga(b-r)>r))edge=1;}
  if(max(ga(x),ga(y))==r||(edge&&ga(x)+ga(y)>=r))rim_points[n++]=(KP){160*256+x*4096,80*256+y*4096};
 }if(n<8)return;
 for(int i=1;i<n;i++){KP p=rim_points[i];int j=i;while(j&&angle_before(p,rim_points[j-1])){rim_points[j]=rim_points[j-1];j--;}rim_points[j]=p;}
 for(int i=0;i<n;i++){KP a=rim_points[i],b=rim_points[(i+1)%n],mid=midpoint(a,b);int cardinal=a.x==160*256||a.y==80*256;
  cells[((a.y/256-80)/16+r)*cols+(a.x/256-160)/16+r]=0;
  nodes[2*i]=shift(a,normal(a),cardinal?2304:1664);sharp[2*i]=(uint8_t)(cardinal&&phase>=3);
  int corner=ga(a.x-b.x)>2048&&ga(a.y-b.y)>2048;
  nodes[2*i+1]=shift(mid,normal(mid),corner?410:-(60+phase*15)*256/100);sharp[2*i+1]=0;
 }
 for(int i=0;i<2*n;i++){int j=(i+1)%(2*n);KP a=nodes[i],b=nodes[j],prev=nodes[(i+2*n-1)%(2*n)],next=nodes[(i+2)%(2*n)];
  KP c1={a.x+(b.x-(sharp[i]?a.x:prev.x))*(sharp[i]?24:18)/100,a.y+(b.y-(sharp[i]?a.y:prev.y))*(sharp[i]?24:18)/100};
  KP c2={b.x-((sharp[j]?b.x:next.x)-a.x)*(sharp[j]?24:18)/100,b.y-((sharp[j]?b.y:next.y)-a.y)*(sharp[j]?24:18)/100};
  add_span(a,c1,c2,b,1);
 }path_count++;
}
static int generate_geometry(int id){
 int bank=id/24,choice=id%24,s=bank/7,w=bank%7;if(s>=KOLAM_SUPPORTS||choice>=recipe_counts[bank])return 0;
 int n=support_sizes[s],shape=support_shapes[s],r=(n-1)/2,coreN=w>=5?min(5,n):n,cr=(coreN-1)/2;
 current_family=recipes[bank][choice][0];current_phase=recipes[bank][choice][1];current_support=s;current_white=w;
 span_count=dot_count=path_count=0;for(int i=0;i<81;i++)cells[i]=rim_cells[i]=removed_cells[i]=0;
 for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++)if(base_on(x,y,n,shape)){
  int ax=ga(x),ay=ga(y),remove=0,frame=0;
  if(w<5)remove=(w==1&&!x&&!y)||(w==2&&ax==1&&ay==1)||(w==3&&ax+ay<=1)||(w==4&&((ax==2&&!y)||(ay==2&&!x)));
  else {frame=max(ax,ay)==4;remove=!frame&&(!base_on(x,y,5,2)||ax>2||ay>2||(w==6&&!x&&!y));}
  if(remove){removed_cells[(y+4)*9+x+4]=1;continue;}
  if(frame)rim_cells[(y+r)*n+x+r]=1;else cells[(y+cr)*coreN+x+cr]=1;
  dot_x[dot_count]=(int16_t)(160+x*16);dot_y[dot_count++]=(int16_t)(80+y*16);
 }
 cols=rows=coreN;for(int i=0;i<361;i++)states[i]=0;
 int coreShape=w>=5?(coreN>=5?2:4):shape;
 if(current_family==7&&coreShape==2&&cols>=5)petal_corners(current_phase);
 if(current_family==9&&coreShape==2&&cols>=5)scallops(current_phase);
 gate_program(current_family,current_phase);int W=2*cols+1;
 for(int y=0;y<W;y++)for(int x=0;x<W;x++)if((x+y)%2&&active_gate(x,y)){
  int h=x%2==0,k=y*W+x;if(states[k]!=(h?1:2))continue;
  for(int j=0;j<9;j++)for(int i=0;i<9;i++)if(removed_cells[j*9+i]){int dx=ga(x-cols-2*(i-4)),dy=ga(y-cols-2*(j-4));if(dx&&dy&&dx+dy==3)states[k]=0;}
 }
 if(!walks(1,current_family==8&&cols>=3?(current_phase>=3?2:1):0)&&dot_count&&span_count==0)return 0;
 if(w>=5){cols=rows=n;for(int i=0;i<81;i++)cells[i]=rim_cells[i];for(int i=0;i<361;i++)states[i]=0;walks(1,0);}
 return span_count<MAX_SPANS&&dot_count<=MAX_DOTS;
}
