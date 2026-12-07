const inputs=SOURCE_NAMES.map((name,i)=>{
 const box=document.createElement('div');box.className='control';box.style.setProperty('--knob',colors[i]);
 const label=document.createElement('label');label.htmlFor='tanpura-v32-pot-'+i;label.textContent=name;
 const small=document.createElement('small');small.textContent=name;
 const knob=document.createElement('span');knob.className='knob cursor-interaction';knob.setAttribute('aria-hidden','true');
 const out=document.createElement('output'),input=document.createElement('input');Object.assign(input,{type:'range',id:label.htmlFor,min:-100,max:100,step:1,value:values[i]});input.setAttribute('aria-label','Potard '+name.toLowerCase());
 const soloButton=document.createElement('button');soloButton.type='button';soloButton.dataset.solo=i;soloButton.textContent='Solo';soloButton.setAttribute('aria-label','Solo '+name);soloButton.onclick=()=>{solo=solo===i?-1:i;selected[0]=i;sync(true,true);save();};
 const snaps=document.createElement('div');snaps.className='snaps';[-100,0,100].forEach(v=>{const b=document.createElement('button');b.type='button';b.textContent=signed(v);b.setAttribute('aria-label',name+' '+signed(v));b.onclick=()=>{values[i]=v;sync();save();};snaps.append(b);});
 box.append(label,knob,out,input,snaps,soloButton,small);q('.controls').append(box);
 input.oninput=()=>{values[i]=+input.value;sync();save();};
 knob.onpointerdown=e=>{e.preventDefault();knob.setPointerCapture(e.pointerId);const y=e.clientY,start=values[i];knob.onpointermove=m=>{values[i]=Math.round(bounded(start+(y-m.clientY)*1.2));sync();};};
 knob.onpointerup=()=>{knob.onpointermove=null;save();};knob.onpointercancel=()=>knob.onpointermove=null;knob.ondblclick=()=>{values[i]=0;sync();save();};return {input,out,box,small};
});
