import pathlib,json,base64
root=pathlib.Path(__file__).resolve().parents[1]
source=(root/'vendor/kolam.js').read_text().replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;','seen[(x + nx) * KW + (y + ny)] = 1;')
worker=source+'\n'+(root/'tools/mapping.js').read_text()+'\n'+(root/'tools/validation.js').read_text()+'\n'+(root/'tools/references.js').read_text()+'\n'+(root/'tools/detachment.js').read_text()+'\n'+(root/'tools/kolam-worker.js').read_text()
js=(root/'tools/inline.js').read_text().replace('__WORKER__',json.dumps(worker)).replace('__MAPPING__',(root/'tools/mapping.js').read_text()).replace('__WASM__',base64.b64encode((root/'preview/engine.wasm').read_bytes()).decode()).replace('__AUDIO__',json.dumps((root/'preview/audio.js').read_text()))
license=(root/'vendor/LICENSE').read_text()
(root/'kolam-workshop.html').write_text('<!-- Kolam Maker MIT, Olivier Giulieri\n'+license+'-->\n'+(root/'tools/template.html').read_text().replace('/*__CODE__*/',js))
print(root/'kolam-workshop.html')
