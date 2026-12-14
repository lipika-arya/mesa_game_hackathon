// Builds the small character files in heist/assets/ from the Quaternius CC0 packs (see ../chracter/).
// usage: node tools/build-chars.mjs [path to the folder holding the two extracted packs]
// Strips textures (the game colours outfits in a shader), keeps only the meshes and clips the game uses,
// drops tracks it does not need, and writes binary glTF.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.argv[2] || path.join(here, '..', '..', 'chracter'));
const out = path.join(here, '..', 'assets');
const UBC = path.join(src, 'Universal Base Characters[Standard]', 'Universal Base Characters[Standard]');
const UAL = path.join(src, 'Universal Animation Library[Standard]', 'Universal Animation Library[Standard]');

// the clips the game plays (see CLIP in index.html)
const CLIPS = ['Idle_Loop', 'Idle_Talking_Loop', 'Idle_Torch_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop',
  'Crouch_Fwd_Loop', 'Crouch_Idle_Loop', 'Sitting_Idle_Loop', 'Sitting_Talking_Loop', 'Dance_Loop', 'Interact', 'PickUp_Table', 'Push_Loop', 'Spell_Simple_Idle_Loop'];
const HAIRS = ['Hair_SimpleParted', 'Hair_Buzzed', 'Hair_Long', 'Hair_Buns', 'Hair_Beard'];

function read(file) {
  const b = fs.readFileSync(file);
  if (file.endsWith('.glb')) {
    const jl = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jl).toString());
    return { json, bin: b.subarray(28 + jl, 28 + jl + b.readUInt32LE(20 + jl)) };
  }
  const json = JSON.parse(b.toString());
  return { json, bin: fs.readFileSync(path.join(path.dirname(file), decodeURIComponent(json.buffers[0].uri))) };
}

// keep: { meshes: bool, anims: names|null, track(nodeName, path): bool }
function prune({ json: j, bin }, keep) {
  delete j.images; delete j.textures; delete j.samplers;
  for (const m of j.materials || []) {
    const p = m.pbrMetallicRoughness || {};
    delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; delete m.extensions;
  }
  delete j.extensionsUsed; delete j.extensionsRequired;
  if (!keep.meshes) { for (const n of j.nodes) { delete n.mesh; delete n.skin; } j.meshes = []; delete j.skins; delete j.materials; }
  j.animations = (j.animations || []).filter(a => keep.anims && keep.anims.includes(a.name));
  for (const a of j.animations) {
    a.channels = a.channels.filter(c => keep.track(j.nodes[c.target.node].name, c.target.path));
    const used = [...new Set(a.channels.map(c => c.sampler))];
    a.samplers = used.map(i => a.samplers[i]); a.channels.forEach(c => { c.sampler = used.indexOf(c.sampler); });
  }
  // collect accessors still referenced, then repack their buffer views into a fresh binary chunk
  const acc = new Set();
  for (const m of j.meshes || []) for (const p of m.primitives) { for (const k in p.attributes) if (!['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0'].includes(k)) delete p.attributes[k]; Object.values(p.attributes).forEach(i => acc.add(i)); if (p.indices != null) acc.add(p.indices); delete p.targets; }
  for (const s of j.skins || []) if (s.inverseBindMatrices != null) acc.add(s.inverseBindMatrices);
  for (const a of j.animations) for (const s of a.samplers) { acc.add(s.input); acc.add(s.output); }
  const accList = [...acc].sort((a, b) => a - b), accMap = new Map(accList.map((a, i) => [a, i]));
  const chunks = [], views = [];
  let off = 0;
  const accessors = accList.map(i => {
    const a = { ...j.accessors[i] }, v = j.bufferViews[a.bufferView];
    const data = bin.subarray((v.byteOffset || 0), (v.byteOffset || 0) + v.byteLength);
    const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; }
    views.push({ buffer: 0, byteOffset: off, byteLength: v.byteLength, ...(v.byteStride ? { byteStride: v.byteStride } : {}), ...(v.target ? { target: v.target } : {}) });
    chunks.push(data); off += data.length; a.bufferView = views.length - 1;
    return a;
  });
  const remap = i => accMap.get(i);
  for (const m of j.meshes || []) for (const p of m.primitives) { for (const k in p.attributes) p.attributes[k] = remap(p.attributes[k]); if (p.indices != null) p.indices = remap(p.indices); }
  for (const s of j.skins || []) if (s.inverseBindMatrices != null) s.inverseBindMatrices = remap(s.inverseBindMatrices);
  for (const a of j.animations) for (const s of a.samplers) { s.input = remap(s.input); s.output = remap(s.output); }
  j.accessors = accessors; j.bufferViews = views;
  const body = Buffer.concat(chunks), tail = (4 - (body.length % 4)) % 4;
  j.buffers = [{ byteLength: body.length + tail }];
  return { json: j, bin: Buffer.concat([body, Buffer.alloc(tail)]) };
}

function writeGlb(file, { json, bin }) {
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const h = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([h, jh, js, bh, bin]));
  console.log(path.relative(path.join(here, '..'), file).padEnd(24), (fs.statSync(file).size / 1024).toFixed(0).padStart(5), 'KB');
}

fs.mkdirSync(out, { recursive: true });
const all = () => true;
writeGlb(path.join(out, 'body_m.glb'), prune(read(path.join(UBC, 'Base Characters', 'Godot - UE', 'Superhero_Male_FullBody.gltf')), { meshes: true, track: all }));
writeGlb(path.join(out, 'body_f.glb'), prune(read(path.join(UBC, 'Base Characters', 'Godot - UE', 'Superhero_Female_FullBody.gltf')), { meshes: true, track: all }));
for (const h of HAIRS) writeGlb(path.join(out, h.toLowerCase().replace('hair_', 'hair_') + '.glb'), prune(read(path.join(UBC, 'Hairstyles', 'Rigged to Head Bone', 'glTF (Godot -Unreal)', h + '.gltf')), { meshes: true, track: all }));
// clips: rotations for every bone except finger tips; translation only for the root and pelvis; no scale
const fingerTip = n => /_0[34](_leaf)?_[lr]$|_leaf/.test(n);
writeGlb(path.join(out, 'anims.glb'), prune(read(path.join(UAL, 'Unreal-Godot', 'UAL1_Standard.glb')), {
  meshes: false, anims: CLIPS,
  track: (n, p) => p === 'rotation' ? !fingerTip(n) : p === 'translation' ? n === 'pelvis' || n === 'root' : false,
}));
fs.writeFileSync(path.join(out, 'LICENSE.txt'), 'Characters, hairstyles and animations: Universal Base Characters and Universal Animation Library by Quaternius (quaternius.com), CC0 1.0 Universal (public domain). Textures removed and files repacked by tools/build-chars.mjs.\n');
