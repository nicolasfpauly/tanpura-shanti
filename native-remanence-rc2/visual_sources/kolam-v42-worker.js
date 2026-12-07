// Kolam Maker -- South Indian dot-grid designs drawn with one unbroken line.
//
// A sikku kolam is a "mirror curve": put a dot in the middle of every cell
// of a grid, and imagine a ray of light leaving the middle of a cell side at
// 45 degrees. Every time it reaches the middle of the next side it either
// goes straight on (crossing the line already there) or it bounces off a
// two-sided mirror placed on that point, and the border of the grid is all
// mirrors. The ray always comes back to where it started, after looping
// around dots. The art is to place the mirrors so that a single line visits
// every part of the grid: one line, around every dot.
//
// Coordinates are doubled so everything is an integer: the dots are at
// (odd, odd), the cell corners at (even, even), and the points where the
// line can cross or turn ("crossings") at (odd, even) or (even, odd).

const S = 720; // drawing size
const CROSS = 0, H = 1, V = 2; // state of a crossing: line crosses, or mirror horizontal / vertical

const SHAPES = {
  square: { name: "Square" },
  diamond: { name: "Diamond" },
  rect: { name: "Rectangle" },
};
const SYMS = {
  rot4: { name: "Four-fold" },
  d4: { name: "Mirror" },
  rot2: { name: "Two-fold" },
  none: { name: "None" },
};
const LOOKS = {
  rice: { name: "Rice flour", bg: "#5b2f22", line: "#f7f1e3", dot: "#f7f1e3" },
  granite: { name: "Doorstep", bg: "#34332f", line: "#fbfaf5", dot: "#e9e4d6" },
  turmeric: { name: "Festival", bg: "#173a2e", line: "#ffcd4a", dot: "#ff7a6b" },
  slate: { name: "Chalk", bg: "#28303a", line: "#eaf2f8", dot: "#9fb4c7" },
  ink: { name: "Ink", bg: "#f3ecdc", line: "#2a211b", dot: "#b3261e" },
};
// when the design has more than one line, each gets its own color
const LOOP_COLORS = ["#ffd166", "#7ad3ff", "#ff8fab", "#a0e57a", "#c3a6ff", "#ffb36b", "#6ff0d2", "#ff6b6b"];

const opts = {
  shape: "square",
  n: 7, // square side, diamond "radius" (rows 1, 3, 5, ... 2n-1), rectangle columns
  rows: 5, // rectangle rows
  sym: "rot4",
  turns: 45, // how many crossings become mirrors when generating, in %
  look: "rice",
  width: 12, // line width, % of the dot spacing
  round: 55, // roundness of the loops
  dots: true,
  texture: true,
  speed: 5,
};
let grid = null; // { cw, ch, W, H, cells }
let st = null; // Uint8Array of crossing states, by index Y*(W+1)+X
let loops = []; // traced lines
let seed = 1;
let anim = null; // running "draw it" animation

const $e = (id) => document.getElementById(id);

// ---------------------------------------------------------------- random

