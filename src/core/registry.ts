/** Catalogues. Weapon and attachment files register themselves here; catalog.ts imports them all. */
import type { AttachmentDef, WeaponDef } from './types';
export const WEAPONS: Record<string, WeaponDef> = {};
export const ATTACHMENTS: Record<string, AttachmentDef> = {};
export const weapon = (d: WeaponDef) => { if (WEAPONS[d.id]) throw new Error('Weapon twice: ' + d.id); WEAPONS[d.id] = d; };
export const attachment = (d: AttachmentDef) => { if (ATTACHMENTS[d.id]) throw new Error('Attachment twice: ' + d.id); ATTACHMENTS[d.id] = d; };
/** shorthand for a slider */
export const slider = (id: string, label: string, min: number, max: number, def: number, unit?: 'mm' | 'x' | '°', step?: number) => ({ id, label, min, max, def, unit, step });
/** shorthand for a choice; the value is the index */
export const choice = (id: string, label: string, options: string[], def = 0) => ({ id, label, min: 0, max: options.length - 1, def, step: 1, options });
