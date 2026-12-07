// Detachment is a two-stage operation: close links, then open symmetric spaces.
function detachmentRegion(g,i,j){
 const x=(2*i+1-g.cw)/Math.max(1,g.cw-1),y=(2*j+1-g.ch)/Math.max(1,g.ch-1),a=Math.abs(x),b=Math.abs(y);
 if(Math.max(a,b)<=.401)return 0;
 if(Math.abs(a-b)<.000001)return 5+(x>0?1:0)+(y>0?2:0);
 return b>a?(y<0?1:3):(x<0?4:2);
}
function openDetachmentSpaces(g,amount){
 if(amount<=40)return;
 const target={...g,cells:g.cells.slice()};referenceMask(target,7);
 const orbs=cellOrbits(g).filter(o=>o.every(k=>g.cells[k]&&!target.cells[k]));
 // First clear the belt around the core, then the outer corners.
 orbs.sort((a,b)=>{const score=o=>o.reduce((s,k)=>s+Math.abs(Math.max(Math.abs(2*(k%g.cw)+1-g.cw)/Math.max(1,g.cw-1),Math.abs(2*Math.floor(k/g.cw)+1-g.ch)/Math.max(1,g.ch-1))-.58),0)/o.length;return score(a)-score(b)||a[0]-b[0];});
 const total=orbs.reduce((n,o)=>n+o.length,0),budget=Math.round(total*(amount-40)/60);let removed=0;
 for(const o of orbs)if(removed+o.length<=budget&&g.cells.reduce((a,b)=>a+b,0)>o.length){o.forEach(k=>g.cells[k]=0);removed+=o.length;}
}
function closeDetachmentLinks(g,s,amount,symmetry){
 if(amount<=0)return 0;
 const between=(x,y)=>{let a,b;if(x%2===0){a=[x/2-1,(y-1)/2];b=[x/2,(y-1)/2];}else{a=[(x-1)/2,y/2-1];b=[(x-1)/2,y/2];}return detachmentRegion(g,...a)!==detachmentRegion(g,...b);};
 const groups=patternOrbits(g,symmetry).filter(o=>o.every(([k])=>between(k%(g.W+1),Math.floor(k/(g.W+1)))));
 const count=Math.round(groups.length*Math.min(1,amount/40));let changed=0;
 for(const o of groups.slice(0,count)){const x=o[0][0]%(g.W+1),before=o.map(([k])=>s[k]);setOrbit(s,o,splitState(x));if(!keepsBraids(g,s)){o.forEach(([k],i)=>s[k]=before[i]);continue;}changed+=before.filter(q=>q===CROSS).length;}return changed;
}
