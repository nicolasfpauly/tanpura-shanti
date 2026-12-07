#!/usr/bin/env python3
import subprocess
from pathlib import Path
r=Path(__file__).resolve().parents[1];(r/'build').mkdir(exist_ok=True)
subprocess.run(['clang','-std=c11','-O2','-g','-fsanitize=address,undefined','-fno-sanitize-recover=all','-Itests/include','-Itanpura','tests/host.c','tanpura/waveguide.c','-lm','-o','build/host-check'],cwd=r,check=True)
subprocess.run([str(r/'build/host-check')],cwd=r,check=True)
