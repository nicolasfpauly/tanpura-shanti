const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:1024,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{globalThis.__states=[];globalThis.openai={setWidgetState:async s=>globalThis.__states.push(JSON.parse(JSON.stringify(s)))};});
 await p.goto('file://'+process.cwd()+'/build/preview.html');const f=p.frameLocator('iframe'),frame=p.frames()[1],r=f.locator('#kolam-parity-v33');
 const ready=()=>f.locator('[data-complete=true]').waitFor({timeout:20000});await ready();
 assert.equal(await f.locator('.panel').count(),3);assert.equal(await r.getAttribute('data-sizes'),'8,9,7');
 const check=async()=>{for(const box of await f.locator('.panel').all()){
  assert.equal(await box.getAttribute('data-valid'),'true');const a=JSON.parse(await box.getAttribute('data-bounds'));assert(a[0]>0&&a[1]>0&&a[2]<319&&a[3]<159);assert(Math.abs(a[1]-(159-a[3]))<=1,'not centred');
  const dots=JSON.parse(await box.getAttribute('data-dots'));assert(dots.every(([x,y])=>x>0&&x<320&&y>0&&y<160));
 }};
 await check();const maxBounds=await f.locator('.panel').evaluateAll(es=>es.map(e=>({size:e.dataset.size,bounds:JSON.parse(e.dataset.bounds)})));
 await f.getByRole('button',{name:'Pas actuel · 14 px',exact:true}).click();assert.equal(await r.getAttribute('data-pitch'),'14');await check();
 await f.getByRole('button',{name:'Plus haut · 17 px',exact:true}).click();
 await f.getByLabel('Course du bleu',{exact:true}).fill('-100');await ready();assert.equal(await r.getAttribute('data-sizes'),'2,1,1');await check();
 await f.getByLabel('Course du bleu',{exact:true}).fill('100');await ready();
 let checks=0;for(let c=0;c<4;c++){await f.getByLabel('Composition',{exact:true}).selectOption(String(c));await ready();for(let t=0;t<5;t++){await f.getByLabel('Tracé',{exact:true}).selectOption(String(t));await ready();await check();checks+=3;}}
 await f.getByLabel('Composition',{exact:true}).selectOption('0');await f.getByLabel('Tracé',{exact:true}).selectOption('1');await ready();
 await f.getByRole('button',{name:'Voir à taille native',exact:true}).nth(1).click();assert((await f.locator('[data-focus-title]').textContent()).includes('9 × 9'));
 await f.getByRole('button',{name:'Agrandir ×2',exact:true}).click();assert.equal(await f.locator('[data-focus]').evaluate(e=>e.style.maxWidth),'640px');
 await f.getByLabel('Décalage vertical',{exact:true}).fill('-2');assert.equal(await r.getAttribute('data-offset'),'-2');await p.waitForTimeout(180);const saved=await frame.evaluate(()=>globalThis.__states.at(-1));assert.equal(saved.modelContent.verticalOffset,-2);
 await frame.evaluate(s=>window.dispatchEvent(new CustomEvent('openai:set_globals',{detail:{globals:{widgetState:{privateContent:{...s.privateContent,y:0,focus:0,scale:1}}}}})),saved);await ready();assert.equal(await r.getAttribute('data-offset'),'0');
 await p.screenshot({path:'build/comparison-desktop.png',fullPage:true});await p.setViewportSize({width:340,height:1500});await p.waitForTimeout(100);assert.equal(await r.evaluate(e=>e.scrollWidth>e.clientWidth),false);await p.screenshot({path:'build/comparison-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);assert.equal(await r.getAttribute('data-error'),null);const report={checks,maxBounds,smallSizes:true,centred:true,squareCells:true,state:true,mobileFits:true,errors};fs.writeFileSync('build/browser-checks.json',JSON.stringify(report,null,2));console.log(report);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
