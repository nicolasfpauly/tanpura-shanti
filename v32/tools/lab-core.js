/* Mapping: signed amounts, zero-anchored curves, additive routes, bounded outputs. */
const SOURCE_NAMES=['Bleu','Vert','Blanc','Rouge'];
const DEST_NAMES=['Excitation','Harmoniques','Résonance','Matrice','Tracé','Évidement','Composition','Durée des traînées'];
const DEST_SHORT=['Excitation','Harmoniques','Résonance','Matrice','Tracé','Évidement','Compo.','Traînées'];
const CURVES={linear:'Linéaire',soft:'Douce au centre',edge:'Aux extrêmes'};
const bounded=(v,lo=-100,hi=100)=>Math.max(lo,Math.min(hi,v));
function directBank(name){
 const weights=Array.from({length:4},()=>Array(8).fill(0)),curves=Array.from({length:4},()=>Array(8).fill('linear'));
 [[0,0,100],[0,3,100],[1,1,100],[1,4,100],[2,2,100],[2,5,-100],[3,6,100]].forEach(([r,c,v])=>weights[r][c]=v);
 return {name,weights,curves,bases:Array(8).fill(0)};
}
function organicBank(){const b=directBank('Organique');b.weights[2][7]=60;b.curves[1][1]='soft';b.curves[2][7]='soft';return b;}
function cleanBank(b,fallback){
 if(!b||!Array.isArray(b.weights)||b.weights.length!==4)return fallback;
 const out=directBank(typeof b.name==='string'?b.name.slice(0,28):fallback.name);
 for(let r=0;r<4;r++)for(let c=0;c<8;c++){
  out.weights[r][c]=Number.isFinite(b.weights[r]?.[c])?Math.round(bounded(b.weights[r][c])):fallback.weights[r][c];
  out.curves[r][c]=Object.hasOwn(CURVES,b.curves?.[r]?.[c])?b.curves[r][c]:'linear';
 }
 out.bases=Array.from({length:8},(_,c)=>Number.isFinite(b.bases?.[c])?Math.round(bounded(b.bases[c])):0);return out;
}
function shaped(v,curve){
 const sign=Math.sign(v),x=Math.abs(v)/100;
 if(curve==='soft')return sign*x*x*x*100;
 if(curve==='edge'){const t=bounded((x-.4)/.6,0,1);return sign*t*t*(3-2*t)*100;}
 return v;
}
function route(bank,source,soloIndex=-1){
 return bank.bases.map((base,c)=>bounded(base+source.reduce((sum,v,r)=>sum+(soloIndex<0||soloIndex===r?shaped(v,bank.curves[r][c])*bank.weights[r][c]/100:0),0)));
}
let banks=[directBank('Direct'),organicBank()],activeBank=0,solo=-1,selected=[0,0],outputs=Array(8).fill(0),selectorStates=[2,0];
function stepped(value,n,slot,force=false){
 let state=selectorStates[slot];if(force||!Number.isInteger(state))state=choice(value,n);
 else{
  while(state<n-1&&value>=-100+(state+1)*200/n+2)state++;
  while(state>0&&value< -100+state*200/n-2)state--;
 }
 selectorStates[slot]=state;return -100+(state+.5)*200/n;
}
function evaluateMapping(force=false){
 outputs=route(banks[activeBank],values,solo);
 outputs[4]=stepped(outputs[4],5,0,force);outputs[6]=stepped(outputs[6],4,1,force);
}
function mappedVisual(){return [outputs[3],outputs[4],-outputs[5],outputs[6]];}
function trailSettings(){const v=outputs[7]/100,factor=v<0?1+.6*v:1+1.5*v;return {hold:1.4*factor,release:1.8*factor,total:3.2*factor};}
function signed(v){const n=Math.round(v);return (n>0?'+':'')+n;}
