from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
template=(root/'tools/template.html').read_text()
worker=(root/'tools/worker.js').read_text()
source=(root/'tools/comparison.js').read_text()
license=(root.parent/'v32/kolam-mapping-lab.html').read_text().split('<div id=')[0]
out=license+template+'\nconst WORKER_CODE='+json.dumps(worker)+';\n'+source+'\n</script>\n</div>\n'
(root/'kolam-pair-impair.html').write_text(out)
print('Built',len(out.encode()),'bytes')
