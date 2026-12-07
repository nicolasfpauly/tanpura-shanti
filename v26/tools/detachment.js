// Peel complete symmetry groups from the outside toward five coherent ornaments.
function maskComponents(g,value=1){
 const seen=new Set(),out=[];
 for(let k=0;k<g.cells.length;k++)if(g.cells[k]===value&&!seen.has(k)){
  const group=[],stack=[k];seen.add(k);let edge=false;
  while(stack.length){const q=stack.pop(),x=q%g.cw,y=Math.floor(q/g.cw);group.push(q);if(x===0||y===0||x===g.cw-1||y===g.ch-1)edge=true;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,id=yy*g.cw+xx;if(xx>=0&&yy>=0&&xx<g.cw&&yy<g.ch&&g.cells[id]===value&&!seen.has(id)){seen.add(id);stack.push(id);}}}
  out.push({group,edge});
 }return out;
}
function tidyMask(g){
 // A one-dot island inevitably draws an isolated circle. Remove it symmetrically.
 const singles=maskComponents(g).filter(c=>c.group.length===1);
 if(singles.length<g.cells.reduce((a,b)=>a+b,0))singles.forEach(c=>g.cells[c.group[0]]=0);
 else if(singles.length){for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++)g.cells[j*g.cw+i]=(Math.abs(i-(g.cw-1)/2)<=1&&Math.abs(j-(g.ch-1)/2)<=1)?1:0;}

}
function openDetachmentSpaces(g,amount){
 if(amount<=0)return;
 const target={...g,cells:g.cells.slice()};referenceMask(target,7);
 const targets=[];for(let k=0;k<target.cells.length;k++)if(target.cells[k])targets.push([k%g.cw,Math.floor(k/g.cw)]);
 const distance=k=>Math.min(...targets.map(([x,y])=>Math.abs(x-k%g.cw)+Math.abs(y-Math.floor(k/g.cw))));
 const orbs=cellOrbits(g).filter(o=>o.every(k=>g.cells[k]&&!target.cells[k])).map(o=>({o,score:o.reduce((a,k)=>a+distance(k),0)/o.length})).sort((a,b)=>b.score-a.score||a.o[0]-b.o[0]);
 const total=orbs.reduce((n,{o})=>n+o.length,0),budget=Math.round(total*amount/100);let removed=0;
 for(const {o} of orbs){if(removed+o.length>budget)continue;o.forEach(k=>g.cells[k]=0);const comps=maskComponents(g);if(!comps.length||comps.some(c=>c.group.length<3)){o.forEach(k=>g.cells[k]=1);continue;}removed+=o.length;}
}
function closeDetachmentLinks(){return 0;}
function looseRings(loops){return loops.filter(l=>l.length<=8&&l.every(p=>p[2]!==CROSS));}
function reconnectLooseRings(g,s,symmetry){
 const groups=patternOrbits(g,symmetry),byGate=new Map();for(const o of groups)for(const [k]of o)byGate.set(k,o);
 let repaired=0;
 for(let step=0;step<groups.length;step++){
  const loose=looseRings(trace(g,s));if(!loose.length)break;
  const candidates=new Map();for(const loop of loose)for(const [x,y]of loop){const k=idx(g,x,y),o=byGate.get(k);if(o&&s[k]!==CROSS)candidates.set(o[0][0],o);}
  if(!candidates.size)break;
  // Reopen complete symmetric groups, attaching each loose ring to the braid.
  const best=[...candidates.values()].sort((a,b)=>a.length-b.length||a[0][0]-b[0][0])[0];setOrbit(s,best,CROSS);repaired++;
 }return repaired;
}
