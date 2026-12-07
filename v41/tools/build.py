from pathlib import Path
import json,re
r=Path(__file__).resolve().parents[1]
s=(r.parent/'v40/gouttes-variations.html').read_text().replace('v40','v41').replace('version:40','version:41').replace('version!==40','version!==41').replace('version===40','version===41')
w=(r.parent/'v40/tools/worker.js').read_text()
w=w.replace('const core=ax<=1&&ay<=1;', 'const core=ax<=2&&ay<=2&&!(ax===2&&ay===2);')
a=w.index(' let frameGap=null;if(n===9&&white>=60){');b=w.index('\n return {paths,dots',a)
w=w[:a]+''' let frameGap=null,centralDots=null;if(n===9&&white>=60){
  const inner=core.dots.filter(([x,y])=>Math.max(Math.abs(x-160),Math.abs(y-80))<=32);
  const outer=core.dots.filter(p=>!inner.includes(p));centralDots=inner.length;
  // Curves stay inside 8-unit L1 diamonds around their active dots.
  // The gap is computed from the actual corner-cut mask, not bounding boxes.
  let l1=Infinity;for(const a of inner)for(const b of outer)l1=Math.min(l1,Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]));
  frameGap=(l1-16.1)/Math.SQRT2-inkAllowance;
  if(frameGap<5)throw Error('Contact entre le cœur et les ornements');
 }
'''+w[b:]
w=w.replace("coreBounds,sideBounds,waveRuns:0", "coreBounds,sideBounds,centralDots,gapShape:centralDots?'corner-cut':'none',waveRuns:0")
(r/'tools/worker.js').write_text(w)
a=s.index('const worker=new Worker(');b=s.index('\nfunction request()',a);s=s[:a]+'const worker=new Worker(URL.createObjectURL(new Blob(['+json.dumps(w)+"],{type:'text/javascript'})));"+s[b:]
s=s.replace('VARIATIONS DE GOUTTES · ESPACES PROTÉGÉS','CŒUR DÉCOUPÉ · GOUTTES · ENTRELACS')
s=s.replace('let values=[50,-25,0,0]', 'let values=[100,-100,65,0]')
s=s.replace('Tresse · rosaces</button>', 'Centre découpé · référence</button>').replace('Ornements · rosaces</button>', 'Centre découpé · retours</button>')
s=s.replace("frameGap:p.frameGap??'none'});", "frameGap:p.frameGap??'none',centralDots:p.centralDots??'none',gapShape:p.gapShape});")
s=s.replace("p.dots.length+' points actifs'", "p.dots.length+' points actifs'+(p.centralDots?' · cœur '+p.centralDots+' points':'')")
old="if(pattern?.frameGap!==null&&pattern?.frameGap!==undefined){ctx.fillRect(124,44,72,10);ctx.fillRect(124,106,72,10);ctx.fillRect(124,54,10,52);ctx.fillRect(186,54,10,52);}"
s=s.replace(old,'protectCutoutSpace();')
start=s.index('function drawLattice(){')
helper='''let cutoutCache=null;
function protectCutoutSpace(){
 if(!pattern?.centralDots)return;
 const key=JSON.stringify(pattern.dots);
 if(cutoutCache?.key!==key){
  const image=document.createElement('canvas');image.width=320;image.height=160;const g=image.getContext('2d');g.fillStyle='#fff';
  // 8 units for the route + a conservative L1 allowance for motion and ink.
  for(const [x,y]of pattern.dots){g.beginPath();g.moveTo(x,y-12);g.lineTo(x+12,y);g.lineTo(x,y+12);g.lineTo(x-12,y);g.closePath();g.fill();}
  cutoutCache={key,image};
 }
 ctx.save();ctx.globalCompositeOperation='destination-in';ctx.imageSmoothingEnabled=false;ctx.drawImage(cutoutCache.image,0,0);ctx.restore();
 root.dataset.spaceProtection='diamond-envelope';
}
'''
s=s[:start]+helper+s[start:]
(r/'centre-decoupe.html').write_text(s);print(len(s.encode()),'bytes')
