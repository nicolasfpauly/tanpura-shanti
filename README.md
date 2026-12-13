# Shanti

Shanti is a six-voice plucked-string and vocal synth for the **original OP-1**
with **Hundekraft 3.3.2**. The screen combines a procedural kolam, a rice bowl,
an Om and a ghee lamp.

[Open the Shanti page and kolam generator](index.html). If viewing the source on GitHub, download the repository to open the interactive page locally.

## Latest release

[Download shanti.knl](https://github.com/nicolasfpauly/tanpura-shanti/releases/download/v0.7.2-rc1/shanti.knl) for **0.7.2-rc1**. Blue now spans a much wider
range from soft, round strings and hum to brighter jawari and vocal presence.
The midpoint preserves the previous sound. The approved graphics and reversed
visual white course are retained.

This build is checked with native DSP renders, six-voice isolation tests,
ASan/UBSan, the official KNL loaders and compiled Blackfin instruction
benchmarks. Loading on the physical OP-1 was verified after restart on 12 December 2026,
with presets, other plugins and firmware unchanged. Approved for publication
by the creator on 13 December 2026; see the
[version notes and evidence](native-shanti-rc4/README.md).

The engine and filename are now **shanti**. The
[28-preset ZIP](https://github.com/nicolasfpauly/tanpura-shanti/releases/download/v0.7.2-rc1/Shanti-presets-28.zip) contains the supplied
sounds converted to that engine name. Existing Shanti presets already work;
no reinstall is needed. Seven of the latest eight presets use the Hundekraft
reverb (Kali); `corde nue` is dry. This archive does not include personal edits
made on the instrument.

Listen to the dry native DSP: [blue 0/50/99 — strings](native-shanti-rc4/audio/01-cordes-bleu-0-50-99.mp3),
[blue 0/50/99 — MM](native-shanti-rc4/audio/02-mm-bleu-0-50-99.mp3),
[six-note chord sweep](native-shanti-rc4/audio/03-accord-bleu-aller-retour.mp3).
These are offline renders with explicit envelopes, not OP-1 recordings.

## Playing Shanti

| Encoder | Sound | Screen |
| --- | --- | --- |
| Blue | Soft / round through rich jawari and vocal presence | Harmony counter, rice and kolam density |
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
`native-shanti-rc4/`:

```sh
python3 tools/build.py --sdk /path/to/hundekraft-3.3.2-source --toolchain-bin /path/to/bfin/bin
```

The checked-in C tables and SVG are sufficient to rebuild `build/shanti.knl`.
The [version notes](native-shanti-rc4/README.md#rebuild) give the host-audio,
loader and optional instruction-benchmark commands. The firmware, SDK,
toolchain, emulator runtime and private device inventories remain external.

[Earlier builds and experiments](https://github.com/nicolasfpauly/tanpura-shanti/tree/archive/pre-dev3)
are archived on their own branch. See the [licence](LICENSE), [notice](NOTICE)
and [Kolam Maker licence](LICENSE-KOLAM-MAKER).
