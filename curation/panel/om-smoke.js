'use strict';

// Shanti KNL, tanpura/kolam.c: flow_advance at full red, on a level device.
// These are its 23 × 22 emitter samples from the original 4-bit Om mask.
const omEmitter = new Uint8Array([
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 51, 238, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 170, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 238, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, 255, 0, 0, 0, 0, 255, 255, 255, 255, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 238, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0, 34, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 255, 255, 255, 34, 0, 0, 255, 255, 255, 0, 0, 0, 0, 34, 255, 255, 255, 0, 0, 0,
  0, 0, 0, 0, 119, 255, 0, 0, 0, 255, 255, 255, 0, 0, 0, 119, 255, 255, 255, 255, 255, 68, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 221, 255, 255, 136, 0, 0, 0, 255, 255, 238, 0, 255, 255, 255, 0,
  0, 0, 0, 0, 0, 17, 255, 255, 255, 255, 255, 0, 0, 0, 17, 255, 255, 0, 0, 0, 255, 255, 255,
  0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 238, 0, 255, 255, 255, 0, 0, 0, 255, 255, 255,
  0, 119, 255, 255, 0, 0, 0, 0, 0, 170, 255, 255, 255, 255, 255, 255, 153, 0, 0, 0, 255, 255, 255,
  0, 255, 255, 255, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0, 255, 255, 255,
  0, 0, 255, 255, 255, 0, 0, 0, 0, 0, 0, 255, 255, 136, 0, 0, 255, 255, 0, 0, 255, 255, 187,
  0, 0, 255, 255, 255, 0, 0, 0, 0, 0, 34, 255, 255, 153, 0, 0, 255, 255, 255, 255, 255, 255, 0,
  0, 0, 0, 255, 255, 255, 0, 0, 0, 0, 255, 255, 255, 0, 0, 0, 0, 255, 255, 255, 255, 0, 0,
  0, 0, 0, 0, 255, 255, 255, 255, 221, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 119, 255, 153, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
]);

const smokeWidth = 42;
const smokeHeight = 80;
const smokeStepMs = 105;
const smokeFadeEnd = 54;
const smokeBaseFade = Float32Array.from({length: smokeHeight}, (_, row) => {
  const fade = Math.max(0, Math.min(1, (smokeFadeEnd - row) / 10));
  return fade * fade * (3 - 2 * fade);
});
const smokeSine = Int16Array.from({length: 1024}, (_, index) =>
  Math.round(Math.sin(index * Math.PI / 512) * 32767));

// A steady optical envelope substitutes for the KNL's live audio voices.
const smokeEnvelope = 12000;
const lampFeed = (68 + Math.trunc(smokeEnvelope * 130 / 32767)) * 32767 >> 15;
const omFeed = 60 + Math.trunc(smokeEnvelope * 60 / 32767);

function advanceOmSmoke(front, back, phase) {
  for (let y = 0; y < smokeHeight - 1; y++) {
    const wind = smokeSine[(phase + y * 4) & 1023] >> 10;
    const weight = Math.abs(wind);
    const direction = wind < 0 ? -1 : 1;
    const source = (y + 1) * smokeWidth;
    const target = y * smokeWidth;
    for (let x = 1; x < smokeWidth - 1; x++) {
      const at = source + x;
      const mixed = (front[at] * (256 - weight) + front[at + direction] * weight) >> 8;
      const density = (6 * mixed + front[at - 1] + front[at + 1]) >> 3;
      back[target + x] = Math.max(0, density - 1);
    }
  }

  for (let y = 55; y < 64; y++) {
    for (let x = 21; x < 29; x++) {
      const at = y * smokeWidth + x;
      const density = lampFeed - ((x - 25) ** 2 + (y - 60) ** 2) * 7;
      if (density > back[at]) back[at] = density;
    }
  }

  for (let y = 30; y < 52; y++) {
    for (let x = 6; x < 29; x++) {
      const at = y * smokeWidth + x;
      const coverage = omEmitter[(y - 30) * 23 + x - 6];
      const density = Math.min(255, Math.trunc(coverage * omFeed / 100)) * 32767 >> 15;
      if (density > back[at]) back[at] = density;
    }
  }
}

