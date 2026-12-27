/**
 * MediTwin anatomy asset pipeline.
 *
 *   node scripts/anatomy/build.mjs <human-atlas checkout> <BodyParts3D v3 STL dir>
 *
 * Input 1: BodyParts3D 4.0 meshes as packaged by github.com/ashemag/human-atlas (public/models).
 * Input 2: BodyParts3D 3.0 STL files FMA7197 (liver), FMA7333/7337/7383/7370/7371 (lung lobes),
 *          FMA13358/13359 (latissimus dorsi), FMA13892/13893 (internal oblique), FMA49007/49008 (temporalis),
 *          named <fma>.stl. Version 4.0 lacks these surfaces, so they are registered onto it.
 * Output : public/models/**.glb (meshopt-compressed) + src/data/anatomy-manifest.json
 *
 * All real geometry is BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0.
 * The spinal cord and peripheral nerves are generated here and are SCHEMATIC.
 */
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const [atlasDir, v3Dir] = process.argv.slice(2);
if (!atlasDir || !v3Dir) throw new Error('usage: build.mjs <human-atlas dir> <v3 stl dir>');
const root = path.resolve(import.meta.dirname, '../..');
const out = path.join(root, 'public/models');
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

/* ---------- load source ---------- */
const atlas = JSON.parse(fs.readFileSync(path.join(atlasDir, 'public/models/atlas.json'), 'utf8'));
const chunks = atlas.chunks.map((c) => fs.readFileSync(path.join(atlasDir, 'public', c.url)));
const slice = (b, T, off, n) => new T(b.buffer.slice(b.byteOffset + off, b.byteOffset + off + n * T.BYTES_PER_ELEMENT));
const parts = atlas.parts.map((p) => {
  const b = chunks[p.chunk];
  const n16 = slice(b, Int16Array, p.normals, p.vertexCount * 3);
  return {
    id: p.id, name: p.name, sys: p.system,
    pos: slice(b, Float32Array, p.positions, p.vertexCount * 3),
    nor: Float32Array.from(n16, (v) => v / 32767),
    idx: slice(b, Uint32Array, p.indices, p.indexCount),
  };
});
const conceptIds = (name) => new Set(atlas.concepts.find((c) => c.name === name)?.elements ?? []);
const byName = (re) => parts.filter((p) => re.test(p.name));
const one = (name) => {
  const p = parts.find((q) => q.name.toLowerCase() === name.toLowerCase());
  if (!p) throw new Error(`missing part: ${name}`);
  return p;
};

/** Affine that registers BodyParts3D 3.0 (m, y-up) onto 4.0: least squares over 236 thoracic landmarks. */
const V3_TO_V4 = [
  [0.988, 0.0004, 0.0043, -0.0002],
  [-0.0098, 0.9899, 0.0082, 0.0743],
  [-0.0072, 0.0045, 1.0196, -0.1075],
];
function loadV3(fma, name, sys) {
  const b = fs.readFileSync(path.join(v3Dir, `${fma}.stl`));
  const n = b.readUInt32LE(80);
  const map = new Map(), pos = [], idx = [];
  for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) {
    const o = 84 + t * 50 + 12 + v * 12;
    const x = b.readFloatLE(o), y = b.readFloatLE(o + 4), z = b.readFloatLE(o + 8);
    const k = `${x},${y},${z}`;
    let i = map.get(k);
    if (i === undefined) {
      i = pos.length / 3; map.set(k, i);
      const s = [x / 1000, z / 1000, -y / 1000];
      for (const r of V3_TO_V4) pos.push(r[0] * s[0] + r[1] * s[1] + r[2] * s[2] + r[3]);
    }
    idx.push(i);
  }
  const p = { id: `v3-${fma}`, name, sys, pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
  p.nor = computeNormals(p.pos, p.idx);
  return p;
}
function computeNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const o of [a, b, c]) for (let k = 0; k < 3; k++) n[o + k] += f[k];
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return n;
}

/* ---------- vector + geometry helpers ---------- */
const V = {
  add: (a, b) => a.map((x, i) => x + b[i]), sub: (a, b) => a.map((x, i) => x - b[i]),
  mul: (a, s) => a.map((x) => x * s), dist: (a, b) => Math.hypot(...a.map((x, i) => x - b[i])),
  lerp: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t),
};
function bounds(ps) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.pos.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], p.pos[i]); hi[i % 3] = Math.max(hi[i % 3], p.pos[i]);
  }
  return { lo, hi, c: V.lerp(lo, hi, 0.5), size: V.sub(hi, lo) };
}
const center = (...names) => bounds(names.map(one)).c;