function rng(s) {
  s = s % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
function shuffle(a, rand) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------- the grid of dots

function makeGrid() {
  let cw, ch;
  const sh = opts.shape;
  if (sh === "square") cw = ch = opts.n;
  else if (sh === "diamond") cw = ch = 2 * opts.n - 1;
  else (cw = opts.n), (ch = opts.rows);
  const cells = new Uint8Array(cw * ch);
  for (let j = 0; j < ch; j++)
    for (let i = 0; i < cw; i++) {
      const c = opts.n - 1;
      cells[j * cw + i] = sh === "diamond" ? (Math.abs(i - c) + Math.abs(j - c) <= c ? 1 : 0) : 1;
    }
  return { cw, ch, W: 2 * cw, H: 2 * ch, cells };
}
const hasCell = (g, i, j) => i >= 0 && j >= 0 && i < g.cw && j < g.ch && g.cells[j * g.cw + i] === 1;
const idx = (g, X, Y) => Y * (g.W + 1) + X;

// the two cells on either side of a crossing
function sides(g, X, Y) {
  return X % 2 === 0
    ? [hasCell(g, X / 2 - 1, (Y - 1) / 2), hasCell(g, X / 2, (Y - 1) / 2)] // on a vertical cell side
    : [hasCell(g, (X - 1) / 2, Y / 2 - 1), hasCell(g, (X - 1) / 2, Y / 2)]; // on a horizontal one
}
// crossings between two dots, where the user (or the generator) decides
function innerCrossings(g) {
  const out = [];
  for (let Y = 0; Y <= g.H; Y++)
    for (let X = (Y + 1) % 2; X <= g.W; X += 2) {
      const [a, b] = sides(g, X, Y);
      if (a && b) out.push([X, Y]);
    }
  return out;
}
// state of a crossing: on the edge of the grid the line always bounces back
function stateAt(g, s, X, Y) {
  const [a, b] = sides(g, X, Y);
  if (a && b) return s[idx(g, X, Y)];
  return X % 2 === 0 ? V : H;
}

// ---------------------------------------------------------------- tracing the line

// Follows the line from crossing to crossing until it comes back, for every
// piece of line not yet visited. Each loop is a list of [X, Y, state].
function trace(g, s) {
  const KW = 2 * g.H + 1;
  const seen = new Uint8Array((2 * g.W + 1) * KW);
  const out = [];
  for (let j = 0; j < g.ch; j++)
    for (let i = 0; i < g.cw; i++) {
      if (!hasCell(g, i, j)) continue;
      const cx = 2 * i + 1, cy = 2 * j + 1;
      // the four sides of the diamond around this dot: N->E, E->S, S->W, W->N
      const starts = [[cx, cy - 1, 1, 1], [cx + 1, cy, -1, 1], [cx, cy + 1, -1, -1], [cx - 1, cy, 1, -1]];
      for (const [x0, y0, dx0, dy0] of starts) {
        if (seen[(2 * x0 + dx0) * KW + (2 * y0 + dy0)]) continue;
        const pts = [];
        let x = x0, y = y0, dx = dx0, dy = dy0;
        do {
          const nx = x + dx, ny = y + dy;
          seen[(x + nx) * KW + (y + ny)] = 1;
          const t = stateAt(g, s, nx, ny);
          if (t === H) dy = -dy;
          else if (t === V) dx = -dx;
          pts.push([nx, ny, t]);
          x = nx;
          y = ny;
        } while (!(x === x0 && y === y0 && dx === dx0 && dy === dy0));
        out.push(pts);
      }
    }
  return out;
}
const countLoops = (g, s) => trace(g, s).length;

// ---------------------------------------------------------------- symmetry

// the transformations of the chosen symmetry, as (X, Y) -> [X', Y', swapsHV]
function symmetries(g, sym) {
  const { W, H: Hh } = g;
  const sq = W === Hh;
  const id = (X, Y) => [X, Y, false];
  const r180 = (X, Y) => [W - X, Hh - Y, false];
  const r90 = (X, Y) => [W - Y, X, true];
  const r270 = (X, Y) => [Y, Hh - X, true];
  const fx = (X, Y) => [W - X, Y, false];
  const fy = (X, Y) => [X, Hh - Y, false];
  const d1 = (X, Y) => [Y, X, true];
  const d2 = (X, Y) => [Hh - Y, W - X, true];
  if (sym === "none") return [id];
  if (sym === "rot2") return [id, r180];
  if (sym === "rot4") return sq ? [id, r90, r180, r270] : [id, r180];
  return sq ? [id, r90, r180, r270, fx, fy, d1, d2] : [id, fx, fy, r180];
}
// groups the inner crossings into orbits, which change together; an orbit
// is a list of [index, swapsHV]. A crossing mapped onto itself with H and V
// swapped can only stay a crossing, so its orbit is left out.
function orbits(g, sym) {
  const T = symmetries(g, sym);
  const done = new Set();
  const out = [];
  for (const [X, Y] of innerCrossings(g)) {
    const k = idx(g, X, Y);
    if (done.has(k)) continue;
    const orb = new Map();
    let ok = true;
    for (const t of T) {
      const [x2, y2, sw] = t(X, Y);
      const k2 = idx(g, x2, y2);
      if (orb.has(k2) && orb.get(k2) !== sw) ok = false;
      orb.set(k2, sw);
      done.add(k2);
    }
    if (ok) out.push([...orb.entries()]);
  }
  return out;
}
const flipHV = (o) => (o === H ? V : o === V ? H : o);
function setOrbit(s, orb, o) {
  for (const [k, sw] of orb) s[k] = sw ? flipHV(o) : o;
}

// ---------------------------------------------------------------- one single line

// Adding a mirror where two different lines cross always joins them into
// one. Where a line crosses itself, one of the two mirrors keeps it in one
// piece and the other splits it in two. So mirrors are tried in random
// order and kept when they don't make more lines, then more are added
// until only one line is left.
function joinLines(g, s, orbs, rand, cur) {
  for (let pass = 0; pass < 4 && cur > 1; pass++) {
    for (const orb of shuffle(orbs.slice(), rand)) {
      const k0 = orb[0][0];
      const was = s[k0] === CROSS ? CROSS : orb[0][1] ? flipHV(s[k0]) : s[k0];
      const tries = shuffle([H, V, CROSS].filter((o) => o !== was), rand);
      for (const o of tries) {
        setOrbit(s, orb, o);
        const n = countLoops(g, s);
        if (n < cur) {
          cur = n;
          break;
        }
        setOrbit(s, orb, was);
      }
      if (cur === 1) break;
    }
  }
  return cur;
}
function generate(g, sym, density, rand) {
  const s = new Uint8Array((g.W + 1) * (g.H + 1));
  const orbs = orbits(g, sym);
  let cur = countLoops(g, s);
  for (const orb of shuffle(orbs.slice(), rand)) {
    if (rand() * 100 >= density) continue;
    const first = rand() < 0.5 ? H : V;
    for (const o of [first, flipHV(first)]) {
      setOrbit(s, orb, o);
      const n = countLoops(g, s);
      if (n <= cur) {
        cur = n;
        break;
      }
      setOrbit(s, orb, CROSS);
    }
  }
  cur = joinLines(g, s, orbs, rand, cur);
  return { s, lines: cur };
}
function newKolam() {
  stopAnim();
  grid = makeGrid();
  seed = Math.floor(Math.random() * 1e9) + 1;
  const rand = rng(seed);
  let best = null;
  // a symmetric single line isn't always reachable: try a few times, then
  // relax the symmetry
  const fall = { d4: ["d4", "rot4", "rot2", "none"], rot4: ["rot4", "rot2", "none"], rot2: ["rot2", "none"], none: ["none"] }[opts.sym];
  for (const sym of fall) {
    for (let t = 0; t < 12; t++) {
      const r = generate(grid, sym, opts.turns, rand);
      if (!best || r.lines < best.lines) best = r;
      if (r.lines === 1) break;
    }
    if (best.lines === 1) break;
  }
  st = best.s;
  update();
}
function makeOneLine() {
  stopAnim();
  const rand = rng(Math.floor(Math.random() * 1e9) + 1);
  const n = countLoops(grid, st);
  const left = joinLines(grid, st, orbits(grid, opts.sym), rand, n);
  if (left > 1) joinLines(grid, st, orbits(grid, "none"), rand, left);
  update();
}

// ---------------------------------------------------------------- drawing

function geom(g) {
  const u = S / (Math.max(g.W, g.H) + 2.4); // pixels per half dot spacing
  return { u, ox: (S - g.W * u) / 2, oy: (S - g.H * u) / 2 };
}
const f1 = (v) => Math.round(v * 10) / 10;

// a loop as an SVG path: straight through the crossings, and a curve
// around the dot where the line bounces off a mirror
function loopPath(pts, G, k) {
  const n = pts.length;
  const P = (p) => [G.ox + p[0] * G.u, G.oy + p[1] * G.u];
  const mid = (i) => {
    const a = P(pts[(i - 1 + n) % n]), b = P(pts[i % n]);
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  let m = mid(0);
  let d = `M${f1(m[0])} ${f1(m[1])}`;
  for (let i = 0; i < n; i++) {
    const q = P(pts[i]), b = mid(i + 1);
    if (pts[i][2] === CROSS) d += `L${f1(b[0])} ${f1(b[1])}`;
    else
      d += `C${f1(m[0] + k * (q[0] - m[0]))} ${f1(m[1] + k * (q[1] - m[1]))} ${f1(b[0] + k * (q[0] - b[0]))} ${f1(b[1] + k * (q[1] - b[1]))} ${f1(b[0])} ${f1(b[1])}`;
    m = b;
  }
  return d + "Z";
}

function svgMarkup(forExport) {
  const g = grid, G = geom(g), L = LOOKS[opts.look];
  const cell = 2 * G.u;
  const lw = (opts.width / 100) * cell;
  const k = 0.15 + (opts.round / 100) * 0.75; // 0.55 makes a circle around a single dot
  const multi = loops.length > 1;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}"${forExport ? "" : ' class="plain"'}>`;
  if (opts.texture)
    s += `<defs><filter id="powder" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${f1(lw * 0.35)}" xChannelSelector="R" yChannelSelector="G" result="d"/><feComponentTransfer in="n" result="g"><feFuncA type="linear" slope="2.2" intercept="0.05"/></feComponentTransfer><feComposite in="d" in2="g" operator="in"/></filter></defs>`;
  s += `<rect width="${S}" height="${S}" fill="${L.bg}"/>`;
  const filt = opts.texture ? ' filter="url(#powder)"' : "";
  if (opts.dots) {
    s += `<g fill="${L.dot}"${filt}>`;
    for (let j = 0; j < g.ch; j++)
      for (let i = 0; i < g.cw; i++)
        if (hasCell(g, i, j)) s += `<circle cx="${f1(G.ox + (2 * i + 1) * G.u)}" cy="${f1(G.oy + (2 * j + 1) * G.u)}" r="${f1(Math.max(1.5, cell * 0.075))}"/>`;
    s += "</g>";
  }
  s += `<g id="lines" fill="none" stroke-width="${f1(lw)}" stroke-linecap="round" stroke-linejoin="round"${filt}>`;
  loops.forEach((pts, i) => {
    s += `<path d="${loopPath(pts, G, k)}" stroke="${multi ? LOOP_COLORS[i % LOOP_COLORS.length] : L.line}"/>`;
  });
  s += "</g>";
  if (!forExport) {
    // click targets on the crossings between dots
    s += `<g id="hits">`;
    for (const [X, Y] of innerCrossings(g))
      s += `<circle class="hit" data-x="${X}" data-y="${Y}" cx="${f1(G.ox + X * G.u)}" cy="${f1(G.oy + Y * G.u)}" r="${f1(G.u * 0.55)}"/>`;
    s += `</g><circle id="hand" r="${f1(Math.max(4, lw * 0.9))}" fill="none" stroke="${L.line}" stroke-width="2" opacity="0"/>`;
  }
  return s + "</svg>";
}

function render() {
  loops = trace(grid, st);
  $e("kolam").innerHTML = svgMarkup(false);
  renderStats();
}

function renderStats() {
  const g = grid;
  let dots = 0, cross = 0, turns = 0;
  for (let k = 0; k < g.cells.length; k++) dots += g.cells[k];
  for (const [X, Y] of innerCrossings(g)) st[idx(g, X, Y)] === CROSS ? cross++ : turns++;
  const segs = loops.reduce((a, p) => a + p.length, 0);
  const one = loops.length === 1;
  const tile = (k, v) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  $e("stats").innerHTML =
    tile("Dots", dots) +
    tile("Lines", one ? "1 &#10003;" : loops.length) +
    tile("Crossings", cross) +
    tile("Turns", turns) +
    tile("Length", `${Math.round(segs * Math.SQRT1_2)} dots`);
  const note = $e("line-note");
  note.textContent = one
    ? "One unbroken line loops around every dot. Click between two dots to change how the line passes there."
    : `${loops.length} separate lines, in colors. Click between dots to join them, or let the page do it.`;
  $e("join").hidden = one;
}

// ---------------------------------------------------------------- draw it (animation)

function stopAnim() {
  if (anim) cancelAnimationFrame(anim.raf);
  anim = null;
  const b = $e("draw");
  if (b) b.textContent = "Draw it";
}
function drawIt() {
  if (anim) {
    stopAnim();
    render();
    return;
  }
  const paths = [...$e("kolam").querySelectorAll("#lines path")];
  const hand = $e("hand");
  const lens = paths.map((p) => p.getTotalLength());
  paths.forEach((p, i) => {
    p.style.strokeDasharray = `${lens[i]} ${lens[i] + 10}`;
    p.style.strokeDashoffset = lens[i];
  });
  $e("draw").textContent = "Stop";
  const pxPerSec = 40 + opts.speed * 45;
  let i = 0, done = 0, last = performance.now();
  anim = {};
  const step = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    done += dt * pxPerSec;
    while (i < paths.length && done >= lens[i]) {
      paths[i].style.strokeDashoffset = 0;
      done -= lens[i];
      i++;
    }
    if (i >= paths.length) {
      hand.setAttribute("opacity", 0);
      paths.forEach((p) => (p.style.strokeDasharray = p.style.strokeDashoffset = ""));
      stopAnim();
      return;
    }
    paths[i].style.strokeDashoffset = lens[i] - done;
    const pt = paths[i].getPointAtLength(done);
    hand.setAttribute("cx", pt.x);
    hand.setAttribute("cy", pt.y);
    hand.setAttribute("opacity", 0.9);
    anim.raf = requestAnimationFrame(step);
  };
  anim.raf = requestAnimationFrame(step);
}

