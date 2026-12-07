"""Compile the native C browser harness and update the embedded module.
Use a WASI SDK clang, e.g. --clang /path/to/wasi-sdk/bin/clang.
"""
from pathlib import Path
import argparse,subprocess,base64,re
r=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--clang',required=True);a=p.parse_args()
(r/'build').mkdir(exist_ok=True)
subprocess.run([a.clang,'--target=wasm32','-O2','-ffreestanding','-fno-builtin','-nostdlib','-I'+str(r/'tests/include'),'-I'+str(r/'tanpura'),str(r/'tests/preview.c'),'-Wl,--no-entry,--export-all,--initial-memory=2097152,-z,stack-size=65536','-o',str(r/'build/tanpura-preview.wasm')],check=True)
f=r/'preview-om/tanpura-om.html';s=f.read_text();data=base64.b64encode((r/'build/tanpura-preview.wasm').read_bytes()).decode();s=re.sub(r"const encoded='[^']*';", "const encoded='"+data+"';",s);f.write_text(s)
print(f)
