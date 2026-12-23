/** The surfaces a weapon can have. How each one looks close up is decided in bake/paint.ts. */
import type { MatInst } from './types';

export interface MatDef {
  label: string; group: 'Metal' | 'Finish' | 'Wood' | 'Grip' | 'Synthetic' | 'Special';
  color: string; rough: number; metal: number;
  /** what shows through where the surface is rubbed away: colour, roughness, metalness */
  under?: [string, number, number];
  /** how easily that happens, 0..1 */
  chip?: number;
  /** painter in bake/paint.ts */
  look: 'polished' | 'brushed' | 'forged' | 'coated' | 'cast' | 'wood' | 'leather' | 'cord' | 'fabric' | 'polymer' | 'horn' | 'stone' | 'lens' | 'glow' | 'crystal' | 'plain' | 'camo' | 'damascus';
  glow?: number;
}
const bare: [string, number, number] = ['#9a9da1', 0.38, 1], grey: [string, number, number] = ['#8c8e90', 0.42, 1];
export const MATERIALS: Record<string, MatDef> = {
  steel:     { label: 'Polished steel', group: 'Metal', color: '#b4b8bc', rough: 0.24, metal: 1, look: 'polished' },
  satin:     { label: 'Satin steel', group: 'Metal', color: '#9b9fa3', rough: 0.38, metal: 1, look: 'brushed' },
  forged:    { label: 'Forged steel', group: 'Metal', color: '#6c6b69', rough: 0.52, metal: 0.95, look: 'forged' },
  iron:      { label: 'Black iron', group: 'Metal', color: '#3c3a38', rough: 0.6, metal: 0.85, look: 'forged' },
  damascus:  { label: 'Pattern-welded steel', group: 'Metal', color: '#8f9296', rough: 0.34, metal: 1, look: 'damascus' },
  brass:     { label: 'Brass', group: 'Metal', color: '#b58b45', rough: 0.32, metal: 1, look: 'polished' },
  bronze:    { label: 'Bronze', group: 'Metal', color: '#8d6237', rough: 0.4, metal: 1, look: 'forged' },
  silver:    { label: 'Silver', group: 'Metal', color: '#c9c7c0', rough: 0.26, metal: 1, look: 'polished' },
  gold:      { label: 'Gold', group: 'Metal', color: '#cfa04a', rough: 0.26, metal: 1, look: 'polished' },
  alloy:     { label: 'Bare alloy', group: 'Metal', color: '#a9adb1', rough: 0.4, metal: 1, look: 'brushed' },

  blued:     { label: 'Blued steel', group: 'Finish', color: '#1e2228', rough: 0.3, metal: 0.9, under: bare, chip: 0.7, look: 'coated' },
  parkerized:{ label: 'Phosphated steel', group: 'Finish', color: '#33352f', rough: 0.62, metal: 0.6, under: bare, chip: 0.7, look: 'coated' },
  casehard:  { label: 'Colour-hardened steel', group: 'Finish', color: '#6b665e', rough: 0.34, metal: 0.95, under: bare, chip: 0.3, look: 'forged' },
  anodised:  { label: 'Anodised alloy', group: 'Finish', color: '#1f2123', rough: 0.48, metal: 0.55, under: grey, chip: 0.8, look: 'coated' },
  paint:     { label: 'Baked paint', group: 'Finish', color: '#85755a', rough: 0.6, metal: 0.05, under: ['#26282a', 0.5, 0.5], chip: 1, look: 'coated' },
  camo:      { label: 'Sprayed camouflage', group: 'Finish', color: '#6f6a4c', rough: 0.68, metal: 0.02, under: ['#26282a', 0.5, 0.5], chip: 1, look: 'camo' },
  castmetal: { label: 'Cast metal', group: 'Finish', color: '#45474a', rough: 0.55, metal: 0.85, under: bare, chip: 0.5, look: 'cast' },

  walnut:    { label: 'Oiled walnut', group: 'Wood', color: '#5a3520', rough: 0.52, metal: 0, look: 'wood' },
  beech:     { label: 'Beech', group: 'Wood', color: '#8a5a34', rough: 0.56, metal: 0, look: 'wood' },
  ash:       { label: 'Ash', group: 'Wood', color: '#a8825a', rough: 0.66, metal: 0, look: 'wood' },
  yew:       { label: 'Yew', group: 'Wood', color: '#a3683a', rough: 0.5, metal: 0, look: 'wood' },
  oldwood:   { label: 'Weathered wood', group: 'Wood', color: '#5d4d3e', rough: 0.85, metal: 0, look: 'wood' },
  ebony:     { label: 'Ebony', group: 'Wood', color: '#2a1f1a', rough: 0.42, metal: 0, look: 'wood' },

  leather:   { label: 'Leather', group: 'Grip', color: '#4a2f1e', rough: 0.62, metal: 0, look: 'leather' },
  cord:      { label: 'Cord', group: 'Grip', color: '#2b2a2c', rough: 0.9, metal: 0, look: 'cord' },
  rayskin:   { label: 'Ray skin', group: 'Grip', color: '#d2c9b4', rough: 0.55, metal: 0, look: 'cast' },
  horn:      { label: 'Horn', group: 'Grip', color: '#3a2c22', rough: 0.36, metal: 0, look: 'horn' },
  bone:      { label: 'Bone', group: 'Grip', color: '#d5c7a3', rough: 0.46, metal: 0, look: 'horn' },
  wire:      { label: 'Twisted wire', group: 'Grip', color: '#8f8a80', rough: 0.36, metal: 1, look: 'polished' },

  polymer:   { label: 'Polymer', group: 'Synthetic', color: '#232527', rough: 0.62, metal: 0, look: 'polymer' },
  rubber:    { label: 'Rubber', group: 'Synthetic', color: '#1a1b1c', rough: 0.86, metal: 0, look: 'polymer' },
  webbing:   { label: 'Webbing', group: 'Synthetic', color: '#4b4a38', rough: 0.92, metal: 0, look: 'fabric' },
  linen:     { label: 'Linen', group: 'Synthetic', color: '#cdbf9d', rough: 0.9, metal: 0, look: 'fabric' },
  ceramic:   { label: 'Ceramic armour', group: 'Synthetic', color: '#d3d5d4', rough: 0.4, metal: 0, under: ['#3b3e42', 0.6, 0.1], chip: 0.4, look: 'coated' },
  card:      { label: 'Cardboard and paper', group: 'Synthetic', color: '#a98f68', rough: 0.88, metal: 0, look: 'fabric' },
  bottle:    { label: 'Bottle glass', group: 'Synthetic', color: '#2c4a2a', rough: 0.07, metal: 0, look: 'plain' },
  carbon:    { label: 'Carbon laminate', group: 'Synthetic', color: '#1b1c1e', rough: 0.34, metal: 0.1, look: 'plain' },

  lens:      { label: 'Coated lens', group: 'Special', color: '#1c2740', rough: 0.04, metal: 0.55, look: 'lens' },
  glow:      { label: 'Light source', group: 'Special', color: '#ff3b2a', rough: 0.4, metal: 0, look: 'glow', glow: 1 },
  crystal:   { label: 'Crystal', group: 'Special', color: '#5a86c8', rough: 0.1, metal: 0.1, look: 'crystal', glow: 0.18 },
  stone:     { label: 'Knapped stone', group: 'Special', color: '#55534f', rough: 0.6, metal: 0, look: 'stone' },
  feather:   { label: 'Feather', group: 'Special', color: '#c9c3b6', rough: 0.9, metal: 0, look: 'fabric' },
  dark:      { label: 'Dark inside', group: 'Special', color: '#0b0b0c', rough: 0.9, metal: 0, look: 'plain' },
};
export const mat = (type: string, color?: string, wear?: number): MatInst => ({ type, color: color ?? MATERIALS[type].color, ...(wear === undefined ? {} : { wear }) });

export const hexRgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
/** every material a user may pick; helper-only ones are left out */
export const PICKABLE = Object.keys(MATERIALS).filter(k => k !== 'dark');