// ---------------------------------------------------------------- editing by hand

function clickCrossing(e) {
  const t = e.target.closest(".hit");
  if (!t) return;
  stopAnim();
  const X = +t.dataset.x, Y = +t.dataset.y;
  const k = idx(grid, X, Y);
  const next = (st[k] + 1) % 3; // crossing -> horizontal mirror -> vertical mirror
  if ($e("sym-edit").checked) {
    const orb = orbits(grid, opts.sym).find((o) => o.some(([kk]) => kk === k));
    if (orb) {
      // keep the clicked crossing as the reference of its orbit
      const sw = orb.find(([kk]) => kk === k)[1];
      setOrbit(st, orb, sw ? flipHV(next) : next);
    } else st[k] = next;
  } else st[k] = next;
  update();
}

// ---------------------------------------------------------------- the design in the address

const ABC = "abcdefghijklmnopqrstuvwxyz_"; // 3 crossings per letter
function encode() {
  const cs = innerCrossings(grid).map(([X, Y]) => st[idx(grid, X, Y)]);
  let out = "";
  for (let i = 0; i < cs.length; i += 3) out += ABC[(cs[i] || 0) * 9 + (cs[i + 1] || 0) * 3 + (cs[i + 2] || 0)];
  return out;
}
function decode(str) {
  const cs = innerCrossings(grid);
  const s = new Uint8Array((grid.W + 1) * (grid.H + 1));
  if (str.length !== Math.ceil(cs.length / 3)) return null;
  for (let i = 0; i < cs.length; i++) {
    const v = ABC.indexOf(str[Math.floor(i / 3)]);
    if (v < 0) return null;
    s[idx(grid, ...cs[i])] = Math.floor(v / [9, 3, 1][i % 3]) % 3;
  }
  return s;
}
function writeUrl() {
  const q = new URLSearchParams();
  q.set("shape", opts.shape);
  q.set("n", opts.n);
  if (opts.shape === "rect") q.set("rows", opts.rows);
  q.set("k", encode());
  history.replaceState(null, "", "#" + q.toString());
}
function readUrl() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (!q.get("k")) return false;
  const int = (k, lo, hi, def) => {
    const v = parseInt(q.get(k), 10);
    return isNaN(v) ? def : Math.max(lo, Math.min(hi, v));
  };
  if (SHAPES[q.get("shape")]) opts.shape = q.get("shape");
  opts.n = int("n", 1, 15, opts.n);
  opts.rows = int("rows", 1, 15, opts.rows);
  grid = makeGrid();
  const s = decode(q.get("k"));
  if (!s) return false;
  st = s;
  return true;
}

// ---------------------------------------------------------------- controls

const LS = "kolam-maker";
function saveLook() {
  try {
    const { look, width, round, dots, texture, speed, sym, turns } = opts;
    localStorage.setItem(LS, JSON.stringify({ look, width, round, dots, texture, speed, sym, turns }));
  } catch (e) {}
}
function loadLook() {
  try {
    Object.assign(opts, JSON.parse(localStorage.getItem(LS)) || {});
  } catch (e) {}
  if (!LOOKS[opts.look]) opts.look = "rice";
  if (!SYMS[opts.sym]) opts.sym = "rot4";
}
function update() {
  render();
  writeUrl();
  saveLook();
}

function chips(id, items, key, onPick) {
  const el = $e(id);
  el.innerHTML = Object.entries(items)
    .map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${opts[key] === k}">${v.name}</button>`)
    .join("");
  el.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    opts[key] = b.dataset.k;
    el.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    onPick();
  };
}
function sizeControls() {
  const sh = opts.shape;
  const max = sh === "diamond" ? 7 : sh === "square" ? 13 : 15;
  const min = sh === "diamond" ? 2 : 2;
  opts.n = Math.max(min, Math.min(max, opts.n));
  const n = $e("size");
  n.min = min;
  n.max = max;
  n.value = opts.n;
  $e("size-label").textContent = sh === "rect" ? "Columns" : sh === "diamond" ? "Rows to the middle" : "Dots per side";
  const showN = () =>
    sh === "diamond"
      ? Array.from({ length: 2 * opts.n - 1 }, (_, i) => 2 * (opts.n - Math.abs(opts.n - 1 - i)) - 1).join("-")
      : sh === "rect"
        ? opts.n
        : `${opts.n} × ${opts.n}`;
  $e("size-val").textContent = showN();
  $e("rows-ctl").hidden = sh !== "rect";
  $e("rows").value = opts.rows;
  $e("rows-val").textContent = opts.rows;
}
function rangeCtl(id, key, fmt, onChange) {
  const el = $e(id);
  el.value = opts[key];
  const show = () => ($e(id + "-val").textContent = fmt(opts[key]));
  show();
  el.addEventListener("input", () => {
    opts[key] = +el.value;
    show();
    onChange();
  });
}

function download(name, href) {
  const a = document.createElement("a");
  a.download = name;
  a.href = href;
  a.click();
}
function saveSvg() {
  download("kolam.svg", URL.createObjectURL(new Blob([svgMarkup(true)], { type: "image/svg+xml" })));
}
function savePng() {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 2000;
    c.getContext("2d").drawImage(img, 0, 0, 2000, 2000);
    download("kolam.png", c.toDataURL("image/png"));
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgMarkup(true));
}

