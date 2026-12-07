const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await browser.newPage({viewport:{width:1024,height:1300}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   globalThis.__states=[];globalThis.openai={setWidgetState:async s=>globalThis.__states.push(JSON.parse(JSON.stringify(s)))};
   const original=AudioContext.prototype.createDynamicsCompressor;AudioContext.prototype.createDynamicsCompressor=function(){const node=original.call(this),a=this.createAnalyser();a.fftSize=2048;node.connect(a);globalThis.__monitor=a;return node;};
  });
  await p.goto('file://'+process.cwd()+'/build/preview.html');
  const f=p.frameLocator('iframe'),frame=p.frames()[1],r=f.locator('#tanpura-kolam-v32');
  await f.locator('[data-valid=true]').waitFor({timeout:12000});await f.locator('[data-rice-build-count]').waitFor({timeout:5000});
  assert.equal(await f.locator('.controls input').count(),4);assert.equal(await f.locator('[data-cell]').count(),32);assert.equal(await r.getAttribute('data-engine'),'native-rc2-wasm');assert.equal(await r.getAttribute('data-stroke-width'),'1');
  const source=async(name,v)=>{await f.getByLabel('Potard '+name,{exact:true}).fill(String(v));await p.waitForTimeout(180);};
  const outputs=async()=>JSON.parse(await r.getAttribute('data-outputs'));
  await source('bleu',50);await source('blanc',50);const direct=await outputs();assert.equal(direct[0],50);assert.equal(direct[5],-50);
  await f.locator('[data-bank="1"]').click();assert.equal((await outputs())[0],50);assert.equal(await f.getByLabel('Potard bleu',{exact:true}).inputValue(),'50');assert((await outputs())[7]>0);
  await f.locator('[data-bank="0"]').click();assert.equal((await outputs())[7],0);
  await f.locator('[data-cell="0,0"]').click();await f.getByLabel('Courbe du lien',{exact:true}).selectOption('soft');assert.equal((await outputs())[0],12.5);
  await f.getByRole('button',{name:'Inverser',exact:true}).click();assert.equal((await outputs())[0],-12.5);
  await f.getByRole('button',{name:'Solo Bleu',exact:true}).click();assert.equal((await outputs())[2],0);assert.equal(await f.getByLabel('Potard blanc',{exact:true}).inputValue(),'50');
  await f.getByRole('button',{name:'Quitter Solo',exact:true}).click();assert.equal((await outputs())[2],50);
  await f.getByRole('button',{name:'Bleu 0',exact:true}).click();assert.equal((await outputs())[0],0);
  await f.getByRole('button',{name:'Déconnecter',exact:true}).click();assert.equal(await f.getByLabel('Influence du lien',{exact:true}).inputValue(),'0');
  await f.locator('[data-cell="0,0"]').click();await f.getByLabel('Influence du lien',{exact:true}).fill('100');await f.getByLabel('Courbe du lien',{exact:true}).selectOption('linear');
  await source('blanc',0);await source('vert',0);
  await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.locator('[data-audio=running]').waitFor();
  await f.getByRole('button',{name:'Son activé',exact:true}).focus();for(const k of ['a','d','g'])await p.keyboard.down(k);await p.waitForTimeout(600);
  const rms=await frame.evaluate(()=>{const a=globalThis.__monitor,x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);return Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length);});assert(rms>.0005,'silent audio');assert.equal(+await r.getAttribute('data-voices'),3);assert.equal(+await r.getAttribute('data-active-trails'),3);
  for(const k of ['a','d','g'])await p.keyboard.up(k);await f.getByRole('button',{name:'Silence',exact:true}).click();await p.waitForTimeout(200);assert.equal(+await r.getAttribute('data-voices'),0);
  let patterns=0;for(const red of [-100,-25,25,100]){await source('rouge',red);for(const blue of [-100,0,100]){await source('bleu',blue);for(const green of [-100,-50,0,50,100]){await source('vert',green);const d=await r.evaluate(e=>({...e.dataset}));assert.equal(d.valid,'true');assert.equal(d.waveRuns,'0');assert.equal(d.looseRings,'0');const g=JSON.parse(d.geometry);assert.equal(g.ux,g.uy);patterns++;}}}
  await source('rouge',-100);await source('bleu',0);await source('vert',-50);
  await p.waitForTimeout(200);const state=await frame.evaluate(()=>globalThis.__states.at(-1));assert.equal(state.privateContent.version,32);assert(JSON.stringify(state).length<16384);assert.equal(state.modelContent.knobs.Bleu,0);
  await frame.evaluate(s=>window.dispatchEvent(new CustomEvent('openai:set_globals',{detail:{globals:{widgetState:{privateContent:{...s.privateContent,values:[12,23,34,45],activeBank:1}}}}})),state);assert.equal(await f.getByLabel('Potard bleu',{exact:true}).inputValue(),'12');assert.equal(await r.getAttribute('data-active-bank'),'B');
  await frame.evaluate(s=>window.dispatchEvent(new CustomEvent('openai:set_globals',{detail:{globals:{widgetState:s}}})),state);
  await p.waitForTimeout(850);await p.screenshot({path:'build/preview-desktop.png',fullPage:true});
  await p.setViewportSize({width:340,height:1600});await p.waitForTimeout(150);assert.equal(await r.evaluate(e=>e.scrollWidth>e.clientWidth),false);await p.screenshot({path:'build/preview-mobile.png',fullPage:true});
  assert.deepEqual(errors,[]);const report={patterns,rms,mapping:true,AB:true,solo:true,restore:true,mobileFits:true,errors};fs.writeFileSync('build/browser-checks.json',JSON.stringify(report,null,2));console.log(report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
