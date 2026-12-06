// Shape math shared by the generator UI and the export code.
// Every shape uses one rule: a block is filled when its centre lies inside
// the true shape. Outlines keep filled blocks that have an empty neighbour.
// A mask is a Uint8Array of w*h cells, row by row from the north (top) edge.
(function (root) {
  'use strict';

  // ---------- filled 2D shapes ----------
  function ellipse(w, h) {
    const m = new Uint8Array(w * h), W2 = w * w, H2 = h * h, lim = W2 * H2;
    for (let y = 0; y < h; y++) {
      const dy = 2 * y + 1 - h;
      for (let x = 0; x < w; x++) {
        const dx = 2 * x + 1 - w;
        if (dx * dx * H2 + dy * dy * W2 <= lim) m[y * w + x] = 1;
      }
    }
    return m;
  }

  // Hexagon with points on the east and west and flat sides north and south.
  // A true hexagon: the slanted sides run at 60 degrees.
  const SQRT3 = Math.sqrt(3);
  function hexagon(w, h) {
    const m = new Uint8Array(w * h), hw = w / 2, hh = h / 2;
    for (let y = 0; y < h; y++) {
      const dy = Math.abs(y + 0.5 - hh);
      for (let x = 0; x < w; x++) {
        const dx = Math.abs(x + 0.5 - hw);
        if (dy <= hh && dy <= SQRT3 * (hw - dx)) m[y * w + x] = 1;
      }
    }
    return m;
  }

  // Star with n points, point up. ratio = inner radius / outer radius
  // (0.382 gives a classic pentagram outline for 5 points).
  function star(w, h, points, ratio) {
    const n = Math.max(3, points | 0), poly = [];
    for (let i = 0; i < 2 * n; i++) {
      const r = i % 2 ? ratio : 1, a = -Math.PI / 2 + (i * Math.PI) / n;
      poly.push([(w / 2) * (1 + r * Math.cos(a)), (h / 2) * (1 + r * Math.sin(a))]);
    }
    const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5, py = y + 0.5;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) m[y * w + x] = 1;
    }
    return m;
  }

  // Pointed (gothic) arch: two arcs of radius = width, each centred on the
  // opposite base corner. Returns the filled shape with its base at the bottom.
  function pointedHeight(w) { return Math.max(1, Math.ceil((w * Math.sqrt(3)) / 2 - 0.5)); }
  function pointed(w, h) {
    const m = new Uint8Array(w * h), R2 = w * w;
    for (let y = 0; y < h; y++) {
      const py = h - y - 0.5;
      for (let x = 0; x < w; x++) {
        const px = x + 0.5;
        if (px * px + py * py <= R2 && (w - px) * (w - px) + py * py <= R2) m[y * w + x] = 1;
      }
    }
    return m;
  }

  // ---------- outlines and walls ----------
  // openBottom: cells below the last row count as filled (arch legs keep going).
  function outline(m, w, h, mode, openBottom) {
    const out = new Uint8Array(w * h);
    const on = (x, y) => {
      if (x < 0 || x >= w || y < 0) return false;
      if (y >= h) return !!openBottom && m[(h - 1) * w + x] === 1;
      return m[y * w + x] === 1;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      let edge = !on(x + 1, y) || !on(x - 1, y) || !on(x, y + 1) || !on(x, y - 1);
      if (!edge && mode === 'thick')
        edge = !on(x + 1, y + 1) || !on(x - 1, y + 1) || !on(x + 1, y - 1) || !on(x - 1, y - 1);
      if (edge) out[y * w + x] = 1;
    }
    return out;
  }

  // Wall of thickness t: the filled shape minus the inside of the same shape
  // made 2 blocks narrower for each extra block of wall. t = 1 is the thin ring.
  // align 'center' insets the inner shape on all sides, 'bottom' keeps the bases level.
  function wall(fill, w, h, t, align, openBottom) {
    const outer = fill(w, h);
    if (t <= 1) return outline(outer, w, h, 'thin', openBottom);
    const iw = w - 2 * (t - 1), ih = align === 'bottom' ? null : h - 2 * (t - 1);
    if (iw <= 0 || (ih !== null && ih <= 0)) return outer;
    const inner = ih === null ? fill(iw) : fill(iw, ih);
    const innerH = ih === null ? inner.length / iw : ih;
    const inside = outline(inner, iw, innerH, 'thin', openBottom);
    const ox = t - 1, oy = align === 'bottom' ? h - innerH : t - 1;
    const out = outer.slice();
    for (let y = 0; y < innerH; y++) for (let x = 0; x < iw; x++) {
      if (inner[y * iw + x] && !inside[y * iw + x]) {
        const Y = y + oy;
        if (Y >= 0 && Y < h) out[Y * w + x + ox] = 0;
      }
    }
    return out;
  }

  function styled(fill, w, h, style, t, align, openBottom) {
    if (style === 'filled') return fill(w, h);
    if (style === 'thick') return outline(fill(w, h), w, h, 'thick', openBottom);
    if (style === 'custom') return wall(fill, w, h, t, align, openBottom);
    return outline(fill(w, h), w, h, 'thin', openBottom);
  }

  function crop(m, w, x0, y0, cw, ch) {
    const out = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) out[y * cw + x] = m[(y + y0) * w + x + x0];
    return out;
  }

  // ---------- spheres ----------
  function sphereSolid(d) {
    const s = new Uint8Array(d * d * d), lim = d * d; // index (layer from bottom, row, col)
    for (let l = 0; l < d; l++) {
      const dz = 2 * l + 1 - d;
      for (let y = 0; y < d; y++) {
        const dy = 2 * y + 1 - d;
        for (let x = 0; x < d; x++) {
          const dx = 2 * x + 1 - d;
          if (dx * dx + dy * dy + dz * dz <= lim) s[(l * d + y) * d + x] = 1;
        }
      }
    }
    return s;
  }
  function sphereShell(solid, d, mode) {
    const out = new Uint8Array(solid.length);
    const on = (x, y, l) => x >= 0 && y >= 0 && l >= 0 && x < d && y < d && l < d && solid[(l * d + y) * d + x] === 1;
    for (let l = 0; l < d; l++) for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      if (!solid[(l * d + y) * d + x]) continue;
      let edge = false;
      for (let a = -1; a <= 1 && !edge; a++) for (let b = -1; b <= 1 && !edge; b++) for (let c = -1; c <= 1; c++) {
        const n = Math.abs(a) + Math.abs(b) + Math.abs(c);
        if (n === 0 || (mode !== 'thick' && n > 1)) continue;
        if (!on(x + a, y + b, l + c)) { edge = true; break; }
      }
      if (edge) out[(l * d + y) * d + x] = 1;
    }
    return out;
  }
  function sphere(d, style, t) {
    const solid = sphereSolid(d);
    if (style === 'filled') return solid;
    if (style !== 'custom' || t <= 1) return sphereShell(solid, d, style === 'thick' ? 'thick' : 'thin');
    const id = d - 2 * (t - 1);
    if (id <= 0) return solid;
    const inner = sphereSolid(id), innerShell = sphereShell(inner, id, 'thin'), o = t - 1, out = solid.slice();
    for (let l = 0; l < id; l++) for (let y = 0; y < id; y++) for (let x = 0; x < id; x++) {
      const k = (l * id + y) * id + x;
      if (inner[k] && !innerShell[k]) out[((l + o) * d + y + o) * d + x + o] = 0;
    }
    return out;
  }

  // ---------- public builder ----------
  // opts: shape, w, h, style ('thin'|'thick'|'filled'|'custom'), thickness,
  //       archType ('round'|'flat'|'pointed'), hexAxis ('ew'|'ns'), points, ratio
  // returns { w, h, slices: [mask, ...] (bottom layer first), upright, rows: 'row'|'course' }
  function build(o) {
    const st = o.style || 'thin', t = Math.max(1, o.thickness | 0 || 1);
    let w = Math.max(1, o.w | 0), h = Math.max(1, o.h | 0);
    const one = (m) => ({ w, h, slices: [m], upright: false });

    switch (o.shape) {
      case 'oval':
      case 'circle':
        return one(styled(ellipse, w, h, st, t, 'center'));
      case 'half': {
        const full = styled(ellipse, w, h, st, t, 'center'), rows = Math.ceil(h / 2);
        const m = crop(full, w, 0, 0, w, rows);
        h = rows;
        return one(m);
      }
      case 'quarter': {
        const full = styled(ellipse, w, h, st, t, 'center');
        const x0 = Math.floor(w / 2), rows = Math.ceil(h / 2), cw = w - x0;
        const m = crop(full, w, x0, 0, cw, rows);
        return { w: cw, h: rows, slices: [m], upright: false };
      }
      case 'hexagon': {
        if (o.hexAxis === 'ns') { // points north and south: build east-west and transpose
          const m = styled(hexagon, h, w, st, t, 'center'), out = new Uint8Array(w * h);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = m[x * h + y];
          return one(out);
        }
        return one(styled(hexagon, w, h, st, t, 'center'));
      }
      case 'star': {
        const n = o.points || 5, r = o.ratio || 0.382;
        return one(styled((a, b) => star(a, b, n, r), w, h, st, t, 'center'));
      }
      case 'arch': {
        const type = o.archType || 'round';
        if (type === 'pointed') {
          const ph = pointedHeight(w);
          const fill = (a, b) => pointed(a, b === undefined ? pointedHeight(a) : b);
          const m = styled(fill, w, ph, st, t, 'bottom', true);
          return { w, h: ph, slices: [m], upright: true, rows: 'course' };
        }
        // round = top half of a circle; flat = top half of an oval
        const rise = type === 'flat' ? Math.max(1, Math.min(h, Math.ceil(w / 2))) : Math.ceil(w / 2);
        const fullH = type === 'flat' ? 2 * rise - 1 : w;
        const full = styled(ellipse, w, fullH, st, t, 'center');
        return { w, h: rise, slices: [crop(full, w, 0, 0, w, rise)], upright: true, rows: 'course' };
      }
      case 'sphere':
      case 'dome': {
        const d = w, s = sphere(d, st, t), slices = [];
        const from = o.shape === 'dome' ? Math.floor(d / 2) : 0;
        for (let l = from; l < d; l++) slices.push(s.slice(l * d * d, (l + 1) * d * d));
        return { w: d, h: d, slices, upright: false, solid3d: true };
      }
      default:
        return one(styled(ellipse, w, h, st, t, 'center'));
    }
  }

  function count(m) { let n = 0; for (let i = 0; i < m.length; i++) n += m[i]; return n; }

  // Runs of blocks in one row: [[start, end], ...] (0-based, inclusive)
  function runs(m, w, y) {
    const out = [];
    for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      let e = x;
      while (e + 1 < w && m[y * w + e + 1]) e++;
      out.push([x, e]);
      x = e;
    }
    return out;
  }

  const api = { build, count, runs, ellipse, hexagon, star, pointed, pointedHeight, outline, wall, sphere };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Shapes = api;
})(this);