function initKolam() {
  loadLook();
  const fromUrl = readUrl();
  chips("shape-chips", SHAPES, "shape", () => {
    opts.n = { square: 7, diamond: 4, rect: 8 }[opts.shape];
    sizeControls();
    newKolam();
  });
  chips("sym-chips", SYMS, "sym", newKolam);
  chips("look-chips", LOOKS, "look", update);
  sizeControls();
  $e("size").addEventListener("input", () => {
    opts.n = +$e("size").value;
    sizeControls();
    newKolam();
  });
  $e("rows").addEventListener("input", () => {
    opts.rows = +$e("rows").value;
    sizeControls();
    newKolam();
  });
  rangeCtl("turns", "turns", (v) => `${v}%`, newKolam);
  rangeCtl("width", "width", (v) => `${v}%`, update);
  rangeCtl("round", "round", (v) => `${v}%`, update);
  rangeCtl("speed", "speed", (v) => v, () => {});
  $e("o-dots").checked = opts.dots;
  $e("o-texture").checked = opts.texture;
  $e("o-dots").addEventListener("change", (e) => ((opts.dots = e.target.checked), update()));
  $e("o-texture").addEventListener("change", (e) => ((opts.texture = e.target.checked), update()));
  $e("new").addEventListener("click", newKolam);
  $e("join").addEventListener("click", makeOneLine);
  $e("draw").addEventListener("click", drawIt);
  $e("clear").addEventListener("click", () => {
    stopAnim();
    st = new Uint8Array((grid.W + 1) * (grid.H + 1));
    update();
  });
  $e("export-png").addEventListener("click", savePng);
  $e("export-svg").addEventListener("click", saveSvg);
  $e("kolam").addEventListener("click", clickCrossing);
  if (fromUrl) update();
  else newKolam();
}

/* M1 reference: crossings locked, three visual controls plus red family. */
const MATRIX_STEPS=[[1,1],[3,3],[5,5],[7,7],[9,9]];
const TRACES=['Tressage','Gouttes','Rubans','Nœuds','Rotation'];
const COMPOSITIONS=['Centre','Cadre','Ornements','Losange'];
const FAMILIES=COMPOSITIONS.map(name=>({name,home:4}));
const MAPPINGS=[{id:'M2',name:'Tracé + composition',route:[0,1,2,3]}];
function anchored(x,lo,mid,hi){return x<0?mid+(mid-lo)*x/100:mid+(hi-mid)*x/100;}
function organicLifetime(){return 5;}
function choice(v,n){return Math.min(n-1,Math.floor((v+100)*n/200));}
// A common 14 px lattice: odd sizes add outer rows without shifting old dots.
function matrixLimit(composition=0){return composition===3?7:9;}
function matrixSizes(composition=0){return composition===3?[3,5,7]:[3,5,7,9];}
function matrixStage(blue,composition=0){const last=matrixSizes(composition).length-1;return Math.max(0,Math.min(last+2,Math.round(anchored(blue,0,Math.min(2,last),last+2))));}
function matrixStep(blue,composition=0){const sizes=matrixSizes(composition);return sizes[Math.min(sizes.length-1,matrixStage(blue,composition))]-3;}
function satelliteSize(blue,composition=0){const beyond=matrixStage(blue,composition)-(matrixSizes(composition).length-1);return beyond>=2?5:beyond===1?3:0;}
function matrixLabel(blue,composition=0){const n=matrixStep(blue,composition)+3,m=satelliteSize(blue,composition);return n+' × '+n+(m?' + satellites':'');}
function visualSettings(v){
 const composition=choice(v[3],COMPOSITIONS.length),traced=choice(v[1],5);
 return [matrixStep(v[0],composition),0,0,0,composition===2?100:0,0,traced===4?5:4,0,composition===1?9:composition===3?10:0,(100-v[2])*.44,0,composition,traced,satelliteSize(v[0],composition)];
}
function applyDensity(g,value){
 if(!value)return;const adding=value<0,orbs=cellOrbits(g).filter(o=>o.every(k=>Boolean(g.cells[k])!==adding));
 orbs.sort((a,b)=>{const d=o=>o.reduce((sum,k)=>sum+Math.hypot(k%g.cw-(g.cw-1)/2,Math.floor(k/g.cw)-(g.ch-1)/2),0)/o.length;return adding?d(a)-d(b):d(b)-d(a);});
 const total=orbs.reduce((n,o)=>n+o.length,0),budget=Math.round(total*Math.abs(value)/100);let used=0;
 for(const o of orbs){if(used+o.length>budget)continue;const central=o.some(k=>Math.abs(k%g.cw-(g.cw-1)/2)<=1&&Math.abs(Math.floor(k/g.cw)-(g.ch-1)/2)<=1);if(!adding&&central)continue;o.forEach(k=>g.cells[k]=adding?1:0);used+=o.length;}
}

/* Geometric check of the actual drawn polylines/cubics, not just mirror topology.
 * Conservative numerical winding test, per closed orbit and per active dot.
 * Non-contact is tested against the visible dot disc plus half the stroke width.
 */
function flattenedPath(d){
 const cmds=d.match(/[MLCZ][^MLCZ]*/g),points=[];let current,start;
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 function cubic(a,b,c,e,depth=0){
  const chord=Math.hypot(e[0]-a[0],e[1]-a[1]),poly=Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1])+Math.hypot(e[0]-c[0],e[1]-c[1]);
  if(poly-chord<.00001||depth>=13){points.push(e);return;}
  const ab=mid(a,b),bc=mid(b,c),ce=mid(c,e),abc=mid(ab,bc),bce=mid(bc,ce),m=mid(abc,bce);cubic(a,ab,abc,m,depth+1);cubic(m,bce,ce,e,depth+1);
 }
 for(const cmd of cmds){const op=cmd[0],n=(cmd.slice(1).match(/-?\d*\.?\d+/g)||[]).map(Number);
  if(op==='M'){current=n;start=n;points.push(n);}else if(op==='L'){current=n;points.push(n);}else if(op==='C'){cubic(current,n.slice(0,2),n.slice(2,4),n.slice(4,6));current=n.slice(4,6);}else if(op==='Z'){if(Math.hypot(current[0]-start[0],current[1]-start[1])>.001)points.push(start);current=start;}
 }return points;
}
function pointSegmentDistance(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],den=x*x+y*y,t=den?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/den)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);}
function windingNumber(poly,p){let w=0;for(let i=1;i<poly.length;i++){const a=poly[i-1],b=poly[i],cross=(b[0]-a[0])*(p[1]-a[1])-(p[0]-a[0])*(b[1]-a[1]);if(a[1]<=p[1]&&b[1]>p[1]&&cross>0)w++;else if(a[1]>p[1]&&b[1]<=p[1]&&cross<0)w--;}return w;}
function validateDrawing(paths,dots,radius,width){
 const polys=paths.map(flattenedPath);let encircled=0,clear=0,minClearance=Infinity;
 const details=dots.map(p=>{let min=Infinity,wrapped=false;for(const poly of polys){if(windingNumber(poly,p)!==0)wrapped=true;for(let i=1;i<poly.length;i++)min=Math.min(min,pointSegmentDistance(p,poly[i-1],poly[i]));}
  const margin=min-radius-width/2;if(wrapped)encircled++;if(margin>.05)clear++;minClearance=Math.min(minClearance,margin);return {x:p[0],y:p[1],wrapped,clearance:Math.round(margin*1000)/1000};});
 const closed=polys.every(p=>p.length>2&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.001);
 return {ok:closed&&encircled===dots.length&&clear===dots.length,closed,checked:dots.length,encircled,clear,minClearance:Math.round(minClearance*1000)/1000,details,method:'enroulement non nul dans au moins un circuit ; distance au trait aplati adaptativement'};
}

