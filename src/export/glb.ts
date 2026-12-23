/** glTF 2.0 binary writer for node trees with one texture set. Knows nothing about weapons. */
import type { Matrix4 } from 'three';

export interface GlbMesh { position: Float32Array; normal: Float32Array; /** v up, as baked */ uv: Float32Array; index: Uint32Array; clear?: boolean }
export interface GlbNode { name: string; parent: number; /** relative to the parent */ matrix: Matrix4; mesh?: GlbMesh[]; extras?: Record<string, unknown> }
/** one animation; `node` is an index into the nodes, rotations are quaternions x, y, z, w */
export interface GlbClip { name: string; tracks: { node: number; path: 'translation' | 'rotation'; times: Float32Array; values: Float32Array }[] }
/** PNG files, top row first */
export interface GlbTextures { color: Uint8Array; orm: Uint8Array; normal: Uint8Array; emissive?: Uint8Array }

export function writeGLB(name: string, nodes: GlbNode[], tex: GlbTextures, clips: GlbClip[] = []): Uint8Array {
  const chunks: Uint8Array[] = [], views: object[] = [], accessors: object[] = []; let size = 0;
  const view = (b: Uint8Array, target?: number) => { const pad = (4 - size % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); size += pad; } views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? { target } : {}) }); chunks.push(b); size += b.length; return views.length - 1; };
  const bytes = (a: ArrayBufferView) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const accessor = (a: Float32Array | Uint16Array | Uint32Array, type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4', target?: number, range = false) => {
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type], x: Record<string, unknown> = { bufferView: view(bytes(a), target), componentType: a instanceof Float32Array ? 5126 : a instanceof Uint16Array ? 5123 : 5125, count: a.length / n, type };
    if (range) { const lo = Array(n).fill(Infinity) as number[], hi = Array(n).fill(-Infinity) as number[]; a.forEach((v, i) => { const k = i % n; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }); x.min = lo; x.max = hi; }
    accessors.push(x); return accessors.length - 1;
  };
  const files = [['color', tex.color], ['orm', tex.orm], ['normal', tex.normal], ...(tex.emissive ? [['emissive', tex.emissive]] : [])] as [string, Uint8Array][];
  const images = files.map(([n, b]) => ({ name: `${name}_${n}`, mimeType: 'image/png', bufferView: view(b) }));
  const clear = nodes.some(n => n.mesh?.some(m => m.clear));
  const materials: object[] = [{ name, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicRoughnessTexture: { index: 1 } }, occlusionTexture: { index: 1 }, normalTexture: { index: 2 }, ...(tex.emissive ? { emissiveTexture: { index: 3 }, emissiveFactor: [1, 1, 1] } : {}) }];
  if (clear) materials.push({ name: name + '_glass', alphaMode: 'BLEND', pbrMetallicRoughness: { baseColorFactor: [0.35, 0.55, 0.68, 0.16], metallicFactor: 0.2, roughnessFactor: 0.05 } });
  const meshes: object[] = [], out: Record<string, unknown>[] = nodes.map(n => {
    const o: Record<string, unknown> = { name: n.name }, e = n.matrix.elements;
    if (!e.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-9)) {
      const p = n.matrix.clone().elements, s = Math.hypot(p[0], p[1], p[2]); // the builders only ever move, turn and evenly scale
      o.translation = [p[12], p[13], p[14]]; o.rotation = quat(p, s); if (Math.abs(s - 1) > 1e-6) o.scale = [s, s, s];
    }
    if (n.extras) o.extras = n.extras;
    if (n.mesh?.length) { meshes.push({ name: n.name, primitives: n.mesh.map(m => { const uv = new Float32Array(m.uv); for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
      return { attributes: { POSITION: accessor(m.position, 'VEC3', 34962, true), NORMAL: accessor(m.normal, 'VEC3', 34962), ...(m.clear ? {} : { TEXCOORD_0: accessor(uv, 'VEC2', 34962) }) }, indices: accessor(m.position.length / 3 < 65535 ? new Uint16Array(m.index) : m.index, 'SCALAR', 34963), material: m.clear ? 1 : 0 }; }) }); o.mesh = meshes.length - 1; }
    return o;
  });
  nodes.forEach((n, i) => { if (n.parent >= 0) ((out[n.parent].children ??= []) as number[]).push(i); });
  const animations = clips.map(c => { const samplers: object[] = [], channels = c.tracks.map(t => ({ sampler: samplers.push({ input: accessor(t.times, 'SCALAR', undefined, true), output: accessor(t.values, t.path === 'rotation' ? 'VEC4' : 'VEC3'), interpolation: 'LINEAR' }) - 1, target: { node: t.node, path: t.path } })); return { name: c.name, samplers, channels }; });
  const pad = (4 - size % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); size += pad; }
  const json = { asset: { version: '2.0', generator: 'NoorArmory' }, scene: 0, scenes: [{ name, nodes: nodes.flatMap((n, i) => (n.parent < 0 ? [i] : [])) }], nodes: out, meshes, ...(animations.length ? { animations } : {}), materials, textures: files.map((_, i) => ({ sampler: 0, source: i })), samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images, accessors, bufferViews: views, buffers: [{ byteLength: size }] };
  let js = new TextEncoder().encode(JSON.stringify(json)); if (js.length % 4) { const p = new Uint8Array(js.length + 4 - js.length % 4).fill(32); p.set(js); js = p; }
  const file = new Uint8Array(28 + js.length + size), dv = new DataView(file.buffer); [0x46546c67, 2, file.length, js.length, 0x4e4f534a].forEach((v, i) => dv.setUint32(i * 4, v, true)); file.set(js, 20);
  let o = 20 + js.length; dv.setUint32(o, size, true); dv.setUint32(o + 4, 0x004e4942, true); o += 8; for (const c of chunks) { file.set(c, o); o += c.length; } return file;
}
function quat(e: number[], s: number): number[] {
  const [a, b, c, d, f, g, h, i, j] = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]].map(x => x / s), t = a + f + j; let q: number[];
  if (t > 0) { const k = 0.5 / Math.sqrt(t + 1); q = [(i - g) * k, (c - h) * k, (d - b) * k, 0.25 / k]; }
  else if (a > f && a > j) { const k = 2 * Math.sqrt(1 + a - f - j); q = [0.25 * k, (b + d) / k, (c + h) / k, (i - g) / k]; }
  else if (f > j) { const k = 2 * Math.sqrt(1 + f - a - j); q = [(b + d) / k, 0.25 * k, (g + i) / k, (c - h) / k]; }
  else { const k = 2 * Math.sqrt(1 + j - a - f); q = [(c + h) / k, (g + i) / k, 0.25 * k, (d - b) / k]; }
  const l = Math.hypot(...q); return q.map(x => x / l);
}
