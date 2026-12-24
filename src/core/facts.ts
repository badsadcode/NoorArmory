/**
 * Plain facts a game wants to know about a weapon: how it is fed, how much it holds, what it weighs.
 * They are believable round numbers for the kind of weapon, not measurements of a real one.
 */
import { assemble, attachmentParams, weaponParams } from './assemble';
import { ATTACHMENTS } from './catalog';
import { CALIBRES } from './calibres';
import { makeRecipe } from './recipe';
import { boxCount, LOOSE, looseParams } from './weapons/ammo';
import type { MatInst, Model } from './types';

/** `single`: loaded round by round; `clip`: a fixed magazine filled from a clip; `cell`: an energy weapon */
export type Feed = 'magazine' | 'clip' | 'single' | 'cylinder' | 'belt' | 'cell' | 'none';
/** what happens at a shot. `auto` and `semi` cycle by themselves; the rest is worked by hand between shots, or not at all */
export type Action = 'auto' | 'semi' | 'bolt' | 'lever' | 'pump' | 'break' | 'revolver' | 'muzzle' | 'rotary' | 'energy' | 'launcher' | 'string' | /** a shell goes in from behind */ 'breech' | 'none';
export interface Facts { /** a gun under the barrel */ second?: Omit<Facts, 'mass' | 'second'>; /** kilograms, estimated from the shape and materials */ mass: number; feed: Feed; /** what it holds when full; left out for energy weapons, whose charge is up to the game */ rounds?: number; /** key of calibres.ts */ calibre?: string; action: Action }

