'use strict';

const canvas = document.querySelector('#panel');
const ctx = canvas.getContext('2d');
const names = ['blue', 'green', 'white'];
const controls = Object.fromEntries(names.map(name => [name, document.getElementById(name)]));
const values = Object.fromEntries(names.map(name => [name, document.getElementById(name + '-value')]));

function dot(x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  const state = Object.fromEntries(names.map(name => [name, controls[name].valueAsNumber]));
  const pattern = KolamGenerator.generate(state);
  for (const name of names) values[name].value = (state[name] + 100) / 2;

  canvas.dataset.paths = pattern.paths.length;
  canvas.dataset.points = pattern.points.length;

  // Centre the native 9×9 lattice in a square. Model coordinates stay intact.
  const scale = canvas.width / 160;
  ctx.setTransform(scale, 0, 0, scale, -80 * scale, 0);
  ctx.clearRect(80, 0, 160, 160);
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) dot(96 + col * 16, 16 + row * 16, .72, '#516851');
  }

  ctx.strokeStyle = '#f7f7ef';
  ctx.lineWidth = 1.35;
  ctx.lineJoin = 'round';
  for (const path of pattern.paths) ctx.stroke(new Path2D(path.d));
  for (const [x, y] of pattern.points) dot(x, y, 1.14, '#b4ec9f');
}

for (const input of Object.values(controls)) input.addEventListener('input', render);
document.querySelector('#reset').addEventListener('click', () => {
  for (const input of Object.values(controls)) input.value = input.defaultValue;
  render();
});

document.querySelector('#play-video').addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.title = 'YouTube video';
  frame.src = 'https://www.youtube-nocookie.com/embed/hHEWnFgUCwM?autoplay=1';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  document.querySelector('#video-player').replaceChildren(frame);
  frame.focus();
});
render();
