// Generator UI: reads the controls, builds the shape with Shapes.build,
// draws it, and fills the row list, coordinates and export panels.
(function () {
  const app = document.querySelector('.tool-app');
  if (!app) return;
  const $ = (id) => document.getElementById(id);
  const canvas = $('grid'), ctx = canvas.getContext('2d');
  const radios = (name) => document.querySelector(`input[name="${name}"]:checked`).value;
  const setRadio = (name, v) => { const el = document.querySelector(`input[name="${name}"][value="${v}"]`); if (el) el.checked = true; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (n) => n.toLocaleString('en-US');

  // per-shape settings: which inputs show and their labels
  const SHAPES = {
    circle:  { size: 'd', label: 'Diameter' },
    ring:    { size: 'd', label: 'Diameter' },
    oval:    { size: 'wh', label: 'Width (west to east)', hLabel: 'Height (north to south)' },
    half:    { size: 'd', label: 'Diameter of the full circle', lock: true },
    quarter: { size: 'd', label: 'Diameter of the full circle', lock: true },
    arch:    { size: 'arch', label: 'Outer width' },
    hexagon: { size: 'wh', label: 'Width (point to point)', hLabel: 'Height (flat to flat)' },
    star:    { size: 'd', label: 'Width' },
    sphere:  { size: 'd', label: 'Diameter', max: 128 },
    dome:    { size: 'd', label: 'Diameter', max: 128 },
  };
  const PRESETS = {
    oval: { w: 21, h: 13 }, hexagon: { w: 15, h: 11 }, arch: { w: 11, h: 4 },
    half: { w: 21 }, quarter: { w: 15 }, sphere: { w: 21 }, dome: { w: 21 }, star: { w: 21 }, ring: { w: 21 }, circle: { w: 21 },
  };

  let shape = null, cell = 20, placed = new Set(), zoomTouched = false, slice = 0;

  function readSize() {
    const def = SHAPES[$('shape').value], radius = radios('unit') === 'radius' && def.size !== 'arch';
    const max = def.max || 256;
    const toD = (v) => (radius ? 2 * v + 1 : v);
    let w = clamp(toD(parseInt($('width').value, 10) || 1), 1, max);
    let h = clamp(toD(parseInt($('height').value, 10) || 1), 1, max);
    if (def.size === 'd' || (def.lock && $('lock').checked)) h = w;
    if (def.size === 'arch') h = clamp(parseInt($('height').value, 10) || 1, 1, Math.ceil(w / 2));
    return { w, h };
  }

  function configure() {
    const key = $('shape').value, def = SHAPES[key], arch = key === 'arch', archType = radios('archType');
    const solid3d = key === 'sphere' || key === 'dome';
    $('archTypeField').hidden = !arch;
    $('hexField').hidden = key !== 'hexagon';
    $('starField').hidden = key !== 'star';
    $('unitField').hidden = arch;
    $('widthLabel').textContent = def.label;
    const showH = def.size === 'wh' || (def.lock && !$('lock').checked) || (arch && archType === 'flat');
    $('heightField').hidden = !showH;
    $('heightLabel').textContent = arch ? 'Rise (rows of curve)' : def.hLabel || 'Height';
    $('lockField').hidden = !def.lock;
    $('layersField').hidden = solid3d;
    $('layersLabel').textContent = arch ? 'Depth (layers into the wall)' : 'Layers (blocks tall)';
    $('uprightField').hidden = solid3d || arch;
    $('sliceField').hidden = !solid3d;
    $('thicknessField').hidden = radios('style') !== 'custom';
    $('thicknessOut').textContent = $('thickness').value;
    $('rowHead').textContent = arch ? 'Course (from the top)' : 'Row';
    $('rowListTitle').textContent = arch ? 'Course list' : solid3d ? 'Row list for this layer' : 'Row list';
    $('perLayerLabel').textContent = solid3d ? 'This layer' : 'Per layer';
  }

  function build(resetMarks) {
    configure();
    const key = $('shape').value, { w, h } = readSize();
    shape = Shapes.build({
      shape: key === 'ring' ? 'circle' : key, w, h,
      style: radios('style'), thickness: +$('thickness').value,
      archType: radios('archType'), hexAxis: $('hexAxis').value,
      points: clamp(parseInt($('points').value, 10) || 5, 3, 12), ratio: 0.382,
    });
    if (key !== 'arch' && !shape.solid3d) shape.upright = $('upright').checked;
    shape.key = key;
    if (resetMarks) placed.clear();

    const n = shape.slices.length;
    $('slice').max = n; $('sliceMax').textContent = n;
    if (resetMarks) slice = shape.solid3d ? Math.floor((n - 1) / (key === 'dome' ? n : 2)) : 0;
    slice = clamp(slice, 0, n - 1);
    $('slice').value = slice + 1; $('sliceOut').textContent = slice + 1;

    if (!zoomTouched) {
      const availW = canvas.parentElement.clientWidth - 34, availH = window.innerHeight * 0.75 - 34;
      cell = clamp(Math.floor(Math.min(availW / shape.w, availH / shape.h)), 2, 28);
      $('zoom').value = cell;
    }
    note(w, h);
    draw(); stats(); rowList(); coords(); cmds();
  }

  function note(w, h) {
    const key = $('shape').value, odd = w % 2 === 1;
    let s = `${w} × ${shape.h} blocks.`;
    if (key === 'arch') s = `${w} wide, ${shape.h} rows tall. Opening at the base: ${Math.max(0, w - 2 * (radios('style') === 'custom' ? +$('thickness').value : 1))} blocks.`;
    else if (key === 'half' || key === 'quarter') s = `Cut from a ${w} × ${h} circle: ${shape.w} × ${shape.h} blocks.`;
    else if (shape.solid3d) s = `${w} blocks across, ${shape.slices.length} layers tall.`;
    if (key !== 'arch') s += odd ? ' Odd size: one center block.' : ' Even size: 2 × 2 center.';
    $('sizeNote').textContent = s;
  }

  // ---------- drawing ----------
  function draw() {
    const { w, h, slices } = shape, m = slices[slice], below = shape.solid3d && slice > 0 ? slices[slice - 1] : null;
    canvas.width = w * cell + 1; canvas.height = h * cell + 1;
    ctx.fillStyle = '#1b1f1a'; ctx.fillRect(0, 0, canvas.width, canvas.height);

    // centre guide stripes
    ctx.fillStyle = '#2c3529';
    const cxs = w % 2 ? [(w - 1) / 2] : [w / 2 - 1, w / 2];
    const cys = h % 2 ? [(h - 1) / 2] : [h / 2 - 1, h / 2];
    if (shape.key !== 'quarter') cxs.forEach((x) => ctx.fillRect(x * cell, 0, cell, canvas.height));
    if (shape.key !== 'half' && shape.key !== 'quarter' && shape.key !== 'arch') cys.forEach((y) => ctx.fillRect(0, y * cell, canvas.width, cell));

    const pad = cell >= 8 ? 1 : 0;
    if (below) { // ghost of the layer underneath, handy for domes and spheres
      ctx.fillStyle = 'rgba(111,191,63,.18)';
      for (let i = 0; i < w * h; i++) if (below[i] && !m[i]) ctx.fillRect((i % w) * cell + pad, Math.floor(i / w) * cell + pad, cell - pad, cell - pad);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      ctx.fillStyle = placed.has(slice + ':' + (y * w + x)) ? '#3a7bd5' : '#6fbf3f';
      ctx.fillRect(x * cell + pad, y * cell + pad, cell - pad, cell - pad);
      if (cell >= 10) {
        ctx.fillStyle = 'rgba(0,0,0,.25)';
        ctx.fillRect(x * cell + pad, (y + 1) * cell - 2, cell - pad, 2);
        ctx.fillRect((x + 1) * cell - 2, y * cell + pad, 2, cell - pad);
      }
    }
    if (cell >= 5) { // grid lines, every 5th brighter for counting
      for (let i = 0; i <= Math.max(w, h); i++) {
        ctx.fillStyle = i % 5 === 0 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.07)';
        if (i <= w) ctx.fillRect(i * cell, 0, 1, canvas.height);
        if (i <= h) ctx.fillRect(0, i * cell, canvas.width, 1);
      }
    }
  }

  // ---------- numbers ----------
  function layers() { return shape.solid3d ? 1 : clamp(parseInt($('layers').value, 10) || 1, 1, 384); }
  function totalBlocks() {
    return shape.solid3d ? shape.slices.reduce((a, m) => a + Shapes.count(m), 0) : Shapes.count(shape.slices[0]) * layers();
  }
  function stacks(n) {
    const s = Math.floor(n / 64), r = n % 64;
    return s ? (r ? `${fmt(s)} + ${r}` : fmt(s)) : `${r} blocks`;
  }
  function stats() {
    const per = Shapes.count(shape.slices[slice]), total = totalBlocks();
    let done = 0; placed.forEach(() => done++);
    $('statLayer').textContent = fmt(per);
    $('statBlocks').textContent = fmt(total);
    $('statPlaced').textContent = fmt(done);
    $('statStacks').textContent = stacks(total);
    const sh = total / 1728;
    $('statShulkers').textContent = total ? (sh <= 1 ? '1' : sh.toFixed(1).replace(/\.0$/, '')) : '0';
    $('statShulkers').title = `${fmt(total)} blocks ÷ 1,728 per box`;
    const r = (shape.w % 2 && shape.w === shape.h && ['circle', 'ring', 'sphere', 'dome', 'half', 'quarter'].includes(shape.key))
      ? String((shape.w - 1) / 2) : shape.key === 'oval' && shape.w % 2 && shape.h % 2 ? `${(shape.w - 1) / 2},${(shape.h - 1) / 2}` : '–';
    $('statRadius').textContent = shape.key === 'quarter' || shape.key === 'half' ? `${Math.floor((readSize().w - 1) / 2)}` : r;
  }

  function runText(runs) {
    return runs.map(([a, b]) => (a === b ? `${a + 1}` : `${a + 1} to ${b + 1}`)).join(' and ');
  }
  function rowList() {
    const { w, h } = shape, m = shape.slices[slice], body = $('rowList').tBodies[0], rows = [];
    for (let y = 0; y < h; y++) {
      const r = Shapes.runs(m, w, y);
      if (!r.length) continue;
      const n = r.reduce((a, [s, e]) => a + e - s + 1, 0);
      rows.push(`<tr><td>${y + 1}</td><td>${n}</td><td>${runText(r)}</td></tr>`);
    }
    body.innerHTML = rows.join('') || '<tr><td colspan="3">No blocks on this layer.</td></tr>';
    // quarter steps for symmetric round shapes
    const sym = ['circle', 'ring', 'oval', 'half'].includes(shape.key) || shape.solid3d;
    if (sym) {
      const x0 = Math.floor(w / 2), steps = [];
      for (let y = 0; y < Math.ceil(h / 2) && y < h; y++) {
        let c = 0; for (let x = x0; x < w; x++) c += m[y * w + x];
        steps.push(c);
      }
      $('quarterSteps').textContent = `Quarter steps (top row to middle row, center column eastward): ${steps.join(' · ')}`;
    } else $('quarterSteps').textContent = shape.key === 'arch' ? 'Build the top course first, then step down each side.' : '';
  }

  // ---------- coordinates ----------
  function corner() {
    const X = +$('cx').value || 0, Y = +$('cy').value || 0, Z = +$('cz').value || 0, { w, h } = shape;
    const cx = Math.floor((w - 1) / 2), cy = Math.floor((h - 1) / 2);
    if (shape.solid3d) {
      const n = shape.slices.length, base = shape.key === 'dome' ? 0 : Math.floor((n - 1) / 2);
      return { x: X - cx, y: Y - base, z: Z - cy, sx: w, sy: n, sz: h };
    }
    if (shape.upright) return { x: X - cx, y: Y, z: Z, sx: w, sy: h, sz: layers() };
    return { x: X - cx, y: Y, z: Z - cy, sx: w, sy: layers(), sz: h };
  }
  function coords() {
    const c = corner(), up = shape.upright, rows = [];
    $('coordHelp').textContent = up
      ? 'Stand on the block where the bottom middle of the shape goes and type its coordinates. The shape faces south and runs back to the south for its depth.'
      : shape.solid3d
        ? (shape.key === 'dome' ? 'Type the coordinates of the center block of the dome floor.' : 'Type the coordinates of the center block of the sphere.')
        : 'Press F3 (Java) or turn on Show Coordinates (Bedrock). Stand on the block you want as the center and type its coordinates.';
    rows.push(['West edge', `X ${c.x}`], ['East edge', `X ${c.x + c.sx - 1}`]);
    if (up) rows.push(['Bottom', `Y ${c.y}`], ['Top', `Y ${c.y + c.sy - 1}`], ['Front / back', `Z ${c.z} to ${c.z + c.sz - 1}`]);
    else {
      rows.push(['North edge', `Z ${c.z}`], ['South edge', `Z ${c.z + c.sz - 1}`]);
      rows.push(['Layers', c.sy > 1 ? `Y ${c.y} to ${c.y + c.sy - 1}` : `Y ${c.y}`]);
    }
    rows.push([up ? 'Bottom west corner' : 'North west corner', `${c.x} ${c.y} ${c.z}`]);
    if (shape.w % 2 === 0 && !up) rows.push(['Even size', 'Your block is the north west one of the 2 × 2 middle.']);
    $('coordsOut').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }

  // ---------- commands & files ----------
  function blockId() {
    let b = $('blockId').value.trim().toLowerCase().replace(/\s+/g, '_') || 'minecraft:stone';
    if (!b.includes(':')) b = 'minecraft:' + b;
    return b;
  }
  function cmdLines() {
    const c = corner(), abs = $('absCoords').checked;
    return ShapeExport.commands(shape, layers(), blockId(), abs ? { x: c.x, y: c.y, z: c.z } : null);
  }
  function cmds() {
    const lines = cmdLines(), abs = $('absCoords').checked;
    $('cmdHelp').textContent = (abs
      ? 'Commands use the world coordinates above. Run them from anywhere nearby.'
      : shape.upright
        ? 'Stand where the bottom west corner block goes, facing south, then run the commands.'
        : 'Stand on the north west corner of the bounding square, facing south, then run the commands.')
      + ` ${fmt(lines.length)} commands.`;
    $('commands').value = lines.join('\n');
  }
  function fileName(ext) {
    const k = shape.key, at = k === 'arch' ? '-' + radios('archType') : '';
    return `minecraft-${k}${at}-${shape.w}x${shape.h}-${radios('style')}.${ext}`;
  }
  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function exportFile(kind) {
    const status = $('fileStatus');
    try {
      const vox = ShapeExport.voxels(shape, layers()), b = blockId();
      if (kind === 'nbt' && Math.max(vox.sx, vox.sy, vox.sz) > 48) status.textContent = 'Note: structure blocks load at most 48 × 48 × 48. Use .litematic or .schem for bigger shapes.';
      else status.textContent = '';
      const bytes = kind === 'schem' ? await ShapeExport.schem(vox, b)
        : kind === 'litematic' ? await ShapeExport.litematic(vox, b, fileName('').slice(0, -1))
          : kind === 'nbt' ? await ShapeExport.structureNbt(vox, b)
            : await ShapeExport.mcstructure(vox, b);
      save(new Blob([bytes], { type: 'application/octet-stream' }), fileName(kind));
    } catch (e) { status.textContent = e.message; }
  }
  function copy(text, btn) {
    const done = () => { const t = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = t), 1200); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => fallback());
    else fallback();
    function fallback() { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }
  }

  // ---------- events ----------
  function cellAt(e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * (canvas.width / r.width)) / cell);
    const y = Math.floor(((e.clientY - r.top) * (canvas.height / r.height)) / cell);
    return x >= 0 && y >= 0 && x < shape.w && y < shape.h ? { x, y } : null;
  }
  canvas.addEventListener('click', (e) => {
    const c = cellAt(e);
    if (!c || !shape.slices[slice][c.y * shape.w + c.x]) return;
    const k = slice + ':' + (c.y * shape.w + c.x);
    placed.has(k) ? placed.delete(k) : placed.add(k);
    draw(); stats();
  });
  canvas.addEventListener('mousemove', (e) => {
    const c = cellAt(e);
    if (!c) return;
    const ox = c.x - Math.floor((shape.w - 1) / 2), oy = c.y - Math.floor((shape.h - 1) / 2);
    const isBlock = shape.slices[slice][c.y * shape.w + c.x];
    $('hoverInfo').textContent = `Column ${c.x + 1}, row ${c.y + 1} (offset ${ox}, ${oy})${isBlock ? ' · block' : ''}`;
  });

  const rebuild = () => build(true);
  ['width', 'height', 'points', 'thickness'].forEach((id) => $(id).addEventListener('input', rebuild));
  ['lock', 'hexAxis', 'upright'].forEach((id) => $(id).addEventListener('change', rebuild));
  $('layers').addEventListener('input', () => { stats(); coords(); cmds(); });
  ['cx', 'cy', 'cz'].forEach((id) => $(id).addEventListener('input', () => { coords(); cmds(); }));
  $('absCoords').addEventListener('change', cmds);
  $('blockId').addEventListener('input', cmds);
  document.querySelectorAll('input[name="style"], input[name="archType"]').forEach((el) => el.addEventListener('change', rebuild));
  document.querySelectorAll('input[name="unit"]').forEach((el) => el.addEventListener('change', () => {
    const toR = radios('unit') === 'radius';
    ['width', 'height'].forEach((id) => {
      const v = parseInt($(id).value, 10) || 1;
      $(id).value = toR ? Math.max(0, Math.floor((v - 1) / 2)) : 2 * v + 1;
      $(id).min = toR ? 0 : 1; $(id).max = toR ? 127 : 256;
    });
    rebuild();
  }));
  $('shape').addEventListener('change', () => { applyPreset($('shape').value); zoomTouched = false; rebuild(); });
  $('slice').addEventListener('input', () => { slice = +$('slice').value - 1; $('sliceOut').textContent = slice + 1; draw(); stats(); rowList(); });
  $('zoom').addEventListener('input', () => { zoomTouched = true; cell = +$('zoom').value; draw(); });
  $('clearMarks').addEventListener('click', () => { placed.clear(); draw(); stats(); });
  $('download').addEventListener('click', () => canvas.toBlob((b) => save(b, fileName('png'))));
  $('pngNative').addEventListener('click', () => {
    const c = document.createElement('canvas'), { w, h } = shape, m = shape.slices[slice], g = c.getContext('2d');
    c.width = w; c.height = h;
    const img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) if (m[i]) img.data[i * 4 + 3] = 255; // black pixels on transparent
    g.putImageData(img, 0, 0);
    c.toBlob((b) => save(b, fileName('png').replace('.png', '-1x.png')));
  });
  $('printBtn').addEventListener('click', () => {
    document.body.classList.add('print-tool');
    window.print();
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('print-tool'));
  $('copyRows').addEventListener('click', (e) => {
    const lines = [...$('rowList').rows].map((r) => [...r.cells].map((c) => c.textContent).join('\t'));
    if ($('quarterSteps').textContent) lines.unshift($('quarterSteps').textContent, '');
    copy(lines.join('\n'), e.currentTarget);
  });
  $('copyCmds').addEventListener('click', (e) => copy($('commands').value, e.currentTarget));
  $('dlFunction').addEventListener('click', () => {
    const text = cmdLines().map((l) => l.slice(1)).join('\n') + '\n';
    save(new Blob([text], { type: 'text/plain' }), fileName('mcfunction').replace(/[^a-z0-9_.\-]/g, '_'));
  });
  document.querySelectorAll('[data-file]').forEach((b) => b.addEventListener('click', () => exportFile(b.dataset.file)));

  function applyPreset(key) {
    const p = PRESETS[key] || {}, radius = radios('unit') === 'radius';
    const shown = (d) => (radius ? Math.floor((d - 1) / 2) : d);
    if (p.w) $('width').value = shown(p.w);
    if (p.h) $('height').value = key === 'arch' ? p.h : shown(p.h);
    if (key === 'ring') { setRadio('style', 'custom'); $('thickness').value = 2; }
    if (key === 'arch') setRadio('archType', app.dataset.arch || radios('archType'));
    if (SHAPES[key].lock) $('lock').checked = true;
  }

  // page preset, e.g. <div class="tool-app" data-shape="oval">
  const start = SHAPES[app.dataset.shape] ? app.dataset.shape : 'circle';
  $('shape').value = start;
  applyPreset(start);
  build(true);
  window.addEventListener('resize', () => { if (!zoomTouched) build(false); });
})();
