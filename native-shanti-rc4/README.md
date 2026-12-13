# Shanti 0.7.2-rc1 — Blue colour

Blue now has a wider timbre range. Turn left for a rounder, softer string or
closed-mouth hum; turn right for stronger jawari, upper partials and vocal
presence. The midpoint retains the 0.7.1 sound exactly in the controlled native
PCM comparisons for pluck, A, AU and MM.

The existing screen, cumulative blue kolam progression, native lettering,
centering and reversed **visual** white course are unchanged. Green, white and
red keep their sound roles. Each of the six voices retains its own string and
filter state. Native T2 controls amplitude/release; T4 can animate the vowel.

## Install

- [shanti.knl](dist/shanti.knl) — engine update for Hundekraft 3.3.2 / original OP-1.
- [28 Shanti presets](dist/Shanti-presets-28.zip) — the same converted presets
  supplied with 0.7.1. Existing Shanti presets need no conversion or reinstall.
- [Previous 0.7.1 KNL](reference/shanti-0.7.1.knl) — retained rollback; install
  it with the destination filename `shanti.knl` if needed.

The preset ZIP contains the original supplied sounds, not current user edits.
Blue settings in existing sounds now use the wider timbre range. The KNL does
not change the preset metadata or effects; Kali/reverb remains the native FX.

## Listen

Dry mono audio from the actual plugin C, with explicit independent host
envelopes. These are offline renders, not physical OP-1 recordings. No reverb,
EQ or individual clip normalisation is applied.

- [Plucked string: blue 0, 50, 99](audio/01-cordes-bleu-0-50-99.mp3).
- [MM: blue 0, 50, 99](audio/02-mm-bleu-0-50-99.mp3).
- [Six-note chord: blue left → right → left](audio/03-accord-bleu-aller-retour.mp3).

## Validation

ASan/UBSan checks cover sixteen extreme dial combinations, MIDI 0–127 probes,
six-voice unison, independent release, held phonemes and moving knobs. Adding
five voices leaves the first voice's samples exactly unchanged. The bounded
Q15 helper agrees with the general helper on 1,048,576 signed-input cases.

The same C3 comparisons show a low-to-high blue change in upper-partial versus
fundamental energy of 9.48 dB for pluck, 11.28 dB for A, and 7.84 dB for AU.
MM changes from an almost pure fundamental to a five-partial nasal tone.
The midpoint PCM matches the previous version in all four probes. High-note
guards retain the fundamental without half-rate folding.

Compiled Blackfin callback measurements are 7.6–28.1% cheaper than 0.7.1 in the
matching six-voice cases. The worst new probe is the AU→MM overlap at 51.82% of
the 400 MHz callback budget. These are instruction-interpreter lower bounds;
they exclude stock DSP, effects, graphics, OS and memory/cache stalls. They do
not establish full-device frame rate or physical listening quality.

The official C and Python loaders agree at two load addresses. See
[package checks](build/validation.json), [audio comparisons](build/blue-audio-validation.json),
[sanitizer log](build/audio-sanitized.log) and
[compiled instruction measurements](build/blackfin-shanti-audio-native-shanti-rc4.json).

## Hardware loading

On 12 December 2026, the OP-1 received this KNL, accepted the update and
restarted. A fresh read-only inventory confirms **Shanti 0.7.2-rc1 loaded**,
CRC `b97e8131`, with the firmware, preset inventory and other plugins unchanged.
Only `plugins/shanti.knl` was transferred. See the
[redacted loading check](build/hardware-validation.json). The creator approved
this sound and publication on 13 December 2026. The distributed KNL is byte-identical to the installed build;
its embedded version remains `0.7.2-rc1`.

## Rebuild

Python 3, clang, NumPy and ffmpeg are used for host checks; the external
Hundekraft 3.3.2 SDK and BF524 Blackfin toolchain build the KNL.

```sh
python3 tools/build.py --sdk /path/to/hundekraft-3.3.2-source --toolchain-bin /path/to/bfin/bin
clang -O1 -g -fsanitize=address,undefined -fno-sanitize-recover=all -Itests/include tests/shanti_audio.c -lm -o build/shanti-audio-sanitized
./build/shanti-audio-sanitized --test > build/audio-sanitized.log
python3 tools/check-blue-audio.py
python3 tools/bench-shanti-audio.py --toolchain-bin /path/to/bfin/bin --sdk /path/to/hundekraft-3.3.2-source --runner /path/to/runner.dylib
python3 tools/check-package.py --sdk /path/to/hundekraft-3.3.2-source
```

The optional ISA runner is external op1emu/bfin_sim tooling. The checked-in
baseline report identifies the old source measured. No firmware, SDK, private
device inventory, NAND/OTP or emulator runtime is included.
