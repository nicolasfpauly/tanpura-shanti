const MAPPINGS=[
 {id:'M1',name:'Évidement + détachement inversés',route:[0,1,2,3],signs:[1,1,-1,-1]},
 {id:'M2',name:'Attaque → gouttes',route:[2,0,1,3]},
 {id:'M3',name:'Résonance → taille',route:[3,1,0,2]},
 {id:'M4',name:'Jawari → séparation',route:[2,3,0,1]},
 {id:'M5',name:'Organique inversé',route:[1,0,2,3],organic:true}
];
const FAMILIES=[{name:'Gouttes',n:7,avoid:32,detach:0,layout:4,arrange:4},{name:'Rotation',n:7,avoid:36,detach:0,layout:5,arrange:5},{name:'Ornements',n:11,avoid:0,detach:100,layout:0,arrange:4}];
function anchored(x,lo,mid,hi){return x<0?mid+(mid-lo)*x/100:mid+(hi-mid)*x/100;}
function sonicEdge(bipolar){const x=Math.max(0,Math.min(1,(Math.abs(bipolar)/100-.35)/.65));return x*x*(3-2*x);}
function resonanceResponse(resonance){return .45*Math.abs(resonance)/100+.55*sonicEdge(resonance);}
function organicLifetime(resonance){return 1.5+8.5*resonanceResponse(resonance);}
function visualSettings(audioValues,family,mapping=0){
 if(MAPPINGS[mapping].organic){
  const f=FAMILIES[family],jaw=audioValues[0],depth=.25*Math.abs(jaw)/100+.75*sonicEdge(jaw);
  const n=Math.round(anchored(audioValues[1],3,f.n,12)),avoid=Math.round(f.avoid+depth*((jaw<0?72:64)-f.avoid));
  const variation=Math.abs(jaw)<8?0:Math.min(15,1+Math.floor(depth*14));
  const format=n>f.n?Math.min(65,(n-f.n)*13):0;
  return [n,format,avoid,0,f.detach,0,f.arrange,variation,f.layout,-audioValues[2],1];
 }
 const values=MAPPINGS[mapping].route.map((i,j)=>audioValues[i]*(MAPPINGS[mapping].signs?.[j]??1));
 const f=FAMILIES[family],n=Math.round(anchored(values[0],3,f.n,12)),avoid=Math.round(anchored(values[1],0,f.avoid,100));
 const detach=Math.round(anchored(values[3],0,f.detach,100)),variation=values[1]===0?0:Math.min(15,Math.floor(Math.abs(values[1])/7));
 // Tension is fixed, format follows the available rectangular screen at large matrices.
 const format=n>f.n?Math.min(65,(n-f.n)*13):0;
 return [n,format,avoid,0,detach,0,f.arrange,variation,f.layout,values[2]];
}
function applyDensity(g,value){
 if(!value)return;const adding=value<0,orbs=cellOrbits(g).filter(o=>o.every(k=>Boolean(g.cells[k])!==adding));
 orbs.sort((a,b)=>{const d=o=>o.reduce((sum,k)=>sum+Math.hypot(k%g.cw-(g.cw-1)/2,Math.floor(k/g.cw)-(g.ch-1)/2),0)/o.length;return adding?d(a)-d(b):d(b)-d(a);});
 const total=orbs.reduce((n,o)=>n+o.length,0),budget=Math.round(total*Math.abs(value)/100);let used=0;
 for(const o of orbs){if(used+o.length>budget)continue;const central=o.some(k=>Math.abs(k%g.cw-(g.cw-1)/2)<=1&&Math.abs(Math.floor(k/g.cw)-(g.ch-1)/2)<=1);if(!adding&&central)continue;o.forEach(k=>g.cells[k]=adding?1:0);used+=o.length;}
}
