/* Keep the interior mask independent of the frame control. Peripheral groups
 * are added symmetrically; a one-dot island is never retained. */
function buildFrame(g,control){
 const r=(g.cw-1)/2,inner=Math.max(1,r-2),t=Math.max(0,Math.min(1,(control+100)/200));
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++){
  const x=Math.abs(i-r),y=Math.abs(j-r),edge=Math.max(x,y),along=Math.min(x,y);
  const core=edge<=inner,outer=edge===r&&t>.14&&along<=Math.max(1,Math.floor((t-.14)/.68*r)),bridge=edge===r-1&&along<=1&&t>.76;
  g.cells[j*g.cw+i]=(core||outer||bridge)?1:0;
 }
 tidyMask(g);
 return t<.14?'Centre nu':t<.45?'Cadre ouvert':t<.77?'Cadre tressé':'Cadre relié';
}
