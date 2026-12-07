from pathlib import Path
import re
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v43/ambiances-visuelles.html').read_text().replace('v43','v44').replace('version:43','version:44').replace('version!==43','version!==44').replace('version===43','version===44')
s=s.replace('LUMIÈRE · INTERFÉRENCES · POUDRE','POUDRE LENTE · RÉMANENCE · PROFONDEUR')
s=s.replace("visualMood='moire'","visualMood='tunnel'")
s=s.replace("['moire','waves','powder']","['powder','dispersion','echo','tunnel']")
a=s.index('<div class="row" aria-label="Ambiances visuelles">');b=s.index('<div class="instrument">',a)
s=s[:a]+'''<div class="row" aria-label="Ambiances visuelles"><button type="button" data-mood="powder" aria-pressed="false">Poudre lente</button><button type="button" data-mood="dispersion" aria-pressed="false">Dispersion lente</button><button type="button" data-mood="echo" aria-pressed="false">Échos concentriques</button><button type="button" data-mood="tunnel" aria-pressed="true">Tunnel de poudre</button><button type="button" data-visual-chord aria-pressed="false">Voir un accord</button></div><div class="animation-detail" data-mood-detail aria-live="polite"></div>
'''+s[b:]
a=s.index('const VISUAL_MOODS=');b=s.index('\nfunction draw(stamp=0)',a)
js=(r.parent/'v43/tools/reactive.js').read_text()
start=js.index('const waveTable=')
js='''const VISUAL_MOODS={
 powder:{name:'Poudre lente',detail:'Le grain respire lentement sur le trait.'},
 dispersion:{name:'Dispersion lente',detail:'De petits grains se détachent et retombent autour du fil.'},
 echo:{name:'Échos concentriques',detail:'Des empreintes pâles du kolam descendent lentement en profondeur.'},
 tunnel:{name:'Tunnel de poudre',detail:'La poudre et les échos se mêlent ; les notes tenues prolongent la dérive.'}
};
'''+js[start:]
js=js.replace('smoothGate(age/.26)','smoothGate(age/.65)')
js=js.replace("anchored(sourceValues()[3],1.2,3.8,7)","anchored(sourceValues()[3],2,5,9)")
js=js.replace("const geometry=prepareStrings(),voices=reactiveVoices(time)","const geometry=prepareStrings(),voices=reactiveVoices(time)")
js=js.replace("lightEnergy+=(target-lightEnergy)*(target>lightEnergy?.18:.08)","lightEnergy+=(target-lightEnergy)*(target>lightEnergy?.10:.045)")
js=js.replace("*(visualMood==='powder'?.5:.65)","*.4")
js=js.replace("time*(9+(v.note%12)*.24)","time*(1.45+(v.note%12)*.025)")
js=js.replace("const maxWave=visualMood==='powder'?.9:1.8","const maxWave=.75")
js=js.replace("moodField(visualMood,p.x,p.y,p.s,index,time,voices)","moodField('powder',p.x,p.y,p.s,index,time*.23,voices)")
js=js.replace("moodField(moodMorph.from,p.x,p.y,p.s,index,time,voices)","moodField('powder',p.x,p.y,p.s,index,time*.23,voices)")
js=js.replace("visualMood==='powder'&&grains.length<160","['powder','dispersion','tunnel'].includes(visualMood)&&grains.length<160")
js=js.replace("time*1.45","time*.28")
js=js.replace("const offset=(noise(pointId*7)-.5)*1.1;grains.push([x+p.nx*offset,y+p.ny*offset,energy*(phase-.7)/.3]);", "const drifting=visualMood!=='powder',offset=(noise(pointId*7)-.5)*(drifting?5:1.1),drift=drifting?sinWave(time*.22+pointId)*1.4:0;grains.push([x+p.nx*offset+drift,y+p.ny*offset,energy*(phase-.7)/.3]);")
js=js.replace("ctx.globalAlpha=1;ctx.lineWidth=threadWidth();", "drawDepthEchoes(geometry,time,energy,visualMood);\n ctx.globalAlpha=1;ctx.lineWidth=threadWidth();")
js=js.replace("waveMode:'standing-normal-pinned'","waveMode:'slow-standing-normal-pinned',waveRate:'0.23',depthMode:visualMood")
js+= (r/'tools/echoes.js').read_text()
s=s[:a]+js+s[b:]
(r/'poudre-profonde.html').write_text(s)
print(len(s.encode()),'bytes')
