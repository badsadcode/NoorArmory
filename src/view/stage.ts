/** Lights, camera and materials. Turns baked models into three.js objects; knows nothing about React or recipes. */
import * as THREE from 'three';
import type { Baked } from '../bake/bake';

const dataTexture = (d: Uint8Array, size: number, srgb: boolean) => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, size, size, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
/** Light sources keep their full colour in the exported base texture, for programs that read nothing else. On screen that colour comes on top of the glow and washes it out, so here it is dimmed. */
function dimLit(color: Uint8Array, glow: Uint8Array) {
  const c = color.slice(); for (let i = 0; i < c.length; i += 4) { const g = glow[i] + glow[i + 1] + glow[i + 2]; if (g > 60 && g > (c[i] + c[i + 1] + c[i + 2]) * 0.9) for (let k = 0; k < 3; k++) c[i + k] *= 0.2; } return c;
}
/** node name -> matrix, so that baked parts land where the model has them */
export function toObject(b: Baked, place: { name: string; world: THREE.Matrix4 }[]) {
  const map = dataTexture(b.emissive ? dimLit(b.color, b.emissive) : b.color, b.size, true), orm = dataTexture(b.orm, b.size, false), nm = dataTexture(b.normal, b.size, false), em = b.emissive && dataTexture(b.emissive, b.size, true);
  const m = new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, aoMap: orm, normalMap: nm, roughness: 1, metalness: 1, ...(em ? { emissiveMap: em, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.25 } : {}) });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.2, depthWrite: false }), root = new THREE.Group(), at = new Map(place.map(n => [n.name, n.world]));
  for (const p of b.parts) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.normal, 3)); g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); g.setIndex(new THREE.BufferAttribute(p.index, 1));
    const o = new THREE.Mesh(g, p.clear ? glass : m), w = at.get(p.clear ? p.name.replace(/_glass$/, '') : p.name); if (w) { o.matrixAutoUpdate = false; o.matrix.copy(w); } o.name = p.name; o.userData.owner = p.owner; o.castShadow = o.receiveShadow = !p.clear; root.add(o);
  }
  return root;
}
export function disposeObject(o: THREE.Object3D) { o.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const t = m.material as THREE.MeshStandardMaterial; for (const k of [t.map, t.roughnessMap, t.normalMap, t.emissiveMap]) k?.dispose(); t.dispose(); }); }