function startPageSmoke(canvas, mark, reducedMotion) {
  const context = canvas.getContext('2d');
  const texture = Object.assign(document.createElement('canvas'), {width: smokeWidth, height: smokeHeight});
  const textureContext = texture.getContext('2d');
  if (!context || !textureContext) return;

  let front = new Uint8Array(smokeWidth * smokeHeight);
  let back = new Uint8Array(front.length);
  const pixels = textureContext.createImageData(smokeWidth, smokeHeight);
  for (let index = 0; index < pixels.data.length; index += 4) {
    pixels.data[index] = 255;
    pixels.data[index + 1] = 66;
    pixels.data[index + 2] = 63;
  }

  let phase = 0;
  let lastStep = 0;
  let animation = 0;
  let needsPaint = true;

  function render() {
    const width = Math.round(canvas.clientWidth);
    const height = Math.round(canvas.clientHeight);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.clearRect(0, 0, width, height);

    const bounds = mark.getBoundingClientRect();
    const scale = bounds.width / 22;
    const omTop = bounds.top + window.scrollY;
    const anchor = bounds.left + bounds.width / 2;
    const nearRise = 30 * scale;
    const pageReach = Math.min(1, Math.max(0, (phase - 30) / 120));

    // Keep the native scale close to Om and gradually map the upper
    // rows to document height. Only the current viewport is rasterised.
    function viewportY(row) {
      if (row >= 30) return bounds.top + (row - 30) * bounds.height / 22;
      const progress = (30 - row) / 30;
      return bounds.top - nearRise * progress - Math.max(0, omTop - nearRise) * pageReach * progress ** 2.8;
    }

    // The lamp still feeds the native field, but the page only shows Om.
    for (let row = 0; row < smokeFadeEnd; row++) {
      const top = Math.round(viewportY(row));
      const bottom = Math.round(viewportY(row + 1));
      if (bottom <= 0 || top >= height || bottom <= top) continue;
      const distance = Math.max(0, (30 - row) / 30);
      const pixelWidth = scale * (1 + 1.4 * distance);
      context.drawImage(texture, 0, row, smokeWidth, 1,
        anchor - 17.5 * pixelWidth, top, smokeWidth * pixelWidth, bottom - top);
    }
  }

  function tick(now) {
    if (!lastStep || now - lastStep >= smokeStepMs) {
      advanceOmSmoke(front, back, ++phase);
      [front, back] = [back, front];
      lastStep = now;
      for (let index = 0; index < front.length; index++) {
        // The native red palette was drawn onto black. Composite the same
        // red onto paper using the native smoke cut-off as the alpha floor.
        const alpha = Math.min(64, Math.max(0, front[index] - 4) * .48);
        pixels.data[index * 4 + 3] = alpha * smokeBaseFade[Math.floor(index / smokeWidth)];
      }
      textureContext.putImageData(pixels, 0, 0);
      needsPaint = true;
    }
    if (needsPaint) {
      render();
      needsPaint = false;
    }
    animation = requestAnimationFrame(tick);
  }

  function syncMotionPreference() {
    cancelAnimationFrame(animation);
    lastStep = 0;
    if (!reducedMotion.matches) animation = requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', () => { needsPaint = true; }, {passive: true});
  window.addEventListener('resize', () => { needsPaint = true; });
  reducedMotion.addEventListener('change', syncMotionPreference);
  syncMotionPreference();
}

const smokeCanvas = document.querySelector('.page-smoke');
const smokeMark = document.querySelector('.om-mark');
if (smokeCanvas && smokeMark) {
  startPageSmoke(smokeCanvas, smokeMark, window.matchMedia('(prefers-reduced-motion: reduce)'));
}
