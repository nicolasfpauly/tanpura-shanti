const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await browser.newPage({viewport:{width:780,height:1500}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const original=AudioContext.prototype.createDynamicsCompressor;
   AudioContext.prototype.createDynamicsCompressor=function(){const node=original.call(this),a=this.createAnalyser();a.fftSize=2048;node.connect(a);globalThis.__monitor=a;return node;};
  });
  await p.goto('file://'+process.cwd()+'/build/preview.html');
  const frame=p.frames()[1],f=p.frameLocator('iframe'),r=f.locator('#tanpura-kolam-v31');
  await f.locator('[data-valid=true]').waitFor();await f.locator('[data-rice-build-count]').waitFor();
  assert.equal(await f.locator('.controls input').count(),4);
  assert.equal(await r.getAttribute('data-engine'),'harmonic-cloud');
  assert.equal(await r.getAttribute('data-stroke-width'),'1');assert.equal(await r.getAttribute('data-base-intensity'),'.4');
  const set=async(label,v)=>{const old=await r.getAttribute('data-pattern-key');await f.getByLabel(label,{exact:true}).fill(String(v));await p.waitForTimeout(160);await f.locator('[data-valid=true]').waitFor();return old;};
  let checks=0;
  for(const red of [-100,-25,25,100]){
   await set('Composition',red);
   for(const blue of [-100,0,100]){
    await set('Matrice',blue);
    for(const green of [-100,-50,0,50,100]){
     await set('Tracé',green);
     const d=await r.evaluate(e=>({...e.dataset}));assert.equal(d.valid,'true');assert.equal(d.waveRuns,'0');assert.equal(d.looseRings,'0');
     const geom=JSON.parse(d.geometry);assert.equal(geom.ux,geom.uy);assert.equal(geom.cell,14);
     const dots=JSON.parse(d.dotCoordinates);assert(dots.every(([x,y])=>x>0&&x<320&&y>0&&y<160));
     checks++;
    }
   }
  }
  await set('Composition',-100);await set('Matrice',0);await set('Tracé',0);
  await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.locator('[data-audio=running]').waitFor();
  const level=()=>frame.evaluate(()=>{const a=globalThis.__monitor;if(!a)return 0;const x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);return Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length);});
  const soundChecks=[];
  for(const name of ['Net · −100','Tanpura · 0','Nuage · +100']){
   await f.getByRole('button',{name,exact:true}).click();await p.waitForTimeout(400);
   await f.getByRole('button',{name:'Son activé',exact:true}).focus();
   for(const k of ['a','d','g'])await p.keyboard.down(k);
   await p.waitForTimeout(650);
   const rms=await level();assert(rms>.0005,'silent '+name);
   assert(+await r.getAttribute('data-voices')>=3);assert.equal(+await r.getAttribute('data-active-trails'),3);
   soundChecks.push({name,rms});
   for(const k of ['a','d','g'])await p.keyboard.up(k);
   await f.getByRole('button',{name:'Silence',exact:true}).click();await p.waitForTimeout(150);assert.equal(+await r.getAttribute('data-voices'),0);
  }
  await f.getByRole('button',{name:'Tanpura · 0',exact:true}).click();
  await f.getByLabel('Enveloppe',{exact:true}).selectOption('2');
  await f.getByRole('button',{name:'Phrase test',exact:true}).click();await p.waitForTimeout(350);assert(+await r.getAttribute('data-plucks')>0);
  await f.getByRole('button',{name:'Silence',exact:true}).click();await p.waitForTimeout(300);assert.equal(+await r.getAttribute('data-voices'),0);
  await p.screenshot({path:'build/preview-desktop.png',fullPage:true});
  await p.setViewportSize({width:340,height:1800});await p.waitForTimeout(120);
  assert.equal(await r.evaluate(e=>e.scrollWidth>e.clientWidth),false);await p.screenshot({path:'build/preview-mobile.png',fullPage:true});
  assert.deepEqual(errors,[]);
  const report={patterns:checks,engine:'harmonic-cloud',squareCells:true,fixedLattice:true,stroke:1,polyphony:3,soundChecks,phrase:true,panic:true,mobileFits:true,errors};
  fs.writeFileSync('build/browser-checks.json',JSON.stringify(report,null,2));console.log(report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
