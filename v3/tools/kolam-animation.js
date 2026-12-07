// Original graphics scheduler. The audio processor acknowledges every actual note-on.
// Each acknowledgement grants exactly one quarter of the prepared arc length.
function createKolamAnimation(path){
 const quarter=path.totalLength/4;
 return {started:false,plucks:0,distance:0,target:0,from:0,start:0,end:0,lastAttack:null,interval:.9,
  sample(t){if(!this.started)return path.totalLength;const f=Math.max(0,Math.min(1,(t-this.start)/Math.max(.001,this.end-this.start)));this.distance=this.from+(this.target-this.from)*f;return this.distance;},
  pluck(t){const at=this.started?this.sample(t):0;
   if(this.lastAttack!==null){const gap=t-this.lastAttack;if(gap>.08&&gap<8)this.interval=Math.max(.12,Math.min(4,gap));}
   this.started=true;this.plucks++;this.from=at;this.distance=at;this.target=this.plucks*quarter;
   this.start=t;this.end=t+this.interval;this.lastAttack=t;
  },
  pointAt(distance){const s=path.samples,L=path.totalLength;let d=Math.max(0,Math.min(L,distance)),lo=0,hi=s.length-1;
   while(lo+1<hi){const m=(lo+hi)>>1;if(s[m][2]<d)lo=m;else hi=m;}
   const a=s[lo],b=s[hi],f=(d-a[2])/Math.max(.000001,b[2]-a[2]);return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])];
  },
  draw(ctx,t){const abs=this.sample(t),L=path.totalLength;let d=abs;
   if(this.started&&abs>0)d=((abs-1e-7)%L)+1e-7;
   ctx.fillStyle='#000000';ctx.fillRect(0,0,320,160);
   ctx.strokeStyle='#ffffff';ctx.lineWidth=1.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
   const points=path.samples;ctx.moveTo(points[0][0],points[0][1]);
   for(let i=1;i<points.length&&points[i][2]<=d;i++)ctx.lineTo(points[i][0],points[i][1]);
   const head=this.pointAt(d);ctx.lineTo(head[0],head[1]);ctx.stroke();
   // The moving white tip follows the same length lookup as the revealed stroke.
   if(this.started){ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(head[0],head[1],1.35,0,Math.PI*2);ctx.fill();}
  }
 };
}
