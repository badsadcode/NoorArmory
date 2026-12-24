/** The 3D view: follows the model in the store, bakes it in the background and shows mount markers. */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { bakeInput } from '../bake/bake';
import type { Model } from '../core/types';
import { disposeObject, LOOKS, snapshot, Stage, toObject } from '../view/stage';
import { bakeForView } from './baker';
import { get, set, toast, useStore } from './store';

class View {
  renderer: THREE.WebGLRenderer; stage: Stage; cam = new THREE.PerspectiveCamera(28, 1, 0.005, 90); ctl: OrbitControls; obj: THREE.Group | null = null; model: Model | null = null; box = new THREE.Box3(); shownType = '';
  private dirty = true; private idle = 0; private raf = 0; private backdrop: THREE.CanvasTexture | null = null; private off: (() => void)[] = []; private gone = false;
  constructor(private canvas: HTMLCanvasElement, private marks: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); this.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); this.stage = new Stage(this.renderer);
    this.ctl = new OrbitControls(this.cam, canvas); this.ctl.enableDamping = true; this.ctl.dampingFactor = 0.12; this.ctl.minDistance = 0.08; this.ctl.maxDistance = 40; this.ctl.zoomToCursor = true; this.ctl.addEventListener('change', () => { this.dirty = true; });
    this.look(get().look); const ro = new ResizeObserver(() => this.size()); ro.observe(canvas.parentElement!); this.off.push(() => ro.disconnect()); this.size();
    let down = [0, 0]; const pd = (e: PointerEvent) => { down = [e.clientX, e.clientY]; }, pu = (e: PointerEvent) => { if (e.button === 0 && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) this.pick(e); }; canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointerup', pu); this.off.push(() => { canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointerup', pu); });
    this.off.push(useStore.subscribe((s, o) => { if (s.look !== o.look) this.look(s.look); if (s.model !== o.model || s.quality !== o.quality) this.rebuild(); if (s.tab !== o.tab || s.mount !== o.mount) this.dirty = true; }));
    const loop = () => { this.raf = requestAnimationFrame(loop); this.ctl.update(); if (!this.dirty) return; this.dirty = false; this.renderer.render(this.stage.scene, this.cam); this.place(); }; loop(); this.rebuild();
  }
  destroy() { this.gone = true; cancelAnimationFrame(this.raf); clearTimeout(this.idle); this.off.forEach(f => f()); this.ctl.dispose(); if (this.obj) disposeObject(this.obj); this.renderer.dispose(); }
  size() { const b = this.canvas.parentElement!.getBoundingClientRect(); if (!b.width || !b.height) return; this.renderer.setSize(b.width, b.height, false); this.cam.aspect = b.width / b.height; this.cam.updateProjectionMatrix(); this.dirty = true; }
  look(id: string) {
    const e = LOOKS[id] ?? LOOKS.studio, c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d')!, f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, e.top); f.addColorStop(1, e.bottom); g.fillStyle = f; g.fillRect(0, 0, 4, 256);
    this.backdrop?.dispose(); this.backdrop = new THREE.CanvasTexture(c); this.backdrop.colorSpace = THREE.SRGBColorSpace; this.stage.scene.background = this.backdrop; this.stage.setLook(id); this.dirty = true;
  }
  /** quick and coarse first, then sharp once nothing has changed for a moment */
  rebuild() { clearTimeout(this.idle); const { model, quality } = get(); set({ busy: true }); void this.bake(model, 512, false); this.idle = window.setTimeout(() => void this.bake(model, quality, true), 350); }
  private async bake(model: Model, size: number, final: boolean) {
    try {
      const b = await bakeForView(bakeInput(model), size); if (this.gone || !b || (get().model !== model && final)) return;
      const next = toObject(b, model.nodes); next.updateMatrixWorld(true); if (this.obj) { this.stage.scene.remove(this.obj); disposeObject(this.obj); } this.obj = next; this.stage.scene.add(next); this.model = model; this.box.setFromObject(next); this.stage.frame(this.box);
      const s = this.box.getSize(new THREE.Vector3()); set({ info: { tris: b.tris, size: [s.x, s.y, s.z] }, ...(final ? { busy: false } : {}) }); const key = model.recipe.type; if (key !== this.shownType) { this.shownType = key; this.frame(); } this.dirty = true;
    } catch (e) { console.error(e); if (get().model === model) { set({ busy: false }); toast('This weapon could not be drawn: ' + (e as Error).message.split('\n')[0], { error: true }); } }
  }
  /** look at the whole weapon, or at one attachment */
  frame(path?: string | null) {
    const b = new THREE.Box3(); if (path) this.obj?.children.forEach(o => { if (o.userData.owner === path || o.userData.owner.startsWith(path + '/')) b.expandByObject(o); }); if (b.isEmpty()) { b.copy(this.box); path = null; } if (b.isEmpty()) return;
    const c = b.getCenter(new THREE.Vector3()), tall = !path && !!this.model && !['gun', 'pistol', 'placed'].includes(this.model.def.hold), s = b.getSize(new THREE.Vector3()), dir = path ? this.cam.position.clone().sub(this.ctl.target).normalize() : new THREE.Vector3(1, 0.26, tall ? 0.45 : -0.45).normalize();
    const t = Math.tan((this.cam.fov * Math.PI) / 360), wide = Math.hypot(s.z, s.x * 0.5), d = Math.max(s.y / 2 / t, wide / 2 / t / this.cam.aspect) * (path ? 1.9 : 1.22) + s.x / 2; this.ctl.target.copy(c); this.cam.position.copy(c).addScaledVector(dir, Math.max(d, 0.12)); this.dirty = true;
  }
  private pick(e: PointerEvent) {
    if (!this.obj) return; const r = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.cam);
    const hit = ray.intersectObjects(this.obj.children, false)[0], owner = hit?.object.userData.owner as string | undefined; if (owner) set({ mount: owner, tab: 'fit' }); else set({ mount: null });
  }
  /** keep the round markers over their mounts */
  private place() {
    const m = get().model, v = new THREE.Vector3(), w = this.canvas.clientWidth, h = this.canvas.clientHeight, used: [number, number][] = [];
    for (const el of this.marks.children as unknown as HTMLElement[]) { const q = m.mounts.find(x => x.path === el.dataset.path); if (!q) continue; const mid = q.range ? (q.range[0] + q.range[1]) / 2 : 0; v.set(0, 0, mid).applyMatrix4(q.world).project(this.cam); let x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h; for (let i = 0; i < 6 && used.some(([a, b]) => Math.hypot(a - x, b - y) < 20); i++) y += 21; used.push([x, y]); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.visibility = v.z < 1 && x > 0 && y > 0 && x < w && y < h ? 'visible' : 'hidden'; }
  }
  touch() { this.dirty = true; }
  /** small picture of what is on screen now, for My weapons */
  picture() {
    if (!this.obj || this.model !== get().model) return ''; // still showing the weapon before this one
    const o = this.obj, bg = this.stage.scene.background, long = this.model && !['gun', 'pistol', 'placed', 'bow'].includes(this.model.def.hold), pr = this.renderer.getPixelRatio(); this.stage.scene.remove(o); this.stage.scene.background = null; this.renderer.setPixelRatio(1); this.renderer.setClearColor(0, 0);
    snapshot(this.stage, o, 384, 240, long ? 0.35 : -0.45, 0.25, 0.94, long ? -Math.PI / 4 : 0); const c = document.createElement('canvas'); c.width = 192; c.height = 120; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(this.canvas, 0, 0, 192, 120); this.stage.scene.add(o); this.stage.scene.background = bg; this.renderer.setPixelRatio(pr); this.size(); return c.toDataURL('image/webp', 0.85);
  }
}
export let view: View | null = null;
export function Viewport() {
  const c = useRef<HTMLCanvasElement>(null), k = useRef<HTMLDivElement>(null), { model, tab, mount } = useStore();
  useEffect(() => { try { view = new View(c.current!, k.current!); } catch (e) { toast('The 3D view could not start: ' + (e as Error).message, { error: true }); } return () => { view?.destroy(); view = null; }; }, []);
  useEffect(() => { view?.touch(); });
  return <><canvas ref={c} aria-label="3D view of the weapon" /><div className="marks" ref={k}>{tab === 'fit' && model.mounts.map(m => <button key={m.path} data-path={m.path} className={(m.item ? 'full ' : '') + (mount === m.path ? 'on' : '')} title={m.label} aria-label={'Mount: ' + m.label} onClick={() => set({ mount: m.path })}>{m.item ? '' : '+'}</button>)}</div></>;
}
