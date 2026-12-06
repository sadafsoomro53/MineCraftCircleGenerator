// Turns a built shape into commands and schematic files.
// Java files (.schem, .litematic, .nbt) are gzipped big-endian NBT.
// Bedrock .mcstructure is uncompressed little-endian NBT.
(function (root) {
  'use strict';

  const DATA_VERSION = 3953; // Minecraft Java 1.21

  // ---------- voxels ----------
  // Returns { sx, sy, sz, blocks: [[x, y, z], ...] } with y pointing up.
  function voxels(shape, layers) {
    const { w, h, slices, upright } = shape, out = [];
    if (shape.solid3d) {
      slices.forEach((m, l) => { for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (m[z * w + x]) out.push([x, l, z]); });
      return { sx: w, sy: slices.length, sz: h, blocks: out };
    }
    const m = slices[0], L = Math.max(1, layers | 0);
    for (let l = 0; l < L; l++) for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) {
      if (!m[r * w + x]) continue;
      out.push(upright ? [x, h - 1 - r, l] : [x, l, r]);
    }
    return upright ? { sx: w, sy: h, sz: L, blocks: out } : { sx: w, sy: L, sz: h, blocks: out };
  }

  // ---------- /fill commands ----------
  // origin: null for relative (~) coordinates from the corner block,
  // or {x, y, z} world coordinates of that corner block.
  const FILL_LIMIT = 32768;
  function commands(shape, layers, block, origin) {
    const { w, h, slices, upright } = shape, lines = [];
    const pos = (x, y, z) => origin
      ? `${origin.x + x} ${origin.y + y} ${origin.z + z}`
      : `~${x || ''} ~${y || ''} ~${z || ''}`;
    const emit = (x1, y1, z1, x2, y2, z2) => {
      if (x1 === x2 && y1 === y2 && z1 === z2) lines.push(`/setblock ${pos(x1, y1, z1)} ${block}`);
      else lines.push(`/fill ${pos(x1, y1, z1)} ${pos(x2, y2, z2)} ${block}`);
    };
    const rowRuns = (m, r) => Shapes.runs(m, w, r);

    if (shape.solid3d) {
      slices.forEach((m, l) => { for (let r = 0; r < h; r++) rowRuns(m, r).forEach(([a, b]) => emit(a, l, r, b, l, r)); });
      return lines;
    }
    const L = Math.max(1, layers | 0), m = slices[0];
    for (let r = 0; r < h; r++) rowRuns(m, r).forEach(([a, b]) => {
      const len = b - a + 1, step = Math.max(1, Math.floor(FILL_LIMIT / len));
      for (let l0 = 0; l0 < L; l0 += step) {
        const l1 = Math.min(L, l0 + step) - 1;
        if (upright) emit(a, h - 1 - r, l0, b, h - 1 - r, l1);
        else emit(a, l0, r, b, l1, r);
      }
    });
    return lines;
  }

  // ---------- NBT writer ----------
  const T = { end: 0, byte: 1, short: 2, int: 3, long: 4, string: 8, list: 9, compound: 10, intArray: 11, longArray: 12, byteArray: 7 };
  // Values: tagged objects {t: type, v: value}. Compound values are plain objects of tagged values.
  const tag = {
    byte: (v) => ({ t: T.byte, v }), short: (v) => ({ t: T.short, v }), int: (v) => ({ t: T.int, v }),
    long: (v) => ({ t: T.long, v: BigInt(v) }), string: (v) => ({ t: T.string, v }),
    list: (type, v) => ({ t: T.list, type, v }), compound: (v) => ({ t: T.compound, v }),
    intArray: (v) => ({ t: T.intArray, v }), longArray: (v) => ({ t: T.longArray, v }), byteArray: (v) => ({ t: T.byteArray, v }),
  };

  function writeNBT(rootName, rootValue, little) {
    let buf = new Uint8Array(1 << 16), view = new DataView(buf.buffer), p = 0;
    const need = (n) => {
      if (p + n <= buf.length) return;
      let size = buf.length * 2;
      while (size < p + n) size *= 2;
      const nb = new Uint8Array(size); nb.set(buf); buf = nb; view = new DataView(buf.buffer);
    };
    const u8 = (v) => { need(1); view.setInt8(p, v); p += 1; };
    const i16 = (v) => { need(2); view.setInt16(p, v, little); p += 2; };
    const i32 = (v) => { need(4); view.setInt32(p, v, little); p += 4; };
    const i64 = (v) => { need(8); view.setBigInt64(p, BigInt.asIntN(64, v), little); p += 8; };
    const str = (s) => { const b = new TextEncoder().encode(s); i16(b.length); need(b.length); buf.set(b, p); p += b.length; };
    const payload = (x) => {
      switch (x.t) {
        case T.byte: return u8(x.v);
        case T.short: return i16(x.v);
        case T.int: return i32(x.v);
        case T.long: return i64(x.v);
        case T.string: return str(x.v);
        case T.byteArray: i32(x.v.length); need(x.v.length); buf.set(x.v, p); p += x.v.length; return;
        case T.intArray: i32(x.v.length); x.v.forEach(i32); return;
        case T.longArray: i32(x.v.length); x.v.forEach(i64); return;
        case T.list: u8(x.v.length ? x.type : T.end); i32(x.v.length);
          x.v.forEach((item) => payload(x.type === T.compound && !item.t ? { t: T.compound, v: item } : item)); return;
        case T.compound:
          for (const [k, val] of Object.entries(x.v)) { u8(val.t); str(k); payload(val); }
          return u8(T.end);
      }
    };
    u8(T.compound); str(rootName); payload({ t: T.compound, v: rootValue });
    return buf.slice(0, p);
  }

  async function gzip(bytes) {
    if (typeof CompressionStream === 'undefined') throw new Error('This browser cannot create compressed files. Please use a recent Chrome, Edge, Firefox or Safari.');
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  // ---------- formats ----------
  // Sponge schematic v2 (.schem) for WorldEdit and FAWE
  async function schem(vox, block) {
    const { sx, sy, sz, blocks } = vox, data = new Uint8Array(sx * sy * sz);
    blocks.forEach(([x, y, z]) => { data[x + z * sx + y * sx * sz] = 1; }); // palette ids < 128 fit in one varint byte
    const nbt = writeNBT('Schematic', {
      Version: tag.int(2), DataVersion: tag.int(DATA_VERSION),
      Width: tag.short(sx), Height: tag.short(sy), Length: tag.short(sz),
      Offset: tag.intArray([0, 0, 0]), PaletteMax: tag.int(2),
      Palette: tag.compound({ 'minecraft:air': tag.int(0), [block]: tag.int(1) }),
      BlockData: tag.byteArray(data), BlockEntities: tag.list(T.compound, []),
      Metadata: tag.compound({ Name: tag.string('Generated shape') }),
    });
    return gzip(nbt);
  }

  // Litematica (.litematic), schematic version 6
  async function litematic(vox, block, name) {
    const { sx, sy, sz, blocks } = vox, vol = sx * sy * sz, bits = 2;
    const longs = new Array(Math.ceil((vol * bits) / 64)).fill(0n);
    blocks.forEach(([x, y, z]) => {
      const i = (y * sz + z) * sx + x, bit = i * bits;
      longs[bit >> 6] |= 1n << BigInt(bit & 63); // value 1, never spans two longs with 2 bits
    });
    const now = BigInt(Date.now()), xyz = (x, y, z) => tag.compound({ x: tag.int(x), y: tag.int(y), z: tag.int(z) });
    const nbt = writeNBT('', {
      MinecraftDataVersion: tag.int(DATA_VERSION), Version: tag.int(6), SubVersion: tag.int(1),
      Metadata: tag.compound({
        Name: tag.string(name), Author: tag.string('Circle Generator'), Description: tag.string(''),
        RegionCount: tag.int(1), TimeCreated: tag.long(now), TimeModified: tag.long(now),
        TotalBlocks: tag.int(blocks.length), TotalVolume: tag.int(vol), EnclosingSize: xyz(sx, sy, sz),
      }),
      Regions: tag.compound({
        [name]: tag.compound({
          Position: xyz(0, 0, 0), Size: xyz(sx, sy, sz),
          BlockStatePalette: tag.list(T.compound, [{ Name: tag.string('minecraft:air') }, { Name: tag.string(block) }]),
          BlockStates: tag.longArray(longs),
          TileEntities: tag.list(T.compound, []), Entities: tag.list(T.compound, []),
          PendingBlockTicks: tag.list(T.compound, []), PendingFluidTicks: tag.list(T.compound, []),
        }),
      }),
    });
    return gzip(nbt);
  }

  // Vanilla structure file (.nbt) for structure blocks. Empty space is left as structure void.
  async function structureNbt(vox, block) {
    const { sx, sy, sz, blocks } = vox;
    const nbt = writeNBT('', {
      DataVersion: tag.int(DATA_VERSION),
      size: tag.list(T.int, [tag.int(sx), tag.int(sy), tag.int(sz)]),
      palette: tag.list(T.compound, [{ Name: tag.string(block) }]),
      blocks: tag.list(T.compound, blocks.map(([x, y, z]) => ({
        pos: tag.list(T.int, [tag.int(x), tag.int(y), tag.int(z)]), state: tag.int(0),
      }))),
      entities: tag.list(T.compound, []),
    });
    return gzip(nbt);
  }

  // Bedrock structure (.mcstructure). Index order: x, then y, then z innermost.
  function mcstructure(vox, block) {
    const { sx, sy, sz, blocks } = vox, n = sx * sy * sz;
    const layer0 = new Array(n).fill(-1), layer1 = new Array(n).fill(-1);
    blocks.forEach(([x, y, z]) => { layer0[(x * sy + y) * sz + z] = 0; });
    const ints = (arr) => tag.list(T.int, arr.map(tag.int));
    return Promise.resolve(writeNBT('', {
      format_version: tag.int(1),
      size: ints([sx, sy, sz]),
      structure_world_origin: ints([0, 0, 0]),
      structure: tag.compound({
        block_indices: tag.list(T.list, [ints(layer0), ints(layer1)]),
        entities: tag.list(T.compound, []),
        palette: tag.compound({
          default: tag.compound({
            block_palette: tag.list(T.compound, [{ name: tag.string(block), states: tag.compound({}), version: tag.int(18090528) }]),
            block_position_data: tag.compound({}),
          }),
        }),
      }),
    }, true));
  }

  const api = { voxels, commands, schem, litematic, structureNbt, mcstructure, writeNBT, tag };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ShapeExport = api;
})(this);
