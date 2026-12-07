/* M1 reference: crossings locked, three visual controls plus red family. */
const MATRIX_STEPS=[[3,3],[4,4],[5,5],[6,6],[7,7],[8,7],[8,8],[10,7],[10,8],[12,7],[12,8],[10,10],[12,10],[14,10],[16,10],[18,10],[20,10]];
const FAMILIES=[{name:'Gouttes',home:4,layout:4,arrange:4},{name:'Rotation',home:4,layout:5,arrange:5},{name:'Ornements',home:9,layout:0,arrange:4}];
const MAPPINGS=[{id:'M1',name:'Croisements conservés',route:[0,1,2,3]}];
function anchored(x,lo,mid,hi){return x<0?mid+(mid-lo)*x/100:mid+(hi-mid)*x/100;}
function sonicEdge(b){const x=Math.max(0,Math.min(1,(Math.abs(b)/100-.35)/.65));return x*x*(3-2*x);}
function resonanceResponse(b){return .45*Math.abs(b)/100+.55*sonicEdge(b);}
function organicLifetime(){return 5;}
function matrixStep(blue,family){return Math.max(0,Math.min(16,Math.round(anchored(blue,0,FAMILIES[family].home,16))));}
function visualSettings(v,family){
 const f=FAMILIES[family],step=matrixStep(v[0],family),detach=Math.round(family===2?50+(100-v[1])*.25:(100-v[1])*.5);
 return [step,0,0,0,detach,0,f.arrange,0,f.layout,-v[2]*.88,0];
}
function applyDensity(g,value){
 if(!value)return;const adding=value<0,orbs=cellOrbits(g).filter(o=>o.every(k=>Boolean(g.cells[k])!==adding));
 orbs.sort((a,b)=>{const d=o=>o.reduce((sum,k)=>sum+Math.hypot(k%g.cw-(g.cw-1)/2,Math.floor(k/g.cw)-(g.ch-1)/2),0)/o.length;return adding?d(a)-d(b):d(b)-d(a);});
 const total=orbs.reduce((n,o)=>n+o.length,0),budget=Math.round(total*Math.abs(value)/100);let used=0;
 for(const o of orbs){if(used+o.length>budget)continue;const central=o.some(k=>Math.abs(k%g.cw-(g.cw-1)/2)<=1&&Math.abs(Math.floor(k/g.cw)-(g.ch-1)/2)<=1);if(!adding&&central)continue;o.forEach(k=>g.cells[k]=adding?1:0);used+=o.length;}
}
