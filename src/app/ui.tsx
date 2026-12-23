/** Small controls shared by the panels. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { MATERIALS, PICKABLE } from '../core/materials';
import type { MatInst, ParamDef } from '../core/types';

const unit = (p: Pick<ParamDef, 'unit' | 'step' | 'max'>) => (p.unit === 'mm' ? { k: 1000, d: p.max < 0.02 ? 1 : 0, s: ' mm' } : p.unit === '°' ? { k: 1, d: 0, s: '°' } : p.unit === 'x' ? { k: 100, d: 0, s: ' %' } : { k: 1, d: p.step && p.step >= 1 ? 0 : 2, s: '' });
/** slider with a number that can be typed; `base` is the value it falls back to */
export function Slider({ def, value, base, onChange }: { def: Pick<ParamDef, 'label' | 'min' | 'max' | 'unit' | 'step'>; value: number; base: number; onChange: (v: number | undefined) => void }) {
  const u = unit(def), show = (v: number) => (v * u.k).toFixed(u.d) + u.s, [text, setText] = useState<string | null>(null), pct = (v: number) => ((v - def.min) / (def.max - def.min)) * 100;
  const put = () => { if (text === null) return; const n = parseFloat(text.replace(',', '.')) / u.k; setText(null); if (Number.isFinite(n)) onChange(Math.min(def.max, Math.max(def.min, n))); };
  const changed = Math.abs(value - base) > (def.max - def.min) * 1e-4;
  return <div className={'sl' + (changed ? ' set' : '')}>
    <span title={def.label}>{def.label}</span>
    <input type="range" aria-label={def.label} min={def.min} max={def.max} step={def.step ?? (def.max - def.min) / 200} value={value} style={{ '--b': pct(value) + '%' } as React.CSSProperties} onChange={e => onChange(+e.target.value)} onDoubleClick={() => onChange(undefined)} />
    <input className="num" aria-label={def.label + ', value'} value={text ?? show(value)} onFocus={e => { setText(show(value)); const t = e.currentTarget; requestAnimationFrame(() => t.select()); }} onChange={e => setText(e.target.value)} onBlur={put} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setText(null); } }} />
    <button className="ib sm" disabled={!changed} title="Back to the style's value" aria-label={`Reset ${def.label}`} onClick={() => onChange(undefined)}><RotateCcw size={12} /></button>
  </div>;
}
export function Choice({ label, options, value, onChange }: { label: string; options: string[]; value: number; onChange: (v: number) => void }) {
  return <label className="fld"><span>{label}</span><select value={Math.round(value)} onChange={e => onChange(+e.target.value)}>{options.map((o, i) => <option key={o} value={i}>{o}</option>)}</select></label>;
}
export function ParamList({ defs, values, base, onChange }: { defs: ParamDef[]; values: Record<string, number>; base: Record<string, number>; onChange: (id: string, v: number | undefined) => void }) {
  return <>{defs.map(d => d.options ? <Choice key={d.id} label={d.label} options={d.options} value={values[d.id]} onChange={v => onChange(d.id, v)} /> : <Slider key={d.id} def={d} value={values[d.id]} base={base[d.id]} onChange={v => onChange(d.id, v)} />)}</>;
}
const GROUPS = [...new Set(PICKABLE.map(k => MATERIALS[k].group))];
/** material type and colour of one slot */
export function MaterialRow({ label, value, changed, onChange }: { label: string; value: MatInst; changed: boolean; onChange: (m: MatInst | undefined, dragging?: boolean) => void }) {
  return <div className={'mt' + (changed ? ' set' : '')}><span title={label}>{label}</span>
    <select aria-label={label + ' material'} value={value.type} onChange={e => onChange({ type: e.target.value, color: MATERIALS[e.target.value].color })}>{!PICKABLE.includes(value.type) && <option value={value.type}>{MATERIALS[value.type].label}</option>}{GROUPS.map(g => <optgroup key={g} label={g}>{PICKABLE.filter(k => MATERIALS[k].group === g).map(k => <option key={k} value={k}>{MATERIALS[k].label}</option>)}</optgroup>)}</select>
    <label className="chip" style={{ background: value.color }} title={value.color}><input type="color" aria-label={label + ' colour'} value={value.color} onChange={e => onChange({ ...value, color: e.target.value }, true)} /></label>
    <button className="ib sm" disabled={!changed} title="Back to the default" aria-label={`Reset ${label}`} onClick={() => onChange(undefined)}><RotateCcw size={12} /></button></div>;
}
export function Section({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) { return <section className="sec"><header><h3>{title}</h3>{right}</header>{children}</section>; }
export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) { return <label className="tog"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /><i /><span>{label}{hint && <small>{hint}</small>}</span></label>; }
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { r.current?.showModal(); }, []);
  return <dialog ref={r} className="modal" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === r.current) onClose(); }}><header><h2>{title}</h2><button className="ib" aria-label="Close" onClick={onClose}>✕</button></header>{children}</dialog>;
}
export const thumb = (file: string) => `./thumbs/${file}.webp`;
