/** npm run examples: writes a few GLB files into examples/ without opening the app */
import fs from 'node:fs';
import { DEFAULT_EXPORT, exportFiles } from '../src/export/exporter';
import { makeRecipe } from '../src/core/recipe';
const list: [string, string][] = process.argv[2] ? process.argv.slice(2).map(a => a.split('/') as [string, string]) : [['rifle_modern', 'carbine'], ['pistol', 'tactical'], ['crossbow', 'modern'], ['sword', 'longsword'], ['knife', 'combat'], ['axe', 'battle'], ['polearm', 'halberd'], ['staff', 'wizard'], ['bow', 'longbow']];
for (const [t, s] of list) for (const f of await exportFiles(makeRecipe(t, s), { ...DEFAULT_EXPORT, texture: 1024, manifest: false })) { fs.mkdirSync('examples', { recursive: true }); fs.writeFileSync('examples/' + f.path, f.bytes); console.log(f.path, (f.bytes.length / 1e6).toFixed(2) + ' MB'); }
