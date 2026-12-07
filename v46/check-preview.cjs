const fs=require('node:fs/promises');
(async()=>{
 const tabs=await(await fetch('http://127.0.0.1:9336/json')).json();const ws=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let serial=0,pending=new Map(),errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+': '+m.params.exceptionDetails.exception?.description);});
 function call(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,sessionId}));});}
 await call('Runtime.enable');await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:780,height:1400,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:'file://'+process.cwd()+'/v46/preview.html'});await new Promise(r=>setTimeout(r,1800));
 const contexts=await call('Target.getTargets');const child=contexts.targetInfos.find(t=>t.type==='iframe');if(!child)throw Error('Missing frame');
 const {sessionId}=await call('Target.attachToTarget',{targetId:child.targetId,flatten:true});await call('Runtime.enable',{},sessionId);
 async function ev(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
 const root="document.getElementById('tanpura-kolam-v46')";
 await ev(`(()=>{const r=${root};for(const s of ['[data-dot-size]','[data-green-centre]'])if(!r.querySelector(s).checked)r.querySelector(s).click();})()`);await new Promise(r=>setTimeout(r,100));
 const initial=await ev(`({...${root}.dataset})`);if(initial.valid!=='true'||initial.dotDiameter!=='2')throw Error(JSON.stringify(initial));
 const colors=await ev(`(()=>{const c=${root}.querySelector('canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let blue=0,green=0,white=0,outerGreen=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){let i=(y*c.width+x)*4,r=a[i],g=a[i+1],b=a[i+2];blue+=b>r*1.4&&b>g*1.15&&b>90;green+=g>r*1.5&&g>b*1.3&&g>90;white+=r>200&&g>200&&b>200;if(x<240||x>720)outerGreen+=g>r*1.5&&g>b*1.3&&g>90;}return {blue,green,white,outerGreen}})()`);
 if(!colors.blue||!colors.green||!colors.white||colors.outerGreen)throw Error(JSON.stringify(colors));
 await ev(`${root}.querySelector('[data-visual-chord]').click()`);await new Promise(r=>setTimeout(r,3000));const playing=await ev(`({...${root}.dataset})`);if(+playing.powderGrains<20)throw Error('Powder missing');
 await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false}).then(r=>fs.writeFile('v46/playing-preview.png',Buffer.from(r.data,'base64')));
 await ev(`${root}.querySelector('[data-fine="1"]').click()`);await new Promise(r=>setTimeout(r,650));const changed=await ev(`({...${root}.dataset})`);if(changed.patternKey===playing.patternKey||+changed.powderGrains<+playing.powderGrains)throw Error('History lost across kolam');
 await ev(`${root}.querySelector('[data-dot-size]').click();${root}.querySelector('[data-green-centre]').click()`);await new Promise(r=>setTimeout(r,200));const toggled=await ev(`({...${root}.dataset})`);if(toggled.dotDiameter!=='1'||toggled.centreColor!=='white')throw Error('Colour controls failed');
 await call('Emulation.setDeviceMetricsOverride',{width:360,height:1700,deviceScaleFactor:1,mobile:false});await new Promise(r=>setTimeout(r,300));const overflow=await ev(`document.documentElement.scrollWidth>document.documentElement.clientWidth+1`);if(overflow)throw Error('Narrow overflow');
 if(errors.length)throw Error(errors.join('\n'));
 await fs.writeFile('v46/browser-validation.json',JSON.stringify({initial,colors,playing,changed,toggled,narrowOverflow:overflow,errors},null,2));console.log(JSON.stringify({colors,grains:playing.powderGrains,afterKolamChange:changed.powderGrains,toggles:true,narrowOverflow:overflow,errors},null,2));
 await call('Browser.close');ws.close();
})().catch(e=>{console.error(e);process.exit(1);});