// Explicit transcriptions and constrained split-mirror families.
function referenceMask(g,kind){
 const N=kind===7?11:7;
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++){
  const x=Math.round(i*(N-1)/(g.cw-1)),y=Math.round(j*(N-1)/(g.ch-1));let on;
  if(kind===7){
   const core=x>=3&&x<=7&&y>=3&&y<=7&&!([3,7].includes(x)&&[3,7].includes(y));
   const top=(y===0&&x===5)||(y===1&&x>=3&&x<=7)||(y===2&&[3,7].includes(x));
   const bottom=(y===10&&x===5)||(y===9&&x>=3&&x<=7)||(y===8&&[3,7].includes(x));
   const left=(x===0&&y===5)||(x===1&&y>=3&&y<=7)||(x===2&&[3,7].includes(y));
   const right=(x===10&&y===5)||(x===9&&y>=3&&y<=7)||(x===8&&[3,7].includes(y));on=core||top||bottom||left||right;
  }else on=(y===0||y===6)?x===3:y===3?true:x>=1&&x<=5;
  if(kind===5&&on&&[[1,2],[4,1],[5,4],[2,5]].some(([xx,yy])=>xx===x&&yy===y))on=false;
  g.cells[j*g.cw+i]=on?1:0;
 }
}
function splitState(x){return x%2===0?V:H;}
function keepsBraids(g,s){
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++)if(hasCell(g,i,j)){
  const x=2*i+1,y=2*j+1;if(![[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([xx,yy])=>{const sidesHere=sides(g,xx,yy);return sidesHere[0]&&sidesHere[1]&&s[idx(g,xx,yy)]===CROSS;}))return false;
 }return true;
}
function referenceGates(g,kind){
 const map=new Map();
 if(g.cw===7&&g.ch===7){
  if(kind===5){
   // A rotating chain of paired drops; four turns of one L-shaped group.
   const start=[[4,3],[4,5],[3,8],[5,8]];
   for(const [x,y] of start)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);if(sides(g,xx,yy).every(Boolean))map.set(idx(g,xx,yy),splitState(xx));}
  }else{
   for(const y of [5,9])for(const x of [4,6,8,10])map.set(idx(g,x,y),V);
   for(const y of [6,8])for(const x of [3,7,11])map.set(idx(g,x,y),H);
  }
 }return map;
}

// Peel complete symmetry groups from the outside toward five coherent ornaments.
function maskComponents(g,value=1){
 const seen=new Set(),out=[];
 for(let k=0;k<g.cells.length;k++)if(g.cells[k]===value&&!seen.has(k)){
  const group=[],stack=[k];seen.add(k);let edge=false;
  while(stack.length){const q=stack.pop(),x=q%g.cw,y=Math.floor(q/g.cw);group.push(q);if(x===0||y===0||x===g.cw-1||y===g.ch-1)edge=true;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,id=yy*g.cw+xx;if(xx>=0&&yy>=0&&xx<g.cw&&yy<g.ch&&g.cells[id]===value&&!seen.has(id)){seen.add(id);stack.push(id);}}}
  out.push({group,edge});
 }return out;
}
function tidyMask(g){
 // A one-dot island inevitably draws an isolated circle. Remove it symmetrically.
 const singles=maskComponents(g).filter(c=>c.group.length===1);
 if(singles.length<g.cells.reduce((a,b)=>a+b,0))singles.forEach(c=>g.cells[c.group[0]]=0);
 else if(singles.length){for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++)g.cells[j*g.cw+i]=(Math.abs(i-(g.cw-1)/2)<=1&&Math.abs(j-(g.ch-1)/2)<=1)?1:0;}

}
function openDetachmentSpaces(g,amount){
 if(amount<=0)return;
 const target={...g,cells:g.cells.slice()};referenceMask(target,7);
 const targets=[];for(let k=0;k<target.cells.length;k++)if(target.cells[k])targets.push([k%g.cw,Math.floor(k/g.cw)]);
 const distance=k=>Math.min(...targets.map(([x,y])=>Math.abs(x-k%g.cw)+Math.abs(y-Math.floor(k/g.cw))));
 const orbs=cellOrbits(g).filter(o=>o.every(k=>g.cells[k]&&!target.cells[k])).map(o=>({o,score:o.reduce((a,k)=>a+distance(k),0)/o.length})).sort((a,b)=>b.score-a.score||a.o[0]-b.o[0]);
 const total=orbs.reduce((n,{o})=>n+o.length,0),budget=Math.round(total*amount/100);let removed=0;
 for(const {o} of orbs){if(removed+o.length>budget)continue;o.forEach(k=>g.cells[k]=0);const comps=maskComponents(g);if(!comps.length||comps.some(c=>c.group.length<3)){o.forEach(k=>g.cells[k]=1);continue;}removed+=o.length;}
}
function closeDetachmentLinks(){return 0;}
function looseRings(loops){return loops.filter(l=>l.length<=8&&l.every(p=>p[2]!==CROSS));}
function reconnectLooseRings(g,s,symmetry){
 const groups=patternOrbits(g,symmetry),byGate=new Map();for(const o of groups)for(const [k]of o)byGate.set(k,o);
 let repaired=0;
 for(let step=0;step<groups.length;step++){
  const loose=looseRings(trace(g,s));if(!loose.length)break;
  const candidates=new Map();for(const loop of loose)for(const [x,y]of loop){const k=idx(g,x,y),o=byGate.get(k);if(o&&s[k]!==CROSS)candidates.set(o[0][0],o);}
  if(!candidates.size)break;
  // Reopen complete symmetric groups, attaching each loose ring to the braid.
  const best=[...candidates.values()].sort((a,b)=>a.length-b.length||a[0][0]-b[0][0])[0];setOrbit(s,best,CROSS);repaired++;
 }return repaired;
}

/* Symmetric mirror-curve controls; Kolam Maker upstream is MIT, Olivier Giulieri.
 * All topology edits are complete symmetry orbits, never isolated random gates. */
function controlGrid(raw){return 2+Math.round(raw/32767*10);}
function cornerGeometry(from,q,to,tension){
 const amount=Math.min(1,Math.max(0,tension+1)),k=.5625+Math.max(0,tension)*.3375;
 const a=q.map((x,j)=>f1(x+amount*(from[j]-x))),b=q.map((x,j)=>f1(x+amount*(to[j]-x)));
 const c1=a.map((x,j)=>f1(x+k*(q[j]-x))),c2=b.map((x,j)=>f1(x+k*(q[j]-x)));
 return {a,b,c1,c2,amount};
}
function polygonToCurvePath(loop,G,tension){
 const P=p=>[f1(G.ox+p[0]*(G.ux||G.u)),f1(G.oy+p[1]*(G.uy||G.u))],mid=(a,b)=>[f1((a[0]+b[0])/2),f1((a[1]+b[1])/2)];
 let m=mid(P(loop.at(-1)),P(loop[0])),d='M'+m.join(' ');
 for(let i=0;i<loop.length;i++){
  const q=P(loop[i]),to=mid(q,P(loop[(i+1)%loop.length]));
  if(loop[i][2]===CROSS)d+='L'+to.join(' ');
  else if(tension<=-1)d+='L'+q.join(' ')+'L'+to.join(' ');
  else{const c=cornerGeometry(m,q,to,tension);d+='L'+c.a.join(' ')+'C'+c.c1.join(' ')+' '+c.c2.join(' ')+' '+c.b.join(' ')+'L'+to.join(' ');}
  m=to;
 }
 return d+'Z';
}
function cellOrbits(g){
 const done=new Set(),out=[];
 for(let j=0;j<g.ch;j++)for(let i=0;i<g.cw;i++){
  const id=j*g.cw+i;if(done.has(id))continue;
  const set=new Set();for(const tr of symmetries(g,'d4')){const [X,Y]=tr(2*i+1,2*j+1);set.add(((Y-1)/2)*g.cw+(X-1)/2);}
  const group=[...set];group.forEach(k=>done.add(k));out.push(group);
 }return out;
}
function compositionScore(i,j,g,mode){
 const x=Math.abs((2*i+1-g.cw)/Math.max(1,g.cw-1)),y=Math.abs((2*j+1-g.ch)/Math.max(1,g.ch-1));
 if(mode===0)return Math.max(x,y)+.12*(x+y);
 if(mode===2)return x+y;
 if(mode===3){const ribbon=y<.18||(y>.7&&x<.65);return (ribbon?0:4)+Math.max(x,y)*.1;}
 const core=x<=.32&&y<=.32,arms=(y>=.72&&x<=.55)||(x>=.72&&y<=.55);
 return core?-3:arms?-.5+.1*Math.max(x,y):4+Math.max(x,y)*.1;
}
function countIslands(g){let n=0;const seen=new Set();for(let q=0;q<g.cells.length;q++)if(g.cells[q]&&!seen.has(q)){n++;const stack=[q];seen.add(q);while(stack.length){let k=stack.pop(),x=k%g.cw,y=Math.floor(k/g.cw);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,id=yy*g.cw+xx;if(xx>=0&&xx<g.cw&&yy>=0&&yy<g.ch&&g.cells[id]&&!seen.has(id)){seen.add(id);stack.push(id);}}}}return n;}
function patternSymmetries(g,sym){return sym==='axes'?[(x,y)=>[x,y,false],(x,y)=>[g.W-x,y,false],(x,y)=>[x,g.H-y,false],(x,y)=>[g.W-x,g.H-y,false]]:symmetries(g,sym);}
function patternOrbits(g,sym){
 if(sym!=='axes')return orbits(g,sym);
 const seen=new Set(),out=[];
 for(const [x,y] of innerCrossings(g)){const k=idx(g,x,y);if(seen.has(k))continue;const group=new Map();for(const t of patternSymmetries(g,sym)){const [xx,yy,sw]=t(x,y);const kk=idx(g,xx,yy);group.set(kk,sw);seen.add(kk);}out.push([...group]);}return out;
}
/* Neighbouring settings edit complete symmetry orbits. No random rerolls.
 * Cache topology only; curves, coverage and dot clearance are still validated. */
