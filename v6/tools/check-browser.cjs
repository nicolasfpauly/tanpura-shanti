const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 const page=await browser.newPage({viewport:{width:800,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8774/');const f=page.frameLocator('iframe'),root=f.locator('#rg-instrument-v6');await f.locator('#rg-instrument-v6[data-complete="true"]').waitFor();
 await page.screenshot({path:'build/rectangle.png',fullPage:true});
 async function set(label,n){await f.getByLabel(label,{exact:true}).fill(String(n));await f.getByLabel(label,{exact:true}).dispatchEvent('input');await page.waitForTimeout(120);}
 await set('Silhouette',-100);await f.locator('#rg-instrument-v6[data-silhouette="Losange"]').waitFor();await page.screenshot({path:'build/diamond.png',fullPage:true});
 await set('Silhouette',100);await f.locator('#rg-instrument-v6[data-silhouette="Croix"]').waitFor();await page.screenshot({path:'build/cross.png',fullPage:true});
 await set('Silhouette',0);await set('Tension',-100);await f.getByRole('button',{name:'Activer le son',exact:true}).click();await f.getByRole('button',{name:'Son activé',exact:true}).waitFor();await page.waitForTimeout(200);
 await f.locator('canvas').evaluate(c=>{window.rgReference=Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data);});
 await f.getByRole('button',{name:'Note MIDI 60',exact:true}).hover();await page.mouse.down();await f.locator('#rg-instrument-v6[data-vibrating="1"]').waitFor();await page.waitForTimeout(90);
 const diff=await f.locator('canvas').evaluate(c=>{const a=window.rgReference,b=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let count=0,x0=c.width,y0=c.height,x1=0,y1=0;for(let i=0;i<b.length;i+=4)if(Math.abs(a[i]-b[i])>12){count++;let p=i/4,x=p%c.width,y=Math.floor(p/c.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return {count,bounds:[x0,y0,x1,y1],width:x1-x0,height:y1-y0};});
 await page.screenshot({path:'build/local-vibration.png',fullPage:true});await page.mouse.up();if(!diff.count||diff.width>150||diff.height>150)throw Error('not local '+JSON.stringify(diff));
 await set('Matrice',100);await f.locator('#rg-instrument-v6[data-grid="64"][data-symmetric="true"]').waitFor();await set('Croisements',-100);await page.setViewportSize({width:360,height:1150});const overflow=await root.evaluate(e=>e.scrollWidth>e.clientWidth);
 const report={errors,diff,overflow,topologySymmetric:await root.getAttribute('data-symmetric')};console.log(report);fs.writeFileSync('build/browser-check.json',JSON.stringify(report,null,2));if(errors.length||overflow)throw Error('browser check');
}finally{await browser.close();}})();
