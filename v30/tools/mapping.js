/* M1 reference: crossings locked, three visual controls plus red family. */
const MATRIX_STEPS=Array.from({length:8},(_,i)=>[i+3,i+3]);
const TRACES=['Tressage','Gouttes','Rubans','Nœuds','Rotation'];
const COMPOSITIONS=['Centre','Cadre','Ornements','Losange'];
const FAMILIES=COMPOSITIONS.map(name=>({name,home:4}));
const MAPPINGS=[{id:'M2',name:'Tracé + composition',route:[0,1,2,3]}];
function anchored(x,lo,mid,hi){return x<0?mid+(mid-lo)*x/100:mid+(hi-mid)*x/100;}
function organicLifetime(){return 5;}
function choice(v,n){return Math.min(n-1,Math.floor((v+100)*n/200));}
// A common 14 px lattice: odd sizes add outer rows without shifting old dots.
function matrixLimit(composition=0){return composition===3?7:9;}
function matrixSizes(composition=0){return composition===3?[3,5,7]:[3,5,7,9];}
function matrixStage(blue,composition=0){const last=matrixSizes(composition).length-1;return Math.max(0,Math.min(last+2,Math.round(anchored(blue,0,Math.min(2,last),last+2))));}
function matrixStep(blue,composition=0){const sizes=matrixSizes(composition);return sizes[Math.min(sizes.length-1,matrixStage(blue,composition))]-3;}
function satelliteSize(blue,composition=0){const beyond=matrixStage(blue,composition)-(matrixSizes(composition).length-1);return beyond>=2?5:beyond===1?3:0;}
function matrixLabel(blue,composition=0){const n=matrixStep(blue,composition)+3,m=satelliteSize(blue,composition);return n+' × '+n+(m?' + satellites':'');}
function visualSettings(v){
 const composition=choice(v[3],COMPOSITIONS.length),traced=choice(v[1],5);
 return [matrixStep(v[0],composition),0,0,0,composition===2?100:0,0,traced===4?5:4,0,composition===1?9:composition===3?10:0,(100-v[2])*.44,0,composition,traced,satelliteSize(v[0],composition)];
}
function applyDensity(g,value){
 if(!value)return;const adding=value<0,orbs=cellOrbits(g).filter(o=>o.every(k=>Boolean(g.cells[k])!==adding));
 orbs.sort((a,b)=>{const d=o=>o.reduce((sum,k)=>sum+Math.hypot(k%g.cw-(g.cw-1)/2,Math.floor(k/g.cw)-(g.ch-1)/2),0)/o.length;return adding?d(a)-d(b):d(b)-d(a);});
 const total=orbs.reduce((n,o)=>n+o.length,0),budget=Math.round(total*Math.abs(value)/100);let used=0;
 for(const o of orbs){if(used+o.length>budget)continue;const central=o.some(k=>Math.abs(k%g.cw-(g.cw-1)/2)<=1&&Math.abs(Math.floor(k/g.cw)-(g.ch-1)/2)<=1);if(!adding&&central)continue;o.forEach(k=>g.cells[k]=adding?1:0);used+=o.length;}
}
