const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:780,height:1550}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('file:///private/tmp/tanpura-v24-preview.html');const f=p.frameLocator('iframe'),r=f.locator('#tanpura-kolam-v24');await f.locator('[data-valid=true]').waitFor();assert.equal(await f.locator('.controls input').count(),4);assert.equal(await f.locator('select[data-animation] option').count(),20);assert.equal(await f.locator('select[data-transition] option').count(),5);
 const dots=await r.getAttribute('data-dot-coordinates'),key=await r.getAttribute('data-pattern-key'),samples=[];
 const hash=()=>f.locator('canvas').evaluate(c=>c.toDataURL());
 const idle=await hash();await p.waitForTimeout(200);assert.equal(await hash(),idle);
 for(let i=0;i<20;i++){
  await f.getByLabel('Animation',{exact:true}).selectOption(String(i));await f.getByRole('button',{name:'Pincer · visuel',exact:true}).click();await p.waitForTimeout(350);
  const a=await hash();await p.waitForTimeout(170);const second=await hash();assert.notEqual(a,idle,'mode '+i+' changes the static frame');assert.notEqual(a,second,'mode '+i+' evolves');assert.equal(await r.getAttribute('data-dot-coordinates'),dots);assert.equal(await r.getAttribute('data-pattern-key'),key);assert(+await r.getAttribute('data-particle-count')<=48);samples.push({name:await r.getAttribute('data-animation'),data:a});
 }
 assert.equal(new Set(samples.map(s=>s.data)).size,20);
 await f.getByLabel('Épaisseur',{exact:true}).fill('2.5');assert.equal(await r.getAttribute('data-thickness'),'2.5');await p.waitForTimeout(100);await f.getByLabel('Épaisseur',{exact:true}).fill('0.8');
 for(const [i,value]of ['coupe','fondu','poudre','relais','migration'].entries()){
  await f.getByLabel('Transition',{exact:true}).selectOption(value);const prior=await r.getAttribute('data-pattern-key');await f.getByLabel('Tracé',{exact:true}).fill(i%2?'100':'-100');await p.waitForTimeout(300);assert.notEqual(await r.getAttribute('data-pattern-key'),prior);assert.equal(await r.getAttribute('data-valid'),'true');assert.equal(await r.getAttribute('data-complete'),'true');
 }
 await f.getByLabel('Animation',{exact:true}).selectOption('6');await f.getByRole('button',{name:'Boucle visuelle',exact:true}).click();await p.waitForTimeout(200);await p.screenshot({path:'build/desktop-v24.png'});await f.getByRole('button',{name:'Boucle visuelle',exact:true}).click();
 await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.locator('[data-audio=running]').waitFor();const plucks=+await r.getAttribute('data-plucks');await f.getByRole('button',{name:'Son activé',exact:true}).focus();await p.keyboard.down('a');await p.waitForTimeout(250);await p.keyboard.up('a');assert(+await r.getAttribute('data-plucks')>plucks);await f.getByRole('button',{name:'Silence',exact:true}).click();await p.waitForTimeout(100);assert.equal(await r.getAttribute('data-playing'),'false');
 await p.setViewportSize({width:340,height:1900});assert.equal(await r.evaluate(e=>e.scrollWidth>e.clientWidth),false);await p.screenshot({path:'build/mobile-v24.png'});assert.deepEqual(errors,[]);
 const gallery=await b.newPage({viewport:{width:1100,height:2400}});await gallery.setContent('<body style="background:#191c17;color:#eee;font:14px system-ui;display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;padding:12px">'+samples.map(s=>'<div>'+s.name+'<img style="width:100%;display:block;margin-top:6px" src="'+s.data+'"></div>').join('')+'</body>');await gallery.screenshot({path:'build/animations-v24.png'});
 const result={animations:20,distinctAndMoving:true,transitions:5,dotsFixed:true,fullyDrawn:true,maxGrains:48,thickness:true,idleStable:true,audio:true,mobileFits:true,errors};fs.writeFileSync('build/check-v24.json',JSON.stringify(result,null,2));console.log(result);
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