const routeBankCache=new Map();
function routeBank(g,base,ranked,symmetry,family){
 const key=[g.cw,g.ch,family,...g.cells].join(',');if(routeBankCache.has(key))return routeBankCache.get(key);
 const state=base.slice(),signature=s=>Array.from(s).join(''),original=signature(base),seen=new Set([original]),states=[state.slice()],unique=[original],order=ranked.map(({orb})=>orb);
 let last=-1;
 const valid=()=>keepsBraids(g,state)&&!looseRings(trace(g,state)).length;
 function toggled(orb){const [x]=[orb[0][0]%(g.W+1)];setOrbit(state,orb,state[orb[0][0]]===CROSS?splitState(x):CROSS);}
 for(let step=1;step<=40;step++){
  let chosen=null;
  // Walk locally through the orbit ordering that defines this family.
  const candidates=order.map((orb,i)=>({orb,i,score:Math.abs(i-(step*3+family)%Math.max(1,order.length))+.15*i})).sort((a,b)=>a.score-b.score);
  for(const candidate of candidates){
   toggled(candidate.orb);const sig=signature(state);
   if(!seen.has(sig)&&valid()){chosen={...candidate,sig};break;}toggled(candidate.orb);
  }
  // Small/sparse grids can run out of unseen neighbours: prefer a valid local
  // change over inventing a wave, a loose ring or a broken symmetry.
  if(!chosen)for(const candidate of candidates){if(candidate.i===last&&candidates.length>1)continue;toggled(candidate.orb);if(valid()){chosen={...candidate,sig:signature(state)};break;}toggled(candidate.orb);}
  if(chosen){last=chosen.i;if(!seen.has(chosen.sig)){seen.add(chosen.sig);unique.push(chosen.sig);}}
  states.push(state.slice());
 }
 const bank={states,unique};if(routeBankCache.size>=48)routeBankCache.delete(routeBankCache.keys().next().value);routeBankCache.set(key,bank);return bank;
}


function makeSinglePattern(v){
 const [size,format,avoidControl,removal,detachment,tensionControl,arrangement=4,variation=0,composition=0]=v,[cols,rows]=MATRIX_STEPS[Math.max(0,Math.min(4,Math.round(size)))];
 opts.shape='rect';opts.n=cols;opts.rows=rows;const g=makeGrid();grid=g;
 const groups=cellOrbits(g).map(group=>({group,score:group.reduce((a,k)=>a+compositionScore(k%cols,Math.floor(k/cols),g,composition),0)/group.length})).sort((a,b)=>b.score-a.score||a.group[0]-b.group[0]);
 const total=cols*rows,removeBudget=Math.round(total*removal/100);let removed=0;
 for(const {group} of groups){
  // Keep the central symmetry orbit so an extreme never yields an empty canvas.
  const central=group.some(k=>Math.abs(k%cols-(cols-1)/2)<=.51&&Math.abs(Math.floor(k/cols)-(rows-1)/2)<=.51);
  if(central||removed+group.length>removeBudget)continue;
  for(const k of group)g.cells[k]=0;removed+=group.length;
 }
 if(composition===10){
  const centre=(cols-1)/2;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)g.cells[j*cols+i]=Math.abs(i-centre)+Math.abs(j-centre)<=centre?1:0;
 }else if(composition===9){
  // A frame and a separate centre on the same square lattice.
  if(cols>=6)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)g.cells[j*cols+i]=(i===0||j===0||i===cols-1||j===rows-1||(i>=2&&j>=2&&i<cols-2&&j<rows-2))?1:0;
 }else if(composition>=4){referenceMask(g,composition);removed=total-g.cells.reduce((a,b)=>a+b,0);}
 if(!v[10])applyDensity(g,v[9]||0);
 openDetachmentSpaces(g,detachment);if(v[10])applyDensity(g,v[9]||0);tidyMask(g);removed=total-g.cells.reduce((a,b)=>a+b,0);
 const frameLabel=Number.isFinite(v[15])?buildFrame(g,v[15]):"Satellite",points=g.cells.reduce((a,b)=>a+b,0),internal=innerCrossings(g),s=new Uint8Array((g.W+1)*(g.H+1));
 const traced=v[12]??0,strict=true,symmetry=traced===4?'rot4':'axes';
 const coordinate=k=>[k%(g.W+1),Math.floor(k/(g.W+1))],passageOrbits=patternOrbits(g,symmetry);
 const joinState=x=>x%2===0?H:V;
 function wavePenalty(state){let n=0;for(const [x,y]of internal){if(state[idx(g,x,y)]!==joinState(x))continue;const nx=x+(x%2?0:2),ny=y+(x%2?2:0);if(nx<=g.W&&ny<=g.H&&state[idx(g,nx,ny)]===joinState(nx))n++;}return n;}
 function priority(x,y){
  const dx=(x-cols)/cols,dy=(y-rows)/rows,ax=Math.abs(dx),ay=Math.abs(dy);
  if(traced===1){
   // Scaled reference: three vertical drop lanes and two horizontal returns.
   const vertical=x%2===0;
   return vertical?Math.abs(ay-2/7)+.3*Math.abs(ax-3/7):Math.abs(ay-1/7)+.35*Math.min(ax,Math.abs(ax-4/7));
  }
  if(traced===2)return Math.abs(ay-.42)+.28*ax;
  if(traced===3){const centres=[-.5,0,.5],d=a=>Math.min(...centres.map(c=>Math.abs(a-c)));return d(dx)+d(dy)+.06*Math.abs(ax-ay);}
  // Quarter-turn pattern with handedness; do not mirror each quadrant.
  let X=dx,Y=dy;for(let k=0;k<4&&(X<0||Y<0);k++)[X,Y]=[-Y,X];
  return Math.abs(X-.28)+Math.abs(Y-.58)+(x%2===0?.015:0);
 }
 const fraction=[0,.32,.38,.5,.42][traced],target=Math.round(internal.length*fraction),ranked=passageOrbits.map(orb=>({orb,score:Math.min(...orb.map(([k])=>priority(...coordinate(k))))})).sort((a,b)=>a.score-b.score||a.orb[0][0]-b.orb[0][0]);
 let changed=0;
 for(const {orb}of ranked){
  if(changed>=target)break;
  const [x]=coordinate(orb[0][0]);setOrbit(s,orb,splitState(x));
  if(!keepsBraids(g,s)||wavePenalty(s)>0||looseRings(trace(g,s)).length){setOrbit(s,orb,CROSS);continue;}
  changed+=orb.length;
 }
 const ringsReconnected=reconnectLooseRings(g,s,symmetry);
 const bank=routeBank(g,s,ranked,symmetry,traced),variant=Math.max(0,Math.min(40,Math.round(v[14]||0)));
 s.set(bank.states[variant]);const variantSignature=Array.from(s).join(''),variantOrdinal=bank.unique.indexOf(variantSignature)+1,variantCount=bank.unique.length;
 const cross=internal.filter(([x,y])=>s[idx(g,x,y)]===CROSS).length;
 for(const [x,y]of internal)for(const tr of patternSymmetries(g,symmetry)){const [xx,yy,swap]=tr(x,y),a=s[idx(g,x,y)],b=s[idx(g,xx,yy)];if(b!==(swap?flipHV(a):a))throw Error('asymmetric pairing');}
 if(wavePenalty(s)!==0)throw Error('consecutive joining mirrors');
 const loops=trace(g,s),segments=loops.reduce((a,l)=>a+l.length,0);if(segments!==4*points)throw Error('incomplete coverage');
 // The full square lattice owns the framing; masks never refit it.
 const spacing=7,ux=spacing,uy=spacing,G={u:spacing,ux,uy,ox:160-cols*spacing,oy:80-rows*spacing},tension=tensionControl/100;
 const paths=loops.map(l=>polygonToCurvePath(l,G,tension)),dots=[],missing=[];
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)(g.cells[row*cols+col]?dots:missing).push([G.ox+(2*col+1)*ux,G.oy+(2*row+1)*uy]);
 const width=Math.max(.65,Math.min(1.2,spacing*.15)),dotRadius=Math.max(.55,Math.min(1.5,spacing*.095));
 const validation=validateDrawing(paths,dots,dotRadius,width);
 if(!validation.ok)throw Error('Vérification géométrique échouée : '+validation.encircled+'/'+points+' points entourés ; '+validation.clear+'/'+points+' sans contact');
 return {frameLabel,variant,variantSignature,variantOrdinal,variantCount,cols,rows,dots,missing,removed,total,dotRadius,geometry:G,paths,width,loops:loops.length,detachment,ringsReconnected,looseRings:looseRings(loops).length,islands:countIslands(g),avoided:internal.length-cross,opportunities:internal.length,crossings:cross,waveRuns:wavePenalty(s),symmetry,dropSafe:strict?internal.every(([x,y])=>s[idx(g,x,y)]===CROSS||s[idx(g,x,y)]===splitState(x)):null,segments,rectilinear:tension<=-1,validation,key:v.join(','),composition:['Continu','Cadre','Losange','Rubans','Gouttes','Rotation','Trèfle','Ornements'][composition]};
}
// Similarity transforms only: equal scale on both axes, optional 45° rotation.
function placeComponent(p,x,y,unit,angle=0){
 const factor=unit/p.geometry.u,c=Math.cos(angle),s=Math.sin(angle),round=z=>Math.round(z*1000)/1000;
 const P=([px,py])=>{const a=(px-160)*factor,b=(py-80)*factor;return [round(x+c*a-s*b),round(y+s*a+c*b)];};
 const paths=p.paths.map(d=>d.replace(/[MLC][^MLCZ]*/g,cmd=>{
  const nums=cmd.slice(1).match(/-?\d*\.?\d+/g).map(Number),out=[];
  for(let i=0;i<nums.length;i+=2)out.push(...P(nums.slice(i,i+2)));
  return cmd[0]+out.join(' ');
 }));
 return {paths,dots:p.dots.map(P),missing:p.missing.map(P)};
}
/* Curated drop-and-braid compositions. No routeBank random walk is used.
 * Masks are a function of blue/white only. Every component owns its space. */
