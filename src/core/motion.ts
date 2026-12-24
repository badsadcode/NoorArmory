/**
 * How the separate parts of a weapon move: where to, how far, in what order.
 *
 * Every node that can move carries a list of motions, in the node's own space, and the pose the model is drawn in is
 * always zero. A weapon may pass its own motions as the last argument of part(); otherwise the part's name decides.
 * The exporter writes the list to `extras.noor.motion` and builds the optional clips from the very same numbers.
 * This is movement for the eye: it says nothing about how a real mechanism works.
 */
import type { Model, ModelNode, Vec } from './types';

export interface Motion {
  /** what a game would call it: pull, cock, recoil, lift, open, step, spin, remove, fold, release, draw, swing, roll (wheels), kick (a whole barrel jumps back and returns), traverse and elevate (aiming); launch and load belong to a second gun under the barrel */
  action: string;
  /** `stretch`: only the middle of the part moves, its ends stay (strings) */
  type: 'slide' | 'turn' | 'stretch';
  /** direction of a slide, or the axis of a turn (right-handed), unit length */
  axis: Vec;
  /** metres or radians, counted from the drawn pose */
  amount: number;
  /** how far it goes the other way, zero or less: things that aim turn both ways */
  min?: number;
  /** centre of a turn, when it is not the node's own origin */
  pivot?: Vec;
  /** this many equal steps make a full turn: chambers of a cylinder */
  steps?: number;
  /** do this one first; it may belong to another part, as when a handle lifts before the whole bolt slides */
  after?: string;
}
const X: Vec = [1, 0, 0], NX: Vec = [-1, 0, 0], Y: Vec = [0, 1, 0], Z: Vec = [0, 0, 1], NZ: Vec = [0, 0, -1], NY: Vec = [0, -1, 0];
export const slides = (action: string, axis: Vec, amount: number, more: Partial<Motion> = {}): Motion => ({ action, type: 'slide', axis, amount, ...more });
export const turns = (action: string, axis: Vec, amount: number, more: Partial<Motion> = {}): Motion => ({ action, type: 'turn', axis, amount, ...more });
/** straight back, away from the muzzle */
export const recoil = (metres: number) => [slides('recoil', NZ, metres)];
/** lift the handle, then pull it back: the part turns first and then slides */
export const boltAction = (metres: number, angle = 1.05) => [turns('lift', NZ, angle), slides('pull', NZ, metres, { after: 'lift' })];
export const chambers = (n: number) => [turns('step', NZ, Math.PI * 2 / n, { steps: n })];

/** aiming left and right, so many degrees to either side */
export const traverses = (each: number) => [turns('traverse', Y, each * Math.PI / 180, { min: -each * Math.PI / 180 })];
/** aiming up and down between two angles, when the drawn pose looks up by `now` degrees */
export const elevates = (down: number, up: number, now = 0) => [turns('elevate', NX, (up - now) * Math.PI / 180, { min: (down - now) * Math.PI / 180 })];
export const rolls = [turns('roll', X, Math.PI * 2)];
export const kicks = (metres: number) => [slides('kick', NZ, metres)];

/** by part name, for every part whose weapon says nothing itself */
const USUAL: Record<string, Motion[]> = {
  trigger: [turns('pull', X, 0.26)], trigger_rear: [turns('pull', X, 0.26)],
  hammer: [turns('cock', NX, 0.6)], hammer_left: [turns('cock', NX, 0.6)], hammer_right: [turns('cock', NX, 0.6)],
  frizzen: [turns('open', X, 1.0)], striker: [slides('cock', NZ, 0.018)],
  charging_handle: [slides('pull', NZ, 0.05)], pump: [slides('pull', NZ, 0.07)], lever: [turns('open', NX, 0.85)],
  carry_handle: [turns('fold', NZ, 1.3)], crank: [turns('spin', X, Math.PI * 2)], nut: [turns('release', X, 1.4)],
  belt_box: [slides('remove', NY, 0.16)], round: [slides('remove', Z, 0.32)],
};
const DROPS = new Set(['mag', 'mag_pistol', 'cell']);

/** the motions of one node; an empty list means that it is fixed */
export function motionOf(m: Model, n: ModelNode): Motion[] {
  if (n.motion) return n.motion;
  if (n.kind === 'part') return USUAL[n.owner ? n.name.replace(new RegExp('^' + n.owner.replace(/\//g, '_') + '_'), '') : n.name] ?? [];
  if (n.kind !== 'attachment') return [];
  const mount = m.mounts.find(x => x.path === n.owner); if (!mount || !DROPS.has(mount.kind)) return [];
  // magazines and cells hang along their own, possibly tilted, -Y; they are out when their top clears the well
  const a = (mount.host?.lean ?? 0) * Math.PI / 180, axis: Vec = [0, -Math.cos(a), -Math.sin(a)]; let lo = 0, hi = 0;
  const p = n.mesh?.pos ?? []; for (let i = 0; i < p.length; i += 3) { const v = axis[1] * p[i + 1] + axis[2] * p[i + 2]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return [slides('remove', axis.map(v => +v.toFixed(6) + 0) as Vec, +(hi - lo + 0.03).toFixed(4))];
}
