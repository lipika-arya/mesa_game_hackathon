// Builds heist/assets/ from Kenney's "Animated Characters Protagonists" pack (CC0, see ../kenney/).
// usage: node tools/build-chars.mjs [path to the extracted pack]
// Writes the four body models and the clips the game plays as small binary glTF, plus skins.dat: a gzipped
// recolour map the game's shader uses to paint outfits. For each of three heads (short hair, moustache, long hair)
// it holds S*S texels of [detail, region]: detail is shading relative to the flat colour (x2, 128 = 1), region
// picks the palette slot (0 skin, 1 top, 2 sleeves, 3 trousers, 4 shoes, 5 hair, 6 tie knot, 7 shirt front, 8 long tie, 9 bow tie wings).
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.argv[2] || path.join(here, '..', '..', 'kenney', 'kenney_animated-characters-protagonists'));
const out = path.join(here, '..', 'assets');
const MODELS = { body_m: 'character-medium', body_f: 'character-feminine', body_l: 'character-large', body_s: 'character-small' };
const CLIPS = ['idle', 'walk', 'run', 'crouch'];
const HEADS = ['skater-masculine', 'criminal-masculine', 'skater-feminine'];
const S = 512;

function read(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12);
  return { json: JSON.parse(b.subarray(20, 20 + jl).toString()), bin: b.subarray(28 + jl, 28 + jl + b.readUInt32LE(20 + jl)) };
}
function acc({ json: j, bin }, i) {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const T = { 5126: [4, 'readFloatLE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'], 5125: [4, 'readUInt32LE'] }[a.componentType];
  const st = v.byteStride || n * T[0], o0 = (v.byteOffset || 0) + (a.byteOffset || 0), r = [];
  for (let k = 0; k < a.count; k++) { const e = []; for (let c = 0; c < n; c++) e.push(bin[T[1]](o0 + k * st + c * T[0])); r.push(e); }
  return r;
}

// keep: { meshes: bool, anims: names|null, track(nodeName, path): bool }
function prune({ json: j, bin }, keep) {
  delete j.images; delete j.textures; delete j.samplers;
  if (!keep.meshes) { for (const n of j.nodes) { delete n.mesh; delete n.skin; } j.meshes = []; delete j.skins; delete j.materials; }
  j.animations = (j.animations || []).filter(a => keep.anims && keep.anims.includes(a.name));
  for (const a of j.animations) {
    a.channels = a.channels.filter(c => keep.track(j.nodes[c.target.node].name, c.target.path));
    const used = [...new Set(a.channels.map(c => c.sampler))];
    a.samplers = used.map(i => a.samplers[i]); a.channels.forEach(c => { c.sampler = used.indexOf(c.sampler); });
  }
  const acs = new Set();
  for (const m of j.meshes || []) for (const p of m.primitives) { for (const k in p.attributes) if (!['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].includes(k)) delete p.attributes[k]; Object.values(p.attributes).forEach(i => acs.add(i)); if (p.indices != null) acs.add(p.indices); delete p.targets; }
  for (const s of j.skins || []) if (s.inverseBindMatrices != null) acs.add(s.inverseBindMatrices);
  for (const a of j.animations) for (const s of a.samplers) { acs.add(s.input); acs.add(s.output); }
  const list = [...acs].sort((a, b) => a - b), map = new Map(list.map((a, i) => [a, i])), chunks = [], views = [];
  let off = 0;
  const accessors = list.map(i => {
    const a = { ...j.accessors[i] }, v = j.bufferViews[a.bufferView], data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; }
    views.push({ buffer: 0, byteOffset: off, byteLength: v.byteLength, ...(v.byteStride ? { byteStride: v.byteStride } : {}), ...(v.target ? { target: v.target } : {}) });
    chunks.push(data); off += data.length; a.bufferView = views.length - 1;
    return a;
  });
  for (const m of j.meshes || []) for (const p of m.primitives) { for (const k in p.attributes) p.attributes[k] = map.get(p.attributes[k]); if (p.indices != null) p.indices = map.get(p.indices); }
  for (const s of j.skins || []) if (s.inverseBindMatrices != null) s.inverseBindMatrices = map.get(s.inverseBindMatrices);
  for (const a of j.animations) for (const s of a.samplers) { s.input = map.get(s.input); s.output = map.get(s.output); }
  j.accessors = accessors; j.bufferViews = views;
  const body = Buffer.concat(chunks), tail = (4 - (body.length % 4)) % 4;
  j.buffers = [{ byteLength: body.length + tail }];
  return { json: j, bin: Buffer.concat([body, Buffer.alloc(tail)]) };
}
// appends b's animations to a (both pruned, same node list)
function mergeAnims(a, b) {
  const va = a.json.bufferViews.length, aa = a.json.accessors.length, off = a.bin.length;
  for (const v of b.json.bufferViews) a.json.bufferViews.push({ ...v, byteOffset: v.byteOffset + off });
  for (const x of b.json.accessors) a.json.accessors.push({ ...x, bufferView: x.bufferView + va });
  for (const an of b.json.animations) { for (const s of an.samplers) { s.input += aa; s.output += aa; } a.json.animations.push(an); }
  a.bin = Buffer.concat([a.bin, b.bin]); a.json.buffers = [{ byteLength: a.bin.length }];
  return a;
}
function writeGlb(file, { json, bin }) {
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const h = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([h, jh, js, bh, bin]));
  console.log(path.basename(file).padEnd(12), (fs.statSync(file).size / 1024).toFixed(0).padStart(5), 'KB');
}

// 8-bit palette or RGB(A) PNG -> RGBA
function png(file) {
  const b = fs.readFileSync(file), idat = []; let w, h, type, pal, trns, p = 8;
  while (p < b.length) {
    const len = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len); p += 12 + len;
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12]) throw new Error(file + ': only 8-bit non-interlaced PNG'); }
    else if (t === 'PLTE') pal = d; else if (t === 'tRNS') trns = d; else if (t === 'IDAT') idat.push(d);
  }
  const bpp = { 3: 1, 2: 3, 6: 4 }[type], raw = zlib.inflateSync(Buffer.concat(idat)), row = w * bpp, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], s = raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)), o = y * row;
    for (let x = 0; x < row; x++) {
      const a = x >= bpp ? px[o + x - bpp] : 0, u = y ? px[o - row + x] : 0, c = x >= bpp && y ? px[o - row + x - bpp] : 0;
      const pr = () => { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? u : c; };
      px[o + x] = (s[x] + [0, a, u, (a + u) >> 1, f === 4 ? pr() : 0][f]) & 255;
    }
  }
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (type === 3) { const k = px[i]; rgba[i * 4] = pal[k * 3]; rgba[i * 4 + 1] = pal[k * 3 + 1]; rgba[i * 4 + 2] = pal[k * 3 + 2]; rgba[i * 4 + 3] = trns && k < trns.length ? trns[k] : 255; }
    else { for (let c = 0; c < 3; c++) rgba[i * 4 + c] = px[i * bpp + c]; rgba[i * 4 + 3] = bpp === 4 ? px[i * 4 + 3] : 255; }
  }
  return { w, h, rgba };
}

fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^(hair_|body_|anims)/.test(f)) fs.unlinkSync(path.join(out, f));
for (const [name, file] of Object.entries(MODELS)) writeGlb(path.join(out, name + '.glb'), prune(read(path.join(src, 'Models', 'GLB format', file + '.glb')), { meshes: true }));
// clips: bone rotations, plus the hips' bounce
let anims = null;
for (const c of CLIPS) {
  const g = prune(read(path.join(src, 'Animations', 'GLB format', c + '.glb')), { meshes: false, anims: [c[0].toUpperCase() + c.slice(1)], track: (n, p) => p === 'rotation' || (p === 'translation' && /^Hips/.test(n)) });
  anims = anims ? mergeAnims(anims, g) : g;
}
writeGlb(path.join(out, 'anims.glb'), anims);

// ---- recolour map, laid out in UV space from the medium body ----
const g = read(path.join(src, 'Models', 'GLB format', MODELS.body_m + '.glb')), prim = g.json.meshes[0].primitives[0];
const P = acc(g, prim.attributes.POSITION), N = acc(g, prim.attributes.NORMAL), UV = acc(g, prim.attributes.TEXCOORD_0);
const J = acc(g, prim.attributes.JOINTS_0), W = acc(g, prim.attributes.WEIGHTS_0), I = acc(g, prim.indices).map(e => e[0]);
const joints = g.json.skins[0].joints.map(i => g.json.nodes[i].name);
const bone = i => joints[J[i][W[i].indexOf(Math.max(...W[i]))]];
const CLS = b => /Head|Neck/.test(b) ? 'head' : /Chest|Spine|Shoulder/.test(b) ? 1 : /Arm/.test(b) ? 2 : /Hand/.test(b) ? 0 : /Hips|Leg/.test(b) ? 3 : 4;
// torso size, to place the shirt front and ties
let neck = 0, waist = 9, half = 0;
P.forEach((q, i) => { if (/Chest|Spine/.test(bone(i))) { neck = Math.max(neck, q[1]); waist = Math.min(waist, q[1]); half = Math.max(half, Math.abs(q[0])); } });
const tH = neck - waist;
const front = (x, y, z, nz) => {
  if (nz < 0.35 || z < 0) return 1;
  const t = (neck - y) / tH; // 0 at the collar, 1 at the waist
  if (Math.abs(x) < half * 0.12 && t > 0.02 && t < 0.14) return 6; // knot, shared by both ties
  if (Math.abs(x) < half * 0.5 * (0.4 + Math.abs(x) / half) && t > 0.02 && t < 0.14) return 9; // bow tie wings
  if (Math.abs(x) < half * (0.1 + 0.1 * t) && t > 0.02 && t < 0.7) return 8; // long tie, widening down
  if (Math.abs(x) < half * 0.95 * (1 - t / 0.6) && t < 0.6) return 7; // shirt front, a V down to mid chest
  return 1;
};
const reg = new Uint8Array(S * S).fill(255);
for (let f = 0; f < I.length; f += 3) {
  const t = [I[f], I[f + 1], I[f + 2]], c = CLS(bone(t[0])), q = t.map(i => [UV[i][0] * S, UV[i][1] * S]);
  const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (!area) continue;
  for (let y = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]))); y <= Math.min(S - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1]))); y++)
    for (let x = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]))); x <= Math.min(S - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0]))); x++) {
      const e = (a, b) => ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) / area;
      const b0 = e(q[1], q[2]), b1 = e(q[2], q[0]), b2 = e(q[0], q[1]);
      if (b0 < -0.02 || b1 < -0.02 || b2 < -0.02) continue;
      const k = y * S + x, lerp = (A, i) => b0 * A[t[0]][i] + b1 * A[t[1]][i] + b2 * A[t[2]][i];
      // top and trousers split at the waist by height, not by bone, so the belt line is straight
      const top = (c === 1 || c === 3) && lerp(P, 1) > waist + 0.04;
      reg[k] = c === 'head' ? 254 : top ? front(lerp(P, 0), lerp(P, 1), lerp(P, 2), lerp(N, 2)) : c === 1 ? 3 : c;
    }
}
// grow every region a few texels into the empty space so filtering never reads past a seam
for (let it = 0; it < 6; it++) { const r = reg.slice(); for (let k = 0; k < S * S; k++) if (r[k] === 255) { const x = k % S; for (const n of [k - 1, k + 1, k - S, k + S]) if (n >= 0 && n < S * S && Math.abs((n % S) - x) <= 1 && r[n] !== 255) { reg[k] = r[n]; break; } } }