const SIDES=['Triangle','Carré','Rosace','Couronne'];
function coreCell(n,i,j,white){
 const r=(n-1)/2,x=i-r,y=j-r,ax=Math.abs(x),ay=Math.abs(y);
 if(n<5||white<-35)return true;
 if(n===9&&white>=60){
  const core=ax<=2&&ay<=2&&!(ax===2&&ay===2);
  const top=(y===-4&&ax<=2)||(y===-3&&ax===2),bottom=(y===4&&ax<=2)||(y===3&&ax===2);
  const left=(x===-4&&ay<=2)||(x===-3&&ay===2),right=(x===4&&ay<=2)||(x===3&&ay===2);
  return core||top||bottom||left||right;
 }
 // The reference lattice: a woven square with one drop at each cardinal tip.
 return (ax<r&&ay<r)||(ax===r&&y===0)||(ay===r&&x===0);
}
/* Each entry selects complete paired-return bands from the reference grammar.
 * This is a catalogue of compositions, not a walk through arbitrary gates. */
const DRAWINGS=['Tresse ouverte','Retours centraux','Gouttes jumelles','Entrelacs latéraux','Gouttes · référence','Double tresse','Cœur tressé','Nœuds en miroir','Gouttes extérieures','Éventails','Rotation douce','Référence horizontale','Gouttes horizontales','Éventails horizontaux',"Rubans verticaux","Rubans horizontaux","Nœuds répartis","Tresses concentriques","Tressages tournants","Couronne intérieure","Fenêtre centrale","Quatre fenêtres","Œil central","Respirations en croix"];
const NEW_DRAWINGS=['Rubans verticaux','Rubans horizontaux','Nœuds répartis','Tresses concentriques','Tressages tournants','Couronne intérieure','Fenêtre centrale','Quatre fenêtres','Œil central','Respirations en croix'];
function interiorVoid(n,i,j,white,program){
 if(n<7||program<20)return false;
 const x=i-(n-1)/2,y=j-(n-1)/2,ax=Math.abs(x),ay=Math.abs(y),framed=n===9&&white>=60;
 if(program===20)return x===0&&y===0;
 if(program===21){const d=framed?1:2;return ax===d&&ay===d;}
 if(program===22)return ax+ay<=1;
 if(program===23)return (ax===2&&y===0)||(ay===2&&x===0);
 return false;
}
function distributedReturns(g,n,program,put){
 if(program<14||program>19)return;
 const framed=n===9&&!hasCell(g,3,1)&&hasCell(g,2,0),add=(x,y)=>{if(framed&&Math.max(Math.abs(x-n),Math.abs(y-n))>4)return;put(x,y);};
 const cuts=n>=9?[2,4,n-4,n-2]:n>=5?[2,n-2]:[];
 if(program===14||program===16)for(const i of cuts)for(let y=1;y<2*n;y+=2)add(2*i,y);
 if(program===15||program===16)for(const j of cuts)for(let x=1;x<2*n;x+=2)add(x,2*j);
 if(program===17)for(const i of n>=5?[2,n-2]:[])for(let q=3;q<=2*n-3;q+=2)if(Math.abs(q-n)<=Math.max(1,n-4)){add(2*i,q);add(q,2*i);}
 if(program===18)for(let x=n+1;x<=2*n-3;x+=4)for(let y=n+2;y<=2*n-3;y+=4)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);add(xx,yy);}
 if(program===19&&n>=5)for(const y of [3,2*n-3])for(let x=4;x<=2*n-4;x+=2){add(x,y);add(y,x);}
}

