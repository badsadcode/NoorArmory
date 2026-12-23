/** Baking off the main thread. One worker for the view, where only the newest request matters, and one for exports. */
import type { Baked, BakeInput } from '../bake/bake';
class Lane {
  private w = new Worker(new URL('../bake/worker.ts', import.meta.url), { type: 'module' }); private n = 0; private wait = new Map<number, { ok: (b: Baked) => void; no: (e: Error) => void }>();
  constructor() {
    this.w.onmessage = e => { const q = this.wait.get(e.data.id); this.wait.delete(e.data.id); e.data.error ? q?.no(new Error(e.data.error)) : q?.ok(e.data.baked); };
    this.w.onerror = e => { for (const q of this.wait.values()) q.no(new Error(e.message || 'The texture painter stopped')); this.wait.clear(); };
  }
  run(input: BakeInput, size: number) { return new Promise<Baked>((ok, no) => { const id = ++this.n; this.wait.set(id, { ok, no }); this.w.postMessage({ id, input, size }); }); }
}
let view: Lane | undefined, files: Lane | undefined;
let busy = false, next: (() => void) | undefined;
/** returns null when a newer request overtook this one before it started */
export function bakeForView(input: BakeInput, size: number): Promise<Baked | null> {
  return new Promise((ok, no) => {
    const go = () => { busy = true; (view ??= new Lane()).run(input, size).then(ok, no).finally(() => { busy = false; const n = next; next = undefined; n?.(); }); };
    if (!busy) return go(); const old = skip; next = go; skip = () => ok(null); old?.();
  });
}
let skip: (() => void) | undefined;
export const bakeForExport = (input: BakeInput, size: number) => (files ??= new Lane()).run(input, size);
