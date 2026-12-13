Shanti turns six independently plucked strings into resonant A → AU → MM voices, with a kolam, rice, Om and ghee-lamp display on the original OP-1.

This is the exact **0.7.2-rc1** KNL loaded and checked on the OP-1 on 12 December 2026, approved for publication by its creator on 13 December. The embedded version and binary are unchanged.

### What changed

- A wider blue control: soft, round strings and hum through richer jawari, upper harmonics and vocal presence. The midpoint retains the previous sound in the controlled native comparisons.
- Six independent voices, with native T2 envelopes and T4 vowel modulation.
- The approved visuals, centered layout, native lettering, cumulative blue growth and reversed visual white course are retained.
- Lower compiled audio instruction cost in the tested six-voice cases. These measurements exclude stock DSP, effects, graphics and memory stalls.

### Download and install

For the **original OP-1 with Hundekraft 3.3.2**. Add **shanti.knl** through the Hundekraft Workshop plugin transfer and confirm on the instrument when prompted. This is a plugin, not a firmware image.

**Shanti-presets-28.zip** contains the 28 supplied presets using the `shanti` engine name. Unzip its `shanti` folder into the OP-1 synth presets location. Existing Shanti presets work without conversion or reinstall. The ZIP contains supplied sounds, not personal edits from the instrument. The presets that use Kali retain the native Hundekraft reverb.

**SHA256SUMS.txt** verifies the two downloadable files. Editable source, licensing, listening examples and validation reports are included in the repository under `native-shanti-rc4`.

Loading after restart was verified with the preset inventory, other plugins and firmware unchanged. The native tests cover independent voices and release, extreme controls, high notes, clipping probes, fixed-point arithmetic and both official loaders.