export interface Look { label: string; sky: string; horizon: string; ground: string; key: string; keyI: number; soft: [number, number, number, number, number, string][]; top: string; bottom: string }
export const LOOKS: Record<string, Look> = {
  studio: { label: 'Studio', sky: '#5a5f68', horizon: '#7a7d83', ground: '#3a3735', key: '#fff3e4', keyI: 2.4, soft: [[-4, 5, 3, 3.4, 9, '#ffffff'], [6, 3.4, 2, 4.4, 5, '#e6edff'], [-6, 3, -1, 4.4, 4, '#fff2e2'], [0, 6, -4, 6, 5, '#ffe6cc'], [2, -3, 4, 3, 1.6, '#c9b49a'], [-6, -2, 2, 3, 1.2, '#b9c4d6'], [7, -0.6, -1, 3, 2, '#cfd6e4']], top: '#4a4c51', bottom: '#26272a' },
  daylight: { label: 'Daylight', sky: '#86a9d6', horizon: '#dbe4ec', ground: '#6f6757', key: '#fff4dc', keyI: 3.4, soft: [[4, 7, 3, 2, 10, '#fff6e4']], top: '#93a9bf', bottom: '#5b656e' },
  dusk: { label: 'Dusk', sky: '#4a5270', horizon: '#d98d57', ground: '#352c2a', key: '#ffb67a', keyI: 2.8, soft: [[6, 1.2, 3, 3, 13, '#ffa45a'], [-5, 3, 0, 3, 2.5, '#7a8fc8']], top: '#4b4a5c', bottom: '#2a2526' },
  paper: { label: 'Light table', sky: '#f2f2f0', horizon: '#e6e6e4', ground: '#c9c7c2', key: '#ffffff', keyI: 2, soft: [[-3, 5, 4, 4, 5, '#ffffff'], [4, 2, 3, 1.5, 4, '#ffffff']], top: '#e9e8e4', bottom: '#cfcdc7' },
};
export class Stage {
  scene = new THREE.Scene(); key = new THREE.DirectionalLight(0xffffff, 2.4); rim = new THREE.DirectionalLight(0xbcd0ff, 0.9);
  private pmrem: THREE.PMREMGenerator; private maps = new Map<string, THREE.Texture>();
  constructor(public renderer: THREE.WebGLRenderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; this.pmrem = new THREE.PMREMGenerator(renderer);
    this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0002; this.key.shadow.normalBias = 0.0012; this.key.shadow.radius = 4; this.scene.add(this.key, this.key.target, this.rim, this.rim.target); this.setLook('studio');
  }
  setLook(id: string) {
    const e = LOOKS[id] ?? LOOKS.studio; let t = this.maps.get(id);
    if (!t) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(e.sky) }, h: { value: new THREE.Color(e.horizon) }, g: { value: new THREE.Color(e.ground) } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 a,h,g;void main(){float y=normalize(d).y;gl_FragColor=vec4(y>0.?mix(h,a,smoothstep(0.,.55,y)):mix(h,g,smoothstep(0.,-.2,y)),1.);}' })));
      for (const [x, y, z, sz, i, c] of e.soft) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
      t = this.pmrem.fromScene(s, 0.02).texture; this.maps.set(id, t); }
    this.scene.environment = t; this.scene.environmentIntensity = 1; this.key.color.set(e.key); this.key.intensity = e.keyI;
  }
  /** fit the shadow camera and lights around a box */
  frame(box: THREE.Box3) {
    const c = box.getCenter(new THREE.Vector3()), r = Math.max(0.05, box.getSize(new THREE.Vector3()).length() / 2); this.key.target.position.copy(c); this.key.position.copy(c).add(new THREE.Vector3(1.1, 1.9, 0.9).multiplyScalar(r * 1.6)); this.rim.target.position.copy(c); this.rim.position.copy(c).add(new THREE.Vector3(-1.5, 0.6, -1.3).multiplyScalar(r * 2));
    const s = this.key.shadow.camera; s.left = s.bottom = -r * 1.05; s.right = s.top = r * 1.05; s.near = 0.01; s.far = r * 6; s.updateProjectionMatrix(); return { centre: c, radius: r };
  }
}
/** orthographic picture of one object: thumbnails, sheets */
export function snapshot(st: Stage, obj: THREE.Object3D, w: number, h: number, yaw: number, pitch: number, fill = 0.92, roll = 0, zoomAt?: { at: THREE.Vector3; width: number }) {
  const box = new THREE.Box3().setFromObject(obj), { centre, radius } = st.frame(box), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.001, radius * 8), d = new THREE.Vector3(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
  const c = zoomAt?.at ?? centre; cam.position.copy(c).addScaledVector(d, radius * 4); cam.lookAt(c); cam.rotateZ(roll); cam.updateMatrixWorld();
  let ex = 0, ey = 0; const inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(), v = new THREE.Vector3(); for (let i = 0; i < 8; i++) { v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inv); ex = Math.max(ex, Math.abs(v.x)); ey = Math.max(ey, Math.abs(v.y)); }
  const half = zoomAt ? zoomAt.width / 2 : Math.max(ex, ey * w / h) / fill; cam.left = -half; cam.right = half; cam.top = half * h / w; cam.bottom = -half * h / w; cam.updateProjectionMatrix();
  st.scene.add(obj); st.renderer.setSize(w, h, false); st.renderer.render(st.scene, cam); st.scene.remove(obj);
}
