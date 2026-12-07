# Next iteration

Checkpoint: Shanti 0.6.0-rc1 is installed and its loading verified on the physical
OP-1. The following items were requested for a later build and are **not yet
implemented**.

## Preserve the working instrument

- Keep six independently plucked and articulated voices. A held do must continue
  when a sol or a full chord is added.
- Keep native T2 ADSR, responsive dial changes and the current sonic direction.
- Keep square cells, fixed matrix pitch, readable negative space and sizes
  **1 / 3 / 5 / 7 / 9**. Do not add zoom driven by point count.
- The blue rice pile remains stationary. Red controls Om/smoke intensity.

## Tilt-driven smoke

Use accelerometer gravity/tilt readings to steer the existing smoke field.

- Sideways tilt bends the plume; forward/back tilt adjusts its drift.
- Add gentle inertia, a small neutral dead zone and smoothing, so the plume
  feels floating and responds gradually.
- Reject short key-strike bumps so playing chords does not shake the smoke.
- Keep a calm default drift when the instrument is flat.
- Change the existing advection vector; avoid an additional heavy simulation.
- Keep red as the intensity control and do not introduce a fifth dial.

An accelerometer senses tilt and movement, not compass heading. It cannot infer
which direction the OP-1 faces while lying flat. Confirm axis signs and neutral
orientation on the physical instrument, then test cost and responsiveness with
six voices, maximum red and a sequencer-page round trip.

## More expressive kolam curation

Improve the choice and order of displayed kolams so moving white produces
clearer, more exciting differences, especially on the 9 × 9 matrix.

Preserve the authentic droplets, interlaces and airy openings from the approved
references. Select distinct internal structures and occasional meaningful
negative spaces. Maintain the same active matrix while changing a tracing;
keep visible clearance around the centre, frames and satellites. Avoid touching
components, isolated tiny rings and maze-like patterns.

Compare a compact contact sheet of candidate designs at native screen scale
before extending the bank. Distinctiveness matters more than a high count of
nearly identical variations.

## Refined Rituel layout

Use [the latest mockup](../native-shanti-rc1/design/next-rituel-reference.png) and
the [editable Figma node](https://www.figma.com/design/eZvC3HJt09LbZy1aunRJXG/Tanpura-%C2%B7-Kolam---Om-%E2%80%94-explorations-OP%E2%80%911?node-id=16-9460)
as the next reference: compact white kolam within the blue reserve, left-hand
rice/bowl and HARMONY counter, green PEACE badge, red Om and ghee lamp.

Re-read the current Figma state before changing the implementation. Preserve
native OP-1 lettering, pixel-scale stroke clarity and the visual separation of
rice, points, tracing and smoke. Review the result on the physical display;
a desktop screenshot alone cannot establish legibility there.
