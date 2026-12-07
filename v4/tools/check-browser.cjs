const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  const page=await browser.newPage({viewport:{width:800,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8772/');const f=page.frameLocator('iframe'),root=f.locator('#rg-instrument-v4');
  await f.locator('#rg-instrument-v4[data-complete="true"]').waitFor();
  const state=()=>root.evaluate(e=>({grid:+e.dataset.grid,loops:+e.dataset.loops,crossings:+e.dataset.crossings,segments:+e.dataset.segments,complete:e.dataset.complete}));
  const ink=()=>f.locator('canvas').evaluate(c=>{let n=0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]>30)n++;return n;});
  const center=await state(),initialInk=await ink();await page.screenshot({path:'build/center.png',fullPage:true});
  await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.getByRole('button',{name:'Son activé',exact:true}).waitFor();
  await f.getByRole('button',{name:'Note MIDI 60',exact:true}).hover();await page.mouse.down();await page.waitForTimeout(80);const attackInk=await ink();await page.waitForTimeout(350);const sustainedInk=await ink();await page.mouse.up();
  if(attackInk<initialInk*.9||sustainedInk<initialInk*.9)throw Error('partial reveal');
  async function set(label,value){const el=f.getByLabel(label,{exact:true});await el.fill(String(value));await el.dispatchEvent('input');}
  await set('Matrice',-100);await f.locator('#rg-instrument-v4[data-grid="2"]').waitFor();const min=await state();await page.screenshot({path:'build/grid-2.png',fullPage:true});
  await set('Matrice',100);await f.locator('#rg-instrument-v4[data-grid="64"]').waitFor();const max=await state();await page.screenshot({path:'build/grid-64.png',fullPage:true});
  await set('Croisements',-100);await set('Boucles',100);await f.locator('#rg-instrument-v4[data-loops="4096"]').waitFor();const rings=await state();
  await page.setViewportSize({width:360,height:1100});const overflow=await root.evaluate(e=>e.scrollWidth>e.clientWidth);
  const report={errors,center,min,max,rings,initialInk,attackInk,sustainedInk,overflow};console.log(report);fs.writeFileSync('build/browser-check.json',JSON.stringify(report,null,2));
  if(errors.length||overflow||min.grid!==2||max.grid!==64||rings.loops!==4096)throw Error('failed');
 }finally{await browser.close();}
})();
