const cellButtons=[],destinationOutputs=[];
function labelDestination(c){
 if(c===3)return matrixLabel(outputs[3],family);
 if(c===4)return TRACES[selectorStates[0]];
 if(c===5)return Math.round((outputs[5]+100)*.44)+' %';
 if(c===6)return COMPOSITIONS[family];
 if(c===7)return trailSettings().total.toFixed(1)+' s';
 return signed(outputs[c]);
}
function buildMatrix(){
 [[0,1,2],[3,4,5,6,7]].forEach((columns,group)=>{
  const table=document.createElement('table');table.className='routing-table';table.setAttribute('aria-label',group?'Matrice visuelle':'Matrice audio');
  const caption=document.createElement('caption');caption.textContent=group?'Visuel':'Audio';table.append(caption);
  const head=document.createElement('thead'),tr=document.createElement('tr');tr.innerHTML='<th scope="col">Potard</th>';
  for(const c of columns){const th=document.createElement('th');th.scope='col';th.textContent=DEST_SHORT[c];th.dataset.tooltip=DEST_NAMES[c];tr.append(th);}head.append(tr);table.append(head);
  const body=document.createElement('tbody');
  SOURCE_NAMES.forEach((name,r)=>{
   const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=name;th.style.color=colors[r];row.append(th);
   for(const c of columns){const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.dataset.cell=r+','+c;
    button.onclick=()=>{selected=[r,c];refreshLab();};td.append(button);row.append(td);cellButtons.push({button,r,c});}
   body.append(row);
  });table.append(body);
  const foot=document.createElement('tfoot'),row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent='Sortie';row.append(th);
  for(const c of columns){const td=document.createElement('td'),output=document.createElement('output');td.append(output);row.append(td);destinationOutputs.push({c,output});}
  foot.append(row);table.append(foot);q('[data-matrix-panels]').append(table);
 });
}
function refreshLab(){
 const bank=banks[activeBank],[r,c]=selected;
 cellButtons.forEach(({button,r:rr,c:cc})=>{
  const amount=bank.weights[rr][cc];button.textContent=amount?signed(amount):'—';button.setAttribute('aria-pressed',String(rr===r&&cc===c));
  button.classList.toggle('linked',!!amount);button.classList.toggle('muted-row',solo>=0&&solo!==rr);
  button.setAttribute('aria-label',SOURCE_NAMES[rr]+' vers '+DEST_NAMES[cc]+' : '+signed(amount));
  button.dataset.tooltip=SOURCE_NAMES[rr]+' → '+DEST_NAMES[cc]+' · '+signed(amount)+' · '+CURVES[bank.curves[rr][cc]];
 });
 destinationOutputs.forEach(({c,output})=>output.textContent=labelDestination(c));
 q('[data-link-title]').textContent=SOURCE_NAMES[r]+' → '+DEST_NAMES[c];
 q('[data-amount]').value=bank.weights[r][c];q('[data-amount-value]').textContent=signed(bank.weights[r][c]);q('[data-curve]').value=bank.curves[r][c];
 q('[data-rest]').value=bank.bases[c];q('[data-rest-value]').textContent=signed(bank.bases[c]);q('[data-rest-label]').textContent='Repos de « '+DEST_NAMES[c]+' »';
 q('[data-name]').value=bank.name;
 qAll('[data-bank]').forEach(b=>{const i=+b.dataset.bank;b.textContent=(i?'B':'A')+' · '+banks[i].name;b.setAttribute('aria-pressed',String(i===activeBank));});
 q('[data-copy]').textContent='Copier '+(activeBank?'B vers A':'A vers B');
 q('[data-solo-status]').textContent=solo<0?'Tous les potards':'Solo '+SOURCE_NAMES[solo]+' · autres au centre';
 q('[data-clear-solo]').hidden=solo<0;
 q('[data-saturation]').textContent=routeUnclamped().some(v=>Math.abs(v)>100.01)?'Une destination atteint sa limite ±100.':'';
 inputs.forEach(({box,input,out,small},i)=>{
  input.value=values[i];out.textContent=signed(values[i]);small.textContent=solo>=0&&solo!==i?'Au centre en Solo':SOURCE_NAMES[i];
  box.classList.toggle('muted-control',solo>=0&&solo!==i);box.style.setProperty('--angle',values[i]*1.35+'deg');
  box.querySelector('[data-solo]').setAttribute('aria-pressed',String(solo===i));
 });
 root.dataset.activeBank=activeBank?'B':'A';root.dataset.solo=String(solo);root.dataset.outputs=JSON.stringify(outputs.map(v=>+v.toFixed(4)));root.dataset.selectedCell=selected.join(',');
 root.dataset.mappingName=bank.name;root.dataset.trailLifetime=trailSettings().total.toFixed(3);
}
function routeUnclamped(){const b=banks[activeBank];return b.bases.map((base,c)=>base+values.reduce((s,v,r)=>s+(solo<0||r===solo?shaped(v,b.curves[r][c])*b.weights[r][c]/100:0),0));}
buildMatrix();
qAll('[data-bank]').forEach(b=>b.onclick=()=>{activeBank=+b.dataset.bank;sync(true,true);save();});
q('[data-copy]').onclick=()=>{const other=1-activeBank;banks[other]=JSON.parse(JSON.stringify(banks[activeBank]));banks[other].name='Copie '+banks[activeBank].name;refreshLab();save();};
q('[data-name]').oninput=e=>{banks[activeBank].name=e.target.value.slice(0,28);refreshLab();save();};
q('[data-amount]').oninput=e=>{banks[activeBank].weights[selected[0]][selected[1]]=+e.target.value;sync();save();};
q('[data-curve]').onchange=e=>{banks[activeBank].curves[selected[0]][selected[1]]=e.target.value;sync();save();};
q('[data-rest]').oninput=e=>{banks[activeBank].bases[selected[1]]=+e.target.value;sync();save();};
q('[data-unlink]').onclick=()=>{banks[activeBank].weights[selected[0]][selected[1]]=0;sync();save();};
q('[data-invert]').onclick=()=>{banks[activeBank].weights[selected[0]][selected[1]]*=-1;sync();save();};
q('[data-clear-solo]').onclick=()=>{solo=-1;sync(true,true);save();};
