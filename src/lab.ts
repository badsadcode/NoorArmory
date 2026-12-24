/** Bench page for the tools/ scripts: renders contact sheets of weapons and attachments. Not part of the app. */
import * as THREE from 'three';
import { bake, bakeInput } from './bake/bake';
import { assemble, assembleAttachment } from './core/assemble';
import { ATTACHMENTS, WEAPONS } from './core/catalog';
import { makeRecipe, randomRecipe } from './core/recipe';
import type { Model, Recipe } from './core/types';
import { posed } from './export/clips';
import { LEVELS, lodModel } from './export/lod';
import { motionOf } from './core/motion';
import { disposeObject, snapshot, Stage, toObject } from './view/stage';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }), stage = new Stage(renderer); renderer.setPixelRatio(1); renderer.setClearColor(0x4a4c51, 1);
export interface Shot { type?: string; style?: string; seed?: number; attachment?: string; host?: Record<string, number>; patch?: Partial<Recipe>; yaw?: number; pitch?: number; roll?: number; label?: string; bare?: boolean; zoom?: [number, number, number, number]; tex?: number; map?: boolean; glass?: boolean; /** 1, 2: a simpler version */ lod?: number; /** moves every part with one of these actions to the end of its travel */ pose?: string[] }
function pose(m: Model, actions: string[]) { m.nodes.forEach(n => { n.matrix = posed(n.matrix, motionOf(m, n).filter(q => actions.includes(q.action) && q.type !== 'stretch').map(q => [q, 1])); n.world = n.parent < 0 ? n.matrix : m.nodes[n.parent].world.clone().multiply(n.matrix); }); }
function sheet(shots: Shot[], cols: number, w: number, h: number) {
  const c = document.createElement('canvas'), rows = Math.ceil(shots.length / cols); c.width = cols * w; c.height = rows * h; const g = c.getContext('2d')!, info: string[] = [];
  shots.forEach((s, i) => {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h; try {
      let m: Model; if (s.attachment) m = assembleAttachment(s.attachment, { type: s.attachment, params: s.patch?.params }, s.host ?? {}, { seed: 1, wear: 0.35, dirt: 0.2, detail: s.patch?.detail ?? 'mid' }, s.glass); else { const r = { ...(s.seed ? randomRecipe(s.seed, s.type, s.style) : makeRecipe(s.type!, s.style)), ...s.patch }; m = s.lod ? lodModel(r, LEVELS[s.lod - 1]) : assemble(r, { bare: s.bare, glass: s.glass }); if (s.pose) pose(m, s.pose); }
      const t0 = performance.now(), b = bake(bakeInput(m), s.tex ?? 1024), ms = performance.now() - t0;
      if (s.map) { const im = new ImageData(new Uint8ClampedArray(b.color), b.size, b.size), q = document.createElement('canvas'); q.width = q.height = b.size; q.getContext('2d')!.putImageData(im, 0, 0); g.drawImage(q, x, y, w, h); }
      else { const o = toObject(b, m.nodes); o.updateMatrixWorld(true); const upright = m.def && !['gun', 'pistol', 'placed'].includes(m.def.hold); snapshot(stage, o, w, h, s.yaw ?? (upright ? 0.35 : -0.35), s.pitch ?? 0.22, 0.94, s.roll ?? (upright ? -Math.PI / 2 : 0), s.zoom && { at: new THREE.Vector3(s.zoom[0], s.zoom[1], s.zoom[2]), width: s.zoom[3] }); g.drawImage(renderer.domElement, x, y); disposeObject(o); }
      g.fillStyle = '#fff'; g.font = '13px sans-serif'; const label = s.label ?? (s.attachment ? ATTACHMENTS[s.attachment].label : `${m.recipe.name}`) + `  ${b.tris} tri`; g.fillText(label, x + 6, y + 16); info.push(`${label} ${ms.toFixed(0)}ms${m.dropped.length ? ' DROPPED ' + m.dropped : ''}`);
    } catch (e) { info.push('ERROR ' + JSON.stringify(s) + ' ' + (e as Error).stack); g.fillStyle = 'red'; g.fillText(String(e), x + 6, y + 30); }
  });
  return { url: c.toDataURL('image/png'), info };
}
// ---------------------------------------------------------------- pictures for the app
interface Thumb { file: string; type?: string; style?: string; attachment?: string }
const thumbList = (): Thumb[] => [...Object.values(WEAPONS).flatMap(d => Object.keys(d.styles).map(s => ({ file: `${d.id}-${s}`, type: d.id, style: s }))), ...Object.keys(ATTACHMENTS).map(a => ({ file: 'a-' + a, attachment: a }))];
/** sizes a mount of that kind really has, so that a pommel or a magazine is drawn at its usual proportions */
function sampleHost(id: string) { for (const d of Object.values(WEAPONS)) for (const s of Object.keys(d.styles)) { const m = assemble(makeRecipe(d.id, s)).mounts.find(x => ATTACHMENTS[id].fits.includes(x.kind) && x.host && (!ATTACHMENTS[id].when || ATTACHMENTS[id].when!(x.host))); if (m) return m.host!; } return {}; }
function draw(t: Thumb, w: number, h: number) {
  const long = t.type && !['gun', 'pistol', 'placed'].includes(WEAPONS[t.type].hold), m = t.attachment ? assembleAttachment(t.attachment, { type: t.attachment }, sampleHost(t.attachment), { seed: 1, wear: 0.3, dirt: 0.1, detail: 'mid' }) : assemble(makeRecipe(t.type!, t.style)), o = toObject(bake(bakeInput(m), 512), m.nodes);
  const down = t.attachment && ATTACHMENTS[t.attachment].gun, behind = t.attachment?.startsWith('butt_') || t.attachment === 'stock_inlay'; // a gun under the barrel is drawn the way it hangs, a cuff from the side its rounds are on
  if (down) o.rotation.z = Math.PI; o.updateMatrixWorld(true); snapshot(stage, o, w, h, long ? 0.35 : behind ? 2.6 : down ? 0.45 : -0.45, 0.25, 0.94, long ? (WEAPONS[t.type!].hold === 'bow' ? 0 : -Math.PI / 4) : 0, t.type && ['Polearms', 'Staves'].includes(WEAPONS[t.type].family) ? { at: new THREE.Vector3(0, new THREE.Box3().setFromObject(o).max.y - 0.26, 0), width: 0.92 } : undefined); disposeObject(o);
}
function thumb(t: Thumb) { renderer.setClearColor(0, 0); draw(t, 384, 240); const c = document.createElement('canvas'); c.width = 192; c.height = 120; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, 192, 120); return c.toDataURL('image/webp', 0.85); }
function icon() { renderer.setClearColor(0, 0); draw({ file: '', type: 'sword', style: 'longsword' }, 1024, 1024); const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; const f = g.createLinearGradient(0, 0, 512, 512); f.addColorStop(0, '#3b4652'); f.addColorStop(1, '#171b20'); g.fillStyle = f; g.beginPath(); g.roundRect(16, 16, 480, 480, 96); g.fill(); g.drawImage(renderer.domElement, 36, 36, 440, 440); return c.toDataURL('image/png'); }
Object.assign(window, { thumbList, thumb, icon, sheet, WEAPONS, ATTACHMENTS, ready: true });
