/**
 * "Every attachment that fits" for several weapons at once, without opening the app:
 *   npx tsx tools/choices.ts <folder> <type/style> [<type/style> ...] [--texture=1024]
 * Writes one folder per weapon; src/export/choices.ts explains what is in it.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { WEAPONS } from '../src/core/catalog';
import { makeRecipe } from '../src/core/recipe';
import { DEFAULT_EXPORT, exportFiles, type ExportOptions } from '../src/export/exporter';

const args = process.argv.slice(2), size = +(args.find(a => a.startsWith('--texture='))?.slice(10) ?? 1024), [dir, ...which] = args.filter(a => !a.startsWith('--'));
if (!dir || !which.length) { console.log('npx tsx tools/choices.ts <folder> rifle_modern/recon pistol/tactical ... [--texture=1024]'); process.exit(1); }
for (const w of which) if (!WEAPONS[w.split('/')[0]]?.styles[w.split('/')[1]]) { console.log(`No weapon called ${w}`); process.exit(1); }
for (const w of which) {
  const [type, style] = w.split('/'), files = await exportFiles(makeRecipe(type, style), { ...DEFAULT_EXPORT, name: `${type}_${style}`, texture: size as ExportOptions['texture'], complete: false, choices: true, glass: true });
  for (const f of files) { const p = join(dir, f.path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f.bytes); } console.log(w, files.length, 'files');
}
