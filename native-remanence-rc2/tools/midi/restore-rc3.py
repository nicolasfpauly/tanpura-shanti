"""Restore the previously verified RC3 only; no firmware or data deletion."""
import argparse,hashlib,importlib.util,sys
from pathlib import Path
base=Path(__file__).resolve().parents[3]
old=base/'native-cloud-rc3'
expected='9b9213f45336c50031f54703b78b87d1d3fc568db2cd207eb932497308f03205'
assert hashlib.sha256((old/'dist/Tanpura-Nuage-0.2.0-rc3/tanpura.knl').read_bytes()).hexdigest()==expected
spec=importlib.util.spec_from_file_location('restore_sender',old/'tools/midi/send-release.py')
sender=importlib.util.module_from_spec(spec);spec.loader.exec_module(sender)
sender.REPORT=old/'build/sysex-recovery-from-psyche.json'
sender.main()
