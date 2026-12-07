// Explicit transcriptions and constrained split-mirror families.
function referenceMask(g,kind){
 const N=kind===7?11:7;
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++){
  const x=Math.round(i*(N-1)/(g.cw-1)),y=Math.round(j*(N-1)/(g.ch-1));let on;
  if(kind===7){
   const core=x>=3&&x<=7&&y>=3&&y<=7&&!([3,7].includes(x)&&[3,7].includes(y));
   const top=(y===0&&x===5)||(y===1&&x>=3&&x<=7)||(y===2&&[3,7].includes(x));
   const bottom=(y===10&&x===5)||(y===9&&x>=3&&x<=7)||(y===8&&[3,7].includes(x));
   const left=(x===0&&y===5)||(x===1&&y>=3&&y<=7)||(x===2&&[3,7].includes(y));
   const right=(x===10&&y===5)||(x===9&&y>=3&&y<=7)||(x===8&&[3,7].includes(y));on=core||top||bottom||left||right;
  }else on=(y===0||y===6)?x===3:y===3?true:x>=1&&x<=5;
  if(kind===5&&on&&[[1,2],[4,1],[5,4],[2,5]].some(([xx,yy])=>xx===x&&yy===y))on=false;
  g.cells[j*g.cw+i]=on?1:0;
 }
}
function splitState(x){return x%2===0?V:H;}
function keepsBraids(g,s){
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++)if(hasCell(g,i,j)){
  const x=2*i+1,y=2*j+1;if(![[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([xx,yy])=>{const sidesHere=sides(g,xx,yy);return sidesHere[0]&&sidesHere[1]&&s[idx(g,xx,yy)]===CROSS;}))return false;
 }return true;
}
function referenceGates(g,kind){
 const map=new Map();
 if(g.cw===7&&g.ch===7){
  if(kind===5){
   // A rotating chain of paired drops; four turns of one L-shaped group.
   const start=[[4,3],[4,5],[3,8],[5,8]];
   for(const [x,y] of start)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);if(sides(g,xx,yy).every(Boolean))map.set(idx(g,xx,yy),splitState(xx));}
  }else{
   for(const y of [5,9])for(const x of [4,6,8,10])map.set(idx(g,x,y),V);
   for(const y of [6,8])for(const x of [3,7,11])map.set(idx(g,x,y),H);
  }
 }return map;
}
