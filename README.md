# Tanpura / Shanti

An experimental instrument for the **original OP-1**, running **Hundekraft 3.3.2**.
Six independently plucked strings evolve into resonant **A → AU → MM** voices,
with a kolam, rice, Om and ghee-lamp interface.

This repository preserves the working instrument, its presets, audio studies,
visual explorations and development history.

## Current checkpoint

**Shanti 0.6.0-rc1** is the current build. On **7 December 2026**, its SysEx
transfer and post-restart loading were verified on the physical OP-1. Eight new
presets were added, all twelve previous Tanpura presets retained, and the
firmware CRC remained unchanged. The user reported it was “working almost
perfectly”. The detailed machine checks and listening observations remain
separate in the [validation record](native-shanti-rc1/VALIDATION.md).

- [Installable KNL](native-shanti-rc1/dist/Tanpura-Shanti-0.6.0-rc1/tanpura.knl)
- [KNL, eight presets, editable source and validation ZIP](native-shanti-rc1/dist/Tanpura-Shanti-0.6.0-rc1-Hundekraft-3.3.2.zip)
- [Current source and instrument notes](native-shanti-rc1/README.md)
- [Verified device transfer report](native-shanti-rc1/build/sysex-transfer.json)
- [Build and test instructions](docs/BUILD.md)

The eight presets are `cordes`, `harmonium`, `velours`, `vowel a`, `vowel au`,
`vowel mm`, `aum` and `shanti`. Start with **aum** and **shanti**, in POLY mode.

## Four controls

| Dial | Visual role | Audio role |
|---|---|---|
| Blue — Harmony | Blue rice pile and 0–99 counter | Harmonic density and richness |
| Green — Body | Fixed-pitch 1 / 3 / 5 / 7 / 9 point matrix | Resonator body and gentle beating |
| White — Mouth | Kolam tracings, interlaces and negative spaces | A at the left, AU centrally, MM at the right |
| Red — Breath | Om, lamp, smoke and persistence | Plucked strings through vocal blending to a slowly articulating choir |

The last quarter of red introduces an approximately **8.7–9.6 second**
articulation cycle per note. New notes do not reset or reduce older voices.
The native **T2 ADSR** still controls volume and release. Vocal modulation does
not rebuild the kolam; square cells and matrix scale remain fixed.

## Listen and explore

The [eight dry native renders](native-shanti-rc1/build/native-audio/) come from
the actual plugin C with an explicit host envelope. Try
[AUM](native-shanti-rc1/build/native-audio/aum-lent.wav) or
[Shanti polyphony](native-shanti-rc1/build/native-audio/shanti-polyphonique.wav).
They are offline renders, not recordings of the physical OP-1.

The earlier [stereo listening studies](audio-studies/shanti-phonemes-2026-12-06/README.md)
include a shared room effect and prototype vocal synthesis. Their
[eight MP3s](audio-studies/shanti-phonemes-2026-12-06/output/) describe the sonic
direction; they are not bit-identical to the native instrument.

Playable historical visual explorations include
[Rituel + Réserve](native-remanence-rc9/preview-rituel-fusion/rituel-fusion.html),
[Rituel / Réserve](native-remanence-rc9/preview-rituel-reserve/rituel-reserve.html),
[Rémanence](v45/kolam-remanence.html) and
[colour/powder](v46/kolam-couleur-poudre.html).
Download and open the HTML locally; GitHub displays its source. Their mappings
and sound engines belong to their respective development stages.

## Design reference and next steps

The latest user mockup is the next visual reference, not a claim about the
currently installed layout:

![Latest Rituel layout reference](native-shanti-rc1/design/next-rituel-reference.png)

Editable reference:
[Figma — Tanpura / Kolam / Om, node 16:9460](https://www.figma.com/design/eZvC3HJt09LbZy1aunRJXG/Tanpura-%C2%B7-Kolam---Om-%E2%80%94-explorations-OP%E2%80%911?node-id=16-9460).
Re-read the live file before implementation because the user edits it directly.

Next work: more distinctive, authentic kolam selection, this refined layout,
and smoke steered by accelerometer tilt. See the [roadmap](docs/ROADMAP.md).
These changes have not yet been implemented.

## History and dependencies

The original study is preserved in
[docs/ORIGINAL-STUDY-README.md](docs/ORIGINAL-STUDY-README.md).
The `v2`–`v46` directories retain visual and audio experiments. `native*`
directories preserve successive OP-1 ports and release candidates; the current
instrument is **native-shanti-rc1**, not the original `native` directory.
For installation, use the current Shanti links above. Historical candidates
are preserved for research; respect any archived **DO_NOT_INSTALL.md** notices.

The SDK, Blackfin toolchain, emulator and proprietary OP-1 firmware are external
dependencies. Firmware images, OTP/NAND dumps and private device backups are not
part of this repository. Retained reports describe the checks actually run;
local development paths in historical reports are provenance, not portable
configuration.

Project code is GPL-3.0-or-later with the OP-1 firmware combination permission.
Kolam Maker material retains its MIT attribution. See [LICENSE](LICENSE),
[NOTICE](NOTICE) and [LICENSE-KOLAM-MAKER](LICENSE-KOLAM-MAKER).
