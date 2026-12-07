# Shanti

Shanti is a six-voice plucked-string and vocal synth for the **original OP-1**
with **Hundekraft 3.3.2**. The screen combines a procedural kolam, a rice bowl,
an Om and a ghee lamp.

[Open the Shanti page and kolam generator](index.html). If viewing the source on GitHub, download the repository to open the interactive page locally.

## Current test build

[Download tanpura.knl](tanpura.knl) for **0.7.0-dev3**. It was transferred over
SysEx and verified as loaded on a physical OP-1 after restart, with CRC
`00a690d3`. This is a development build.

The [Shanti presets](native-shanti-rc2/presets/shanti) go in the OP-1’s synth
presets. Seven use the Hundekraft reverb (Kali); `corde nue` is dry.

## Playing Shanti

| Encoder | Sound | Screen |
| --- | --- | --- |
| Blue | Harmonic density and brightness | Harmony counter, rice and kolam density |
| Green | Resonator body and beating | Interlacing pattern |
| White | A, AU and closed-mouth M | Kolam stencil and frame |
| Red | Plucked strings through vocal blend | Om, lamp and smoke |

Turn normally for roughly three Harmony points per detent, or hold **Shift**
for one. Faster turns use the firmware’s accelerated deltas. For a vocal sweep,
raise Red, centre White and modulate the white synth parameter with a slow
bipolar LFO. The 25–75% white range reaches all three phonemes. Tilt steers the
smoke toward the raised side of the instrument.

## Build

Use the Hundekraft 3.3.2 source SDK and Blackfin toolchain. From
`native-shanti-rc2/`:

```sh
python3 tools/build.py --sdk /path/to/hundekraft-3.3.2-source --toolchain-bin /path/to/bfin/bin
python3 tools/check-loader.py --sdk /path/to/hundekraft-3.3.2-source
node tools/export-curation.js
python3 tools/check-geometry.py
```

The checked-in C tables and SVG are sufficient to rebuild the KNL. To regenerate
the screen SVG and Om coverage table, run `python3 tools/generate-screen.py`
with CairoSVG and Pillow installed.

[Earlier builds and experiments](https://github.com/nicolasfpauly/tanpura-shanti/tree/archive/pre-dev3)
are archived on their own branch. See the [licence](LICENSE), [notice](NOTICE)
and [Kolam Maker licence](LICENSE-KOLAM-MAKER).
