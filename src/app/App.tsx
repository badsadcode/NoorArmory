import { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, Download, FolderOpen, Focus, Keyboard, Plus, Redo2, Save, Search, Shuffle, Star, TriangleAlert, Trash2, Undo2, X } from 'lucide-react';
import { attachmentMats, attachmentParams, optionsFor, styleOf, weaponMats, weaponParams } from '../core/assemble';
import { ATTACHMENTS, WEAPONS } from '../core/catalog';
import { carryPose } from '../core/carry';
import { bodies, bodyAt, carries, clashes, shared, SHARED } from '../core/clash';
import { ERAS, type AttachmentInst, type Era, type Family, type MatInst, type Recipe } from '../core/types';
import { DEFAULT_EXPORT, exportFiles, holdOf, pivotOf, type ExportOptions } from '../export/exporter';
import { worn } from '../core/recipe';
import { LOOKS } from '../view/stage';
import { bakeForExport } from './baker';
import { isDesktop, platform } from './platform';
import { addMine, choose, edit, fresh, get, open, redo, removeMine, replace, save, set, surprise, toast, undo, useStore, vary } from './store';
import { MaterialRow, Modal, ParamList, Section, Slider, thumb, Toggle } from './ui';
import { view, Viewport } from './Viewport';

const FAMILIES: Family[] = ['Handguns', 'Long guns', 'Knives', 'Swords', 'Axes & blunt', 'Polearms', 'Bows', 'Crossbows', 'Staves', 'Throwables', 'Stationary', 'Ammunition'];
const CARDS = Object.values(WEAPONS).flatMap(d => Object.entries(d.styles).map(([style, s]) => ({ type: d.id, style, label: s.label, era: s.era, family: d.family, find: `${s.label} ${d.label} ${d.family} ${d.tags} ${ERAS[s.era]}`.toLowerCase() })));

