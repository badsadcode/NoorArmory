/** Everything that touches the outside world. The desktop shell provides window.armory; in a plain browser (npm run dev:web) the same calls fall back to downloads. */
import type { OutFile } from '../export/exporter';
export interface Picked { name: string; path: string; bytes: Uint8Array }
type Filter = { name: string; extensions: string[] };
interface Native {
  open(filters: Filter[]): Promise<Picked[]>; save(path: string | null, suggested: string, bytes: Uint8Array, filters: Filter[]): Promise<string | null>;
  folder(): Promise<string | null>; write(folder: string, files: OutFile[]): Promise<string>; reveal(path: string): void;
  get(key: string): Promise<string | null>; set(key: string, value: string): Promise<void>;
  onMenu(fn: (cmd: string) => void): void; onClose(fn: (save: boolean) => void): void; onFile(fn: (f: Picked) => void): void; startFile(): Promise<Picked | null>; close(): void; title(t: string, dirty: boolean): void;
}
declare global { interface Window { armory?: Native } }
const N = typeof window === 'undefined' ? undefined : window.armory, FILTER = [{ name: 'NoorArmory project', extensions: ['armory'] }], OPENS = [{ name: 'NoorArmory project or recipe', extensions: ['armory', 'json'] }];
export const isDesktop = !!N;
const download = (name: string, bytes: Uint8Array) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes as BlobPart])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return name; };
export const platform = {
  async open(): Promise<Picked | null> {
    if (N) return (await N.open(OPENS))[0] ?? null;
    return new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.armory,.json'; i.oncancel = () => ok(null); i.onchange = async () => { const f = i.files?.[0]; ok(f ? { name: f.name, path: '', bytes: new Uint8Array(await f.arrayBuffer()) } : null); }; i.click(); });
  },
  save: async (path: string | null, suggested: string, bytes: Uint8Array) => (N ? N.save(path, suggested, bytes, FILTER) : download(suggested, bytes)),
  /** where to export to; null = cancelled. A browser has no folders and saves downloads instead. */
  folder: async (): Promise<string | null> => (N ? N.folder() : ''),
  async exportFiles(dir: string, files: OutFile[]): Promise<string | null> { if (N) return N.write(dir, files); for (const f of files) download(f.path.split('/').pop()!, f.bytes); return files[0]?.path ?? null; },
  reveal(path: string) { N?.reveal(path); },
  get: async (key: string) => { if (N) return N.get(key); try { return localStorage.getItem('armory-' + key); } catch { return null; } },
  set: async (key: string, value: string) => { if (N) return N.set(key, value); try { localStorage.setItem('armory-' + key, value); } catch { /* the browser refuses storage: nothing is remembered */ } },
  onMenu(fn: (cmd: string) => void) { N?.onMenu(fn); }, onClose(fn: (save: boolean) => void) { N?.onClose(fn); }, onFile(fn: (f: Picked) => void) { N?.onFile(fn); }, startFile: () => (N ? N.startFile() : Promise.resolve(null)), close() { N?.close(); },
  title(t: string, dirty: boolean) { if (N) N.title(t, dirty); else document.title = `${dirty ? '• ' : ''}${t} – NoorArmory`; },
};