type Gun = { action: Action; feed: Feed; calibre?: string; rounds?: number };
type P = Record<string, number>;
const cell: Gun = { action: 'energy', feed: 'cell' };
const GUNS: Record<string, (p: P, style: string) => Gun> = {
  musket: () => ({ action: 'muzzle', feed: 'single', calibre: 'musket', rounds: 1 }),
  flintlock_pistol: () => ({ action: 'muzzle', feed: 'single', calibre: 'musket', rounds: 1 }),
  rifle_bolt: p => ({ action: 'bolt', feed: (['single', 'clip', 'magazine'] as Feed[])[p.magazine], calibre: 'rifle', rounds: p.magazine ? 5 : 4 }),
  rifle_lever: p => ({ action: 'lever', feed: 'single', calibre: 'magnum', rounds: Math.max(4, Math.floor(p.barrel / 0.05)) }),
  shotgun_double: () => ({ action: 'break', feed: 'single', calibre: 'shotgun', rounds: 2 }),
  shotgun_pump: p => ({ action: 'pump', feed: 'single', calibre: 'shotgun', rounds: Math.max(3, Math.floor(Math.max(0.24, p.barrel * p.tube) / 0.066)) }),
  shotgun_auto: () => ({ action: 'auto', feed: 'magazine', calibre: 'shotgun' }),
  pistol: () => ({ action: 'semi', feed: 'magazine', calibre: 'pistol', rounds: 15 }),
  pistol_heavy: () => ({ action: 'semi', feed: 'magazine', calibre: 'pistol_heavy', rounds: 8 }),
  revolver: (p, s) => ({ action: 'revolver', feed: 'cylinder', calibre: s === 'magnum' || s === 'frontier' ? 'magnum' : 'revolver', rounds: 5 + p.rounds }),
  derringer: () => ({ action: 'break', feed: 'single', calibre: 'revolver', rounds: 2 }),
  rifle_modern: (_, s) => ({ action: s === 'marksman' ? 'semi' : 'auto', feed: 'magazine', calibre: 'rifle_light' }),
  rifle_stamped: () => ({ action: 'auto', feed: 'magazine', calibre: 'rifle_short' }),
  rifle_bullpup: () => ({ action: 'auto', feed: 'magazine', calibre: 'rifle_light' }),
  rifle_battle: p => ({ action: 'semi', feed: p.magazine ? 'magazine' : 'clip', calibre: 'rifle', rounds: 8 }),
  rifle_heavy: p => ({ action: p.action ? 'bolt' : 'semi', feed: 'magazine', calibre: 'rifle_heavy' }),
  smg: () => ({ action: 'auto', feed: 'magazine', calibre: 'pistol' }),
  smg_compact: () => ({ action: 'auto', feed: 'magazine', calibre: 'pistol', rounds: 15 }),
  machinegun: p => ({ action: 'auto', feed: p.feed ? 'magazine' : 'belt', calibre: p.feed ? 'rifle_light' : 'rifle', rounds: 100 }),
  rotary: p => ({ action: 'rotary', feed: 'belt', calibre: 'rifle', rounds: p.ammo ? 500 : 200 }),
  launcher_grenade: p => ({ action: p.feed ? 'revolver' : 'break', feed: p.feed ? 'cylinder' : 'single', calibre: 'grenade', rounds: p.feed ? 6 : 1 }),
  launcher_rocket: p => ({ action: 'launcher', feed: 'single', rounds: p.kind === 2 ? 4 : 1 }),
  launcher_missile: p => ({ action: 'launcher', feed: 'single', rounds: p.loaded ? 0 : p.tubes ? 1 : 4 }),
  pistol_scrap: p => ({ action: 'break', feed: 'single', calibre: 'shotgun', rounds: p.pipes ? 2 : 1 }),
  rifle_scrap: p => (p.kind === 0 ? { action: 'bolt', feed: 'magazine', calibre: 'rifle_short', rounds: 8 } : p.kind === 1 ? { action: 'auto', feed: 'magazine', calibre: 'pistol', rounds: 40 } : { action: 'launcher', feed: 'single', rounds: 1 }),
  ammo_round: (_, s) => ({ action: 'none', feed: 'none', calibre: s, rounds: 1 }), ammo_case: (_, s) => ({ action: 'none', feed: 'none', calibre: s, rounds: 0 }), ammo_box: (p, s) => ({ action: 'none', feed: 'none', calibre: s, rounds: boxCount(p, s) }),
  magazine: (p, s) => { const q = LOOSE[s]; return { action: 'none', feed: 'none', calibre: q.calibre, rounds: magazineRounds(q.item, looseParams(p, s), q.calibre, q.base) }; },
  cannon: () => ({ action: 'muzzle', feed: 'single', rounds: 1 }), mortar: () => ({ action: 'muzzle', feed: 'single', rounds: 1 }), gun_field: () => ({ action: 'breech', feed: 'single', rounds: 1 }), ballista: () => ({ action: 'string', feed: 'single', rounds: 1 }),
  gun_heavy: () => ({ action: 'auto', feed: 'belt', calibre: 'rifle_heavy', rounds: 100 }), gatling: () => ({ action: 'rotary', feed: 'magazine', calibre: 'rifle', rounds: 40 }), gun_flak: p => ({ action: 'auto', feed: 'magazine', rounds: 20 * [1, 2, 4][p.barrels] }),
  turret: p => [{ action: 'auto', feed: 'belt', calibre: 'rifle', rounds: 500 }, { action: 'rotary', feed: 'belt', calibre: 'rifle', rounds: 1000 }, cell, { action: 'launcher', feed: 'single', rounds: 8 }][p.weapon] as Gun,
  crossbow: () => ({ action: 'string', feed: 'single', rounds: 1 }), bow: () => ({ action: 'string', feed: 'single', rounds: 1 }), bow_modern: () => ({ action: 'string', feed: 'single', rounds: 1 }),
};
/** rounds in a magazine attachment. `base` is what the weapon's own flush pistol magazine holds. */
export function magazineRounds(type: string, p: P, calibre: string, base = 15): number | undefined {
  const fat = CALIBRES[calibre].base * 2;
  if (type === 'mag_casket') return Math.max(2, Math.round(p.rounds * Math.min(1, 0.0125 / fat) ** 2));
  if (type === 'mag_twin_drum') return Math.max(10, Math.round(100 * (p.radius / 0.038) ** 2 * Math.min(1, 0.0125 / fat) ** 3));
  if (type === 'taped_mags') return 2 * magazineRounds('box_mag', p, calibre)!;
  if (type === 'box_mag' || type === 'steel_mag') return Math.max(1, Math.round(p.rounds * (calibre === 'shotgun' ? 0.31 : calibre === 'rifle_heavy' ? 0.5 : 1))); // the slider counts slim rounds
  if (type === 'pistol_mag') return base + Math.floor(p.extend / (base > 10 ? 0.0055 : 0.0115));
  if (type === 'drum_mag' || type === 'pistol_drum') return Math.max(6, Math.round(52 * (p.radius / 0.06) ** 2 * ((p.depth ?? 0.044) / 0.052) * Math.min(1, 0.0125 / fat) ** 3));
  return undefined;
}

