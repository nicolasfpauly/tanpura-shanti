const {chromium}=require('playwright'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const p=await b.newPage({viewport:{width:780,height:1400}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file:///private/tmp/tanpura-v18-preview.html');const f=p.frameLocator('iframe'),r=f.locator('#tanpura-kolam-v18');await r.locator('[data-valid=true]').waitFor({timeout:500}).catch(()=>{});await f.locator('[data-valid=true]').waitFor();
 assert.equal(await r.getAttribute('data-mapping'),'M1');assert((await f.locator('.controls').innerText()).includes('Évidement inversé'));assert((await f.locator('.controls').innerText()).includes('Détachement inversé'));
 // Body course is reversed while the audio control value itself is unchanged.
 await f.getByLabel('Corps',{exact:true}).fill('-100');await p.waitForTimeout(700);const a=+await r.getAttribute('data-dots');
 await f.getByLabel('Corps',{exact:true}).fill('100');await p.waitForTimeout(700);const c=+await r.getAttribute('data-dots');assert(c>a);
 await f.getByLabel('Corps',{exact:true}).fill('0');await f.getByLabel('Pincement',{exact:true}).fill('80');
 await f.getByLabel('Résonance',{exact:true}).fill('-100');await p.waitForTimeout(800);const detached=await r.getAttribute('data-pattern-key');
 await f.getByLabel('Résonance',{exact:true}).fill('100');await p.waitForTimeout(800);const joined=await r.getAttribute('data-pattern-key');assert.notEqual(detached,joined);
 const parts=x=>JSON.parse('['+x+']');assert(parts(detached)[4]>parts(joined)[4]);
 await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.locator('[data-audio=running]').waitFor();await f.getByRole('button',{name:'Son activé',exact:true}).focus();await p.keyboard.down('a');await p.waitForTimeout(200);await p.keyboard.up('a');assert(+await r.getAttribute('data-plucks')>0);
 await f.getByRole('button',{name:'Silence',exact:true}).click();
 await p.screenshot({path:'build/m1-inverse-desktop.png'});await p.setViewportSize({width:340,height:1700});await p.screenshot({path:'build/m1-inverse-mobile.png'});assert.equal(await r.evaluate(e=>e.scrollWidth>e.clientWidth),false);
 assert.deepEqual(errors,[]);console.log({M1:true,bodyDots:[a,c],detachment:[parts(detached)[4],parts(joined)[4]],audioStarted:true,mobileFits:true,errors});await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
