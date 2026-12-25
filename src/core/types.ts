/**
 * The data model.
 *
 * A Recipe is plain JSON and is everything needed to rebuild a weapon: it is the save format, the undo unit and the
 * thing tests compare. `assemble()` turns a Recipe into a Model (geometry in named nodes), `bakeModel()` turns a Model
 * into textured geometry, and the exporters write that out.
 */
import type { Matrix4 } from 'three';
import type { Builder, Mesh } from './mesh';
import type { Motion } from './motion';
import type { Rng } from './rng';
import type { Action, Feed } from './facts';

export type Vec = [number, number, number];
export type Family = 'Handguns' | 'Long guns' | 'Knives' | 'Swords' | 'Axes & blunt' | 'Polearms' | 'Bows' | 'Crossbows' | 'Staves' | 'Throwables' | 'Stationary' | 'Ammunition';
export type Era = 'ancient' | 'medieval' | 'gunpowder' | 'frontier' | 'wartime' | 'coldwar' | 'modern' | 'future' | 'scifi' | 'fiction';
export const ERAS: Record<Era, string> = {
  ancient: 'Ancient', medieval: 'Medieval', gunpowder: 'Musket age', frontier: '19th century',
  wartime: 'World wars', coldwar: 'Cold War', modern: 'Modern', future: 'Modern sci-fi', scifi: 'Classic sci-fi', fiction: 'Fictional',
};
/** AvatarLab's words for how a character holds something; `placed`: nobody does, it stands on the ground (emplacement.ts) */
export type Hold = 'one' | 'two' | 'gun' | 'pistol' | 'bow' | 'placed';
export type Detail = 'low' | 'mid' | 'high';

/** A surface as the user edits it. `type` is a key into MATERIALS. */
export interface MatInst { type: string; color: string; wear?: number }
export type Params = Record<string, number>;
export interface ParamDef { id: string; label: string; min: number; max: number; def: number; step?: number; unit?: 'mm' | 'x' | '°'; options?: string[] }

/** One attachment on one mount. `slide` is 0..1 along the mount's range. */
export interface AttachmentInst { type: string; slide?: number; params?: Params; mats?: Record<string, MatInst> }

export interface Recipe {
  version: 1;
  name: string;
  type: string;                                  // key into WEAPONS
  style: string;                                 // key into that weapon's styles
  seed: number;                                  // drives grain, wear and scratches
  params: Params;                                // only the values that differ from the style
  mats: Record<string, MatInst>;                 // only the slots that differ from the style
  wear: number; dirt: number;                    // 0..1
  rust?: number;                                 // 0..1, on iron and steel only; missing = 0
  detail: Detail;
  /** mount path -> attachment. A mount that sits on an attachment has a path such as "left/rail". */
  attachments: Record<string, AttachmentInst>;
}

/** What shape of interface a mount offers. An attachment lists the kinds it fits. */
export type MountKind =
  | 'rail' | 'slot' | 'pistol_rail' | 'slide_cut' | 'side_plate' | 'drilled'
  | 'muzzle' | 'choke' | 'bayonet' | 'mag' | 'mag_pistol' | 'stock' | 'sling'
  | 'emitter' | 'cell'                           // energy weapons: what sits at the front, what powers it
  | 'pommel' | 'tassel' | 'haft'
  | 'butt' | 'wrap' | 'mark' | 'panel' | 'charm' // what owners add: round the stock, round a haft or barrel, marks on a stock, a flat side, a bar to hang things on (sleeve.ts)
  | 'sight_back' | 'sight_side' | 'sight_top' | 'lens_front' // on a sight: right behind it, beside its tube, on its roof, on the edge of its front lens
  | 'inlay'                                      // right side of a shoulder stock (sleeve.ts)
  | 'tang' | 'barrel_top' | 'barrel_clamp' | 'muzzle_clamp' | 'grip_foot' | 'lock' | 'winch' // on weapons from before rails (oldkit.ts); lock = over a flintlock, winch = rear end of a crossbow
  | 'gun_ropes' | 'gun_port'                     // a ship's gun: ropes that hold it, the ship's side in front of it
  | 'cannon_muzzle' | 'shield' | 'belt' | 'tools' | 'stack' | 'front' // stationary guns (emplacement.ts): front of the mounting, left side of the receiver, side of the carriage, ground beside it, ground before it
  | 'mag_foot'                                   // under the floor plate of a magazine
  | 'bow_stab' | 'bow_sight' | 'bow_quiver' | 'bow_rest' | 'nock' | 'bolt' | 'stirrup' | 'staff_head';

