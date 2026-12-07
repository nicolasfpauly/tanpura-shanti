from pathlib import Path
import re,base64,json
base=Path(__file__).resolve().parents[2]
tools=base/'v32/tools'
s=(base/'v31/kolam-nuage-harmonique.html').read_text().replace('tanpura-kolam-v31','tanpura-kolam-v32').replace('tanpura-v31','tanpura-v32')
s=re.sub(r'<style>.*?</style>',lambda m:'<style>\n'+(tools/'styles.css').read_text()+'\n</style>',s,flags=re.S)
start=s.index('</style>')+len('</style>');end=s.index('<script>')
s=s[:start]+'\n'+(tools/'template.html').read_text()+'\n'+s[end:]
lines=s.splitlines();out=[];skip=False
for line in lines:
 if line.startswith('function restore(s)'):
  out.append((tools/'lab-core.js').read_text())
  out.append('''function restore(s){const p=s?.privateContent;if(p?.version!==32)return;
 if(Array.isArray(p.values)&&p.values.length===4&&p.values.every(Number.isFinite))values=p.values.map(v=>Math.round(bounded(v)));
 if(Array.isArray(p.banks)&&p.banks.length===2)banks=p.banks.map((b,i)=>cleanBank(b,i?organicBank():directBank('Direct')));
 activeBank=p.activeBank===1?1:0;solo=Number.isInteger(p.solo)&&p.solo>=-1&&p.solo<4?p.solo:-1;
 if(Array.isArray(p.selected)&&p.selected.length===2&&p.selected.every(Number.isInteger)&&p.selected[0]>=0&&p.selected[0]<4&&p.selected[1]>=0&&p.selected[1]<8)selected=p.selected.slice();
 q('[data-envelope]').value=['0','1','2'].includes(p.envelope)?p.envelope:'0';points.checked=p.points!==false;
 animation=Number.isInteger(p.animation)&&p.animation>=0&&p.animation<20?p.animation:17;thickness=1;
 transitionMode=['grain','coupe','fondu','poudre','relais','migration'].includes(p.transitionMode)?p.transitionMode:'grain';
}''')
 elif line.startswith('const inputs=visualNames.map'):out.append((tools/'controls.js').read_text())
 elif line.startswith('function raw()'):out.append('function raw(){return [...outputs.slice(0,3).map(v=>Math.round((v+100)/200*32767)),16384];}')
 elif line.startswith('function save()'):
  out.append('''let saveTimer;
function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{
 const modelContent={version:32,activeBank:activeBank?'B':'A',mappingName:banks[activeBank].name,knobs:Object.fromEntries(SOURCE_NAMES.map((n,i)=>[n,values[i]])),solo:solo<0?null:SOURCE_NAMES[solo],destinations:Object.fromEntries(DEST_NAMES.map((n,i)=>[n,labelDestination(i)])),banks,trace:TRACES[selectorStates[0]],composition:COMPOSITIONS[family],envelope:q('[data-envelope]').value};
 const privateContent={version:32,banks,activeBank,solo,selected,values:values.slice(),envelope:q('[data-envelope]').value,animation,transitionMode,points:points.checked};
 window.openai?.setWidgetState?.({modelContent,privateContent})?.catch(()=>{});
},120);}''')
 elif line.startswith('function sync(sendAudio=true)'):
  skip=True
  out.append('''function sync(sendAudio=true,force=false){
 evaluateMapping(force);family=choice(mappedVisual()[3],4);refreshLab();
 Object.assign(root.dataset,{engine:'native-rc2-wasm',mapping:'Routing matrix',trace:TRACES[selectorStates[0]],composition:COMPOSITIONS[family],audioControls:raw().join(',')});
 if(sendAudio)worklet?.port.postMessage({type:'controls',values:raw()});request();
}''')
 elif skip:
  if line=='}':skip=False
 elif line.startswith('const bytes='):
  wasm=base64.b64encode((base/'v32/preview/engine.wasm').read_bytes()).decode()
  worklet=(base/'v32/preview/audio.js').read_text()
  out.append('const bytes=Uint8Array.from(atob('+json.dumps(wasm)+'),c=>c.charCodeAt(0)),workletCode='+json.dumps(worklet)+';let ac=null,worklet=null,starting=null,octave=48,pluckCount=0,pulses=[],energy=0;const down=new Map();')
 elif line=='syncAnimationControls();':out.extend([(tools/'lab-ui.js').read_text(),line])
 elif line.startswith("window.addEventListener('openai:set_globals'"):
  out.append("window.addEventListener('openai:set_globals',e=>{const s=e.detail?.globals?.widgetState;if(s?.privateContent?.version===32){restore(s);sync(true,true);worklet?.port.postMessage({type:'envelope',mode:+q('[data-envelope]').value});syncAnimationControls();}});sync(true,true);requestAnimationFrame(draw);")
 else:out.append(line)
s='\n'.join(out)+'\n'
s=s.replace('JSON.stringify(visualSettings(values))','JSON.stringify(visualSettings(mappedVisual()))')
s=s.replace("gain.gain.value=.8","gain.gain.value=1")
s=s.replace("const u=clamp((now-t.released)/TRAIL_RELEASE),release=1-smoothGate(u),coast=TRAIL_RELEASE*", "const releaseTime=trailSettings().release,u=clamp((now-t.released)/releaseTime),release=1-smoothGate(u),coast=releaseTime*")
s=s.replace('noteTrails.size>=8','noteTrails.size>=6')
s=s.replace('released:null,releaseAt:now+Math.min(duration,TRAIL_HOLD)','released:null,duration,releaseAt:now+Math.min(duration,trailSettings().hold)')
s=s.replace('if(time>=t.releaseAt&&t.released===null)', 'if(t.released===null)t.releaseAt=t.start+Math.min(t.duration,trailSettings().hold);\n   if(time>=t.releaseAt&&t.released===null)')
s=s.replace('maxTrailLifeMs:3200','maxTrailLifeMs:Math.round(trailSettings().total*1000)')
(base/'v32/kolam-mapping-lab.html').write_text(s)
print('Built',len(s.encode()),'bytes')