/** Centre line of a tubular mesh: bin vertices by geodesic distance from one extremity. */
function centerline(p, bins = 12) {
  const n = p.pos.length / 3, weld = new Map(), rep = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const k = [0, 1, 2].map((a) => Math.round(p.pos[i * 3 + a] * 5e4)).join();
    if (!weld.has(k)) weld.set(k, i);
    rep[i] = weld.get(k);
  }
  const adj = new Map();
  const at = (i) => [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]];
  for (let i = 0; i < p.idx.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = rep[p.idx[i + e]], b = rep[p.idx[i + ((e + 1) % 3)]];
    if (a === b) continue;
    (adj.get(a) ?? adj.set(a, new Set()).get(a)).add(b);
    (adj.get(b) ?? adj.set(b, new Set()).get(b)).add(a);
  }
  const dijkstra = (s) => {
    const d = new Map([[s, 0]]); let q = [s];
    while (q.length) { // label-correcting; fine at these mesh sizes
      const next = [];
      for (const u of q) for (const w of adj.get(u) ?? []) {
        const nd = d.get(u) + V.dist(at(u), at(w));
        if (nd < (d.get(w) ?? Infinity) - 1e-9) { d.set(w, nd); next.push(w); }
      }
      q = [...new Set(next)];
    }
    return d;
  };
  const far = (d) => [...d.entries()].reduce((m, e) => (e[1] > m[1] ? e : m));
  // start inside the largest connected component
  let best = null; const seen = new Set();
  for (const s of adj.keys()) if (!seen.has(s)) {
    const d = dijkstra(s); for (const k of d.keys()) seen.add(k);
    if (!best || d.size > best.size) best = d;
  }
  const d = dijkstra(far(best)[0]), max = far(d)[1];
  const acc = Array.from({ length: bins }, () => [0, 0, 0, 0]);
  for (const [i, v] of d) {
    const b = Math.min(bins - 1, Math.floor((v / max) * bins)), a = at(i);
    for (let k = 0; k < 3; k++) acc[b][k] += a[k];
    acc[b][3]++;
  }
  return acc.filter((a) => a[3]).map((a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]]);
}
const line = (name, bins) => centerline(one(name), bins);
/** Orient a polyline so it starts at the end nearest `from`. */
const from = (pts, start) => (V.dist(pts[0], start) <= V.dist(pts.at(-1), start) ? pts : [...pts].reverse());
const topDown = (pts) => (pts[0][1] >= pts.at(-1)[1] ? pts : [...pts].reverse());
/** Join many short tube segments (e.g. loops of jejunum) greedily end to end. */
function greedy(start, segs) {
  let cur = start, r = []; const left = [...segs];
  while (left.length) {
    let bi = 0, bd = Infinity;
    left.forEach((s, i) => { const d = Math.min(V.dist(s[0], cur), V.dist(s.at(-1), cur)); if (d < bd) { bd = d; bi = i; } });
    const o = from(left.splice(bi, 1)[0], cur); r = r.concat(o); cur = o.at(-1);
  }
  return r;
}
function catmull(pts, per = 6) {
  const g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], r = [];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < per; s++) {
    const t = s / per, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    r.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  r.push(pts.at(-1)); return r;
}
function tube(name, ctrl, r0, r1 = r0, sides = 6, per = 4) {
  const c = catmull(ctrl, per), pos = [], idx = [];
  let ref = [0, 0, 1];
  c.forEach((p, i) => {
    const t = V.sub(c[Math.min(c.length - 1, i + 1)], c[Math.max(0, i - 1)]);
    const tl = Math.hypot(...t) || 1, d = V.mul(t, 1 / tl);
    const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let u = cr(d, ref); let ul = Math.hypot(...u);
    if (ul < 0.05) { u = cr(d, [1, 0, 0]); ul = Math.hypot(...u); }
    u = V.mul(u, 1 / ul); const w = cr(u, d); ref = w;
    const r = r0 + (r1 - r0) * (i / (c.length - 1));
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      pos.push(...V.add(p, V.add(V.mul(u, Math.cos(a) * r), V.mul(w, Math.sin(a) * r))));
    }
    if (i) for (let s = 0; s < sides; s++) {
      const a = (i - 1) * sides + s, b = (i - 1) * sides + ((s + 1) % sides);
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  });
  const p = { id: `schematic-${name}`, name, pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
  p.nor = computeNormals(p.pos, p.idx);
  // make sure normals point outward
  const o = c[0], q = [pos[0] - o[0], pos[1] - o[1], pos[2] - o[2]];
  if (q[0] * p.nor[0] + q[1] * p.nor[1] + q[2] * p.nor[2] < 0) {
    p.nor = p.nor.map((v) => -v);
    for (let i = 0; i < p.idx.length; i += 3) [p.idx[i], p.idx[i + 1]] = [p.idx[i + 1], p.idx[i]];
  }
  return p;
}

/* ---------- GLB writer ---------- */
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const report = {};
async function write(file, layers) {
  const doc = new Document(); const buf = doc.createBuffer(); const scene = doc.createScene();
  const info = { file: `/models/${file}.glb`, layers: {}, triangles: 0 };
  for (const [key, { parts: ps, keep = 1, min = 60, err = 0.01, ...extra }] of Object.entries(layers)) {
    if (!ps.length) throw new Error(`${file}/${key} is empty`);
    const P = [], N = [], I = [], table = []; let base = 0, tri = 0;
    for (const p of ps) {
      const target = Math.max(min, Math.floor((p.idx.length / 3) * keep)) * 3;
      let idx = p.idx;
      if (target < idx.length) [idx] = MeshoptSimplifier.simplify(p.idx, p.pos, 3, target, err);
      idx = Uint32Array.from(idx);
      const [remap, count] = MeshoptEncoder.reorderMesh(idx, true, true);
      const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
      remap.forEach((n, o) => {
        if (n === 0xffffffff) return;
        for (let k = 0; k < 3; k++) { pos[n * 3 + k] = p.pos[o * 3 + k]; nor[n * 3 + k] = p.nor[o * 3 + k]; }
      });
      for (let i = 0; i < nor.length; i += 3) {
        const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]);
        if (l < 1e-6) { nor[i + 1] = 1; } else { nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
      }
      P.push(pos); N.push(nor); I.push(idx.map((v) => v + base));
      table.push([p.name, tri, idx.length / 3]); base += count; tri += idx.length / 3;
    }
    const cat = (T, a) => { const r = new T(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(cat(Float32Array, P)).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(cat(Float32Array, N)).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(cat(Uint32Array, I)).setBuffer(buf));
    const mesh = doc.createMesh(key).addPrimitive(prim);
    scene.addChild(doc.createNode(key).setMesh(mesh).setExtras({ layer: key, parts: table, ...extra }));
    info.layers[key] = { parts: table.length, triangles: tri, ...extra }; info.triangles += tri;
  }
  await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const f = path.join(out, `${file}.glb`); fs.mkdirSync(path.dirname(f), { recursive: true });
  await io.write(f, doc); info.bytes = fs.statSync(f).size; report[file] = info;
  console.log(file.padEnd(22), String(info.triangles).padStart(8), 'tris', (info.bytes / 1024).toFixed(0).padStart(6), 'KB');
}

/* ---------- classify ---------- */
const used = new Set();
const take = (list) => { list = list.filter((p) => !used.has(p.id)); list.forEach((p) => used.add(p.id)); return list; };
const heartIds = conceptIds('heart');
const lungs = [['7333', 'Upper lobe of right lung'], ['7383', 'Middle lobe of right lung'], ['7337', 'Lower lobe of right lung'], ['7370', 'Upper lobe of left lung'], ['7371', 'Lower lobe of left lung']]
  .map(([f, n]) => loadV3(f, n, 'respiratory'));
const liver = loadV3('7197', 'Liver', 'digestive');

/* organs */
const heartName = /coronary|cardiac vein|interventricular branch|right marginal vein|conus artery|coronary sinus/i;
const brainNer = parts.filter((p) => p.sys === 'nervous' && !/nerve|ganglion|spinal|optic|tentorium/i.test(p.name));
const G = (re) => take(brainNer.filter((p) => re.test(p.name)));
for (const d of ['organs', 'systems']) fs.rmSync(path.join(out, d), { recursive: true, force: true });
await write('organs/brain', {
  frontal: { parts: G(/frontal gyrus|precentral|orbital/i), keep: 0.5 },
  parietal: { parts: G(/parietal|postcentral|angular|supramarginal/i), keep: 0.5 },
  temporal: { parts: G(/temporal|fusiform|parahippocampal/i), keep: 0.5 },
  occipital: { parts: G(/occipital/i), keep: 0.5 },
  cerebellum: { parts: G(/cerebellum/i), keep: 0.6 },
  brainstem: { parts: G(/medulla|pons|midbrain|colliculus|peduncle/i), keep: 0.6 },
  deep: { parts: [...G(/thalamus|hippocampus|amygdala|caudate|putamen|pallidus|insula|cingulate|corpus callosum|fornix|habenula|mammillary/i), ...take(byName(/pineal body|pituitary/i))], keep: 0.4 },
  white: { parts: G(/./), keep: 0.35 },
  ventricles: { parts: take(byName(/lateral ventricle$|third ventricle|fourth ventricle|cerebral aqueduct/i)), keep: 0.4 },
});
await write('organs/heart', {
  ventricles: { parts: take(byName(/^Wall of ventricle/)) },
  atria: { parts: take(byName(/^Wall of (left|right) atrium/)) },
  rightChambers: { parts: take(byName(/^Cavity of right/)), inner: true },
  leftChambers: { parts: take(byName(/^Cavity of left/)), inner: true },
  valves: { parts: take(byName(/(leaflet|cusp) of/i)), keep: 0.5, inner: true },
  papillary: { parts: take(byName(/papillary/i)), keep: 0.6, inner: true },
  coronaryArteries: { parts: take(parts.filter((p) => p.sys === 'arterial' && (heartIds.has(p.id) || heartName.test(p.name)))), keep: 0.5 },
  cardiacVeins: { parts: take(parts.filter((p) => p.sys === 'venous' && (heartIds.has(p.id) || heartName.test(p.name)))), keep: 0.5 },
  aorta: { parts: byName(/^(Ascending aorta|Arch of aorta|Brachiocephalic artery|Left common carotid artery|Left subclavian artery)$/).slice(0, 3), keep: 0.7, context: true },
  pulmonaryArteries: { parts: byName(/^(Pulmonary trunk|(Left|Right) pulmonary artery)$/), keep: 0.7, context: true },
  pulmonaryVeins: { parts: byName(/(superior|inferior) pulmonary vein$/i), keep: 0.7, context: true },
  venaCava: { parts: byName(/^(Superior vena cava)$/), keep: 0.8, context: true },
});
await write('organs/lungs', {
  right: { parts: lungs.slice(0, 3), keep: 0.14, err: 0.02 },
  left: { parts: lungs.slice(3), keep: 0.14, err: 0.02 },
  bronchi: { parts: byName(/bronch(us|ial tree)|^trachea$/i).filter((p) => p.sys === 'respiratory'), keep: 0.45, context: true },
});
await write('organs/liver', {
  liver: { parts: [liver], keep: 0.8 },
  gallbladder: { parts: byName(/^gallbladder$/i), context: true },
  bileDucts: { parts: parts.filter((p) => /biliary|hepatic duct|cystic duct/i.test(p.name)), context: true, inner: true },
  portal: { parts: byName(/portal vein/i), keep: 0.6, context: true, inner: true },
  hepaticArtery: { parts: byName(/hepatic artery/i), keep: 0.6, context: true, inner: true },
  hepaticVeins: { parts: parts.filter((p) => /hepatic vein/i.test(p.name)), keep: 0.5, context: true, inner: true },
});
await write('organs/stomach', {
  stomach: { parts: take(byName(/^stomach$/i)) },
  esophagus: { parts: byName(/^esophagus$/i), context: true },
  duodenum: { parts: byName(/^duodenum$/i), context: true },
});
const renal = (sys) => parts.filter((p) => p.sys === sys && /renal/i.test(p.name) && !/suprarenal/i.test(p.name));
await write('organs/kidneys', {
  kidneys: { parts: take(byName(/^(left|right) kidney$/i)) },
  arteries: { parts: renal('arterial'), keep: 0.6, context: true },
  veins: { parts: renal('venous'), keep: 0.6, context: true },
  ureters: { parts: byName(/^(left|right) ureter$/i), context: true },
  adrenals: { parts: byName(/adrenal gland/i), context: true },
});
await write('organs/pancreas', {
  pancreas: { parts: take(byName(/^pancreas$|parenchyma of pancreas/i)) },
  duct: { parts: take(byName(/pancreatic duct/i)), inner: true, keep: 0.6 },
  duodenum: { parts: byName(/^duodenum$/i), context: true },
  spleen: { parts: byName(/^spleen$/i), context: true },
});
await write('organs/small-intestine', {
  duodenum: { parts: take(byName(/^duodenum$/i)) },
  jejunum: { parts: take(byName(/jejunum/i)) },
  ileum: { parts: take(byName(/part of ileum/i)) },
});
await write('organs/large-intestine', {
  colon: { parts: take(byName(/^(ascending|transverse|descending) colon$|ileocecal/i)) },
  taeniae: { parts: take(byName(/^taenia/i)), keep: 0.5 },
  rectum: { parts: take(byName(/^rectum$/i)) },
  appendix: { parts: take(byName(/^appendix$/i)) },
});
/** The source bladder is very coarse, so subdivide it and relax the facets. Its size and position stay the same. */
function soften(p, times = 2, rounds = 14) {
  let pos = [], idx = []; const weld = new Map();
  const map = Array.from({ length: p.pos.length / 3 }, (_, i) => { const v = [...p.pos.slice(i * 3, i * 3 + 3)], k = v.map((x) => Math.round(x * 1e5)).join(); if (!weld.has(k)) { weld.set(k, pos.length); pos.push(v); } return weld.get(k); });
  for (let i = 0; i < p.idx.length; i += 3) { const t = [map[p.idx[i]], map[p.idx[i + 1]], map[p.idx[i + 2]]]; if (new Set(t).size === 3) idx.push(t); }
  const relax = (f) => { const n = pos.map(() => new Set()); for (const [a, b, c] of idx) { n[a].add(b).add(c); n[b].add(a).add(c); n[c].add(a).add(b); } pos = pos.map((v, i) => { const m = [0, 0, 0]; for (const j of n[i]) for (let k = 0; k < 3; k++) m[k] += pos[j][k] / n[i].size; return v.map((x, k) => x + (m[k] - x) * f); }); };
  for (let t = 0; t < times; t++) {
    const mid = new Map(), m = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!mid.has(k)) { mid.set(k, pos.length); pos.push(V.lerp(pos[a], pos[b], 0.5)); } return mid.get(k); };
    idx = idx.flatMap(([a, b, c]) => { const x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
    for (let r = 0; r < rounds; r++) { relax(0.5); relax(-0.53); }
  }
  for (let r = 0; r < 10; r++) { relax(0.5); relax(-0.51); }
  const out = { ...p, pos: Float32Array.from(pos.flat()), idx: Uint32Array.from(idx.flat()) };
  out.nor = computeNormals(out.pos, out.idx); return out;
}
await write('organs/bladder', {
  bladder: { parts: take(byName(/^urinary bladder$/i)).map((p) => soften(p)) },
  ureters: { parts: byName(/^(left|right) ureter$/i), context: true },
  urethra: { parts: byName(/^urethra$/i), context: true },
});

/* systems */
const sys = (...s) => parts.filter((p) => s.includes(p.sys));
// The mirror files these muscles and one band of fascia with the bones.
for (const p of byName(/^(left |right )?(fibularis|tibialis|subscapularis|levator scapulae)/i)) p.sys = 'muscular';
for (const p of byName(/iliotibial tract/i)) p.sys = 'connective';
/**
 * Neutral shorts for a figure used by students. Built from convex outlines of the skin at each height, one tube for
 * the hips and one per leg. The skin underneath is removed.
 */
function shorts(skin) {
  const TOP = 0.985, CROTCH = 0.862, LOW = 0.665, SIDES = 72, STEP = 0.0065, P = skin.pos, ringsets = [];
  const hull = (pts) => {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cr(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return [...half(pts), ...half([...pts].reverse())];
  };
  const slice = (y, side) => {
    const pts = [];
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.009 && Math.abs(P[i]) < 0.187 && (!side || P[i] * side > -0.002)) pts.push([P[i], P[i + 2]]);
    const h = hull(pts), xs = h.map((q) => q[0]), zs = h.map((q) => q[1]);
    const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], r = [];
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2, d = [Math.cos(a), Math.sin(a)]; let best = 0;
      h.forEach((q, i) => {
        const n = h[(i + 1) % h.length], e = [n[0] - q[0], n[1] - q[1]], w = [q[0] - c[0], q[1] - c[1]], det = d[1] * e[0] - d[0] * e[1];
        if (Math.abs(det) < 1e-12) return;
        const t = (w[1] * e[0] - w[0] * e[1]) / det, u = (d[0] * w[1] - d[1] * w[0]) / det;
        if (u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
      });
      r.push(best);
    }
    return { y, c, r };
  };
  const smooth = (rs) => { // soften along the height so it hangs like cloth
    for (let n = 0; n < 5; n++) rs = rs.map((q, i) => { const a = rs[Math.max(0, i - 1)], b = rs[Math.min(rs.length - 1, i + 1)]; return { y: q.y, c: q.c.map((v, k) => (a.c[k] + 2 * v + b.c[k]) / 4), r: q.r.map((v, k) => Math.max((a.r[k] + 2 * v + b.r[k]) / 4, v * 0.985)) }; });
    return rs;
  };
  const levels = (a, b) => Array.from({ length: Math.round((a - b) / STEP) + 1 }, (_, i, ) => a - i * STEP);
  ringsets.push(smooth(levels(TOP, CROTCH - 0.012).map((y) => slice(y, 0))));
  for (const side of [1, -1]) ringsets.push(smooth(levels(CROTCH + 0.02, LOW).map((y) => slice(y, side))));
  const pos = [], idx = [];
  for (const [n, rs] of ringsets.entries()) {
    const base = pos.length / 3;
    rs.forEach((q, i) => { const pad = n && i < 4 ? 0.0005 + i * 0.001 : 0.0045; q.r.forEach((r, k) => { const a = (k / SIDES) * Math.PI * 2; pos.push(q.c[0] + Math.cos(a) * (r + pad), q.y, q.c[1] + Math.sin(a) * (r + pad)); }); });
    for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < SIDES; k++) { const a = base + i * SIDES + k, b = base + i * SIDES + ((k + 1) % SIDES); idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
  }
  const out = { id: 'covering', name: 'Covering', pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
  out.nor = computeNormals(out.pos, out.idx);
  if (out.nor[0] < 0) { out.nor = out.nor.map((v) => -v); for (let i = 0; i < out.idx.length; i += 3) [out.idx[i], out.idx[i + 1]] = [out.idx[i + 1], out.idx[i]]; }
  const keep = [];
  for (let i = 0; i < skin.idx.length; i += 3) {
    const t = [0, 1, 2].map((k) => skin.idx[i + k] * 3), inside = t.every((v) => Math.abs(P[v]) < 0.187 && P[v + 1] < TOP - 0.012 && P[v + 1] > LOW + 0.012);
    if (!inside) keep.push(...t.map((v) => v / 3));
  }
  return { covering: out, skin: { ...skin, idx: Uint32Array.from(keep) } };
}
const dressed = shorts(take(byName(/^skin$/i))[0]);
await write('systems/skin', {
  covering: { parts: [dressed.covering] },
  skin: { parts: [dressed.skin], keep: 0.9 },
  features: { parts: take(byName(/^(lip|eyebrow|external ear)$/i)), keep: 0.6 },
});
await write('systems/skeletal', {
  teeth: { parts: take(sys('skeletal').filter((p) => /tooth|incisor|canine|molar/i.test(p.name))), keep: 0.4 },
  cartilage: { parts: take([...sys('skeletal').filter((p) => /cartilage|disk|gingiva|meniscus|symphysis/i.test(p.name)), ...byName(/nasal cartilage/i)]), keep: 0.45 },
  bone: { parts: take([...sys('skeletal'), ...byName(/nasal concha|lacrimal bone/i)]), keep: 0.42 },
});
await write('systems/muscular', {
  tendon: { parts: take(sys('connective')), keep: 0.4 },
  diaphragm: { parts: take(byName(/^diaphragm$/i)), keep: 0.35 },
  // Release 4 lacks these; they come from release 3 through the same registration as the liver and lungs.
  broad: { parts: [['13358', 'Right latissimus dorsi'], ['13359', 'Left latissimus dorsi'], ['13892', 'Right internal oblique'], ['13893', 'Left internal oblique'], ['49007', 'Right temporalis'], ['49008', 'Left temporalis']].map(([f, n]) => loadV3(f, n, 'muscular')), keep: 0.035, err: 0.02 },
  muscle: { parts: take([...sys('muscular'), ...byName(/pharyngeal constrictor|pharyngeus/i)]), keep: 0.3, err: 0.03 },
});
await write('systems/arterial', { artery: { parts: take(sys('arterial')), keep: 0.34, min: 40 } });
await write('systems/venous', { vein: { parts: take(sys('venous').filter((p) => !/hepatovenous segment/i.test(p.name))) /* the source files liver segments under veins */, keep: 0.32, min: 40 } });
await write('systems/respiratory', {
  airway: { parts: take([...sys('respiratory')]), keep: 0.45 },
});
await write('systems/digestive', {
  tract: { parts: take([...byName(/^esophagus$|^tongue$/i)]) },
  glands: { parts: take(byName(/sublingual|submandibular/i)) },
  biliary: { parts: take(byName(/gallbladder|biliary|hepatic duct|cystic duct/i)), keep: 0.7 },
});
await write('systems/urinary', { tract: { parts: take(byName(/ureter$|^urethra$/i)) } });
await write('systems/endocrine', {
  glands: { parts: take(byName(/adrenal gland|thymus|thyroid/i)) },
  spleen: { parts: take(byName(/^spleen$/i)) },
});

/* ---------- schematic cord + peripheral nerves ---------- */
// The source only has a stub of the central canal, so the vertebral canal is taken as the point 8 mm behind each disc.
const canal = byName(/^Intervertebral disk/i).map((p) => { const b = bounds([p]); return [b.c[0] * 0.5, b.c[1], b.lo[2] - 0.008]; }).sort((a, b) => b[1] - a[1]);
const medulla = bounds(byName(/^medulla oblongata/i)).c;
const cordPts = [medulla, ...canal.filter((p) => p[1] < medulla[1] - 0.01)];
const nerves = [];
const N = (name, pts, r0 = 0.0016, r1 = 0.0008) => nerves.push(tube(name, pts, r0, r1));
const cordAt = (y) => cordPts.reduce((b, p) => (Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b));
const ord = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const paths = {};
for (const side of ['Left', 'Right']) {
  const s = side === 'Left' ? 1 : -1, low = side.toLowerCase();
  ord.forEach((o, i) => {
    const rib = line(`${side} ${o} rib`, 9), vert = center(`${o[0].toUpperCase()}${o.slice(1)} thoracic vertebra`);
    const start = cordAt(vert[1]); const r = from(rib, start).map((p) => V.add(p, [0, -0.007, 0]));
    N(`${side} ${o} intercostal nerve (schematic)`, [start, ...r], 0.0012, 0.0006);
  });
  const ax = line(`${side} axillary artery`, 6), br = topDown(line(`${side} brachial artery`, 10));
  const axO = from(ax, br[0]).reverse(), rad = topDown(line(`${side} radial artery`, 9)), uln = topDown(line(`${side} ulnar artery`, 9));
  const off = (pts, d) => pts.map((p) => V.add(p, d));
  ['Fifth cervical', 'Sixth cervical', 'Seventh cervical', 'First thoracic'].forEach((v, i) => {
    const c = center(`${v} vertebra`), st = cordAt(c[1]);
    N(`${side} brachial plexus root (schematic)`, [st, [c[0] + s * 0.03, c[1] - 0.008, c[2] - 0.004], V.lerp([c[0] + s * 0.03, c[1], c[2]], axO[0], 0.6), axO[1], axO[3]], 0.0016, 0.0014);
  });
  const finger = (f) => parts.filter((p) => new RegExp(`(proximal|middle|distal) phalanx of ${low} ${f}`, 'i').test(p.name)).map((p) => bounds([p]).c).sort((a, b) => V.dist(a, br[0]) - V.dist(b, br[0]));
  const wrist = V.lerp(rad.at(-1), uln.at(-1), 0.5);
  const forearm = rad.map((p, i) => V.lerp(p, uln[Math.min(i, uln.length - 1)], 0.5));
  paths[`median${side}`] = [...axO.slice(3), ...br, ...forearm, wrist];
  N(`${side} median nerve (schematic)`, paths[`median${side}`], 0.0021, 0.0013);
  N(`${side} ulnar nerve (schematic)`, [axO[4], ...off(br, [-s * 0.008, 0, -0.008]), ...off(uln, [0, 0, -0.003])], 0.0017, 0.001);
  N(`${side} radial nerve (schematic)`, [axO[4], ...off(br, [s * 0.014, 0, -0.016]), ...off(rad, [s * 0.003, 0, -0.002])], 0.0018, 0.001);
  for (const f of ['thumb', 'index finger', 'middle finger', 'ring finger', 'little finger']) {
    const ph = finger(f); if (ph.length) N(`${side} digital nerve to ${f} (schematic)`, [wrist, ...off(ph, [0, 0, 0.004])], 0.001, 0.0005);
  }
  const sac = bounds([one('Sacrum')]), fem = topDown(line(`${side} femur`, 10)), pop = topDown(line(`${side} popliteal artery`, 6));
  const pt = topDown(line(`${side} posterior tibial artery`, 9)), at = topDown(line(`${side} anterior tibial artery`, 9));
  const plexus = [s * 0.045, sac.c[1] + 0.005, sac.c[2] + 0.02];
  ['Fourth lumbar', 'Fifth lumbar'].forEach((v) => { const c = center(`${v} vertebra`); N(`${side} lumbosacral root (schematic)`, [[0, c[1], c[2] - 0.03], [c[0] + s * 0.03, c[1] - 0.01, c[2] - 0.01], plexus], 0.0018, 0.0018); });
  const thigh = fem.slice(2, 8).map((p) => V.add(p, [-s * 0.006, 0, -0.028]));
  paths[`sciatic${side}`] = [plexus, [s * 0.075, sac.lo[1] + 0.02, sac.c[2] - 0.0], ...thigh, ...pop.slice(2), ...pt];
  N(`${side} sciatic and tibial nerve (schematic)`, paths[`sciatic${side}`], 0.0036, 0.0014);
  N(`${side} common fibular nerve (schematic)`, [thigh.at(-1), V.add(pop.at(-2), [s * 0.028, 0, -0.012]), ...at.slice(1)], 0.0018, 0.001);
  const l2 = center('Second lumbar vertebra'), ili = topDown(line(`${side} external iliac artery`, 6)), fa = topDown(line(`${side} femoral artery`, 8));
  N(`${side} femoral nerve (schematic)`, [[0, l2[1], l2[2] - 0.03], [l2[0] + s * 0.03, l2[1] - 0.01, l2[2]], ...off(ili, [s * 0.016, 0, 0]), ...off(fa, [s * 0.008, 0, 0])], 0.0022, 0.0009);
  const ankle = pt.at(-1);
  for (const t of ['big toe', 'second toe', 'third toe', 'fourth toe', 'little toe']) {
    const ph = parts.filter((p) => new RegExp(`phalanx of ${low} ${t}`, 'i').test(p.name)).map((p) => bounds([p]).c).sort((a, b) => a[2] - b[2]);
    if (ph.length) N(`${side} plantar nerve to ${t} (schematic)`, [ankle, V.add(V.lerp(ankle, ph[0], 0.55), [0, -0.012, 0]), ...ph], 0.001, 0.0005);
  }
  const car = topDown(line(`${side} common carotid artery`, 6)), eso = topDown(line('Esophagus', 10));
  paths[`vagus${side}`] = [medulla, V.add(car[0], [s * 0.006, 0.06, -0.008]), ...off(car, [s * 0.006, 0, -0.005]), ...eso.slice(4).map((p) => V.add(p, [s * 0.009, 0, 0.002]))];
  N(`${side} vagus nerve (schematic)`, paths[`vagus${side}`], 0.0014, 0.0009);
}
const l1 = center('First lumbar vertebra')[1];
const cordOnly = cordPts.filter((p) => p[1] > l1 - 0.02);
const sacB = bounds([one('Sacrum')]);
const cauda = [-2, -1, 0, 1, 2].map((k) => tube('Cauda equina (schematic)', [cordOnly.at(-1), ...['Second', 'Third', 'Fourth', 'Fifth'].map((o) => { const c = center(`${o} lumbar vertebra`); return [k * 0.0022, c[1], c[2] - 0.032]; }), [k * 0.004, sacB.c[1], sacB.c[2] - 0.006]], 0.0011, 0.0008));
await write('systems/nervous', {
  cord: { parts: [tube('Spinal cord (schematic)', cordOnly, 0.0058, 0.0036, 10, 3)], schematic: true },
  nerves: { parts: [...nerves, ...cauda], schematic: true },
  cranial: { parts: take(byName(/nerve|ganglion|optic (chiasm|tract)/i).filter((p) => p.sys === 'nervous')), keep: 0.4 },
  eyes: { parts: take(byName(/sclera|cornea|(left|right) iris/i)), keep: 0.12 },
});

/* ---------- centre lines used by the flow animations ---------- */
const mouth = V.add(bounds(byName(/^tongue$/i)).c, [0, 0.005, 0.02]);
const eso = topDown(line('Esophagus', 10)), sto = from(line('Stomach', 8), eso.at(-1)), duo = from(line('Duodenum', 12), sto.at(-1));
const jej = greedy(duo.at(-1), byName(/part of jejunum/i).map((p) => centerline(p, 4)));
const ile = greedy(jej.at(-1), byName(/part of ileum/i).map((p) => centerline(p, 4)));
const asc = topDown(line('Ascending colon', 8)).reverse(), tra = from(line('Transverse colon', 10), asc.at(-1)), des = topDown(line('Descending colon', 12)), rec = topDown(line('Rectum', 8));
const trachea = topDown(line('Trachea', 6));
const lungC = { L: bounds(lungs.slice(3)).c, R: bounds(lungs.slice(0, 3)).c };
const heartC = Object.fromEntries([['RA', 'Cavity of right atrium'], ['RV', 'Cavity of right ventricle'], ['LA', 'Cavity of left atrium'], ['LV', 'Cavity of left ventricle']].map(([k, n]) => [k, center(n)]));
const svc = topDown(line('Superior vena cava', 5)), asA = from(line('Ascending aorta', 5), heartC.LV), arch = from(line('Arch of aorta', 7), asA.at(-1));
const pt = from(line('Pulmonary trunk', 5), heartC.RV), pal = from(line('Left pulmonary artery', 5), pt.at(-1)), par = from(line('Right pulmonary artery', 5), pt.at(-1));
const dta = topDown(line('Descending thoracic aorta', 8)), aba = topDown(line('Abdominal aorta', 8));
const ivcParts = byName(/^Inferior vena cava$/).sort((a, b) => bounds([b]).c[1] - bounds([a]).c[1]);
const ivc = ivcParts.flatMap((p) => topDown(centerline(p, 6)));
const cl = (n, b = 8) => topDown(line(n, b));
Object.assign(paths, {
  digestive: [mouth, V.lerp(mouth, eso[0], 0.6), ...eso, ...sto, ...duo, ...jej, ...ile, ...asc, ...tra, ...des, ...rec],
  esophagus: eso, stomach: sto, duodenum: duo, jejunum: jej, ileum: ile, smallIntestine: [...duo, ...jej, ...ile], largeIntestine: [...asc, ...tra, ...des, ...rec],
  airwayLeft: [V.add(trachea[0], [0, 0.09, 0.02]), ...trachea, V.lerp(trachea.at(-1), lungC.L, 0.35), lungC.L, V.add(lungC.L, [0.015, -0.05, 0.0])],
  airwayRight: [V.add(trachea[0], [0, 0.09, 0.02]), ...trachea, V.lerp(trachea.at(-1), lungC.R, 0.35), lungC.R, V.add(lungC.R, [-0.015, -0.05, 0.0])],
  airwayLeftUpper: [...trachea, V.lerp(trachea.at(-1), lungC.L, 0.35), V.add(lungC.L, [-0.005, 0.08, 0])],
  airwayRightUpper: [...trachea, V.lerp(trachea.at(-1), lungC.R, 0.35), V.add(lungC.R, [0.005, 0.08, 0])],
  heartRightIn: [...svc, heartC.RA], heartRightInLower: [V.add(heartC.RA, [-0.004, -0.075, -0.012]), V.add(heartC.RA, [-0.002, -0.035, -0.006]), heartC.RA],
  heartRightPump: [heartC.RA, V.lerp(heartC.RA, heartC.RV, 0.5), heartC.RV], heartToLungs: [heartC.RV, ...pt], lungLeftOut: [pt.at(-1), ...pal], lungRightOut: [pt.at(-1), ...par],
  heartLeftIn: [...from(line('Left superior pulmonary vein', 4), heartC.LA)].reverse().concat([heartC.LA]),
  heartLeftInR: [...from(line('Right superior pulmonary vein', 4), heartC.LA)].reverse().concat([heartC.LA]),
  heartLeftPump: [heartC.LA, V.lerp(heartC.LA, heartC.LV, 0.5), heartC.LV], heartToBody: [heartC.LV, ...asA, ...arch],
  aorta: [heartC.LV, ...asA, ...arch, ...dta, ...aba],
  venaCavaInferior: [...ivc].reverse().concat([heartC.RA]),
  portal: (() => { const l = parts.find((p) => p.name === 'Hepatic portal vein') ?? one('Pre-hepatic portal vein'); return topDown(centerline(l, 6)).reverse().concat([V.lerp(topDown(centerline(l, 6))[0], bounds([liver]).c, 0.6)]); })(),
  hepaticOut: [bounds([liver]).c, V.lerp(bounds([liver]).c, bounds(ivcParts.slice(0, 1)).c, 0.7), bounds(ivcParts.slice(0, 1)).hi.map((v, i) => (i === 1 ? v : bounds(ivcParts.slice(0, 1)).c[i]))],
  hepaticArtery: from(line('Hepatic artery proper', 5), center('Common hepatic artery')).concat([bounds([liver]).c]),
  bile: [bounds([liver]).c, ...topDown(line('Common hepatic duct', 4)), center('Gallbladder')],
  pancreaticDuct: from(line('Pancreatic duct', 9), center('Spleen')).concat([duo[4]]),
  urethra: cl('Urethra', 8),
});
for (const side of ['Left', 'Right']) {
  const k = bounds([one(`${side} kidney`)]).c, s = side === 'Left' ? 1 : -1;
  // Trunk centre line from the aorta outwards, then on to the middle of the kidney.
  const out = (l) => (Math.abs(l[0][0]) > Math.abs(l.at(-1)[0]) ? [...l].reverse() : l), hilum = V.lerp(k, [0, k[1], k[2]], 0.3);
  const trunk = out(centerline(one(`Trunk of ${side.toLowerCase()} renal artery`), 6)).filter((p) => p[0] * s > -0.012);
  paths[`renalArtery${side}`] = [...trunk, V.lerp(trunk.at(-1), hilum, 0.6), k];
  const veins = parts.filter((p) => p.name === `${side} renal vein`).sort((a, b) => Math.abs(bounds([a]).c[0]) - Math.abs(bounds([b]).c[0]));
  paths[`renalVein${side}`] = [k, hilum, ...out(centerline(veins[0], 6)).reverse()];
  paths[`ureter${side}`] = [k, ...cl(`${side} ureter`, 10)];
  paths[`arteryLeg${side}`] = [aba.at(-1), ...cl(`${side} common iliac artery`, 4), ...cl(`${side} external iliac artery`, 5), ...cl(`${side} femoral artery`, 8), ...cl(`${side} popliteal artery`, 5), ...cl(`${side} posterior tibial artery`, 8)];
  paths[`veinLeg${side}`] = [...cl(`${side} great saphenous vein`, 16)].reverse().concat([...cl(`${side} common iliac vein`, 4)].reverse());
  const sub = from(line(`${side} subclavian artery`, 5), arch[2]), ax = from(line(`${side} axillary artery`, 5), sub.at(-1));
  paths[`arteryArm${side}`] = [arch[2], ...sub, ...ax, ...cl(`${side} brachial artery`, 8), ...cl(`${side} radial artery`, 8)];
  paths[`veinArm${side}`] = [...cl(`${side} basilic vein`, 14)].reverse().concat([...from(line(`${side} subclavian vein`, 4), [s * 0.2, 1.35, 0]), svc[0]]);
  paths[`carotid${side}`] = [arch[2], ...[...cl(`${side} common carotid artery`, 6)].reverse(), ...[...cl(`${side} internal carotid artery`, 6)].reverse()];
  paths[`jugular${side}`] = [...cl(`${side} internal jugular vein`, 7), svc[0]];
}
paths.cordDown = cordOnly; paths.cordUp = [...cordOnly].reverse();

/** Thin a path to a sensible number of control points and round to 0.1 mm. */
const tidy = (pts) => {
  const r = [pts[0]];
  for (const p of pts) if (V.dist(p, r.at(-1)) > 0.004) r.push(p);
  return r.map((p) => p.map((v) => Math.round(v * 1e4) / 1e4));
};
const bb = (ps) => { const b = bounds(ps); return { center: b.c.map((v) => +v.toFixed(4)), size: b.size.map((v) => +v.toFixed(4)) }; };
const anchors = {
  brain: bb(byName(/frontal gyrus|occipital lobe|cerebellum/i)), heart: bb(byName(/^Wall of/)), lungs: bb(lungs), liver: bb([liver]),
  stomach: bb([one('Stomach')]), kidneys: bb([one('Left kidney'), one('Right kidney')]), pancreas: bb([one('Parenchyma of pancreas')]),
  'small-intestine': bb(byName(/part of (jejunum|ileum)|^duodenum$/i)), 'large-intestine': bb(byName(/^(ascending|transverse|descending) colon$|^rectum$/i)), bladder: bb([one('Urinary bladder')]),
};
const unused = parts.filter((p) => !used.has(p.id)).map((p) => p.name);
fs.writeFileSync(path.join(root, 'src/data/anatomy-manifest.json'), JSON.stringify({
  source: 'BodyParts3D, © The Database Center for Life Science, CC BY 4.0', files: report, anchors, heart: heartC,
  paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, tidy(v)])),
}));
console.log('TOTAL', Object.values(report).reduce((n, r) => n + r.triangles, 0), 'tris', (Object.values(report).reduce((n, r) => n + r.bytes, 0) / 1048576).toFixed(2), 'MB');
console.log('Not used:', [...new Set(unused)].join('; '));
