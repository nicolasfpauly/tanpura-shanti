const {chromium}=require('playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:780,height:1400}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const A=window.AudioWorkletNode;if(A)window.AudioWorkletNode=class extends A{constructor(...a){super(...a);window.__sent=[];const send=this.port.postMessage.bind(this.port);this.port.postMessage=(m,...rest)=>{if(m.type==='controls')window.__sent.push(m.values);return send(m,...rest);};}};});
 await p.goto('file:///private/tmp/tanpura-v19-preview.html');const f=p.frameLocator('iframe'),r=f.locator('#tanpura-kolam-v19');await f.locator('[data-valid=true]').waitFor();assert.equal(await f.locator('.controls input').count(),4);assert.equal(await f.locator('[data-kolam]').count(),0);
 await f.getByLabel('Pincement',{exact:true}).fill('42');await p.waitForTimeout(500);assert((await f.locator('.stats').innerText()).includes('12 × 7'));
 for(const red of [-100,0,100]){
  await f.getByLabel('Kolam',{exact:true}).fill(String(red));await f.getByLabel('Pincement',{exact:true}).fill('100');await f.getByLabel('Jawari',{exact:true}).fill('100');await f.getByLabel('Corps',{exact:true}).fill('100');await p.waitForTimeout(700);assert((await f.locator('.stats').innerText()).includes('20 × 10'));assert.equal(await r.getAttribute('data-valid'),'true');assert.equal((await r.getAttribute('data-pattern-key')).split(',')[2],'0');
 }
 await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.locator('[data-audio=running]').waitFor();await f.getByLabel('Kolam',{exact:true}).fill('-100');await f.getByLabel('Kolam',{exact:true}).fill('100');const frame=p.frames().find(q=>q!==p.mainFrame());assert((await frame.evaluate(()=>window.__sent)).every(x=>x[3]===16384));
 await p.waitForTimeout(700);await f.getByRole('button',{name:'Son activé',exact:true}).focus();await p.keyboard.down('a');await p.waitForTimeout(400);await p.keyboard.up('a');assert(+await r.getAttribute('data-vibrating')>=3);assert.equal(await r.getAttribute('data-points-fixed'),'true');
 await p.screenshot({path:'build/rc3-desktop.png'});await f.getByRole('button',{name:'Silence',exact:true}).click();await p.setViewportSize({width:340,height:1500});await p.screenshot({path:'build/rc3-mobile.png'});assert.equal(await r.evaluate(e=>e.scrollWidth>e.clientWidth),false);assert.deepEqual(errors,[]);
 console.log({controls:4,noShift:true,redFamilyOnly:true,matrix12x7:true,maxMatrix:'20x10',avoidedCrossings:0,localMotion:true,errors});
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
