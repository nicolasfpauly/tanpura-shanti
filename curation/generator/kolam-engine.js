/* Procedural kolams: lattice -> paired gates -> closed walks -> cubic strokes.
 * No stored drawings, sampled reference contours, image inputs or randomness.
 * Coordinates are native OP-1 preview pixels: 320 x 160, fixed pitch 16.
 */
(function (global) {
  'use strict';
  const PITCH=16, CX=160, CY=80;
  const FAMILIES=['Gouttes jumelles','Rubans entrelacés','Couronnes nouées','Boucles croisées','Retours tournants','Nœuds ouverts','Perles et retours','Pétales aux coins','Pointes tressées','Guirlande festonnée','Nœud central détaché','Entrelacs réguliers'];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+x)?+x:a));
  const key=(x,y)=>`${x},${y}`;
  const fmt=x=>+x.toFixed(3);
  const eq=(a,b)=>Math.abs(a-b)<1e-8;

  function baseCells(n,shape) {
    const r=(n-1)/2, cells=new Set();
    for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
      const ax=Math.abs(x),ay=Math.abs(y);
      const on=shape==='full'?true:shape==='shouldered'?
        (ax<=r-1&&ay<=r-1&&(ax<r-1||ay<r-1))||((x===0||y===0)&&ax+ay===r):
        shape==='octagon'?(n<=2||ax<r||ay<r):shape==='square' ? (n<=3||ax<r&&ay<r||x===0||y===0) : ax+ay<=r;
      if(on)cells.add(key(x+r,y+r));
    }
    return cells;
  }

  // The blue dial visits actual supports, not three labels for the same mask.
  const SUPPORTS=[];
  for(const n of [1,3,5,7,9]){
    const seen=new Set();
    for(const shape of ['diamond','square','octagon']){
      const mask=[...baseCells(n,shape)].sort().join(';');
      if(seen.has(mask))continue;seen.add(mask);
      SUPPORTS.push({n,shape,label:n===1?'Point':shape==='diamond'?'Losange':shape==='square'?(n===3?'Carré':'Carré à pointes'):'Carré échancré'});
    }
  }
  // Preserve the approved dial progression outside this one transition.
  SUPPORTS.forEach((s,i)=>{s.start=Math.ceil(i*201/SUPPORTS.length)-100;});
  const diamondIndex=SUPPORTS.findIndex(s=>s.n===9&&s.shape==='diamond');
  const transitionStart=SUPPORTS[diamondIndex-1].start,transitionEnd=SUPPORTS[diamondIndex+1].start;
  const bridgeStart=transitionStart+Math.ceil((transitionEnd-transitionStart)/3);
  SUPPORTS[diamondIndex].start=transitionStart+Math.ceil(2*(transitionEnd-transitionStart)/3);
  SUPPORTS.splice(diamondIndex,0,{n:9,shape:'shouldered',label:'Losange épaulé',start:bridgeStart});
  // Clockwise blue only grows the support. The plain 9x9 diamond removed
  // eight shoulders from the preceding drawing: skip it and add the four
  // remaining inner corners instead. The final clipped square adds its sides.
  const shrinkingDiamond=SUPPORTS.findIndex(s=>s.n===9&&s.shape==='diamond');
  SUPPORTS[shrinkingDiamond+1].start=SUPPORTS[shrinkingDiamond].start;
  SUPPORTS.splice(shrinkingDiamond,1);
  function supportForBlue(value){
    const v=clamp(value,-100,100);let selected=SUPPORTS[0];
    for(const support of SUPPORTS){if(v<support.start)break;selected=support;}return selected;
  }
  function blueFor(n,shape){
    if(n===9&&shape==='diamond')shape='shouldered';
    const mask=[...baseCells(n,shape)].sort().join(';');
    const i=SUPPORTS.findIndex(s=>s.n===n&&[...baseCells(n,s.shape)].sort().join(';')===mask);
    if(i<0)return 100;
    return i===0?-100:i===SUPPORTS.length-1?100:Math.round((SUPPORTS[i].start+SUPPORTS[i+1].start-1)/2);
  }

  function hollow(cells,n,value) {
    const r=(n-1)/2, t=(value+100)/200;
    if(n<5)return {cells:new Set(cells),removed:[],label:'Sans évidement',stage:0};
    // Complete, symmetric negative-space gestures. Each keeps the outer tips.
    const stage=n===5?(value< -34?0:1):Math.min(5,Math.floor(t*6)),removed=[];
    const next=new Set(cells);
    for(const k of cells){
      const [i,j]=k.split(',').map(Number),x=i-r,y=j-r,ax=Math.abs(x),ay=Math.abs(y);
      let remove=false;
      if(stage===1)remove=x===0&&y===0;
      if(stage===2)remove=ax===1&&ay===1;
      if(stage===3)remove=ax+ay<=1;
      if(stage===4)remove=(ax===Math.min(2,r-1)&&y===0)||(ay===Math.min(2,r-1)&&x===0);
      if(stage===5)remove=(x===0&&y===0)||(ax===1&&ay===1)||(n===9&&ax===2&&ay===2);
      // Four outermost points always remain, including on 5 x 5.
      if(remove&&ax+ay<r){next.delete(k);removed.push([CX+x*PITCH,CY+y*PITCH]);}
    }
    return {cells:next,removed,stage,label:['Sans évidement','Œil central','Quatre fenêtres','Cœur ouvert','Respirations en croix','Centre ajouré'][stage]};
  }

  function internalGates(cells,n) {
    const gates=[];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(cells.has(key(i,j))){
      if(cells.has(key(i+1,j)))gates.push({x:2*i+2,y:2*j+1,h:true,X:i+1-n/2,Y:j+.5-n/2});
      if(cells.has(key(i,j+1)))gates.push({x:2*i+1,y:2*j+2,h:false,X:i+.5-n/2,Y:j+1-n/2});
    }
    return gates;
  }

  function orbit(g,n,rotation=false) {
    const result=rotation?[[g.x,g.y],[2*n-g.y,g.x],[2*n-g.x,2*n-g.y],[g.y,2*n-g.x]]:
      [[g.x,g.y],[2*n-g.x,g.y],[g.x,2*n-g.y],[2*n-g.x,2*n-g.y]];
    return [...new Set(result.map(p=>key(...p)))].sort();
  }

  function gateProgram(cells,n,family,phase) {
    if(family>=6){
      const seed=family===10&&phase>3?gateProgram(cells,n,0,3):{states:new Map()};
      const states=new Map(),r=(n-1)/2;
      if(family===6||family===10){
        const island=(i,j)=>{
          const x=i-r,y=j-r,ax=Math.abs(x),ay=Math.abs(y);
          if(family===10)return ax+ay<=Math.max(1,Math.floor(r/2));
          if(x===0&&y===0)return 'centre';
          if(phase>=2&&eq(ax,Math.max(1,r-1))&&eq(ay,Math.max(1,r-1)))return key(i,j);
          if(phase>=5&&r>=3&&((x===0&&eq(ay,r-1))||(y===0&&eq(ax,r-1))))return key(i,j);
          return false;
        };
        for(const g of internalGates(cells,n)){
          const i=(g.x-(g.h?2:1))/2,j=(g.y-(g.h?1:2))/2;
          if(island(i,j)!==island(i+(g.h?1:0),j+(g.h?0:1)))states.set(key(g.x,g.y),g.h?2:1);
          else if(family===10&&phase>3&&seed.states.has(key(g.x,g.y)))states.set(key(g.x,g.y),seed.states.get(key(g.x,g.y)));
        }
      }
      return {states,groups:phase+1,available:8};
    }
    const all=internalGates(cells,n),available=new Set(all.map(g=>key(g.x,g.y))),states=new Map();
    const groups=new Map(), r=(n-1)/2;
    for(const g of all){
      const o=orbit(g,n,family===2||family===3||family===4||family===5).filter(k=>available.has(k));
      const id=o.join(';');if(groups.has(id))continue;
      const ax=Math.abs(g.X),ay=Math.abs(g.Y),rad=ax+ay,outer=Math.max(ax,ay);
      let priority=Infinity;
      if(family===0){
        // Paired drops flank a woven spine; longer return bands grow outward.
        if(g.h&&eq(ay,1))priority=ax;
        else if(!g.h&&eq(ax,0)&&eq(ay,.5))priority=2.2;
        else if(!g.h&&eq(ay,.5)&&eq(ax,Math.max(1,r-1)))priority=3.2;
        else if(g.h&&eq(ay,2))priority=4+ax;
        else if(!g.h&&eq(ax,1)&&eq(ay,2.5))priority=7;
      }else if(family===1){
        // Symmetric horizontal chains, from the central pair to the outer arms.
        if(!g.h&&ay>=.5)priority=ay*3+ax*.55;
      }else if(family===2){
        // Concentric paired returns; no random local gate flips.
        if(rad>=1.5)priority=Math.abs(rad-2.5)*3+outer*.2;
      }else if(family===3){
        // Four L-shaped return groups. Rotation of one group produces four lobes.
        if(g.h&&g.X>0&&g.Y>0)priority=Math.abs(g.X-1.5)*2+Math.abs(g.Y-1)*3;
        if(!g.h&&g.X<0&&g.Y>0)priority=Math.abs(g.X+1)*3+Math.abs(g.Y-1.5)*2;
      }else if(family===4){
        // A sequence of turned pairs travels around the centre, one orbit at a time.
        if(g.h&&g.X>0&&g.Y>=0)priority=g.X*2+g.Y*.7;
        if(!g.h&&g.Y>0&&g.X<=0)priority=g.Y*2-g.X*.7;
      }else{
        // Whole knots separated at regular intervals, retaining the central braid.
        if(g.h&&eq(ax,1.5))priority=ay+1;
        else if(!g.h&&eq(ay,1.5))priority=ax+1;
        else if(g.h&&eq(ax,3.5))priority=ay+5;
        else if(!g.h&&eq(ay,3.5))priority=ax+5;
      }
      if(Number.isFinite(priority))groups.set(id,{o,priority});
    }
    const ordered=[...groups.values()].sort((a,b)=>a.priority-b.priority||a.o[0].localeCompare(b.o[0]));
    // 8 structural stops per grammar, scaled to the available lattice.
    const limit=Math.max(1,Math.ceil(ordered.length*(family===0?.94:.67)));
    const count=Math.min(ordered.length,Math.max(1,Math.round(1+phase*Math.max(1,limit-1)/7)));
    const degree=(i,j)=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>cells.has(key(i+dx,j+dy))).length;
    for(const [index,group] of ordered.slice(0,count).entries()){
      const proposed=new Map(states);
      for(const k of group.o){
      const [x,y]=k.split(',').map(Number),h=x%2===0;
      const neighbours=h?[[x/2-1,(y-1)/2],[x/2,(y-1)/2]]:[[(x-1)/2,y/2-1],[(x-1)/2,y/2]];
      if(neighbours.some(p=>degree(...p)<=1))continue;
      const join=family===2||family===3&&index%2===0||family===4&&index%3===1;
        proposed.set(k,join?(h?1:2):(h?2:1));
      }
      // An entire symmetric gesture is accepted or rejected. Empty little
      // loops between dots are not kolam features and must not proliferate.
      const loops=closedWalks(cells,n,proposed);
      if(loops.every(loop=>[...cells].some(k=>{
        const [i,j]=k.split(',').map(Number);return winding(loop,2*i+1,2*j+1)!==0;
      }))){states.clear();for(const [k,s] of proposed)states.set(k,s);}
    }
    return {states,groups:count,available:ordered.length};
  }

  function winding(loop,x,y){
    let w=0;
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length],cross=(b.x-a.x)*(y-a.y)-(x-a.x)*(b.y-a.y);
      if(a.y<=y&&b.y>y&&cross>0)w++;
      if(a.y>y&&b.y<=y&&cross<0)w--;
    }
    return w;
  }

  function closedWalks(cells,n,states) {
    const has=(i,j)=>cells.has(key(i,j));
    function stateAt(x,y){
      const active=x%2===0?has(x/2-1,(y-1)/2)&&has(x/2,(y-1)/2):has((x-1)/2,y/2-1)&&has((x-1)/2,y/2);
      return active?(states.get(key(x,y))||0):(x%2===0?2:1);
    }
    const seen=new Set(),loops=[];
    const dirs=[[0,-1,1,1],[1,0,-1,1],[0,1,-1,-1],[-1,0,1,-1]];
    for(const k of cells){const [i,j]=k.split(',').map(Number);
      for(const [ox,oy,dx0,dy0] of dirs){
        const x0=2*i+1+ox,y0=2*j+1+oy;
        if(seen.has(key(2*x0+dx0,2*y0+dy0)))continue;
        let x=x0,y=y0,dx=dx0,dy=dy0;const loop=[];
        do{
          const nx=x+dx,ny=y+dy;
          if(loop.length>4*cells.size+4||nx<0||ny<0||nx>2*n||ny>2*n)throw Error('Invalid route');
          seen.add(key(x+nx,y+ny));const state=stateAt(nx,ny);
          if(state===1)dy=-dy;if(state===2)dx=-dx;
          loop.push({x:nx,y:ny,state});x=nx;y=ny;
        }while(x!==x0||y!==y0||dx!==dx0||dy!==dy0);
        loops.push(loop);
      }
    }
    if(loops.reduce((a,p)=>a+p.length,0)!==4*cells.size)throw Error('Incomplete routing');
    return loops;
  }

  function curves(loops,n,roundness,center=[CX,CY],pointed=0,mapVertex=p=>p) {
    const ox=center[0]-n*8,oy=center[1]-n*8;
    return loops.map(loop=>{
      const spans=loop.flatMap((b,i)=>{
        const a=loop[(i+loop.length-1)%loop.length],c=loop[(i+1)%loop.length];
        const v=mapVertex([ox+b.x*8,oy+b.y*8]),before=mapVertex([ox+a.x*8,oy+a.y*8]),after=mapVertex([ox+c.x*8,oy+c.y*8]);
        const start=v.map((p,k)=>(p+before[k])/2),end=v.map((p,k)=>(p+after[k])/2);
        const c1=start.map((p,k)=>p+(v[k]-p)*roundness),c2=end.map((p,k)=>p+(v[k]-p)*roundness);
        const cross=(v[0]-before[0])*(after[1]-v[1])-(v[1]-before[1])*(after[0]-v[0]);
        if(b.state===0&&Math.abs(cross)>1e-8){
          const tangent=after.map((p,k)=>p-before[k]),length=Math.hypot(...tangent);
          const handle=Math.min(Math.hypot(v[0]-start[0],v[1]-start[1]),Math.hypot(end[0]-v[0],end[1]-v[1]))*.32;
          return [{curve:true,a:start,b:c1,c:v.map((p,k)=>p-tangent[k]/length*handle),d:v},
            {curve:true,a:v,b:v.map((p,k)=>p+tangent[k]/length*handle),c:c2,d:end}];
        }
        const tip=pointed&&(b.x===n&&(b.y===0||pointed>1&&b.y===2*n)||pointed>1&&b.y===n&&(b.x===0||b.x===2*n));
        if(tip&&b.state!==0){
          const peak=v.map((p,k)=>p+(p-center[k])/(n*8)*2);
          const middle=start.map((p,k)=>(p+peak[k])/2),middle2=end.map((p,k)=>(p+peak[k])/2);
          return [{curve:true,a:start,b:c1,c:middle,d:peak,cuspEnd:true},{curve:true,a:peak,b:middle2,c:c2,d:end}];
        }
        return [{curve:b.state!==0,a:start,b:c1,c:c2,d:end}];
      });
      return pathFromSpans(spans);
    });
  }

  function pathFromSpans(spans){
    const pair=p=>p.map(fmt).join(' ');
    return {d:'M'+pair(spans[0].a)+spans.map(s=>s.curve?'C'+pair(s.b)+' '+pair(s.c)+' '+pair(s.d):'L'+pair(s.d)).join('')+'Z',spans};
  }

  function transformPaths(paths,fn){return paths.map(path=>pathFromSpans(path.spans.map(s=>({...s,a:fn(s.a),b:fn(s.b),c:fn(s.c),d:fn(s.d)}))));}

  function petal(point,junction,width){
    const dx=point[0]-junction[0],dy=point[1]-junction[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],v=[-dy/l,dx/l];
    const head=point.map((p,k)=>p+u[k]*5.3);
    const a=junction,b=junction.map((p,k)=>p+u[k]*l*.32+v[k]*width),c=head.map((p,k)=>p+v[k]*width*1.18);
    const e=head.map((p,k)=>p-v[k]*width*1.18),f=junction.map((p,k)=>p+u[k]*l*.32-v[k]*width);
    return pathFromSpans([{curve:true,a,b,c,d:head},{curve:true,a:head,b:e,c:f,d:junction,cuspEnd:true}]);
  }

  function ring(point,radius=3.8){
    const spans=[];
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,b=(i+1)*Math.PI/2,k=.5522847498*radius;
      const p=[point[0]+radius*Math.cos(a),point[1]+radius*Math.sin(a)],q=[point[0]+radius*Math.cos(b),point[1]+radius*Math.sin(b)];
      spans.push({curve:true,a:p,b:[p[0]-k*Math.sin(a),p[1]+k*Math.cos(a)],c:[q[0]+k*Math.sin(b),q[1]-k*Math.cos(b)],d:q});
    }
    return pathFromSpans(spans);
  }

  function petalCorners(cells,n,phase){
    const remaining=new Set(cells),paths=[],r=(n-1)/2;
    if(n<5)return {remaining,paths};
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const local=[[sx*(r-1),sy*r],[sx*r,sy*(r-1)],[sx*(r-1),sy*(r-1)]];
      if(!local.every(([x,y])=>cells.has(key(x+r,y+r))))continue;
      const junction=[CX+sx*(r-.5)*16,CY+sy*(r-.5)*16];
      for(const [x,y]of local){remaining.delete(key(x+r,y+r));paths.push(petal([CX+x*16,CY+y*16],junction,4.8+phase*.13));}
    }
    return {remaining,paths};
  }

  function scallopedFrame(cells,n,phase){
    const inner=new Set(),rim=[],r=(n-1)/2;
    for(const k of cells){const [i,j]=k.split(',').map(Number);
      const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>!cells.has(key(i+x,j+y))&&(i+x<0||j+y<0||i+x>=n||j+y>=n||Math.abs(i+x-r)+Math.abs(j+y-r)>r));
      // A convex exterior ring; interior holes are never part of the frame.
      if((Math.max(Math.abs(i-r),Math.abs(j-r))===r)||edge&&Math.abs(i-r)+Math.abs(j-r)>=r)rim.push([CX+(i-r)*16,CY+(j-r)*16]);else inner.add(k);
    }
    if(rim.length<8)return null;
    rim.sort((a,b)=>Math.atan2(a[1]-CY,a[0]-CX)-Math.atan2(b[1]-CY,b[0]-CX));
    const nodes=[];
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length];
      const normal=p=>{const l=Math.hypot(p[0]-CX,p[1]-CY);return [(p[0]-CX)/l,(p[1]-CY)/l];};
      const u=normal(a),mid=a.map((v,k)=>(v+b[k])/2),v=normal(mid);
      const cardinal=eq(a[0],CX)||eq(a[1],CY);
      nodes.push({p:a.map((x,k)=>x+u[k]*(cardinal?9:6.5)),sharp:cardinal&&phase>=3});
      const corner=Math.abs(a[0]-b[0])>8&&Math.abs(a[1]-b[1])>8;
      nodes.push({p:mid.map((x,k)=>x+v[k]*(corner?1.6:-.6-phase*.15)),sharp:false});
    }
    const spans=nodes.map((a,i)=>{
      const prev=nodes[(i+nodes.length-1)%nodes.length],b=nodes[(i+1)%nodes.length],next=nodes[(i+2)%nodes.length];
      const c1=a.p.map((x,k)=>x+(a.sharp?b.p[k]-x:b.p[k]-prev.p[k])*(a.sharp?.24:.18));
      const c2=b.p.map((x,k)=>x-(b.sharp?x-a.p[k]:next.p[k]-a.p[k])*(b.sharp?.24:.18));
      return {curve:true,a:a.p,b:c1,c:c2,d:b.p,cuspEnd:b.sharp};
    });
    return {inner,paths:[pathFromSpans(spans)]};
  }

  const pixelPoints=(cells,n)=>[...cells].map(k=>{const [i,j]=k.split(',').map(Number);return [CX+(i-(n-1)/2)*PITCH,CY+(j-(n-1)/2)*PITCH];});

  function layoutFor(n,shape,white){
    const support=baseCells(n,shape),r=(n-1)/2;
    // White is a fixed stencil on the 9x9 reserve. It must not move its holes
    // when blue grows, otherwise an unchanged white dial erases existing loops.
    if(white<60){
      const stencil=hollow(baseCells(9,'octagon'),9,white),cells=new Set(),removed=[];
      for(const k of support){const[i,j]=k.split(',').map(Number);
        if(stencil.cells.has(key(i-r+4,j-r+4)))cells.add(k);
        else removed.push([CX+(i-r)*PITCH,CY+(j-r)*PITCH]);
      }
      return {cells,removed,stage:stencil.stage,label:stencil.label,n,shape,points:pixelPoints(cells,n),framePaths:[],framePoints:[]};
    }
    // Reserve the same moat from the start. Blue grows the core first, then
    // adds the detached frame; it never trades existing core loops for a frame.
    const coreN=Math.min(5,n),coreShape=coreN>=5?'octagon':'full',cr=(coreN-1)/2;
    const allowedCore=baseCells(5,'octagon'),stage=white>=85?7:6;
    if(stage===7)allowedCore.delete(key(2,2));
    const cells=new Set(),rim=new Set(),removed=[];
    for(const k of support){const[i,j]=k.split(',').map(Number),x=i-r,y=j-r;
      if(Math.max(Math.abs(x),Math.abs(y))===4)rim.add(k);
      else if(allowedCore.has(key(x+2,y+2)))cells.add(key(x+cr,y+cr));
      else removed.push([CX+x*PITCH,CY+y*PITCH]);
    }
    const framePaths=curves(closedWalks(rim,n,new Map()),n,.63),framePoints=pixelPoints(rim,n),corePoints=pixelPoints(cells,coreN);
    return {cells,n:coreN,shape:coreShape,points:[...framePoints,...corePoints],framePaths,framePoints,removed,stage,
      label:stage===7?'Cadre détaché · cœur ajouré':'Cadre détaché · marge noire'};
  }

  function route(layout,family,phase){
    const {n,shape,cells}=layout;let routed=cells,decorations=[],ornament='';
    if(family===7&&shape==='octagon'&&n>=5){const p=petalCorners(cells,n,phase);routed=p.remaining;decorations=p.paths;ornament=decorations.length?'petals':'';}
    if(family===9&&shape==='octagon'&&n>=5){const p=scallopedFrame(cells,n,phase);if(p){routed=p.inner;decorations=p.paths;ornament='scallops';}}
    const plan=gateProgram(routed,n,family,phase);
    // Reopen joined corner returns around white-control holes. Concentric joins
    // made the rejected cushion/clover voids. Split returns around real dots
    // stay intact, retaining the drops, pearls and variety of the other rules.
    for(const g of internalGates(routed,n)){
      if(plan.states.get(key(g.x,g.y))!==(g.h?1:2))continue;
      if(layout.removed.some(([x,y])=>{
        const dx=Math.abs(g.X-(x-CX)/PITCH),dy=Math.abs(g.Y-(y-CY)/PITCH);
        return dx>0&&dy>0&&eq(dx+dy,1.5);
      }))plan.states.delete(key(g.x,g.y));
    }
    const walks=closedWalks(routed,n,plan.states);
    const tips=family===8&&n>=3?(phase>=3?2:1):0;
    const paths=curves(walks,n,.63,[CX,CY],tips).concat(decorations);
    const topology=[...routed].sort().join(';')+'|'+[...plan.states].sort().map(([k,s])=>k+':'+s).join(';')+'|'+ornament+'|'+tips;
    return {family,phase,name:plan.states.size||ornament||tips?FAMILIES[family]:'Entrelacs réguliers',paths,topology,activeGates:plan.states.size,segments:walks.reduce((sum,l)=>sum+l.length,0),routedPoints:routed.size,ornamentPaths:decorations.length};
  }

  // Alternating whole gestures avoids spending the first half of green on
  // almost the same woven mesh. These are rules, not stored drawing contours.
  // Couronnes nouées (family 2) is deliberately excluded: its concentric joins
  // produced the ornamental, lobed contours rejected in the review.
  const RECIPES=[[0,0],[6,3],[3,7],[7,3],[9,5],[4,7],[5,7],[8,5],[1,7],[11,0],[10,5],
    [0,5],[6,7],[3,0],[4,0],[1,3],[5,3],[8,0],[0,7],[10,0],[3,3],[4,3],[5,0]];
  function strokeSignature(paths){
    const bins=new Set();
    for(const path of paths)for(const s of path.spans)for(let i=0;i<8;i++){
      const t=i/8,u=1-t,p=s.curve?s.a.map((v,k)=>u*u*u*v+3*u*u*t*s.b[k]+3*u*t*t*s.c[k]+t*t*t*s.d[k]):s.a.map((v,k)=>v+(s.d[k]-v)*t);
      bins.add(Math.round(p[0]/2)+160*Math.round(p[1]/2));
    }
    return bins;
  }
  function strokeDistance(a,b){
    let common=0;for(const p of a)if(b.has(p))common++;
    const union=a.size+b.size-common;return union?1-common/union:0;
  }
  const catalogCache=new Map();
  function catalogue(blue,white){
    const support=supportForBlue(blue),layout=layoutFor(support.n,support.shape,white);
    const cacheKey=support.n+'|'+support.shape+'|'+layout.stage;
    if(catalogCache.has(cacheKey))return catalogCache.get(cacheKey);
    const entries=[],topologies=new Set();
    for(const [family,phase]of RECIPES){
      if((family===7||family===9)&&(layout.shape!=='octagon'||layout.n<5))continue;
      if(family===8&&layout.n<3)continue;
      const candidate=route(layout,family,phase);
      if(topologies.has(candidate.topology))continue;topologies.add(candidate.topology);
      const signature=strokeSignature(candidate.paths);
      // Filter the visible result as well as its graph. The fixed outer frame
      // is excluded here so it does not hide meaningful changes in a small core.
      if(entries.some(e=>strokeDistance(e.signature,signature)<.08))continue;
      entries.push({...candidate,signature});
    }
    const result={...support,layout,entries};
    if(catalogCache.size>=24)catalogCache.delete(catalogCache.keys().next().value);
    catalogCache.set(cacheKey,result);return result;
  }
  function greenFor(blue,white,family,phase=3){
    const {entries}=catalogue(blue,white);let best=0,distance=Infinity;
    entries.forEach((e,i)=>{const d=(e.family===family?0:100)+Math.abs(e.phase-phase);if(d<distance){best=i;distance=d;}});
    return best===0?-100:best===entries.length-1?100:Math.round(-100+(best+.5)*201/entries.length);
  }

  function generate(input={}){
    const blue=clamp(input.blue??100,-100,100),green=clamp(input.green??-100,-100,100),white=clamp(input.white??100,-100,100),red=clamp(input.red??-100,-100,100);
    const {n,shape,label,layout,entries}=catalogue(blue,white);
    const variation=Math.min(entries.length-1,Math.floor((green+100)*entries.length/201)),selected=entries[variation];
    const paths=[...selected.paths,...layout.framePaths],satellitePaths=[],satellitePoints=[];
    if(input.satellites&&n>=5){
      const side=baseCells(3,'diamond'),walks=closedWalks(side,3,gateProgram(side,3,layout.stage%6,layout.stage).states);
      for(const x of [32,288]){
        satellitePaths.push(...curves(walks,3,.63,[x,CY]));
        satellitePoints.push(...[...side].map(k=>{const [i,j]=k.split(',').map(Number);return [x+(i-1)*16,CY+(j-1)*16];}));
      }
    }
    return {n,shape,supportLabel:label,blue,green,white,red,paths,points:layout.points,satellitePaths,satellitePoints,removed:layout.removed,
      family:n===1?'Goutte':selected.name,familyIndex:selected.family,phase:selected.phase,space:layout.label,spaceStage:layout.stage,
      variation:variation+1,variationCount:entries.length,framePaths:layout.framePaths,interiorPaths:selected.paths,
      width:1.65,halo:Math.pow((red+100)/200,1.7),roundness:.63,topology:n+'|'+shape+'|'+layout.stage+'|'+selected.topology,
      activeGates:selected.activeGates,loops:paths.length,segments:selected.segments,routedPoints:selected.routedPoints,
      ornamentPaths:selected.ornamentPaths+layout.framePaths.length,pitch:PITCH,center:[CX,CY]};
  }
  const api={generate,FAMILIES,SUPPORTS,supportForBlue,blueFor,greenFor,catalogue,strokeDistance,baseCells,hollow,internalGates,gateProgram,closedWalks,curves,winding};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.KolamGenerator=api;
})(typeof globalThis!=='undefined'?globalThis:this);