/** kilograms of the first style of each type, without sliders moved; other styles and settings follow from their shape, except the ones that are built differently inside */
const KG: Record<string, number> = {
  musket: 4.3, flintlock_pistol: 1.1, rifle_bolt: 4.0, rifle_lever: 3.0, shotgun_double: 3.1, shotgun_pump: 3.3, shotgun_auto: 4.6, pistol: 0.85, pistol_heavy: 1.9, revolver: 1.05, derringer: 0.32,
  rifle_modern: 3.4, rifle_stamped: 3.9, rifle_bullpup: 3.7, rifle_battle: 4.4, rifle_heavy: 13.2, smg: 2.9, smg_compact: 2.2, machinegun: 9.5, rotary: 32, launcher_grenade: 2.8, launcher_rocket: 9.2, launcher_missile: 11, pistol_scrap: 1.4, rifle_scrap: 4.2,
  pistol_tactical: 1.1, smg_tactical: 2.6, rifle_advanced: 3.6, rifle_sleek: 3.4, rifle_magnetic: 6.8, shotgun_breacher: 3.9, gun_squad: 8.8, cannon_fusion: 14, blaster: 0.95, raygun: 1.0, rifle_pulse: 3.8, rifle_beam: 4.1, rifle_rail: 5.6, cannon_energy: 13, rifle_alien: 4.4, pistol_aether: 1.5, rifle_aether: 5.2,
  bow: 0.75, bow_modern: 1.7, crossbow: 3.2, sword: 1.25, sabre: 1.1, sword_energy: 1.3, knife: 0.24, knife_vibro: 0.38, axe: 1.5, blunt: 1.3, baton_shock: 0.75, polearm: 2.1, staff: 1.4,
  cannon: 850, 'cannon:naval': 1500, 'cannon:carronade': 620, 'cannon:rifled': 780, 'cannon:bombard': 1300, 'cannon:swivel': 95, mortar: 620, 'mortar:infantry': 48, 'mortar:modern': 42,
  gun_field: 1140, 'gun_field:antitank': 1100, 'gun_field:mountain': 540, 'gun_field:howitzer': 2300, gun_heavy: 62, 'gun_heavy:water': 58, 'gun_heavy:pedestal': 95, 'gun_heavy:wheeled': 70, 'gun_heavy:deck': 105, gatling: 260, 'gatling:tripod': 95, 'gatling:airship': 110,
  gun_flak: 480, 'gun_flak:twin': 780, 'gun_flak:quad': 1500, 'gun_flak:deck': 520, turret: 85, ballista: 95, 'ballista:siege': 320, 'ballista:monster': 540,
  'pistol:steel': 1.1, 'launcher_grenade:drum': 5.6, 'launcher_rocket:tube': 3.4, 'launcher_rocket:quad': 12, 'raygun:chrome': 1.2, 'blaster:smuggler': 1.15, 'rifle_heavy:wartime': 17, 'rifle_alien:relic': 5.6, 'axe:fire': 2.4, 'blunt:sledge': 4.6,
};
/** kilograms per litre, by look of the surface; only compared with each other or used for solid things */
const dense = (m?: MatInst) => { const t = m?.type ?? 'steel'; if (['walnut', 'beech', 'ash', 'yew', 'oldwood', 'ebony'].includes(t)) return 0.75; if (['leather', 'cord', 'rayskin', 'horn', 'bone', 'webbing', 'linen', 'polymer', 'rubber', 'carbon', 'feather', 'glow', 'ceramic'].includes(t)) return 1.3; if (['lens', 'crystal', 'stone'].includes(t)) return 2.6; if (['alloy', 'anodised', 'paint', 'camo'].includes(t)) return 3.4; if (['gold', 'silver', 'brass', 'bronze'].includes(t)) return 8.6; return 7.8; };
/** kilograms if every solid were filled; `own` leaves the attachments out */
export function solidMass(m: Model, own = false) {
  let kg = 0;
  for (const n of m.nodes) if (n.mesh && !(own && n.owner)) { const { pos: q, tri, surf, surfaces } = n.mesh, k = surfaces.map(s => (s.slot === 'clear' || s.slot === 'dark' ? 0 : dense(m.mats[n.owner]?.[s.slot]))); let sum = 0;
    for (let t = 0; t < tri.length; t += 3) { const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3; sum += k[surf[t / 3]] * (q[a] * (q[b + 1] * q[c + 2] - q[b + 2] * q[c + 1]) + q[a + 1] * (q[b + 2] * q[c] - q[b] * q[c + 2]) + q[a + 2] * (q[b] * q[c + 1] - q[b + 1] * q[c])); } kg += sum / 6 * 1000; }
  return kg;
}
const share = new Map<string, number>(); // how much of a type's solid volume is really there

export function weaponFacts(m: Model): Facts {
  const { recipe: r, def } = m, p = weaponParams(def, r), g = GUNS[r.type]?.(p, r.style) ?? (KG[r.type] && (def.hold === 'gun' || def.hold === 'pistol') ? cell : { action: 'none' as const, feed: 'none' as const });
  let rounds = g.rounds; const second = m.mounts.map(x => x.item && ATTACHMENTS[x.item.type].gun).find(Boolean);
  for (const x of m.mounts) if (g.calibre && x.item && (x.kind === 'mag' || x.kind === 'mag_pistol')) rounds = magazineRounds(x.item.type, attachmentParams(ATTACHMENTS[x.item.type], x.item), g.calibre, g.rounds) ?? rounds; else if (!x.item && (x.kind === 'mag' || x.kind === 'mag_pistol')) rounds = 0;
  const own1 = `${r.type}:${r.style}`, key = own1 in KG ? own1 : r.type; let k = share.get(key);
  if (k === undefined) { const kg = KG[key]; k = kg ? kg / solidMass(assemble({ ...makeRecipe(r.type, key === r.type ? undefined : r.style), detail: 'low' }), true) : 1; share.set(key, k); }
  // attachments are mostly hollow too
  const own = solidMass(m, true), all = solidMass(m), mass = def.mass?.(p, r.style) ?? own * k + (all - own) * 0.25;
  return { mass: +mass.toPrecision(3), feed: g.feed, ...(rounds === undefined ? {} : { rounds }), ...(g.calibre ? { calibre: g.calibre } : {}), action: g.action, ...(second ? { second } : {}) };
}