const DROP_PROGRAMS=[[],[2],[0,1],[0,1,3],[0,1,2,3],[0,1,2],[0,2,3],[1,3],[0,1,2,3,4],[0,1,2,3,5],[],[0,1,2,3],[0,1],[0,1,2,3,5]];
function panel(n,mask,program,detail=0,roundness=0){
 opts.shape='square';opts.n=n;const g=makeGrid();for(let j=0;j<n;j++)for(let i=0;i<n;i++)g.cells[j*n+i]=+mask(i,j);
 const state=new Uint8Array((g.W+1)*(g.H+1)),route=program>=20?[0,4,10,6][program-20]:program,symmetry=route===10||program===18?'rot4':(program===16||program===17||program===19?'d4':'axes'),gates=new Map();
 const put=(x,y)=>{if(x>=0&&x<=g.W&&y>=0&&y<=g.H&&sides(g,x,y).every(Boolean))gates.set(idx(g,x,y),splitState(x));};
 const add=(x,y)=>route>=11&&route<=13?put(y,x):put(x,y);
 for(const band of DROP_PROGRAMS[route]||[]){
  if(band===0)for(const y of [n-2,n+2])for(const x of [n-1,n+1])add(x,y);
  if(band===1)for(const y of [n-2,n+2])for(let x=4;x<=2*n-4;x+=2)if(x!==n-1&&x!==n+1)add(x,y);
  if(band===2)for(const y of [n-1,n+1])add(n,y);
  if(band===3)for(const y of [n-1,n+1])for(const x of [n-4,n+4])add(x,y);
  if(band===4)for(const y of [n-4,n+4])for(const x of [n-1,n+1])add(x,y);
  if(band===5)for(const y of [n-3,n+3])for(const x of [n-2,n+2])add(x,y);
 }
 if(route===10){const p=[[n-3,n-4],[n-3,n-2],[n-4,n+1],[n-2,n+1]];for(const [x,y]of p)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);put(xx,yy);}}
 distributedReturns(g,n,program,put);
 // White edits only the detached edge ornaments, within their reserved slots.
 if(n===9&&detail){for(const x of [6,12])for(const y of [1,17])put(x,y);for(const x of [1,17])for(const y of [6,12])put(x,y);}
 for(const o of patternOrbits(g,symmetry))if(o.some(([k])=>gates.has(k))){const k=o[0][0],x=k%(g.W+1);setOrbit(state,o,splitState(x));}
 reconnectLooseRings(g,state,symmetry);
 const loops=trace(g,state),G={u:8,ux:8,uy:8,ox:160-n*8,oy:80-n*8},paths=loops.map(l=>polygonToCurvePath(l,G,roundness)),dots=[],missing=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)(g.cells[j*n+i]?dots:missing).push([G.ox+(2*i+1)*8,G.oy+(2*j+1)*8]);
 return {paths,dots,missing,geometry:G,loops:loops.length,segments:loops.reduce((a,l)=>a+l.length,0),signature:Array.from(state).join(''),symmetry,looseRings:looseRings(loops).length};
}

function pathBounds(paths){const p=paths.flatMap(flattenedPath);return {left:Math.min(...p.map(q=>q[0])),right:Math.max(...p.map(q=>q[0])),top:Math.min(...p.map(q=>q[1])),bottom:Math.max(...p.map(q=>q[1]))};}
function makePattern(v){
 const n=1+v[0]*2,style=v[12],white=v[15],variation=v[14],frameDetail=n===9&&white>=74?1:0,core=panel(n,(i,j)=>coreCell(n,i,j,white)&&!interiorVoid(n,i,j,white,style),style,frameDetail),corePlaced=placeComponent(core,160,80,8),placed=[corePlaced],parts=[core];
 const satellite=white>20&&n>=5,satelliteKind=Math.min(3,Math.floor((white-20)/20)),coreBounds=pathBounds(corePlaced.paths),sideBounds=[];
 if(satellite){
  const mask=(i,j)=>satelliteKind===0?i+j<=2:satelliteKind===2?i===1||j===1:satelliteKind===3?!(i===1&&j===1):true;
  const sideDetail=(white-20)%20>=10,sideProgram=sideDetail&&satelliteKind!==2?4:0,sideRound=satelliteKind===2&&sideDetail?.18:0,side=panel(3,mask,sideProgram,0,sideRound),left=placeComponent(side,48,80,8),right=placeComponent(side,272,80,8);
  if(satelliteKind===0&&sideDetail){for(const p of [left,right]){p.paths=p.paths.map(d=>d.replace(/[MLC][^MLCZ]*/g,cmd=>{const a=cmd.slice(1).match(/-?\d*\.?\d+/g).map(Number);for(let i=1;i<a.length;i+=2)a[i]=160-a[i];return cmd[0]+a.join(' ');}));p.dots=p.dots.map(([x,y])=>[x,160-y]);}}
  if(satelliteKind===0){right.paths=right.paths.map(d=>d.replace(/[MLC][^MLCZ]*/g,cmd=>{const a=cmd.slice(1).match(/-?\d*\.?\d+/g).map(Number);for(let i=0;i<a.length;i+=2)a[i]=544-a[i];return cmd[0]+a.join(' ');}));right.dots=right.dots.map(([x,y])=>[544-x,y]);}
  placed.push(left,right);parts.push(side,side);sideBounds.push(pathBounds(left.paths),pathBounds(right.paths));
 }
 const paths=placed.flatMap(p=>p.paths),dots=placed.flatMap(p=>p.dots),missing=placed.flatMap(p=>p.missing),validation=validateDrawing(paths,dots,.5,1.8);
 if(!validation.ok)throw Error('Vérification : '+validation.encircled+'/'+dots.length+' points entourés ; '+validation.clear+' sans contact');
 // Bound the rendered ink, including 1.8 px motion and 1.8 px stroke, both sides.
 const inkAllowance=2*(1.8+.9),gap=sideBounds.length?Math.min(coreBounds.left-sideBounds[0].right,sideBounds[1].left-coreBounds.right)-inkAllowance:Infinity;
 if(gap<12)throw Error('Marge satellites insuffisante : '+gap);
 let frameGap=null,centralDots=null;if(n===9&&white>=60){
  const inner=core.dots.filter(([x,y])=>Math.max(Math.abs(x-160),Math.abs(y-80))<=32);
  const outer=core.dots.filter(p=>!inner.includes(p));centralDots=inner.length;
  // Curves stay inside 8-unit L1 diamonds around their active dots.
  // The gap is computed from the actual corner-cut mask, not bounding boxes.
  let l1=Infinity;for(const a of inner)for(const b of outer)l1=Math.min(l1,Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]));
  frameGap=(l1-16.1)/Math.SQRT2-inkAllowance;
  if(frameGap<5)throw Error('Contact entre le cœur et les ornements');
 }

 return {paths,dots,missing,width:1,dotRadius:.5,cols:n,rows:n,total:n*n+(satellite?18:0),removed:n*n-core.dots.length,geometry:{u:8,ux:8,uy:8,cell:16,angle:0,stable:true,fixedScale:true,latticeOrigin:[160,80]},
 validation,loops:parts.reduce((a,p)=>a+p.loops,0),segments:parts.reduce((a,p)=>a+p.segments,0),variant:style,variantOrdinal:style+1,variantCount:DRAWINGS.length,variantSignature:core.signature,traced:DRAWINGS[style],frameLabel:n===9&&white>=60?(frameDetail?'Retours détachés':'Arches détachées'):white<-35?'Entrelacs pleins':'Pointes et gouttes',
 wings:satellite,satelliteSize:satellite?3:0,satelliteKind:satellite?([['Triangle levant','Triangle retourné'],['Carré tressé','Carré à gouttes'],['Rosace fine','Rosace ouverte'],['Couronne tressée','Couronne à retours']][satelliteKind][(white-20)%20>=10?1:0]):'Aucun',clearance:satellite?+gap.toFixed(3):null,frameGap:frameGap===null?null:+frameGap.toFixed(3),coreBounds,sideBounds,centralDots,interiorVoids:n*n-core.dots.length-(n*n-Array.from({length:n*n},(_,k)=>+coreCell(n,k%n,Math.floor(k/n),white)).reduce((a,b)=>a+b,0)),gapShape:centralDots?'corner-cut':'none',waveRuns:0,looseRings:0,symmetry:core.symmetry,key:v.join(',')};
}

self.onmessage=({data})=>{try{self.postMessage({id:data.id,...makePattern(data.values)});}catch(e){self.postMessage({id:data.id,error:String(e)});}};
