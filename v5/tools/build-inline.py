import pathlib,base64,json
root=pathlib.Path(__file__).resolve().parents[1]
p=root/'rangoli-tanpura.html'
s=p.read_text();js=(root/'tools/inline.js').read_text().replace('__WASM_BASE64__',base64.b64encode((root/'preview/engine.wasm').read_bytes()).decode()).replace('__WORKLET_SOURCE__',json.dumps((root/'preview/audio.js').read_text()))
# The template stays separately editable; updates never nest scripts.
template=root/'tools/inline-template.html'
# Always preserve the editable template.
# Upstream's seen array stores loop index+1 in uint8, which wraps after 255 loops.
# We only need a boolean visitation flag, allowing 64x64 and 4096 loops safely.
upstream=(root/'vendor/kolam.js').read_text().replace('seen[(x + nx) * KW + (y + ny)] = out.length + 1;', 'seen[(x + nx) * KW + (y + ny)] = 1;')
worker=upstream+'\n'+(root/'tools/kolam-worker.js').read_text()
js=js.replace('__KOLAM_WORKER_SOURCE__',json.dumps(worker))
license_text=(root/'vendor/LICENSE').read_text()
p.write_text('<!-- Kolam Maker, https://github.com/evoluteur/kolam-maker\n'+license_text+'-->\n'+template.read_text().replace('/*__INSTRUMENT_CODE__*/',js))
print(p, p.stat().st_size)
