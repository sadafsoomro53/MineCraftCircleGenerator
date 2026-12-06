// Animated block art for the articles.
// <figure class="blockart" data-scene="id">   -> a named 3D scene or 2D diagram (see SCENES)
// <figure class="blockart" data-grid="..">    -> a text grid of # and · turned into 3D blocks
// Blocks drop in one by one when the figure scrolls into view, then the view
// sways slowly. Drag to turn it. Needs js/shapes.js.
(function () {
  'use strict';
  const S = window.Shapes;
  const STATIC = /[?&]static=1/.test(location.search);
  const CALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
  const SWAY_MS = 26000; // the view sways this long after it starts, then rests
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  // ---------- block palette: [top, side] ----------
  const BLOCKS = {
    grass: ['#6aa83c', '#7a5a32'], dirt: ['#7a5a32', '#6a4c29'], stone: ['#8e8e8e', '#7f7f7f'],
    brick: ['#7b7b7b', '#6c6c6c'], andesite: ['#a7a7a2', '#979792'], dark: ['#5d5d60', '#505053'],
    gold: ['#f4c542', '#d9a92a'], sand: ['#dccf90', '#cbbd7c'], wood: ['#a8834d', '#94713f'],
    log: ['#7a5c33', '#5f4625'], ladder: ['#c29a5b', '#a8834d'], leaves: ['#3f7f2c', '#356b25'],
    path: ['#b29a5b', '#8f7a45'], marker: ['#d9433a', '#b8352e'], white: ['#e8e8e8', '#cfcfcf'],
    flowerR: ['#d23b3b', '#3f7f2c'], flowerY: ['#f0d43a', '#3f7f2c'], green: ['#6fbf3f', '#4e8f2a'],
    shirt: ['#2fa3b8', '#268a9c'], pants: ['#3b3f9e', '#2f3283'], sign: ['#c29a5b', '#a07b44'],
    water: ['#3f76e4', '#3f76e4'], ghost: ['#4aa3ff', '#4aa3ff'], red: ['#c0392b', '#a93226'],
  };
  const SEE_THROUGH = { water: 1, ghost: 1 };

  // ---------- helpers for building scenes ----------
  function mask(o) { return S.build(Object.assign({ style: 'thin' }, o)); }
  function scene() {
    const sc = { voxels: [], labels: [], ground: null, sky: 'day', angle: 32, tilt: 42, aspect: 16 / 9 };
    sc.add = (x, y, z, t) => { sc.voxels.push({ x, y, z, t }); return sc; };
    // lay a flat mask with its north-west corner at (x0, z0)
    sc.flat = (m, x0, z0, y, t, layers) => {
      const b = m.slices ? m : null, w = b ? b.w : m.w, h = b ? b.h : m.h, d = b ? b.slices[0] : m.m;
      for (let l = 0; l < (layers || 1); l++) for (let r = 0; r < h; r++) for (let c = 0; c < w; c++)
        if (d[r * w + c]) sc.add(x0 + c, y + l, z0 + r, typeof t === 'function' ? t(c, r, l) : t);
      return sc;
    };
    // stand a mask upright, its bottom row on y0, facing south, depth layers going south
    sc.up = (b, x0, y0, z0, t, depth) => {
      const { w, h } = b, d = b.slices[0];
      for (let r = h - 1; r >= 0; r--) for (let k = 0; k < (depth || 1); k++) for (let c = 0; c < w; c++)
        if (d[r * w + c]) sc.add(x0 + c, y0 + (h - 1 - r), z0 + k, typeof t === 'function' ? t(c, r, k) : t);
      return sc;
    };
    sc.label = (x, y, z, text, opt) => { sc.labels.push(Object.assign({ x, y, z, text }, opt)); return sc; };
    sc.grass = (x0, z0, x1, z1) => { sc.ground = { x0, z0, x1, z1 }; return sc; };
    return sc;
  }
  const circle = (d, style, t) => mask({ shape: 'circle', w: d, h: d, style, thickness: t });
  const oval = (w, h, style) => mask({ shape: 'oval', w, h, style });
  const center = (n) => Math.floor((n - 1) / 2);

  // ---------- 2D drawing helpers ----------
  function grid2d(g, m, w, h, x, y, cell, o) {
    o = o || {};
    const prog = o.p === undefined ? 1 : o.p, total = Math.max(1, S.count(m));
    let k = 0;
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(x, y, w * cell, h * cell); }
    if (o.quarter) { g.fillStyle = o.quarter; g.fillRect(x + Math.floor(w / 2) * cell, y, Math.ceil(w / 2) * cell, Math.ceil(h / 2) * cell); }
    if (o.centerLines) {
      g.fillStyle = o.centerLines;
      const cs = w % 2 ? [(w - 1) / 2] : [w / 2 - 1, w / 2];
      cs.forEach((c) => { g.fillRect(x + c * cell, y, cell, h * cell); g.fillRect(x, y + c * cell, w * cell, cell); });
    }
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (!m[r * w + c]) continue;
      k++;
      if (k / total > prog) continue;
      const px = x + c * cell, py = y + r * cell, col = typeof o.color === 'function' ? o.color(c, r) : o.color || '#6fbf3f';
      if (o.cellStyle === 'stitch') {
        g.strokeStyle = col; g.lineWidth = Math.max(1.5, cell * 0.16); g.lineCap = 'round';
        const a = cell * 0.2, b = cell * 0.8;
        g.beginPath(); g.moveTo(px + a, py + a); g.lineTo(px + b, py + b); g.moveTo(px + b, py + a); g.lineTo(px + a, py + b); g.stroke();
      } else if (o.cellStyle === 'bead') {
        g.fillStyle = col; g.beginPath(); g.arc(px + cell / 2, py + cell / 2, cell * 0.46, 0, 7); g.fill();
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(px + cell / 2, py + cell / 2, cell * 0.17, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(px + cell * 0.36, py + cell * 0.33, cell * 0.1, 0, 7); g.fill();
      } else {
        const pad = cell >= 7 ? 1 : 0;
        g.fillStyle = col; g.fillRect(px + pad, py + pad, cell - pad, cell - pad);
        if (cell >= 10 && o.cellStyle !== 'pixel') {
          g.fillStyle = 'rgba(0,0,0,.25)';
          g.fillRect(px + pad, py + cell - 2, cell - pad, 2); g.fillRect(px + cell - 2, py + pad, 2, cell - pad);
        }
      }
    }
    if (o.lines !== false && cell >= 5) {
      for (let i = 0; i <= Math.max(w, h); i++) {
        g.fillStyle = i % 5 === 0 ? o.strong || 'rgba(255,255,255,.22)' : o.weak || 'rgba(255,255,255,.07)';
        if (i <= w) g.fillRect(x + i * cell, y, 1, h * cell);
        if (i <= h) g.fillRect(x, y + i * cell, w * cell, 1);
      }
    }
  }
  function text(g, s, x, y, o) {
    o = o || {};
    g.font = `${o.weight || 600} ${o.size || 16}px ${o.font || SANS}`;
    g.fillStyle = o.color || '#e9eee4'; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
    g.fillText(s, x, y);
  }
  function card(g, x, y, w, h, fill, stroke) {
    g.fillStyle = fill || '#262c24'; g.fillRect(x, y, w, h);
    g.strokeStyle = stroke || '#3d4639'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  const seg = (p, i, n) => Math.max(0, Math.min(1, p * n - i)); // progress of step i of n
  const stackText = (n) => { const s = Math.floor(n / 64), r = n % 64, w = s === 1 ? 'stack' : 'stacks'; return s ? (r ? `${s} ${w} + ${r}` : `${s} ${w}`) : `${n} blocks`; };

  // ---------- scenes ----------
  const SCENES = {
    // --- home ---
    'home-1': { type: '2d', aspect: 16 / 9, draw: (g, W, H, p) => toolView(g, W, H, p, { d: 21, style: 'thin', title: 'Minecraft Circle Generator' }) },
    'home-2': () => {
      const sc = scene(), labels = [['Thin ring', 'thin'], ['Thick ring', 'thick'], ['Filled disc', 'filled']];
      labels.forEach(([name, st], i) => {
        const b = circle(21, st), x0 = 2 + i * 25;
        sc.flat(b, x0, 2, 0, st === 'filled' ? 'andesite' : 'stone');
        sc.label(x0 + 10.5, 1.2, 25.5, `${name}: ${S.count(b.slices[0])} blocks`);
      });
      sc.grass(0, 0, 77, 25); sc.angle = 0; sc.tilt = 58; sc.aspect = 2.2; sc.sway = 0.18;
      return sc;
    },
    'home-3': () => {
      const sc = scene(), b = circle(21, 'thin'), m = b.slices[0];
      for (let r = 0; r <= 10; r++) for (let c = 10; c < 21; c++) if (m[r * 21 + c]) sc.add(c + 3, 0, r + 3, 'stone');
      [[10, 0], [10, 20], [0, 10], [20, 10]].forEach(([c, r]) => sc.add(c + 3, 0, r + 3, 'marker'));
      sc.add(13, 0, 13, 'gold');
      for (let i = 1; i < 10; i++) { sc.add(13, -1, 3 + i, 'path'); sc.add(13, -1, 13 + i, 'path'); sc.add(3 + i, -1, 13, 'path'); sc.add(13 + i, -1, 13, 'path'); }
      sc.label(18, 1.4, 2, 'North quarter done'); sc.label(13.5, 1.4, 24.6, 'Marker blocks at the 4 points');
      sc.grass(0, 0, 27, 27); sc.tilt = 50;
      return sc;
    },
    'home-4': () => {
      const sc = scene(), b = circle(15, 'thin'), m = b.slices[0];
      for (let l = 0; l < 14; l++) for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
        if (!m[r * 15 + c]) continue;
        const door = r === 14 && c === 7 && l < 2, window1 = (l === 8 || l === 9) && ((r === 0 && c === 7) || (c === 0 && r === 7));
        if (!door && !window1) sc.add(c + 3, l, r + 3, 'brick');
      }
      for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) if (m[r * 15 + c] && (r + c) % 2 === 0) sc.add(c + 3, 14, r + 3, 'brick');
      for (let l = 0; l < 14; l++) sc.add(10, l, 10, 'ladder');
      sc.label(10.5, 15.5, 10.5, 'Center ladder');
      sc.grass(0, 0, 21, 21); sc.tilt = 30; sc.aspect = 4 / 3;
      return sc;
    },

    // --- circle chart ---
    'chart-1': { type: '2d', aspect: 0.78, paper: true, draw: (g, W, H, p) => printableSheet(g, W, H, p) },
    'chart-2': { type: '2d', aspect: 1, draw: (g, W, H, p) => {
      g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, W, H);
      const m = circle(15, 'thin').slices[0], cell = Math.floor(Math.min(W, H - 70) / 16), x = (W - cell * 15) / 2, y = 60;
      text(g, '15 block circle template', W / 2, 38, { align: 'center', size: 22, color: '#222', weight: 700 });
      grid2d(g, m, 15, 15, x, y, cell, { p: seg(p, 0, 2), quarter: `rgba(111,191,63,${0.35 * seg(p, 1, 2)})`, centerLines: 'rgba(240,140,30,.75)',
        color: '#4b4f47', strong: 'rgba(0,0,0,.35)', weak: 'rgba(0,0,0,.12)' });
      text(g, 'Center lines', x, y + cell * 15 + 26, { color: '#d97a14', size: 15 });
      text(g, 'Top right quarter: 3 · 2 · 1 · 1 · 1 · 1 · 1 · 1', x + cell * 15, y + cell * 15 + 26, { align: 'right', color: '#3d7a1f', size: 15 });
    } },
    'chart-3': () => {
      const sc = scene(), d = 31, b = circle(d, 'filled'), m = b.slices[0];
      for (let r = 0; r < d; r++) for (let c = 0; c < d; c++) {
        if (!m[r * d + c]) continue;
        const dist = Math.hypot(c - 15, r - 15), band = Math.floor((dist + 0.5) / 2.5);
        sc.add(c + 3, 0, r + 3, dist < 1 ? 'gold' : band % 2 ? 'dark' : 'andesite');
      }
      sc.grass(0, 0, 37, 37); sc.tilt = 64; sc.order = 'center';
      return sc;
    },

    // --- circle generator ---
    'cg-1': { type: '2d', aspect: 16 / 9, draw: (g, W, H, p) => toolView(g, W, H, p, { d: 25, style: 'thin', title: 'Circle Generator', unit: 'cells', rows: true }) },
    'cg-2': { type: '2d', aspect: 2, draw: (g, W, H, p) => craftPair(g, W, H, p, ['Cross stitch', 'Bead board']) },

    // --- pixel circle chart ---
    'pixel-1': { type: '2d', aspect: 3.2, draw: (g, W, H, p) => {
      g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
      const sizes = [8, 10, 12, 16, 20, 24, 32], gap = 2, total = sizes.reduce((a, b) => a + b, 0) + gap * (sizes.length + 1);
      const cell = Math.max(2, Math.floor(W / total)); let x = (W - (total - 2 * gap) * cell) / 2;
      const y = (H - 32 * cell) / 2 + 12;
      sizes.forEach((s, i) => {
        const m = circle(s, 'thin').slices[0], yy = y + (32 - s) * cell;
        text(g, `${s} px`, x + (s * cell) / 2, yy - 10, { align: 'center', size: 15, font: MONO });
        grid2d(g, m, s, s, x, yy, cell, { p: seg(p, i, sizes.length), color: '#e9eee4', cellStyle: 'pixel', lines: false, bg: '#262c24' });
        x += (s + gap) * cell;
      });
    } },
    'pixel-2': { type: '2d', aspect: 4 / 3, draw: (g, W, H, p) => pixelEditor(g, W, H, p) },
    'pixel-3': { type: '2d', aspect: 2, draw: (g, W, H, p) => craftPair(g, W, H, p, ['Perler beads', 'Cross stitch'], true) },

    // --- how to make a circle ---
    'howto-1': () => {
      const sc = scene(), b = circle(21, 'thin');
      sc.flat(b, 6, 6, 0, 'stone').add(16, 0, 16, 'gold');
      [[2, 3], [29, 5], [3, 28], [28, 27], [30, 15]].forEach(([x, z]) => { for (let l = 0; l < 3; l++) sc.add(x, l, z, 'log'); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) sc.add(x + a, 3, z + c, 'leaves'); sc.add(x, 4, z, 'leaves'); });
      sc.grass(0, 0, 33, 33); sc.tilt = 62;
      return sc;
    },
    'howto-2': { type: '2d', aspect: 2.6, draw: (g, W, H, p) => fourSteps(g, W, H, p) },
    'howto-3': () => {
      const sc = scene(), b = circle(21, 'thin'), m = b.slices[0];
      for (let r = 0; r < 21; r++) for (let c = 0; c < 21; c++) if (m[r * 21 + c]) sc.add(c + 3, 0, r + 3, r < 11 ? 'stone' : 'ghost');
      sc.label(13.5, 1.5, 2, 'Placed'); sc.label(13.5, 1.5, 25.5, 'Litematica ghost blocks');
      sc.grass(0, 0, 27, 27); sc.tilt = 48;
      return sc;
    },

    // --- calculator ---
    'calc-1': { type: '2d', aspect: 2.2, draw: (g, W, H, p) => calculator(g, W, H, p) },
    'calc-2': { type: '2d', aspect: 16 / 10, draw: (g, W, H, p) => coordsDiagram(g, W, H, p) },

    // --- oval ---
    'oval-1': () => {
      const sc = scene(), w = 41, h = 25, fill = oval(w, h, 'filled').slices[0], rim = oval(w, h, 'thick').slices[0];
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        if (rim[r * w + c]) sc.add(c + 3, 0, r + 3, 'stone');
        else if (fill[r * w + c]) sc.add(c + 3, -1, r + 3, 'water');
      }
      sc.grass(0, 0, w + 6, h + 6); sc.tilt = 60; sc.order = 'center';
      return sc;
    },
    'oval-2': () => {
      const sc = scene(), b = oval(21, 13, 'thin');
      sc.flat(b, 6, 2, 0, 'stone');
      for (let r = 0; r < 13; r++) { sc.add(2, 0, r + 2, 'sign'); sc.label(2.5, 1.3, r + 2.5, String(r + 1), { small: true }); }
      sc.grass(0, 0, 29, 17); sc.tilt = 56; sc.angle = 18; sc.aspect = 16 / 9;
      return sc;
    },
    'oval-3': () => {
      const sc = scene();
      // pond
      const pf = oval(19, 11, 'filled').slices[0], pr = oval(19, 11, 'thin').slices[0];
      for (let r = 0; r < 11; r++) for (let c = 0; c < 19; c++) {
        if (pr[r * 19 + c]) sc.add(c + 2, 0, r + 2, 'sand'); else if (pf[r * 19 + c]) sc.add(c + 2, -1, r + 2, 'water');
      }
      sc.label(11.5, 1.5, 14, 'Pond');
      // arena: thick ring, 3 layers, each layer one block wider
      [[15, 9], [17, 11], [19, 13]].forEach(([w, h], l) => sc.flat(oval(w, h, 'thick'), 25 + (19 - w) / 2, 1 + (13 - h) / 2, l, 'andesite'));
      sc.label(34.5, 4, 15.5, 'Arena');
      // garden bed
      const gf = oval(19, 11, 'filled').slices[0], gr = oval(19, 11, 'thin').slices[0];
      for (let r = 0; r < 11; r++) for (let c = 0; c < 19; c++) {
        if (gr[r * 19 + c]) sc.add(c + 2, 0, r + 18, 'path');
        else if (gf[r * 19 + c]) sc.add(c + 2, 0, r + 18, (r * 7 + c * 3) % 5 === 0 ? 'flowerR' : (r + c * 2) % 7 === 0 ? 'flowerY' : 'leaves');
      }
      sc.label(11.5, 1.5, 30, 'Garden bed');
      // race track: two ovals with path between
      const of = oval(19, 13, 'filled').slices[0], inf = oval(11, 5, 'filled').slices[0];
      for (let r = 0; r < 13; r++) for (let c = 0; c < 19; c++) {
        const inner = r >= 4 && r < 9 && c >= 4 && c < 15 && inf[(r - 4) * 11 + c - 4];
        if (of[r * 19 + c] && !inner) sc.add(c + 25, 0, r + 17, r === 6 && c < 4 ? 'white' : 'path');
      }
      sc.label(34.5, 1.5, 31, 'Race track');
      sc.grass(0, 0, 46, 32); sc.tilt = 55; sc.angle = 10;
      return sc;
    },

    // --- shapes ---
    'shape-1': { type: '2d', aspect: 2.3, draw: (g, W, H, p, t) => shapeMenu(g, W, H, p, t) },
    'shape-2': () => {
      const sc = scene(), b = mask({ shape: 'arch', archType: 'round', w: 21, style: 'thick' });
      sc.up(b, 4, 0, 6, 'brick', 4);
      for (let c = 0; c < 29; c++) for (let k = 0; k < 4; k++) sc.add(c, 11, 6 + k, 'brick');
      for (let c = 0; c < 29; c += 2) { sc.add(c, 12, 6, 'brick'); sc.add(c, 12, 9, 'brick'); }
      for (let z = 0; z < 16; z++) for (let x = 6; x < 23; x++) sc.add(x, -1, z, 'water');
      sc.grass(0, 0, 29, 16); sc.tilt = 22; sc.angle = 28; sc.aspect = 16 / 9; sc.order = 'up';
      return sc;
    },
    'shape-3': () => {
      const sc = scene();
      // domed tower: 13 block thick ring, 7 tall, then a hollow dome
      const ring = circle(13, 'thick');
      sc.flat(ring, 2, 4, 0, 'brick', 7);
      const dome = mask({ shape: 'dome', w: 13 });
      dome.slices.forEach((m, l) => sc.flat({ w: 13, h: 13, m }, 2, 4, 7 + l, 'andesite'));
      // arched bridge
      const arch = mask({ shape: 'arch', archType: 'round', w: 11, style: 'thick' });
      sc.up(arch, 19, 0, 8, 'stone', 3);
      for (let c = 17; c < 32; c++) for (let k = 0; k < 3; k++) sc.add(c, 6, 8 + k, 'stone');
      for (let z = 0; z < 22; z++) for (let x = 21; x < 28; x++) sc.add(x, -1, z, 'water');
      // hexagon base
      const hex = mask({ shape: 'hexagon', w: 15, h: 13, style: 'filled' }), hexRim = mask({ shape: 'hexagon', w: 15, h: 13 });
      sc.flat(hex, 33, 4, 0, 'andesite');
      sc.flat(hexRim, 33, 4, 1, 'dark');
      sc.label(8.5, 15, 10.5, 'Domed tower'); sc.label(24.5, 8.5, 9.5, 'Arched bridge'); sc.label(40.5, 3, 10.5, 'Hex base');
      sc.grass(0, 0, 50, 22); sc.tilt = 34; sc.angle = 14; sc.aspect = 2.1; sc.order = 'up';
      return sc;
    },

    // --- sizes ---
    'sizes-1': () => {
      const sc = scene(); let x = 2;
      [5, 9, 15, 21, 31].forEach((d) => {
        sc.flat(circle(d, 'thin'), x, 2 + (31 - d) / 2, 0, 'stone');
        sc.add(x + center(d), 0, 35, 'sign');
        sc.label(x + center(d) + 0.5, 1.4, 35.5, `${d} × ${d}`);
        x += d + 4;
      });
      sc.grass(0, 0, x - 2, 38); sc.tilt = 50; sc.angle = 0; sc.aspect = 2.4; sc.sway = 0.15;
      return sc;
    },
    'sizes-2': () => {
      const sc = scene(), d = 100;
      sc.flat(circle(d, 'filled'), 4, 4, 0, (c, r) => (Math.hypot(c - 49.5, r - 49.5) > 47 ? 'dark' : 'andesite'));
      sc.add(112, 0, 54, 'pants').add(112, 1, 54, 'shirt');
      sc.label(112.5, 3.2, 54.5, 'Player (2 blocks tall)');
      sc.label(54, 1.5, 54, '100 × 100 · 7,860 blocks');
      sc.grass(0, 0, 118, 108); sc.tilt = 70; sc.angle = 0; sc.sway = 0.08; sc.order = 'center';
      return sc;
    },

    // --- arches ---
    'arch-1': () => {
      const sc = scene(), b = mask({ shape: 'arch', archType: 'round', w: 11, style: 'thick' });
      for (let i = 0; i < 3; i++) sc.up(b, 2 + i * 10, 0, 7, 'brick', 4);
      for (let c = 0; c < 35; c++) for (let k = 0; k < 4; k++) sc.add(c, 6, 7 + k, 'brick');
      for (let c = 0; c < 35; c += 2) { sc.add(c, 7, 7, 'brick'); sc.add(c, 7, 10, 'brick'); }
      for (let z = 0; z < 18; z++) for (let x = 3; x < 32; x++) sc.add(x, -1, z, 'water');
      sc.grass(0, 0, 35, 18); sc.sky = 'sunset'; sc.tilt = 18; sc.angle = 24; sc.aspect = 2; sc.order = 'up';
      return sc;
    },
    'arch-2': () => {
      const sc = scene(), types = [['round', 'Round'], ['flat', 'Flat'], ['pointed', 'Pointed']];
      types.forEach(([t, name], i) => {
        const b = mask({ shape: 'arch', archType: t, w: 11, h: 4 }), x0 = 2 + i * 15;
        const legs = t === 'pointed' ? 0 : t === 'flat' ? 6 : 4;
        for (let l = 0; l < legs; l++) for (let k = 0; k < 2; k++) { sc.add(x0, l, 4 + k, 'brick'); sc.add(x0 + 10, l, 4 + k, 'brick'); }
        sc.up(b, x0, legs, 4, 'brick', 2);
        sc.label(x0 + 5.5, legs + b.h + 1.5, 5, `${name}: ${S.count(b.slices[0])} per layer`);
      });
      sc.grass(0, 0, 47, 10); sc.tilt = 14; sc.angle = 8; sc.aspect = 2.6; sc.order = 'up'; sc.sway = 0.2;
      return sc;
    },
  };

  // ---------- 2D scene painters ----------
  function toolView(g, W, H, p, o) {
    g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
    const panelW = Math.round(W * 0.3), pad = Math.round(W * 0.025);
    card(g, pad, pad, panelW, H - 2 * pad);
    const b = circle(o.d, o.style), m = b.slices[0], n = S.count(m), unit = o.unit || 'blocks';
    let y = pad + 34;
    text(g, o.title, pad + 18, y, { size: Math.round(W * 0.019), weight: 700, font: MONO }); y += 34;
    [['Diameter', `${o.d}`], ['Style', 'Thin ring']].forEach(([k, v]) => {
      text(g, k, pad + 18, y, { size: 13, color: '#a7b09f' }); y += 8;
      card(g, pad + 18, y, panelW - 36, 30, '#1b1f1a'); text(g, v, pad + 28, y + 21, { size: 15, font: MONO }); y += 48;
    });
    const stats = [[o.unit ? 'Cells' : 'Blocks', String(Math.round(n * Math.min(1, p * 1.2)))], [o.unit ? 'Rows' : 'Stacks', o.unit ? String(o.d) : stackText(n)]];
    const sw = (panelW - 36 - 8) / 2;
    stats.forEach(([k, v], i) => {
      card(g, pad + 18 + i * (sw + 8), y, sw, 58, '#1b1f1a', '#1b1f1a');
      text(g, k.toUpperCase(), pad + 18 + i * (sw + 8) + sw / 2, y + 20, { size: 11, color: '#a7b09f', align: 'center' });
      text(g, v, pad + 18 + i * (sw + 8) + sw / 2, y + 45, { size: v.length > 6 ? 14 : 20, font: MONO, align: 'center', weight: 700 });
    });
    y += 76;
    if (o.rows) {
      text(g, 'Row list', pad + 18, y, { size: 13, color: '#a7b09f' }); y += 20;
      for (let r = 0; r < 6 && y < H - pad - 10; r++) {
        const runs = S.runs(m, o.d, r), cnt = runs.reduce((a, [s, e]) => a + e - s + 1, 0);
        text(g, `${r + 1}`.padEnd(3) + `${cnt} ${unit}`.padEnd(10) + runs.map(([s, e]) => (s === e ? s + 1 : `${s + 1}-${e + 1}`)).join(', '), pad + 18, y, { size: 12, font: MONO, weight: 400 });
        y += 19;
      }
    }
    const gx0 = pad * 2 + panelW, gw = W - gx0 - pad, gh = H - 2 * pad;
    card(g, gx0, pad, gw, gh);
    const cell = Math.floor(Math.min(gw - 30, gh - 30) / o.d), gx = gx0 + (gw - cell * o.d) / 2, gy = pad + (gh - cell * o.d) / 2;
    grid2d(g, m, o.d, o.d, gx, gy, cell, { p, centerLines: '#2c3529' });
  }

  function printableSheet(g, W, H, p) {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, W, H);
    text(g, 'Minecraft circle chart · thin rings 5 to 40', W / 2, 40, { align: 'center', size: Math.round(W / 38), color: '#222', weight: 700 });
    const cols = 6, rows = 6, top = 64, cw = W / cols, ch = (H - top - 10) / rows;
    for (let i = 0; i < 36; i++) {
      const d = 5 + i, cx = (i % cols) * cw, cy = top + Math.floor(i / cols) * ch;
      const m = circle(d, 'thin').slices[0], cell = Math.max(1.5, Math.min((cw - 24) / d, (ch - 46) / d));
      const gx = cx + (cw - cell * d) / 2, gy = cy + 22;
      const q = seg(p, i, 36);
      if (q <= 0) continue;
      text(g, `${d}`, cx + cw / 2, cy + 16, { align: 'center', size: 14, color: '#222', weight: 700, font: MONO });
      grid2d(g, m, d, d, gx, gy, cell, { p: q, color: '#3b3f37', lines: cell >= 5, strong: 'rgba(0,0,0,.18)', weak: 'rgba(0,0,0,.06)', cellStyle: 'pixel' });
      text(g, `${S.count(m)} blocks`, cx + cw / 2, gy + cell * d + 16, { align: 'center', size: 12, color: '#555', weight: 500 });
    }
  }

  function craftPair(g, W, H, p, names, beadsFirst) {
    g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
    const d = 15, fill = circle(d, 'filled').slices[0], rim = circle(d, 'thin').slices[0];
    const half = W / 2, cell = Math.floor(Math.min(half - 60, H - 80) / d);
    names.forEach((name, i) => {
      const bead = beadsFirst ? i === 0 : i === 1, x0 = i * half, gx = x0 + (half - cell * d) / 2, gy = 50;
      if (bead) { g.fillStyle = '#e9e9e4'; g.fillRect(gx - 10, gy - 10, cell * d + 20, cell * d + 20);
        g.fillStyle = 'rgba(0,0,0,.12)'; for (let r = 0; r < d; r++) for (let c = 0; c < d; c++) { g.beginPath(); g.arc(gx + c * cell + cell / 2, gy + r * cell + cell / 2, cell * 0.12, 0, 7); g.fill(); } }
      else { g.fillStyle = '#efe6cf'; g.fillRect(gx - 10, gy - 10, cell * d + 20, cell * d + 20);
        g.fillStyle = 'rgba(120,100,60,.25)'; for (let r = 0; r <= d; r++) for (let c = 0; c <= d; c++) g.fillRect(gx + c * cell - 1, gy + r * cell - 1, 2, 2); }
      grid2d(g, fill, d, d, gx, gy, cell, { p: seg(p, i, 2), cellStyle: bead ? 'bead' : 'stitch', lines: false,
        color: (c, r) => (rim[r * d + c] ? (bead ? '#1f6fb2' : '#b3261e') : bead ? '#62b6e8' : '#e07a5f') });
      text(g, name, x0 + half / 2, 32, { align: 'center', size: 18, weight: 700 });
    });
    text(g, 'Same 15 square chart', W / 2, H - 14, { align: 'center', size: 13, color: '#a7b09f', weight: 500 });
  }

  function pixelEditor(g, W, H, p) {
    g.fillStyle = '#2b2b2e'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1e1e20'; g.fillRect(0, 0, W, 34);
    text(g, 'pixel-circle-16.png  ·  1600%', 14, 22, { size: 13, color: '#cfcfcf', font: MONO, weight: 500 });
    g.fillStyle = '#232325'; g.fillRect(0, 34, 52, H - 34);
    for (let i = 0; i < 7; i++) { g.fillStyle = i === 1 ? '#4a6ee0' : '#3a3a3e'; g.fillRect(10, 48 + i * 42, 32, 32); }
    const d = 16, m = circle(d, 'thin').slices[0], area = Math.min(W - 52 - 40, H - 34 - 80), cell = Math.floor(area / d);
    const gx = 52 + (W - 52 - cell * d) / 2, gy = 34 + 20;
    for (let r = 0; r < d; r++) for (let c = 0; c < d; c++) { g.fillStyle = (r + c) % 2 ? '#d6d6d6' : '#f2f2f2'; g.fillRect(gx + c * cell, gy + r * cell, cell, cell); }
    grid2d(g, m, d, d, gx, gy, cell, { p: seg(p, 0, 1.3), color: '#111', cellStyle: 'pixel', strong: 'rgba(0,0,0,.25)', weak: 'rgba(0,0,0,.12)' });
    const q = seg(p, 1, 1.3) > 0 ? 1 : 0;
    if (q) { g.fillStyle = 'rgba(255,210,0,.25)'; g.fillRect(gx + 8 * cell, gy, 8 * cell, 8 * cell);
      g.setLineDash([6, 4]); g.strokeStyle = '#ffcc00'; g.lineWidth = 2; g.strokeRect(gx + 8 * cell, gy, 8 * cell, 8 * cell); g.setLineDash([]); }
    const sw = ['#111', '#fff', '#6fbf3f', '#3a7bd5', '#d9433a', '#f4c542'];
    sw.forEach((c, i) => { g.fillStyle = c; g.fillRect(gx + i * 30, H - 40, 24, 24); });
    text(g, '16 × 16 · 44 pixels', gx + cell * d, H - 22, { align: 'right', size: 13, color: '#cfcfcf', font: MONO });
  }

  function fourSteps(g, W, H, p) {
    g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
    const d = 21, ring = circle(d, 'thin').slices[0], c0 = 10;
    const cross = new Uint8Array(d * d), tips = new Uint8Array(d * d), quarter = new Uint8Array(d * d);
    for (let i = 0; i < d; i++) { cross[c0 * d + i] = 1; cross[i * d + c0] = 1; }
    for (let i = -3; i <= 3; i++) { tips[c0 + i] = 1; tips[(d - 1) * d + c0 + i] = 1; tips[(c0 + i) * d] = 1; tips[(c0 + i) * d + d - 1] = 1; }
    for (let r = 0; r <= c0; r++) for (let c = c0; c < d; c++) if (ring[r * d + c]) quarter[r * d + c] = 1;
    const stages = [['1. Center and cross', [cross]], ['2. Flat tips', [cross, tips]], ['3. One quarter', [cross, tips, quarter]], ['4. Full ring', [cross, ring]]];
    const pw = W / 4, cell = Math.floor(Math.min(pw - 24, H - 60) / d);
    stages.forEach(([name, layers], i) => {
      const x0 = i * pw, gx = x0 + (pw - cell * d) / 2, gy = 44, q = seg(p, i, 4);
      card(g, x0 + 6, 6, pw - 12, H - 12);
      text(g, name, x0 + pw / 2, 30, { align: 'center', size: 15, weight: 700 });
      if (q <= 0) return;
      layers.forEach((m, li) => {
        const last = li === layers.length - 1;
        grid2d(g, m, d, d, gx, gy, cell, { p: last ? q : 1, color: m === cross ? 'rgba(217,67,58,.55)' : '#8e8e8e', lines: li === 0 });
      });
      if (i >= 0) grid2d(g, (() => { const a = new Uint8Array(d * d); a[c0 * d + c0] = 1; return a; })(), d, d, gx, gy, cell, { color: '#f4c542', lines: false });
    });
  }

  function calculator(g, W, H, p) {
    g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
    const pad = W * 0.04;
    text(g, 'Minecraft Circle Calculator', pad, pad + 24, { size: W / 34, weight: 700, font: MONO });
    text(g, 'Diameter', pad, pad + 70, { size: 15, color: '#a7b09f' });
    card(g, pad, pad + 80, W * 0.25, 48, '#262c24', '#6fbf3f');
    text(g, '21', pad + 16, pad + 114, { size: 24, font: MONO, weight: 700 });
    text(g, 'WorldEdit radius 10', pad + W * 0.25 + 18, pad + 112, { size: 15, color: '#a7b09f', weight: 500 });
    const res = [['Thin ring', 56], ['Thick ring', 80], ['Filled disc', 349]], cw = (W - 2 * pad - 40) / 3;
    res.forEach(([name, n], i) => {
      const x = pad + i * (cw + 20), y = pad + 160, q = seg(p, i, 3);
      const chh = Math.min(H - y - pad, 210);
      card(g, x, y, cw, chh);
      g.fillStyle = '#6fbf3f'; g.fillRect(x, y, 4, chh);
      text(g, name, x + 22, y + 34, { size: 16, color: '#a7b09f' });
      text(g, String(Math.round(n * q)), x + 22, y + 92, { size: W / 18, font: MONO, weight: 700 });
      text(g, 'blocks', x + 22, y + 118, { size: 14, color: '#a7b09f', weight: 500 });
      text(g, stackText(n).replace('blocks', 'blocks (under 1 stack)'), x + 22, y + 160, { size: 15, weight: 600, color: '#e9eee4' });
      text(g, `${(n / 1728).toFixed(2)} shulker boxes`, x + 22, y + 184, { size: 13, color: '#a7b09f', weight: 500 });
    });
  }

  function coordsDiagram(g, W, H, p) {
    g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
    const d = 21, m = circle(d, 'thin').slices[0], cell = Math.floor((H - 120) / d), gx = W * 0.58 - (cell * d) / 2, gy = 60;
    grid2d(g, m, d, d, gx, gy, cell, { p, centerLines: '#2c3529', color: '#8e8e8e' });
    const one = new Uint8Array(d * d); one[10 * d + 10] = 1;
    grid2d(g, one, d, d, gx, gy, cell, { color: '#f4c542', lines: false });
    const L = (s, x, y, al) => { const w = g.measureText(s).width; text(g, s, x, y, { align: al, size: 15, font: MONO, weight: 700, color: '#f4c542' }); return w; };
    if (p > 0.6) {
      L('Z 190', gx + cell * 10.5, gy - 14, 'center');
      L('Z 210', gx + cell * 10.5, gy + cell * d + 26, 'center');
      L('X 90', gx - 12, gy + cell * 10.5 + 5, 'right');
      L('X 110', gx + cell * d + 12, gy + cell * 10.5 + 5, 'left');
      text(g, 'X 100  Z 200', gx + cell * 10.5, gy + cell * 9.6, { align: 'center', size: 12, font: MONO, color: '#fff' });
    }
    const lines = ['Minecraft 1.21 (vanilla)', '', 'XYZ: 100.500 / 64.00000 / 200.500', 'Block: 100 64 200', 'Facing: south (Towards positive Z)'];
    g.fillStyle = 'rgba(0,0,0,.55)';
    lines.forEach((s, i) => { if (!s) return; g.font = `500 14px ${MONO}`; g.fillRect(16, 20 + i * 20, g.measureText(s).width + 8, 19); });
    lines.forEach((s, i) => text(g, s, 20, 35 + i * 20, { size: 14, font: MONO, weight: 500, color: '#e0e0e0' }));
  }

  function shapeMenu(g, W, H, p, t) {
    g.fillStyle = '#1b1f1a'; g.fillRect(0, 0, W, H);
    const items = [
      ['Circle', { shape: 'circle', w: 13, h: 13 }], ['Half circle', { shape: 'half', w: 13, h: 13 }],
      ['Quarter', { shape: 'quarter', w: 13, h: 13 }], ['Ring', { shape: 'circle', w: 13, h: 13, style: 'custom', thickness: 3 }],
      ['Oval', { shape: 'oval', w: 15, h: 9 }], ['Hexagon', { shape: 'hexagon', w: 15, h: 13 }], ['Sphere', { shape: 'circle', w: 13, h: 13, style: 'filled', sphere: true }],
    ];
    text(g, 'Shape', 24, 36, { size: 18, weight: 700, font: MONO });
    const n = items.length, gap = 14, tw = (W - 48 - gap * (n - 1)) / n, th = H - 80, sel = Math.floor((t || 0) / 1400) % n;
    items.forEach(([name, o], i) => {
      const x = 24 + i * (tw + gap), y = 56, on = STATIC ? i === 0 : i === sel, q = seg(p, i, n);
      card(g, x, y, tw, th, on ? '#2f3a2a' : '#262c24', on ? '#6fbf3f' : '#3d4639');
      if (q <= 0) return;
      const b = mask(o), m = b.slices[0], cell = Math.floor(Math.min((tw - 20) / b.w, (th - 50) / b.h));
      const gx = x + (tw - cell * b.w) / 2, gy = y + 14 + (th - 50 - cell * b.h) / 2;
      const col = o.sphere ? (c, r) => { const k = 1 - Math.hypot(c - 4, r - 4) / 12; const v = Math.round(90 + 140 * Math.max(0, k)); return `rgb(${v * 0.5},${v},${v * 0.35})`; } : '#6fbf3f';
      grid2d(g, m, b.w, b.h, gx, gy, cell, { p: q, color: col, lines: false });
      text(g, name, x + tw / 2, y + th - 16, { align: 'center', size: Math.min(15, tw / 7), weight: 600, color: on ? '#fff' : '#a7b09f' });
    });
  }

  // ---------- 3D renderer ----------
  const hexToRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const shadeCache = {};
  function shade(hex, k, jitter) {
    const key = hex + k + jitter;
    if (shadeCache[key]) return shadeCache[key];
    const [r, g, b] = hexToRgb(hex), f = k * (1 + jitter);
    return (shadeCache[key] = `rgb(${Math.min(255, r * f) | 0},${Math.min(255, g * f) | 0},${Math.min(255, b * f) | 0})`);
  }
  const FACES = [
    { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
    { n: [-1, 0, 0], c: [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]] },
    { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
    { n: [0, 0, -1], c: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },
  ];
  const TOP = [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]];
  const LIGHT = (() => { const v = [-0.45, 1, -0.6], l = Math.hypot(...v); return v.map((a) => a / l); })();
  const key3 = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) & 255) / 255; };

  function prepare(sc) {
    const vs = sc.voxels;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const g = sc.ground;
    const ext = (x, y, z) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); };
    vs.forEach((v) => { ext(v.x, v.y, v.z); ext(v.x + 1, v.y + 1, v.z + 1); v.j = (hash(v.x, v.y, v.z) - 0.5) * 0.08; });
    if (g) { ext(g.x0, -1, g.z0); ext(g.x1, 0, g.z1); }
    sc.c = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];
    sc.R = Math.hypot(maxX - minX, maxZ - minZ) / 2; sc.Hy = maxY - minY;
    sc.box = [minX, maxX, minY, maxY, minZ, maxZ];
    // build order -> animation key in 0..1
    const animated = vs.filter((v) => v.t !== 'water');
    const by = sc.order || 'list';
    if (by === 'up') animated.sort((a, b) => a.y - b.y);
    else if (by === 'center') animated.sort((a, b) => Math.hypot(a.x - sc.c[0], a.z - sc.c[2]) - Math.hypot(b.x - sc.c[0], b.z - sc.c[2]));
    sc.win = Math.max(0.03, Math.min(0.2, 8 / Math.max(1, animated.length)));
    animated.forEach((v, i) => { v.o = (i / Math.max(1, animated.length)) * (1 - sc.win); });
    vs.forEach((v) => { if (v.t === 'water') v.o = -1; });
    sc.n = animated.length;
  }

  // Projected bounding box of the scene (unit scale). While the view sways
  // around its base angle, fit the whole sway range so the zoom stays still.
  function fitBox(sc, theta, phi) {
    const b = sc.base, sway = sc.sway ?? 0.32;
    const auto = b && Math.abs(phi - b.phi) < 1e-6 && Math.abs(theta - b.theta) <= sway + 1e-6;
    const thetas = auto ? [b.theta - sway, b.theta - sway / 2, b.theta, b.theta + sway / 2, b.theta + sway] : [theta];
    const key = auto ? 'auto' : theta.toFixed(3) + ',' + phi.toFixed(3);
    sc.fits = sc.fits || {};
    if (sc.fits[key]) return sc.fits[key];
    const [x0, x1, y0, y1, z0, z1] = sc.box, [cx, cy, cz] = sc.c, sp = Math.sin(phi), cp = Math.cos(phi);
    let a = Infinity, bx = -Infinity, c = Infinity, d = -Infinity;
    thetas.forEach((t) => {
      const st = Math.sin(t), ct = Math.cos(t);
      for (const x of [x0, x1]) for (const y of [y0 - (sc.ground ? 0.6 : 0), y1 + (sc.labels.length ? 1.5 : 0)]) for (const z of [z0, z1]) {
        const X = x - cx, Y = y - cy, Z = z - cz, rx = X * ct - Z * st, rz = X * st + Z * ct, py = rz * sp - Y * cp;
        a = Math.min(a, rx); bx = Math.max(bx, rx); c = Math.min(c, py); d = Math.max(d, py);
      }
    });
    const r = { w: Math.max(1, bx - a), h: Math.max(1, d - c), mx: (a + bx) / 2, my: (c + d) / 2 };
    if (auto) sc.fits[key] = r;
    else { if (Object.keys(sc.fits).length > 50) sc.fits = { auto: sc.fits.auto }; sc.fits[key] = r; }
    return r;
  }

  function render3d(g, W, H, sc, p, theta, phi) {
    // background
    if (sc.sky === 'sunset') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2d2a5a'); gr.addColorStop(0.45, '#c0567a'); gr.addColorStop(0.75, '#f39c4a'); gr.addColorStop(1, '#f7c86b');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,220,120,.9)'; g.beginPath(); g.arc(W * 0.78, H * 0.62, H * 0.09, 0, 7); g.fill();
    } else if (sc.sky === 'day') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#78a7ff'); gr.addColorStop(1, '#bcd6ff');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    } else { g.fillStyle = '#20251e'; g.fillRect(0, 0, W, H); }

    const st = Math.sin(theta), ct = Math.cos(theta), sp = Math.sin(phi), cp = Math.cos(phi);
    const fb = fitBox(sc, theta, phi);
    const s = Math.min((W * 0.9) / fb.w, (H * 0.84) / fb.h);
    const [cx, cy, cz] = sc.c, ox = W / 2 - fb.mx * s, oy = H / 2 - fb.my * s + (sc.labels.length ? H * 0.02 : 0);
    const P = (x, y, z) => {
      const X = x - cx, Y = y - cy, Z = z - cz, rx = X * ct - Z * st, rz = X * st + Z * ct;
      return [ox + rx * s, oy + (rz * sp - Y * cp) * s];
    };
    const depth = (x, y, z) => { const X = x - cx, Y = y - cy, Z = z - cz; return (X * st + Z * ct) * cp + Y * sp; };
    const poly = (pts, fill, stroke) => {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath(); g.fillStyle = fill; g.fill();
      if (stroke) { g.strokeStyle = stroke; g.stroke(); }
    };
    const lit = (n) => 0.62 + 0.38 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const edge = s >= 7 ? 'rgba(0,0,0,.18)' : null;
    g.lineWidth = 1;

    // ground slab (one block thick) drawn first
    const gd = sc.ground;
    if (gd) {
      const corners = (y) => [P(gd.x0, y, gd.z0), P(gd.x1, y, gd.z0), P(gd.x1, y, gd.z1), P(gd.x0, y, gd.z1)];
      const sides = [[[gd.x1, gd.z0], [gd.x1, gd.z1], [1, 0, 0]], [[gd.x0, gd.z0], [gd.x0, gd.z1], [-1, 0, 0]], [[gd.x0, gd.z1], [gd.x1, gd.z1], [0, 0, 1]], [[gd.x0, gd.z0], [gd.x1, gd.z0], [0, 0, -1]]];
      sides.forEach(([a, b, n]) => {
        if (n[0] * st + n[2] * ct <= 0.001 || phi >= Math.PI / 2 - 0.01) return;
        poly([P(a[0], 0, a[1]), P(b[0], 0, b[1]), P(b[0], -1.6, b[1]), P(a[0], -1.6, a[1])], shade(BLOCKS.dirt[1], lit(n), 0));
      });
      poly(corners(0), shade(BLOCKS.grass[0], lit([0, 1, 0]), 0));
      if (s >= 5) { // faint block grid on the grass
        g.strokeStyle = 'rgba(0,0,0,.07)'; g.beginPath();
        for (let x = gd.x0; x <= gd.x1; x++) { const a = P(x, 0, gd.z0), b = P(x, 0, gd.z1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
        for (let z = gd.z0; z <= gd.z1; z++) { const a = P(gd.x0, 0, z), b = P(gd.x1, 0, z); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
        g.stroke();
      }
    }

    // visible voxels for this frame
    const win = sc.win;
    const shown = [], solid = new Set();
    for (const v of sc.voxels) {
      if (v.o > p) continue;
      const k = (p - v.o) / win, drop = v.o < 0 || k >= 1 ? 0 : Math.pow(1 - k, 3) * 4;
      shown.push({ v, drop });
      if (!drop && !SEE_THROUGH[v.t]) solid.add(key3(v.x, v.y, v.z));
    }
    shown.forEach((e) => { const v = e.v; e.d = depth(v.x + 0.5, v.y + 0.5 + e.drop, v.z + 0.5); });
    shown.sort((a, b) => a.d - b.d);

    for (const { v, drop } of shown) {
      const pal = BLOCKS[v.t] || BLOCKS.stone, y = v.y + drop, ghost = v.t === 'ghost', water = v.t === 'water';
      const covered = (dx, dy, dz) => !drop && !ghost && !water && solid.has(key3(v.x + dx, v.y + dy, v.z + dz));
      g.globalAlpha = ghost ? 0.38 : 1;
      if (!water) for (const f of FACES) {
        if (f.n[0] * st + f.n[2] * ct <= 0.001 || phi >= Math.PI / 2 - 0.01) continue;
        if (covered(f.n[0], 0, f.n[2])) continue;
        poly(f.c.map(([a, b, c]) => P(v.x + a, y + b, v.z + c)), shade(pal[1], lit(f.n), v.j), edge);
        if (v.t === 'brick' && s >= 9) { // mortar line
          const a = f.c[0], b = f.c[3], m1 = P(v.x + a[0], y + 0.5, v.z + a[2]), m2 = P(v.x + b[0], y + 0.5, v.z + b[2]);
          g.strokeStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(m1[0], m1[1]); g.lineTo(m2[0], m2[1]); g.stroke();
        }
      }
      if (!covered(0, 1, 0)) {
        const top = water ? TOP.map(([a, b, c]) => [a, 0.85, c]) : TOP;
        poly(top.map(([a, b, c]) => P(v.x + a, y + b, v.z + c)), shade(pal[0], lit([0, 1, 0]), v.j), water ? null : edge);
      }
    }
    g.globalAlpha = 1;

    // labels
    if (p >= 1) sc.labels.forEach((l) => {
      const [x, y] = P(l.x, l.y, l.z), size = l.small ? 11 : Math.max(12, Math.min(16, W / 60));
      g.font = `700 ${size}px ${SANS}`;
      const w = g.measureText(l.text).width + 12, h = size + 9;
      g.fillStyle = 'rgba(20,24,18,.78)'; g.fillRect(x - w / 2, y - h / 2, w, h);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l.text, x, y + 1);
    });
  }

  // text grid (# and ·) -> scene
  function gridScene(rows, upright) {
    const sc = scene(), h = rows.length, w = Math.max(...rows.map((r) => [...r].length));
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch !== '#') return;
      if (upright) sc.add(c + 1, h - 1 - r, 1, 'brick');
      else sc.add(c + 1, 0, r + 1, 'stone');
    }));
    if (upright) { sc.voxels.sort((a, b) => a.y - b.y); sc.grass(0, 0, w + 2, 3); sc.tilt = 16; sc.angle = 22; }
    else { sc.grass(0, 0, w + 2, h + 2); sc.tilt = 52; sc.angle = 24; }
    sc.sky = 'none'; sc.aspect = upright ? Math.max(1.3, (w + 4) / (h + 3)) : Math.max(1.2, Math.min(2, (w + 6) / (h * 0.75 + 6)));
    sc.flatView = upright ? [0, 0] : [0, 90];
    sc.textGrid = { rows, w, h, upright };
    return sc;
  }

  // ---------- figure controller ----------
  function mount(fig) {
    let sc;
    if (fig.dataset.grid) sc = gridScene(fig.dataset.grid.split('|'), fig.dataset.upright === '1');
    else {
      const def = SCENES[fig.dataset.scene];
      if (!def) return;
      sc = typeof def === 'function' ? def() : Object.assign({}, def);
    }
    const is3d = sc.type !== '2d';
    if (is3d) prepare(sc);
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.className = 'blockart-canvas';
    canvas.setAttribute('role', 'img');
    const img = fig.querySelector('img');
    canvas.setAttribute('aria-label', img ? img.alt : `Block diagram, ${sc.voxels ? sc.voxels.length : ''} blocks`);
    const host = fig.querySelector('.blockart-stage') || fig;
    if (img) img.replaceWith(canvas); else host.prepend(canvas);
    fig.classList.add('is-live');

    const base = { theta: ((sc.angle ?? 32) * Math.PI) / 180, phi: ((sc.tilt ?? 42) * Math.PI) / 180 };
    sc.base = base;
    let played = false, theta = base.theta, phi = base.phi, target = null, start = null, dragging = null, userTurned = false, visible = false, raf = 0, flat = false;
    const dur = STATIC || CALM ? 0 : is3d ? Math.min(4200, Math.max(1400, sc.n * 9)) : 1800;

    // controls
    if (!STATIC) {
      const bar = document.createElement('div');
      bar.className = 'blockart-bar';
      const replay = document.createElement('button');
      replay.type = 'button'; replay.textContent = '↻ Replay'; replay.title = 'Play the build again';
      replay.addEventListener('click', () => { start = null; userTurned = false; target = null; theta = flat ? theta : base.theta; loop(); });
      bar.append(replay);
      if (is3d) {
        const view = document.createElement('button');
        view.type = 'button'; view.textContent = sc.textGrid && sc.textGrid.upright ? 'Front view' : 'Top view';
        view.addEventListener('click', () => {
          flat = !flat;
          const fv = sc.flatView || [0, 90];
          target = flat ? [(fv[0] * Math.PI) / 180, (fv[1] * Math.PI) / 180] : [base.theta, base.phi];
          view.textContent = flat ? '3D view' : sc.textGrid && sc.textGrid.upright ? 'Front view' : 'Top view';
          userTurned = flat; loop();
        });
        bar.append(view);
      }
      host.append(bar);
    }

    function size() {
      const w = Math.max(200, host.clientWidth || 640), h = Math.round(w / (sc.aspect || 16 / 9));
      const dpr = STATIC ? 1 : Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.aspectRatio = `${w} / ${h}`;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      return [w, h];
    }
    let dims = size();
    window.addEventListener('resize', () => { dims = size(); frame(performance.now()); });

    function frame(now) {
      if (start === null) start = now;
      const p = dur ? Math.min(1, (now - start) / dur) : 1;
      if (target) { // ease toward a chosen view
        theta += (target[0] - theta) * 0.12; phi += (target[1] - phi) * 0.12;
        if (Math.abs(target[0] - theta) < 0.002 && Math.abs(target[1] - phi) < 0.002) { theta = target[0]; phi = target[1]; target = null; }
      } else if (is3d && !userTurned && !dragging && !STATIC && !CALM && now - start < SWAY_MS) {
        theta = base.theta + Math.sin((now - start) / 2600) * (sc.sway ?? 0.32) * Math.min(1, (SWAY_MS - (now - start)) / 4000);
      }
      g.clearRect(0, 0, dims[0], dims[1]);
      if (is3d) render3d(g, dims[0], dims[1], sc, p, theta, Math.min(Math.PI / 2, Math.max(0, phi)));
      else sc.draw(g, dims[0], dims[1], p, now - start);
      return p;
    }
    function loop() {
      cancelAnimationFrame(raf);
      const tick = (now) => {
        const p = frame(now);
        const moving = p < 1 || target || dragging || (is3d && !userTurned && !CALM && now - start < SWAY_MS) || (!is3d && sc.draw.length > 4);
        if (visible && moving && !STATIC) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    if (is3d && !STATIC) {
      canvas.addEventListener('pointerdown', (e) => { dragging = { x: e.clientX, y: e.clientY, t: theta, p: phi }; canvas.setPointerCapture(e.pointerId); userTurned = true; target = null; loop(); });
      canvas.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        theta = dragging.t + (e.clientX - dragging.x) * 0.01;
        phi = Math.min(Math.PI / 2, Math.max(0, dragging.p + (e.clientY - dragging.y) * 0.008));
      });
      const end = () => { dragging = null; };
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    }

    if (STATIC) { frame(performance.now()); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => entries.forEach((en) => {
        visible = en.isIntersecting;
        if (visible && !played) { played = true; start = null; }
        if (visible) loop(); else cancelAnimationFrame(raf);
      }), { rootMargin: '80px' }).observe(fig);
    } else { visible = true; loop(); }
    frame(performance.now());
  }

  window.BlockArt = { SCENES, mount, gridScene, render3d, prepare };
  document.querySelectorAll('figure.blockart').forEach(mount);
  if (STATIC) document.title = 'ready';
})();
