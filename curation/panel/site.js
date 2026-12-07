'use strict';

const canvas = document.querySelector('#panel');
const ctx = canvas.getContext('2d');
const om = document.querySelector('.om');
const controls = Object.fromEntries(['blue', 'green', 'white', 'red'].map(name => [name, document.getElementById(name)]));
const values = Object.fromEntries(Object.keys(controls).map(name => [name, document.getElementById(name + '-value')]));

function dot(x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  const state = Object.fromEntries(Object.entries(controls).map(([name, input]) => [name, input.valueAsNumber]));
  const pattern = KolamGenerator.generate(state);
  const harmony = ShantiPanel.harmony(state.blue);
  const breath = (state.red + 100) / 200;
  for (const name of Object.keys(values)) {
    values[name].value = name === 'blue' ? harmony : (state[name] + 100) / 2;
  }
  canvas.dataset.paths = pattern.paths.length;
  canvas.dataset.points = pattern.points.length;

  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 320, 160);

  const heat = Math.max(0, (breath - .46) / .54);
  if (heat > 0) {
    ctx.save();
    ctx.translate(276, 76);
    ctx.scale(.55, 1.55);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 52);
    glow.addColorStop(0, `rgba(239,42,86,${heat * .25})`);
    glow.addColorStop(1, 'rgba(239,42,86,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-52, -52, 104, 104);
    ctx.restore();
  }
  om.style.opacity = String(.12 + breath * .88);

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) dot(96 + col * 16, 16 + row * 16, .75, '#77b8ff');
  }
  for (const [x, y] of pattern.points) dot(x, y, 1.15, '#32dc9b');
  for (const [x, y] of ShantiPanel.grains(state.blue)) dot(x, y, .46, '#77b8ff');

  ctx.strokeStyle = '#f5f4ed';
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  for (const path of pattern.paths) ctx.stroke(new Path2D(path.d));

  ctx.fillStyle = '#32dc9b';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HARMONY', 50, 95);
  ctx.fillStyle = '#091b13';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('PEACE', 271, 35);
  ctx.strokeStyle = '#77b8ff';
  ctx.lineWidth = 1.1;
  for (const digit of ShantiPanel.numberPaths(harmony)) {
    ctx.save();
    ctx.translate(digit.x, digit.y);
    ctx.stroke(new Path2D(digit.d));
    ctx.restore();
  }
}

for (const input of Object.values(controls)) input.addEventListener('input', render);
document.querySelector('#reset').addEventListener('click', () => {
  for (const input of Object.values(controls)) input.value = input.defaultValue;
  render();
});
render();
