/* Neighbouring settings edit complete symmetry orbits. No random rerolls.
 * Cache topology only; curves, coverage and dot clearance are still validated. */
const routeBankCache=new Map();
function routeBank(g,base,ranked,symmetry,family){
 const key=[g.cw,g.ch,family,...g.cells].join(',');if(routeBankCache.has(key))return routeBankCache.get(key);
 const state=base.slice(),signature=s=>Array.from(s).join(''),original=signature(base),seen=new Set([original]),states=[state.slice()],unique=[original],order=ranked.map(({orb})=>orb);
 let last=-1;
 const valid=()=>keepsBraids(g,state)&&!looseRings(trace(g,state)).length;
 function toggled(orb){const [x]=[orb[0][0]%(g.W+1)];setOrbit(state,orb,state[orb[0][0]]===CROSS?splitState(x):CROSS);}
 for(let step=1;step<=40;step++){
  let chosen=null;
  // Walk locally through the orbit ordering that defines this family.
  const candidates=order.map((orb,i)=>({orb,i,score:Math.abs(i-(step*3+family)%Math.max(1,order.length))+.15*i})).sort((a,b)=>a.score-b.score);
  for(const candidate of candidates){
   toggled(candidate.orb);const sig=signature(state);
   if(!seen.has(sig)&&valid()){chosen={...candidate,sig};break;}toggled(candidate.orb);
  }
  // Small/sparse grids can run out of unseen neighbours: prefer a valid local
  // change over inventing a wave, a loose ring or a broken symmetry.
  if(!chosen)for(const candidate of candidates){if(candidate.i===last&&candidates.length>1)continue;toggled(candidate.orb);if(valid()){chosen={...candidate,sig:signature(state)};break;}toggled(candidate.orb);}
  if(chosen){last=chosen.i;if(!seen.has(chosen.sig)){seen.add(chosen.sig);unique.push(chosen.sig);}}
  states.push(state.slice());
 }
 const bank={states,unique};if(routeBankCache.size>=48)routeBankCache.delete(routeBankCache.keys().next().value);routeBankCache.set(key,bank);return bank;
}