const lin = v => (v / 255) ** 2.2, lum = (d, k) => 0.2126 * lin(d[k]) + 0.7152 * lin(d[k + 1]) + 0.0722 * lin(d[k + 2]);
const maps = HEADS.map(name => {
  const { w, rgba } = png(path.join(src, 'Skins', name + '.png')), at = (x, y) => (Math.min(w - 1, Math.floor(x * w / S)) + Math.min(w - 1, Math.floor(y * w / S)) * w) * 4;
  const skin = at(322 * S / 1024, 400 * S / 1024), hair = at(40 * S / 1024, 40 * S / 1024), m = Buffer.alloc(S * S * 2);
  const d2 = (k, r) => (rgba[k] - rgba[r]) ** 2 + (rgba[k + 1] - rgba[r + 1]) ** 2 + (rgba[k + 2] - rgba[r + 2]) ** 2;
  // head: hair is the big non-skin patches; small ones (eyes, brows, mouth) stay skin, darkened by the detail
  const hairish = new Uint8Array(S * S);
  for (let k = 0; k < S * S; k++) if (reg[k] === 254) { const p = at(k % S, Math.floor(k / S)); hairish[k] = d2(p, hair) < d2(p, skin) ? 1 : 0; }
  const comp = new Int32Array(S * S).fill(-1), big = [];
  for (let k = 0; k < S * S; k++) if (hairish[k] && comp[k] < 0) {
    const st = [k]; let size = 0; comp[k] = big.length;
    while (st.length) { const c = st.pop(); size++; const x = c % S; for (const n of [c - 1, c + 1, c - S, c + S]) if (n >= 0 && n < S * S && Math.abs((n % S) - x) <= 1 && hairish[n] && comp[n] < 0) { comp[n] = big.length; st.push(n); } }
    big.push(size > S * S * 0.004);
  }
  for (let k = 0; k < S * S; k++) {
    let r = reg[k], d = 1;
    if (r === 254) { const p = at(k % S, Math.floor(k / S)); if (hairish[k] && big[comp[k]]) r = 5; else { r = 0; d = Math.min(2, lum(rgba, p) / lum(rgba, skin)); } }
    m[k * 2] = Math.round(Math.min(255, d * 127.5)); m[k * 2 + 1] = r === 255 ? 0 : r;
  }
  return m;
});
fs.writeFileSync(path.join(out, 'skins.dat'), zlib.gzipSync(Buffer.concat(maps), { level: 9 }));
console.log('skins.dat'.padEnd(12), (fs.statSync(path.join(out, 'skins.dat')).size / 1024).toFixed(0).padStart(5), 'KB', `(${HEADS.length} heads, ${S}x${S}, torso ${waist.toFixed(2)}-${neck.toFixed(2)}, half width ${half.toFixed(2)})`);
fs.writeFileSync(path.join(out, 'LICENSE.txt'), 'Characters and animations: Animated Characters Protagonists by Kenney (kenney.nl), CC0 1.0 Universal (public domain). Repacked, and the skins turned into a recolour map, by tools/build-chars.mjs.\n');
