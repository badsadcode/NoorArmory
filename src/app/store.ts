/** App state. The recipe is the document; every change goes through edit(), so undo, autosave and the view follow by themselves. */
import { create } from 'zustand';
import { assemble } from '../core/assemble';
import { ageOf, makeRecipe, randomRecipe, readRecipe, restyle } from '../core/recipe';
import type { Model, Recipe } from '../core/types';
import { platform, type Picked } from './platform';

export interface Mine { id: string; thumb: string; recipe: Recipe }
export interface State {
  recipe: Recipe; model: Model; past: Recipe[]; future: Recipe[];
  file: string | null; dirty: boolean;
  tab: 'shape' | 'fit' | 'look'; mount: string | null;       // open tab of the inspector, selected mount path
  look: string; quality: 1024 | 2048; mine: Mine[];
  info: { tris: number; size: [number, number, number] } | null; busy: boolean;
  dialog: 'export' | 'keys' | null; toast: { text: string; error?: boolean; action?: { label: string; run: () => void } } | null;
}
const first = makeRecipe('rifle_modern', 'carbine');
export const useStore = create<State>()(() => ({ recipe: first, model: assemble(first), past: [], future: [], file: null, dirty: false, tab: 'shape', mount: null, look: 'studio', quality: 1024, mine: [], info: null, busy: true, dialog: null, toast: null }));
export const get = useStore.getState, set = useStore.setState;
const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

let toastTimer = 0;
export function toast(text: string, o: { error?: boolean; action?: { label: string; run: () => void } } = {}) { clearTimeout(toastTimer); set({ toast: { text, ...o } }); toastTimer = window.setTimeout(() => set({ toast: null }), o.error ? 9000 : 5000); }

const show = (recipe: Recipe): Partial<State> => { const model = assemble(recipe), m = get().mount; return { recipe, model, mount: m && model.mounts.some(x => x.path === m) ? m : null }; };
let lastKey = '', lastAt = 0;
/** `key`: edits with the same key in quick succession (a dragged slider) become one undo step */
export function edit(fn: (r: Recipe) => void, key = '') {
  const s = get(), r = copy(s.recipe); fn(r); if (JSON.stringify(r) === JSON.stringify(s.recipe)) return;
  const now = Date.now(), same = key !== '' && key === lastKey && now - lastAt < 900; lastKey = key; lastAt = now;
  try { set({ ...show(r), past: same ? s.past : [...s.past.slice(-199), s.recipe], future: [], dirty: true }); } catch (e) { console.error(e); toast('That change did not work: ' + (e as Error).message, { error: true }); }
}
export const replace = (r: Recipe) => edit(x => { for (const k of Object.keys(x)) delete (x as unknown as Record<string, unknown>)[k]; Object.assign(x, copy(r)); });
export function undo() { const s = get(), r = s.past.at(-1); if (!r) return; lastKey = ''; set({ ...show(r), past: s.past.slice(0, -1), future: [s.recipe, ...s.future], dirty: true }); }
export function redo() { const s = get(), r = s.future[0]; if (!r) return; lastKey = ''; set({ ...show(r), past: [...s.past, s.recipe], future: s.future.slice(1), dirty: true }); }

/** picking the type that is already open only changes its style and keeps the attachments that still fit */
export const choose = (type: string, style: string) => { const r = get().recipe; replace(r.type === type && r.style !== style ? restyle(r, style) : { ...makeRecipe(type, style, r.seed), ...ageOf(r) }); };
const dice = () => Math.floor(Math.random() * 1e6) + 1;
export const surprise = () => replace(randomRecipe(dice()));
export const vary = () => { const r = get().recipe, n = randomRecipe(dice(), r.type, r.style); replace({ ...n, ...ageOf(r), detail: r.detail }); };

// ---------------------------------------------------------------- files
const text = (r: Recipe) => new TextEncoder().encode(JSON.stringify(r, null, 2)), base = (p: string) => p.split(/[\\/]/).pop()!;
function load(f: Picked) {
  try { const { recipe, notes } = readRecipe(new TextDecoder().decode(f.bytes)); set({ ...show(recipe), past: [], future: [], file: f.path.endsWith('.armory') ? f.path : null /* never save over an exported recipe: its manifest holds a checksum */, dirty: false, mount: null }); toast(notes.length ? notes.join(' ') : `Opened ${f.name}`, { error: notes.length > 0 }); }
  catch (e) { toast(`${f.name} could not be opened. ${(e as Error).message}`, { error: true }); }
}
const guard = (then: () => void) => { if (!get().dirty) return then(); toast('This weapon has unsaved changes.', { action: { label: 'Go on without saving', run: then } }); };
export const open = () => guard(() => void platform.open().then(f => { if (f) load(f); }));
export async function save(as = false): Promise<boolean> {
  const { recipe, file } = get(); try { const p = await platform.save(as ? null : file, file ? base(file) : recipe.name.replace(/[^\w -]/g, '') + '.armory', text(recipe)); if (!p) return false; if (get().recipe === recipe) set({ dirty: false }); set({ file: p }); toast('Saved ' + base(p)); return true; } catch (e) { toast('Saving failed: ' + (e as Error).message, { error: true }); return false; }
}
export const fresh = () => guard(() => { const r = get().recipe; set({ ...show(makeRecipe(r.type, r.style)), past: [], future: [], file: null, dirty: false, mount: null }); });

const keepMine = (mine: Mine[]) => { set({ mine }); void platform.set('mine', JSON.stringify(mine)); };
export const addMine = (thumb: string) => { keepMine([{ id: Date.now().toString(36), thumb, recipe: copy(get().recipe) }, ...get().mine]); toast('Added to My weapons'); };
export const removeMine = (id: string) => { const old = get().mine; keepMine(old.filter(m => m.id !== id)); toast('Removed from My weapons', { action: { label: 'Undo', run: () => keepMine(old) } }); };

const autosave = () => { const { recipe, file, dirty, look, quality } = get(); return platform.set('autosave', JSON.stringify({ recipe, file, dirty, look, quality })); };
export async function start() {
  const [a, m, f] = await Promise.all([platform.get('autosave'), platform.get('mine'), platform.startFile()]);
  try { if (m) set({ mine: (JSON.parse(m) as Mine[]).flatMap(x => { try { return [{ ...x, recipe: readRecipe(JSON.stringify(x.recipe)).recipe }]; } catch { return []; } }) }); } catch { /* a damaged list is not worth a failed start */ }
  try { if (a) { const x = JSON.parse(a); set({ ...show(readRecipe(JSON.stringify(x.recipe)).recipe), file: x.file ?? null, dirty: !!x.dirty, look: x.look ?? 'studio', quality: x.quality === 2048 ? 2048 : 1024 }); } } catch (e) { console.warn('autosave ignored', e); }
  if (f) load(f);
  let t = 0; useStore.subscribe((s, o) => { if (s.recipe !== o.recipe || s.dirty !== o.dirty || s.file !== o.file || s.look !== o.look || s.quality !== o.quality) { clearTimeout(t); t = window.setTimeout(() => void autosave(), 400); platform.title(s.file ? base(s.file).replace(/\.armory$/, '') : s.recipe.name, s.dirty); } });
  platform.title(get().recipe.name, get().dirty); platform.onFile(f => guard(() => load(f)));
  platform.onClose(async wantSave => { if (wantSave && !(await save())) return; await autosave().catch(() => {}); platform.close(); });
}
