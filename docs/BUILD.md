# Build and test

The current native instrument is `native-shanti-rc1`. Earlier directories are
historical snapshots with their own mappings, assumptions and tooling.

## Dependencies

- Python 3 and clang for host tests and offline rendering.
- ffmpeg for the audio spectral/integrity checks.
- The **Hundekraft 3.3.2 source SDK** for the native packer and loader.
- A compatible Blackfin toolchain providing `bfin-elf-gcc` for BF524.
- macOS CoreMIDI/CoreFoundation for the optional USB-MIDI sender.

Install these externally. The SDK, toolchain, emulator runtime and proprietary
firmware/OTP/NAND are not bundled. The firmware version targeted by the build is
Hundekraft 3.3.2 on the original OP-1, based on R246.

## Build the KNL

From this repository root:

```sh
cd native-shanti-rc1
python3 tools/build.py --sdk /path/to/hundekraft-3.3.2-source --toolchain-bin /path/to/blackfin/bin
python3 tools/check-loader.py --sdk /path/to/hundekraft-3.3.2-source
```

The SDK path must contain `ext/kennel/tools/kennel/pack.py`. The output is
`build/tanpura.knl`. The loader check compares the official C loader with Python
relocation at two addresses. It does not run the instrument on hardware.

The archived installed KNL is 98,808 bytes, SHA-256:

```text
0a8dbbd6a1cc568cd7ced12bd703c5531ab8836d9070bf52a73cd4d0c7afa908
```

A different toolchain can produce a different binary. Retain the new build's
reports rather than claiming the archived device verification applies to it.

## Host audio tests

Run inside `native-shanti-rc1`:

```sh
mkdir -p build
clang -O1 -g -fsanitize=address,undefined -fno-sanitize-recover=all -Itests/include tests/shanti_audio.c -lm -o build/check-shanti
./build/check-shanti --test
python3 tools/render-shanti.py
python3 tools/check-shanti-audio.py
```

These commands cover extreme dial settings, independent voices and release,
per-note articulation, continuous dial changes and high-pitch alias guards.
The renderer writes eight dry mono examples and diagnostic probes in
`build/native-audio/`; the QA checks PCM integrity, overlapping do/sol energy
and controlled A/AU/MM spectral differences.

The host applies explicit per-note envelopes to exercise the native T2
contract. It does not emulate the stock envelope curve or certify physical
playback, latency or subjective timbre.

## Presets and packaging

```sh
python3 tools/make-shanti-presets.py
python3 tools/package-shanti.py
```

The eight AIFC files contain synth metadata and empty audio previews. The OP-1
generates its previews during import. The ZIP contains the KNL, presets,
sources, licensing and selected validation reports, with checksums.

## Optional instruction benchmarks

`tools/bench-shanti-audio.py` measures one/six-voice Blackfin callbacks using an
external ISA interpreter. Its historical configuration includes absolute paths
to a Blackfin toolchain and `/private/tmp/tanpura-bfin-sim/runner.dylib`, plus an
SDK location under `native/sdk/` relative to the repository. Adapt those paths
for the local installation before running it.

The runner is an external op1emu/bfin_sim dependency. Instruction counts exclude
stock DSP, OS, graphics and cache/SDRAM stalls; they are lower bounds, not a
hardware frame-rate guarantee. The retained final benchmark identifies the
exact source hash that was measured.

## Optional SysEx transfer

The current sender is `native-shanti-rc1/tools/midi/send-release.py`. It imports
the shared transport at `native/tools/midi/op1-send.py`, which in turn imports
the official SDK codec from `native/sdk/hundekraft-3.3.2-source/ext/kennel`.
Provide that external SDK at the expected location or adapt the transport's SDK
configuration. It must use the official codec and acknowledgement protocol.

Compile the local CoreMIDI bridge inside `native-shanti-rc1`:

```sh
mkdir -p build
clang -O2 tools/midi/coremidi-bridge.c -framework CoreMIDI -framework CoreFoundation -o build/coremidi-bridge
```

The sender's no-argument mode inspects the connected OP-1. `--send` stages the
reviewed package's KNL and eight presets. Applying it requires **T1 on the
instrument**, followed by a restart and `--verify`. Successful receipt is
separate from applied/loaded state. The sender checks the package hash and
compares the resulting plugin, preset inventory and firmware CRC. Its expected
release files and reports must already exist.

Do not use old snapshot senders as current release tools. Do not send firmware,
private NAND or OTP as part of a KNL update.

## Historical browser and emulator tooling

The archived HTML previews are self-contained explorations of their respective
stages. `native-shanti-rc1/tools/build-preview.py` was inherited from an earlier
stage and targets an absent `preview-om/tanpura-om.html`; it is not a current
Shanti preview builder. Use the native audio render path above for the current
engine. Other atlas/film tools can depend on earlier snapshots and local tools.

Full-firmware emulator tests require a separately obtained, private test
fixture. Do not commit its firmware, NAND, OTP, databases or runtime binaries.
The retained emulator report and screenshots document the completed test; they
do not package that external environment.