function Library() {
  const { recipe, mine } = useStore(), [q, setQ] = useState(''), [fam, setFam] = useState<Family | 'mine' | ''>(''), [era, setEra] = useState<Era | ''>('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), list = CARDS.filter(c => (!fam || c.family === fam) && (!era || c.era === era) && words.every(w => c.find.includes(w)));
  return <aside className="panel" aria-label="Library">
    <div className="pad"><label className="search"><Search size={14} /><input type="text" placeholder="Search weapons" value={q} onChange={e => setQ(e.target.value)} />{q && <button className="ib sm" aria-label="Clear search" onClick={() => setQ('')}><X size={13} /></button>}</label>
      <div className="two"><select aria-label="Family" value={fam} onChange={e => setFam(e.target.value as Family)}><option value="">All families</option>{FAMILIES.map(f => <option key={f}>{f}</option>)}<option value="mine">My weapons ({mine.length})</option></select>
        <select aria-label="Era" value={era} disabled={fam === 'mine'} onChange={e => setEra(e.target.value as Era)}><option value="">All eras</option>{Object.entries(ERAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></div>
    <div className="scroll">{fam === 'mine' ? <div className="grid">{mine.map(m => <div className="card" key={m.id}><button onClick={() => replace(m.recipe)}><img src={m.thumb} alt="" /><b>{m.recipe.name}</b></button><button className="del" aria-label={`Remove ${m.recipe.name}`} title="Remove" onClick={() => removeMine(m.id)}><Trash2 size={13} /></button></div>)}{!mine.length && <p className="empty">Nothing here yet. The star above the 3D view adds the current weapon.</p>}</div>
      : FAMILIES.map(f => { const l = list.filter(c => c.family === f); return l.length > 0 && <div key={f}><h4>{f}</h4><div className="grid">{l.map(c => <div className={'card' + (recipe.type === c.type && recipe.style === c.style ? ' on' : '')} key={c.type + c.style}><button title={`${c.label}, ${ERAS[c.era]}`} onClick={() => choose(c.type, c.style)}><img src={thumb(`${c.type}-${c.style}`)} alt="" loading="lazy" /><b>{c.label}</b></button></div>)}</div></div>; })}
      {fam !== 'mine' && !list.length && <p className="empty">No weapon matches. <button className="lnk" onClick={() => { setQ(''); setFam(''); setEra(''); }}>Show all</button></p>}</div>
  </aside>;
}
const withMat = (o: Record<string, MatInst>, k: string, m?: MatInst) => { if (m) o[k] = m; else delete o[k]; };

function Shape() {
  const { recipe: r } = useStore(), d = WEAPONS[r.type], base = weaponParams(d, { style: r.style, params: {} });
  return <><Section title={d.label} right={<button className="btn small" title="New proportions and attachments, same style" onClick={vary}><Shuffle size={13} />Vary</button>}>
    <label className="fld"><span>Style</span><select value={r.style} onChange={e => choose(r.type, e.target.value)}>{Object.entries(d.styles).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
    <ParamList defs={d.params} values={weaponParams(d, r)} base={base} onChange={(id, v) => edit(x => { if (v === undefined) delete x.params[id]; else x.params[id] = v; }, 'p-' + id)} />
    {Object.keys(r.params).length > 0 && <button className="lnk" onClick={() => edit(x => { x.params = {}; })}>Reset shape to {styleOf(d, r.style).label}</button>}</Section>
    <Section title="Model"><label className="fld"><span>Detail</span><select value={r.detail} onChange={e => edit(x => { x.detail = e.target.value as Recipe['detail']; })}><option value="low">Low, for crowds</option><option value="mid">Medium</option><option value="high">High, for close-ups</option></select></label>
      <label className="fld"><span>Seed</span><span className="seed"><input type="text" inputMode="numeric" value={r.seed} onChange={e => { const n = parseInt(e.target.value.replace(/\D/g, '') || '0'); edit(x => { x.seed = Math.min(n, 4294967295); }, 'seed'); }} /><button className="ib" title="New wear pattern and grain" aria-label="New seed" onClick={() => edit(x => { x.seed = Math.floor(Math.random() * 1e6) + 1; })}><Dices size={15} /></button></span></label></Section></>;
}
function Fit() {
  const { recipe: r, model, mount } = useStore(), d = WEAPONS[r.type], m = model.mounts.find(x => x.path === mount), [q, setQ] = useState('');
  const on = (path: string) => { const x = model.mounts.find(k => k.path === path)!; return `${ATTACHMENTS[x.item!.type].label} (${x.label})`; };
  const hits = useMemo(() => clashes(model), [model]), hitBy = (path: string) => [...new Set(hits.flatMap(h => (h.a === path ? [h.b] : h.b === path ? [h.a] : [])))].map(on);
  /** for every choice on the open mount: what it would run through */
  const against = useMemo(() => {
    const out = new Map<string, string[]>(); if (!m) return out; const there = [...bodies(model)].filter(([p]) => !carries(p, m.path));
    for (const o of optionsFor(m, d, r.style)) { const b = bodyAt(m, m.item?.type === o.id ? m.item : { type: o.id, slide: m.item?.slide ?? 0.5 }, r), l = there.filter(([, x]) => shared(b, x) > SHARED).map(([p]) => on(p)); if (l.length) out.set(o.id, l); } return out;
  }, [model, m]);
  if (!m) return <Section title="Attachments"><p className="hint">{model.mounts.length ? 'Pick a mount here or in the 3D view.' : 'This weapon has no mounts.'}</p>{hits.length > 0 && <div className="warn">{hits.map(h => <p key={h.a + h.b}>{on(h.a)} and {on(h.b)} run through each other.</p>)}</div>}<div className="list">{model.mounts.map(x => <button key={x.path} style={{ paddingLeft: 8 + (x.path.split('/').length - 1) * 14 }} onClick={() => set({ mount: x.path })}>{x.item ? <img src={thumb('a-' + x.item.type)} alt="" /> : <i><Plus size={14} /></i>}<span>{x.label}<small>{x.item ? ATTACHMENTS[x.item.type].label : 'Empty'}</small></span>{hitBy(x.path).length > 0 && <TriangleAlert className="clash" size={15} aria-label={'Runs through: ' + hitBy(x.path).join(', ')} />}</button>)}</div>
    {model.dropped.length > 0 && <p className="hint">Waiting for a mount that this shape does not have: {model.dropped.map(k => ATTACHMENTS[r.attachments[k]?.type]?.label ?? k).join(', ')}. <button className="lnk" onClick={() => edit(x => { for (const k of model.dropped) delete x.attachments[k]; })}>Remove</button></p>}
    {Object.keys(r.attachments).length > 0 && <button className="lnk" onClick={() => edit(x => { x.attachments = {}; })}>Take everything off</button>}</Section>;
  const a = m.item ? ATTACHMENTS[m.item.type] : null, opts = optionsFor(m, d, r.style).filter(o => o.label.toLowerCase().includes(q.toLowerCase()));
  const groups = [...new Set(opts.map(o => o.group))], card = (o: typeof opts[number]) => <div key={o.id} className={'card' + (m.item?.type === o.id ? ' on' : '')}><button title={o.label + (against.has(o.id) ? `. Runs through: ${against.get(o.id)!.join(', ')}` : '')} onClick={() => { if (m.item?.type !== o.id) edit(x => { x.attachments[m.path] = { type: o.id, slide: m.item?.slide ?? 0.5 }; }); }}><img src={thumb('a-' + o.id)} alt="" loading="lazy" />{against.has(o.id) && <TriangleAlert className="clash" size={14} aria-label={'Runs through: ' + against.get(o.id)!.join(', ')} />}<b>{o.label}</b></button></div>;
  const up = (fn: (i: AttachmentInst) => void, key = '') => edit(x => fn(x.attachments[m.path]), key && `${m.path}-${key}`), off = () => edit(x => { for (const k of Object.keys(x.attachments)) if (k === m.path || k.startsWith(m.path + '/')) delete x.attachments[k]; });
  return <><Section title={m.label} right={<button className="lnk" onClick={() => set({ mount: null })}>All mounts</button>}>
    {opts.length > 8 || q ? <label className="search"><Search size={14} /><input type="text" placeholder="Search attachments" value={q} onChange={e => setQ(e.target.value)} /></label> : null}
    <div className="grid three"><div className={'card' + (m.item ? '' : ' on')}><button onClick={off}><span className="none"><X size={18} /></span><b>Nothing</b></button></div>{groups.length < 2 && opts.map(card)}</div>
    {groups.length > 1 && groups.map(g => <div key={g}><h4>{g}</h4><div className="grid three">{opts.filter(o => o.group === g).map(card)}</div></div>)}</Section>
    {a && m.item && <Section title={a.label} right={<button className="ib" title="Look closer" aria-label="Look closer" onClick={() => view?.frame(m.path)}><Focus size={15} /></button>}>
      {hitBy(m.path).length > 0 && <div className="warn"><p>Runs through: {hitBy(m.path).join(', ')}.{m.range ? ' Moving one of them may help.' : ''}</p></div>}
      {m.range && m.range[1] - m.range[0] > 0.012 && <Slider def={{ label: 'Position', min: 0, max: 1 }} value={m.item.slide ?? 0.5} base={0.5} onChange={v => up(i => { i.slide = v ?? 0.5; }, 'slide')} />}
      <ParamList defs={a.params} values={attachmentParams(a, m.item)} base={attachmentParams(a, { type: a.id })} onChange={(id, v) => up(i => { i.params ??= {}; if (v === undefined) delete i.params[id]; else i.params[id] = v; }, id)} />
      {Object.entries(attachmentMats(a, m.item)).map(([k, v]) => a.slots[k] && <MaterialRow key={k} label={a.slots[k].label} value={v} changed={!!m.item!.mats?.[k]} onChange={(x, drag) => up(i => withMat((i.mats ??= {}), k, x), drag ? 'mat-' + k : '')} />)}
      <button className="btn" onClick={off}><Trash2 size={13} />Take off</button></Section>}</>;
}
function Look() {
  const { recipe: r } = useStore(), d = WEAPONS[r.type], mats = weaponMats(d, r);
  return <><Section title="Materials">{Object.entries(d.slots).map(([k, s]) => <MaterialRow key={k} label={s.label} value={mats[k]} changed={!!r.mats[k]} onChange={(m, drag) => edit(x => withMat(x.mats, k, m), drag ? 'mat-' + k : '')} />)}</Section>
    <Section title="Use and age"><Slider def={{ label: 'Worn', min: 0, max: 1 }} value={r.wear} base={0.35} onChange={v => edit(x => { Object.assign(x, worn(v ?? 0.35)); }, 'worn')} /><p className="hint">Sets the three below together. It stays when you pick another weapon, so a whole set can look equally old.</p>
      <Slider def={{ label: 'Wear', min: 0, max: 1 }} value={r.wear} base={0.35} onChange={v => edit(x => { x.wear = v ?? 0.35; }, 'wear')} /><Slider def={{ label: 'Dirt', min: 0, max: 1 }} value={r.dirt} base={0.2} onChange={v => edit(x => { x.dirt = v ?? 0.2; }, 'dirt')} /><Slider def={{ label: 'Rust', min: 0, max: 1 }} value={r.rust ?? 0} base={0} onChange={v => edit(x => { if (v) x.rust = v; else delete x.rust; }, 'rust')} /><p className="hint">Attachments have their own materials, on the Attachments tab.</p></Section></>;
}
const SOCKET: Record<string, string> = { ground: 'ground', hand_r_socket: 'right hand', hand_l_socket: 'left hand', back_socket: 'back', back_l_socket: 'back, other shoulder', hip_l_socket: 'left hip', hip_r_socket: 'right hip' };
function Export() {
  const { recipe, model, info } = useStore(), [o, setO] = useState<ExportOptions>({ ...DEFAULT_EXPORT, name: recipe.name }), [run, setRun] = useState<{ label: string; done: number } | null>(null), put = (x: Partial<ExportOptions>) => setO({ ...o, ...x }), any = Object.keys(recipe.attachments).length > model.dropped.length;
  const len = info ? Math.max(...info.size) : 1, poses = useMemo(() => model.def.carry.map(s => [s, carryPose(s, model.def.hold, len)] as const), [model, len]);
  const placed = model.def.hold === 'placed', stop = useRef(false), STOP = 'stopped', go = async () => { const dir = await platform.folder(); if (dir === null) return; stop.current = false; setRun({ label: 'Starting', done: 0 }); try { const files = await exportFiles(recipe, o, bakeForExport, (label, done) => { if (stop.current) throw new Error(STOP); setRun({ label, done }); }); setRun({ label: 'Writing files', done: 1 }); const p = await platform.exportFiles(dir, files); setRun(null); if (p) { set({ dialog: null }); toast(`Exported ${files.length === 1 ? files[0].path : files.length + ' files'}`, isDesktop ? { action: { label: 'Show in folder', run: () => platform.reveal(p) } } : {}); } } catch (e) { setRun(null); if (stop.current) toast('Export stopped. Nothing was written.'); else toast('Export failed: ' + (e as Error).message, { error: true }); } };
  return <Modal title="Export" onClose={() => { if (!run) set({ dialog: null }); }}><div className="ex"><div>
    <label className="fld"><span>Name</span><input type="text" value={o.name} onChange={e => put({ name: e.target.value })} /></label>
    <label className="fld"><span>Texture</span><select value={o.texture} onChange={e => put({ texture: +e.target.value as ExportOptions['texture'] })}>{[512, 1024, 2048, 4096].map(t => <option key={t} value={t}>{t} × {t}</option>)}</select></label>
    <Toggle label="Complete weapon" hint="One GLB with everything on it. This is the one for AvatarLab." value={o.complete} onChange={v => put({ complete: v })} />
    <Toggle label="Separate attachments" hint={any ? 'The bare weapon plus one GLB per attachment, with the mounts as named nodes.' : 'Nothing is attached, so this only adds the bare weapon.'} value={o.kit} onChange={v => put({ kit: v })} />
    <Toggle label="Every attachment that fits" hint="For games where the player customises the weapon: every part that fits, and a list of what goes where and what gets in the way. Guns can take over 100 files and a few minutes." value={o.choices} onChange={v => put({ choices: v })} />
    <Toggle label="Keep moving parts apart" hint={placed ? 'Always on for stationary guns: turn the nodes traverse and elevate to aim.' : 'Slide, bolt, trigger, magazine and so on as their own nodes, for animation. Leave off for AvatarLab.'} value={o.parts || placed} onChange={v => put({ parts: v, clips: (v || placed) && o.clips })} />
    <Toggle label="Animations" hint="Fire, Cycle and Reload clips, where the weapon has them. Turns on separate moving parts." value={o.clips} onChange={v => put({ clips: v, parts: v || o.parts })} />
    <Toggle label="Clear glass" hint="See-through sights, scopes you can look through and glass bottles, as a second material. Leave off for AvatarLab." value={o.glass} onChange={v => put({ glass: v })} />
    <Toggle label="Simpler versions" hint="Two extra GLBs with far fewer triangles, for weapons on the ground or far away." value={o.lods} onChange={v => put({ lods: v })} />
    <Toggle label="Noor Interchange files" hint="The .noor.json manifest and the recipe with its seed. NoorArmory can open the recipe again." value={o.manifest} onChange={v => put({ manifest: v })} /></div>
    <div className="av">{placed ? <><h3>In a game</h3><p>It stands on the ground and nobody carries it, so it is not gear for AvatarLab. Characters stand at <b>stand_point</b> or sit at <b>seat_point</b> and put their hands on <b>hand_l_grip</b> and <b>hand_r_grip</b>, where the gun has them.</p></> : <><h3>In AvatarLab</h3><p>Import it as rigid gear on the <b>{SOCKET[model.def.socket]}</b> ({model.def.socket}) and keep its own origin. Hold: <b>{holdOf(model)}</b>.</p></>}{poses.length > 0 && <><p>To carry it instead, pick the socket and type in:</p><table><thead><tr><th /><th>Offset (m)</th><th>Rotation (°)</th></tr></thead><tbody>{poses.map(([s, p]) => <tr key={s}><td>{SOCKET[s]}</td><td>{p.offset.map(n => +n.toFixed(3)).join(', ')}</td><td>{p.rot.map(n => Math.round(n)).join(', ')}</td></tr>)}</tbody></table></>}
      {info && <p className="hint">{info.tris.toLocaleString('en-GB')} triangles, {(len * 100).toFixed(0)} cm long. The origin is {({ grip: 'the middle of the grip', bottom: 'the middle of the underside', ground: 'on the ground, under the point it turns on', mount: 'the top, where it goes into the weapon' })[pivotOf(recipe.type)]}; +Y is up, +Z points at the target.</p>}</div></div>
    <footer>{run ? <div className="prog"><span>{run.label}</span><i><b style={{ width: Math.max(5, run.done * 100) + '%' }} /></i><button className="btn" disabled={run.done >= 1} onClick={() => { stop.current = true; }}>Stop</button></div> : <><button className="btn" onClick={() => set({ dialog: null })}>Cancel</button><button className="btn primary" disabled={!o.complete && !o.kit && !o.choices} onClick={() => void go()}><Download size={14} />Export</button></>}</footer></Modal>;
}
const KEYS: [string, string][] = [['Drag', 'Turn the view'], ['Right-drag', 'Move the view'], ['Wheel', 'Zoom towards the pointer'], ['Click a part', 'Select that attachment'], ['F', 'Fit the weapon, or the selected attachment, to the view'], ['R', 'Vary this weapon'], ['Del', 'Take the selected attachment off'], ['Esc', 'Back to all mounts'], ['Ctrl+Z, Ctrl+Shift+Z', 'Undo, redo'], ['Ctrl+S, Ctrl+Shift+S', 'Save, save as'], ['Ctrl+O, Ctrl+E', 'Open, export'], ['Double-click a slider', "Back to the style's value"]];
const command: Record<string, () => void> = { new: fresh, open, save: () => void save(), saveAs: () => void save(true), export: () => set({ dialog: 'export' }), undo, redo, keys: () => set({ dialog: 'keys' }) };

export function App() {
  const s = useStore();
  useEffect(() => {
    platform.onMenu(c => { const a = document.activeElement; if ((c === 'undo' || c === 'redo') && a instanceof HTMLInputElement && a.type === 'text') { document.execCommand(c); return; } if (!get().dialog || c === 'undo') command[c]?.(); });
    const key = (e: KeyboardEvent) => {
      if (get().dialog) return; const t = e.target as HTMLElement, typing = (t instanceof HTMLInputElement && t.type === 'text') || t instanceof HTMLSelectElement, k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) { const c = k === 'z' ? (e.shiftKey ? 'redo' : 'undo') : k === 'y' ? 'redo' : k === 's' ? (e.shiftKey ? 'saveAs' : 'save') : ({ o: 'open', e: 'export', n: 'new' } as Record<string, string>)[k]; if (!c || (typing && (c === 'undo' || c === 'redo'))) return; e.preventDefault(); command[c](); return; }
      if (typing || e.altKey) return; const { mount, recipe } = get();
      if (k === 'f') view?.frame(mount); else if (k === 'r') vary(); else if (k === 'escape') set({ mount: null }); else if (k === 'delete' && mount && recipe.attachments[mount]) edit(x => { for (const p of Object.keys(x.attachments)) if (p === mount || p.startsWith(mount + '/')) delete x.attachments[p]; });
    }; addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  const count = s.model.mounts.filter(m => m.item).length;
  return <><header className="top"><b className="brand">NoorArmory</b><input type="text" className="name" aria-label="Weapon name" value={s.recipe.name} onChange={e => edit(x => { x.name = e.target.value.slice(0, 80); }, 'name')} />{s.dirty && <span className="unsaved">Unsaved</span>}
    <button className="ib" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!s.past.length} onClick={undo}><Undo2 size={16} /></button><button className="ib" title="Redo (Ctrl+Shift+Z)" aria-label="Redo" disabled={!s.future.length} onClick={redo}><Redo2 size={16} /></button><span className="grow" />
    <button className="btn" title="Any weapon, any era" onClick={surprise}><Dices size={15} />Surprise me</button><button className="btn" onClick={open}><FolderOpen size={15} />Open</button><button className="btn" onClick={() => void save()}><Save size={15} />Save</button><button className="btn primary" onClick={() => set({ dialog: 'export' })}><Download size={15} />Export</button></header>
    <main><Library /><div className="stage"><Viewport />
      <div className="ov left"><select aria-label="Lighting" value={s.look} onChange={e => set({ look: e.target.value })}>{Object.entries(LOOKS).map(([k, l]) => <option key={k} value={k}>{l.label}</option>)}</select><select aria-label="Texture quality in the view" value={s.quality} onChange={e => set({ quality: +e.target.value as 1024 | 2048 })}><option value={1024}>Normal texture</option><option value={2048}>Sharp texture</option></select></div>
      <div className="ov right"><button className="ib" title="Fit to view (F)" aria-label="Fit to view" onClick={() => view?.frame(null)}><Focus size={16} /></button><button className="ib" title="Add to My weapons" aria-label="Add to My weapons" disabled={s.busy} onClick={() => { const p = view?.picture(); if (p) addMine(p); }}><Star size={16} /></button><button className="ib" title="Shortcuts" aria-label="Shortcuts" onClick={() => set({ dialog: 'keys' })}><Keyboard size={16} /></button></div>
      <div className="status">{s.busy ? 'Painting…' : s.info && `${s.info.tris.toLocaleString('en-GB')} triangles, ${(Math.max(...s.info.size) * 100).toFixed(0)} cm`}</div></div>
      <aside className="insp" aria-label="Settings"><div className="tabs" role="tablist">{([['shape', 'Shape'], ['fit', `Attachments ${count}/${s.model.mounts.length}`], ['look', 'Materials']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={s.tab === k} className={s.tab === k ? 'on' : ''} onClick={() => set({ tab: k })}>{l}</button>)}</div><div className="scroll">{s.tab === 'shape' ? <Shape /> : s.tab === 'fit' ? <Fit key={s.mount ?? ''} /> : <Look />}</div></aside></main>
    {s.dialog === 'export' && <Export />}{s.dialog === 'keys' && <Modal title="Shortcuts" onClose={() => set({ dialog: null })}><dl className="keys">{KEYS.map(([k, d]) => <div key={k}><dt>{k}</dt><dd>{d}</dd></div>)}</dl></Modal>}
    {s.toast && <div className={'toast' + (s.toast.error ? ' error' : '')} role="status"><span>{s.toast.text}</span>{s.toast.action && <button className="lnk" onClick={() => { const r = s.toast!.action!.run; set({ toast: null }); r(); }}>{s.toast.action.label}</button>}<button className="ib sm" aria-label="Dismiss" onClick={() => set({ toast: null })}><X size={13} /></button></div>}</>;
}