export interface MountDef {
  id: string; label: string; kind: MountKind;
  pos: Vec;                                      // metres, in the frame of whatever carries the mount
  rot?: Vec;                                     // Euler XYZ in degrees
  /** the attachment may move this far along the mount's own +Z */
  range?: [number, number];
  /** sizes the attachment has to match: barrel radius, magazine well, haft thickness ... */
  host?: Record<string, number>;
}
/** A named point for the game: muzzle flash, second hand, eye position behind a scope. */
export interface AnchorDef { id: string; pos: Vec; rot?: Vec }

/** What a build function gets to work with. */
export interface BuildCtx {
  g: Builder;
  p: Params;                                     // fully resolved
  rng: Rng;
  style: string;
  host: Record<string, number>;                  // attachments: sizes of the mount; weapons: {}
  /** geometry for a separate named node with its own pivot (slide, bolt, trigger ...) so a game can animate it */
  part(name: string, pivot: Vec, fn: (g: Builder, /** parts, mounts and anchors that move along with this part, in its frame */ on: Inside) => void, /** how it moves; default: by its name, see motion.ts */ motion?: Motion[], /** drawn at this angle, degrees */ rot?: Vec): void;
  mount(m: MountDef): void;
  anchor(id: string, pos: Vec, rot?: Vec): void;
}
export type Inside = Pick<BuildCtx, 'part' | 'mount' | 'anchor'>;
export interface StyleDef {
  label: string; era: Era;
  params?: Params; mats?: Record<string, MatInst>;
  loadout?: Record<string, AttachmentInst | string>;
  /** sliders that may be rolled when randomising; default: all */
  fixed?: string[];
}
export interface WeaponDef {
  id: string; label: string; family: Family; hold: Hold;
  socket: 'hand_r_socket' | 'hand_l_socket' | 'ground';
  /** how much bigger than something hand-held it is: curves get that much coarser, or a cannon would cost ten rifles */
  coarse?: number;
  /** where it can be carried when not in use */
  carry: ('hip_l_socket' | 'hip_r_socket' | 'back_socket' | 'back_l_socket')[];
  tags: string;
  params: ParamDef[];
  slots: Record<string, { label: string; mat: MatInst }>;
  styles: Record<string, StyleDef>;
  /** kilograms, where the shape alone does not tell (facts.ts) */
  mass?(p: Params, style: string): number;
  build(c: BuildCtx): void;
}
export type AttachmentGroup = 'Optics' | 'Muzzle' | 'Under barrel' | 'Lights & lasers' | 'Rails' | 'Magazines' | 'Stocks' | 'Slings' | 'Fittings' | 'Archery' | 'Emplacements' | 'Energy' | 'Wraps & charms';
export interface AttachmentDef {
  id: string; label: string; group: AttachmentGroup;
  fits: MountKind[];
  /** only offered on weapons from these eras; omitted = any */
  eras?: Era[];
  /** extra condition on the mount's sizes */
  when?: (host: Record<string, number>) => boolean;
  /** on rails and slots: sights belong on top, grips and bipods underneath */
  facing?: 'up' | 'down';
  /** how much of a rail it covers, so it never hangs off the end */
  length?: (p: Params) => number;
  /** the shortest rail or slot it is offered on, metres */
  room?: number;
  /** it is a gun of its own: goes into the facts as `second` */
  gun?: { action: Action; feed: Feed; calibre: string; rounds: number };
  params: ParamDef[];
  slots: Record<string, { label: string; mat: MatInst }>;
  build(c: BuildCtx): void;
}

/** One node of the finished model. Geometry is in the node's own space. */
export interface ModelNode {
  name: string;
  owner: string;                                 // '' = the weapon, else the mount path of the attachment
  parent: number;                                // index into nodes, -1 = root
  matrix: Matrix4;                               // relative to the parent
  world: Matrix4;                                // relative to the grip
  mesh?: Mesh;
  kind: 'body' | 'part' | 'mount' | 'anchor' | 'attachment';
  motion?: Motion[];
}
export interface ResolvedMount extends MountDef { path: string; owner: string; world: Matrix4; item?: AttachmentInst }
export interface Model {
  recipe: Recipe; def: WeaponDef;
  nodes: ModelNode[];
  mounts: ResolvedMount[];
  /** owner -> slot -> material */
  mats: Record<string, Record<string, MatInst>>;
  /** attachments in the recipe that found no mount or do not fit it */
  dropped: string[];
  /** a simpler version for a distance (export/lod.ts) */
  far?: boolean;
}
