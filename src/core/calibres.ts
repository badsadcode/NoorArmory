/**
 * Ammunition by class, not by brand: how big a round looks and what it is called. Outer shape only, in metres, rounded
 * and good enough for a model on a table; nobody should measure anything from these numbers.
 */
export interface Calibre {
  label: string;
  /** length of the case, radius at its base, radius of its mouth, where the shoulder starts (share of the case; 1 = straight) */
  case: number; base: number; mouth: number; shoulder: number;
  /** length of the whole round and radius of the bullet */
  total: number; bullet: number;
  nose: 'round' | 'flat' | 'pointed' | 'shell' | 'grenade' | 'ball' | 'hollow';
  rim?: boolean;
  /** kilograms for one round */ kg: number;
  /** what the case is made of */ hull: 'brass' | 'plastic' | 'paper' | 'steel' | 'alloy';
  /** how many go in one box, across and deep */ box: [number, number];
}
export const CALIBRES: Record<string, Calibre> = {
  pistol:       { label: 'Pistol, 9 mm', case: 0.0191, base: 0.005, mouth: 0.0048, shoulder: 1, total: 0.0295, bullet: 0.0045, nose: 'round', kg: 0.012, hull: 'brass', box: [10, 5] },
  pistol_heavy: { label: 'Heavy pistol, 11 mm', case: 0.0228, base: 0.0061, mouth: 0.0059, shoulder: 1, total: 0.0322, bullet: 0.0057, nose: 'hollow', kg: 0.021, hull: 'brass', box: [10, 5] },
  revolver:     { label: 'Revolver, 9 mm', case: 0.0326, base: 0.0048, mouth: 0.0048, shoulder: 1, total: 0.04, bullet: 0.0045, nose: 'flat', rim: true, kg: 0.016, hull: 'brass', box: [10, 5] },
  magnum:       { label: 'Magnum, 11 mm', case: 0.0326, base: 0.0058, mouth: 0.0058, shoulder: 1, total: 0.041, bullet: 0.0054, nose: 'hollow', rim: true, kg: 0.024, hull: 'brass', box: [10, 5] },
  rifle_light:  { label: 'Light rifle, 5.6 mm', case: 0.0447, base: 0.0048, mouth: 0.0032, shoulder: 0.8, total: 0.0574, bullet: 0.0028, nose: 'pointed', kg: 0.012, hull: 'brass', box: [10, 3] },
  rifle_short:  { label: 'Short rifle, 7.6 mm', case: 0.0387, base: 0.0057, mouth: 0.0043, shoulder: 0.78, total: 0.056, bullet: 0.0039, nose: 'pointed', kg: 0.017, hull: 'steel', box: [10, 2] },
  rifle:        { label: 'Full-power rifle, 7.6 mm', case: 0.0512, base: 0.006, mouth: 0.0044, shoulder: 0.77, total: 0.0711, bullet: 0.0039, nose: 'pointed', kg: 0.025, hull: 'brass', box: [10, 2] },
  rifle_heavy:  { label: 'Heavy rifle, 13 mm', case: 0.099, base: 0.0102, mouth: 0.0071, shoulder: 0.76, total: 0.138, bullet: 0.0065, nose: 'pointed', kg: 0.117, hull: 'brass', box: [5, 2] },
  shotgun:      { label: 'Shotgun shell', case: 0.0695, base: 0.0102, mouth: 0.0101, shoulder: 1, total: 0.0695, bullet: 0.0095, nose: 'shell', rim: true, kg: 0.045, hull: 'plastic', box: [5, 5] },
  grenade:      { label: 'Launcher grenade, 40 mm', case: 0.046, base: 0.0212, mouth: 0.0206, shoulder: 1, total: 0.103, bullet: 0.02, nose: 'grenade', rim: true, kg: 0.23, hull: 'alloy', box: [3, 2] },
  musket:       { label: 'Paper cartridge and ball', case: 0.052, base: 0.0092, mouth: 0.0092, shoulder: 1, total: 0.062, bullet: 0.0086, nose: 'ball', kg: 0.038, hull: 'paper', box: [5, 2] },
};
