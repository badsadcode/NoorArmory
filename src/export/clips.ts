/**
 * Ready-made animation clips, built from the motions in core/motion.ts: Fire, Cycle and Reload, and FireSecond and ReloadSecond.
 * Every clip starts and ends in the drawn pose, except that a cylinder ends one chamber further, which looks the same.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Action } from '../core/facts';
import { motionOf, type Motion } from '../core/motion';
import type { Model } from '../core/types';
import type { GlbClip } from './glb';

/** [seconds, how far: 0 = drawn pose, 1 = the motion's full amount] */
type Track = [number, number][];
const there = (from: number, out: number, stay: number, back: number): Track => [[0, 0], ...(from > 0 ? [[from, 0] as [number, number]] : []), [out, 1], ...(stay > out ? [[stay, 1] as [number, number]] : []), [back, 0]];
const once = (from: number, to: number): Track => [...(from > 0 ? [[0, 0] as [number, number]] : []), [from, 0], [to, 1]];
const SELF = new Set<Action>(['auto', 'semi']);

/** when each motion happens in each clip; undefined = not at all */
const PLAN: Record<string, (part: string, q: Motion, a: Action) => Track | undefined> = {
  Fire: (part, q, a) => {
    if (q.action === 'pull' && part.startsWith('trigger')) return there(0, 0.05, 0.12, 0.22);
    if (q.action === 'recoil' && SELF.has(a)) return there(0.05, 0.085, 0.09, 0.15);
    if (q.action === 'kick') return there(0, 0.06, 0.08, SELF.has(a) ? 0.16 : 0.8);
    if (q.action === 'cock') return SELF.has(a) ? there(0.05, 0.085, 0.1, 0.15) : there(0, 0.09, 0.1, 0.13);
    if (q.action === 'step') return once(0, 0.09);
    if (q.action === 'spin' && a === 'rotary') return once(0, 0.1);
    if (q.action === 'open' && part === 'frizzen') return there(0.12, 0.17, 0.5, 0.75);
    if (q.action === 'release' && q.type === 'turn') return there(0.05, 0.08, 0.14, 0.24);
    return undefined;
  },
  Cycle: (part, q, a) => {
    if (part.startsWith('trigger')) return undefined;
    if (a === 'bolt' || a === 'energy') { if (q.action === 'lift') return there(0, 0.18, 0.75, 0.93); if (q.action === 'pull' || (q.action === 'recoil' && a === 'bolt')) return there(0.18, 0.42, 0.5, 0.75); if (q.action === 'spin') return once(0, 0.9); return undefined; }
    if (q.action === 'pull' || q.action === 'recoil') return there(0, 0.18, 0.24, 0.42);
    if (q.action === 'open' && a === 'lever') return there(0, 0.28, 0.32, 0.6);
    if (q.action === 'cock' && a === 'break' && q.type === 'slide') return there(0, 0.2, 0.3, 0.36);
    return undefined;
  },
  Reload: (part, q, a) => {
    if (q.action === 'remove' && a !== 'none') return there(0.1, 0.45, 1.1, 1.5);
    if (q.action === 'open' && a === 'breech') return there(0, 0.35, 1.3, 1.6);
    if (q.action === 'open' && a === 'break') return part === 'latch' ? there(0, 0.1, 0.25, 0.4) : there(0.1, 0.45, 1.2, 1.55);
    return undefined;
  },
  // a second gun under the barrel has clips of its own
  FireSecond: (_, q) => (q.action === 'launch' ? there(0, 0.05, 0.12, 0.22) : undefined),
  ReloadSecond: (_, q) => (q.action === 'load' ? there(0, 0.3, 0.9, 1.2) : undefined),
};

/** where the node is when its motions have run this far */
export function posed(rest: Matrix4, parts: [Motion, number][]) {
  const m = rest.clone(), slide = new Matrix4();
  for (const [q, f] of parts) if (q.type === 'slide') slide.multiply(new Matrix4().makeTranslation(q.axis[0] * q.amount * f, q.axis[1] * q.amount * f, q.axis[2] * q.amount * f)); m.multiply(slide);
  for (const [q, f] of parts) if (q.type === 'turn') { const p = q.pivot ?? [0, 0, 0]; m.multiply(new Matrix4().makeTranslation(p[0], p[1], p[2])).multiply(new Matrix4().makeRotationAxis(new Vector3(...q.axis), q.amount * f)).multiply(new Matrix4().makeTranslation(-p[0], -p[1], -p[2])); }
  return m;
}
const at = (k: Track, t: number) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, u] = k[i - 1], [b, v] = k[i]; return b > a ? u + (v - u) * (t - a) / (b - a) : v; } return k[k.length - 1][1]; };

export function makeClips(m: Model, action: Action): GlbClip[] {
  const out: GlbClip[] = [];
  for (const [name, plan] of Object.entries(PLAN)) {
    const clip: GlbClip = { name, tracks: [] };
    m.nodes.forEach((n, node) => {
      const tracks = motionOf(m, n).filter(q => q.type !== 'stretch').flatMap(q => { const k = plan(n.name, q, action); return k ? [[q, k] as [Motion, Track]] : []; }); if (!tracks.length) return;
      // big turns get keys in between, so that they take the right way round and a swing about a far pivot stays an arc
      const times = [...new Set(tracks.flatMap(([q, k]) => k.flatMap(([t, f], i) => { if (!i) return [t]; const [t0, f0] = k[i - 1], s = q.type === 'turn' ? Math.max(1, Math.ceil(Math.abs(f - f0) * Math.abs(q.amount) / (q.pivot ? 0.1 : 1.2))) : 1; return Array.from({ length: s }, (_, j) => +(t0 + (t - t0) * (j + 1) / s).toFixed(5)); })))].sort((a, b) => a - b);
      const T: number[] = [], R: number[] = [], p = new Vector3(), r = new Quaternion(), s = new Vector3(), last = new Quaternion();
      times.forEach((t, i) => { posed(n.matrix, tracks.map(([q, k]) => [q, at(k, t)])).decompose(p, r, s); if (i && last.dot(r) < 0) r.set(-r.x, -r.y, -r.z, -r.w); last.copy(r); T.push(p.x, p.y, p.z); R.push(r.x, r.y, r.z, r.w); });
      const moves = (v: number[], w: number) => v.some((x, i) => Math.abs(x - v[i % w]) > 1e-7);
      if (moves(T, 3)) clip.tracks.push({ node, path: 'translation', times: Float32Array.from(times), values: Float32Array.from(T) });
      if (moves(R, 4)) clip.tracks.push({ node, path: 'rotation', times: Float32Array.from(times), values: Float32Array.from(R) });
    });
    if (clip.tracks.length) out.push(clip);
  }
  return out;
}
