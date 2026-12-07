#!/usr/bin/env python3
"""Standalone KNL build. SDK argument points to the root of the 3.3.2 snapshot."""
import argparse,os,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--sdk',type=Path,required=True);p.add_argument('--toolchain-bin',type=Path);a=p.parse_args()
env=dict(os.environ)
if a.toolchain_bin:env['PATH']=str(a.toolchain_bin.resolve())+os.pathsep+env['PATH']
packer=a.sdk.resolve()/'ext/kennel/tools/kennel/pack.py';assert packer.is_file(),packer
(root/'build/objects').mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(packer),str(root/'tanpura'),'-o',str(root/'build/tanpura.knl'),'--keep',str(root/'build/objects')],check=True,env=env)
