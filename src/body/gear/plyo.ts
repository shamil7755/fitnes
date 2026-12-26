import * as THREE from 'three';
import { SIDES, corners, type Kit, type Sample } from './kit';

// Снаряды: прыжки и броски.

/** Набивной мяч для бросков радиуса r: путь ball — середина и поворот (семь чисел). Резиновый, с канавками; спереди и сзади — вес kg. */
export interface SlamBall { kind: 'slamball'; r: number; kg: number }

export function slamball(k: Kit, g: SlamBall) {
  const o = new THREE.Group(), put = ({ at }: Sample) => { const b = at.ball; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  o.userData.moving = true;
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 64, 40), k.mat('frame'));
  // рёбра: меридианы от полюса к полюсу и пояс, чтобы ладони не скользили
  const rib = (turn: (m: THREE.Mesh) => void, at = 0) => { const m = k.add(o, new THREE.TorusGeometry(Math.sqrt(g.r * g.r - at * at), 0.0024, 8, 72), k.mat('rubber')); turn(m); return m; };
  for (let i = 0; i < 4; i++) rib((m) => { m.rotation.y = (i * Math.PI) / 4 + Math.PI / 8; });
  for (const s of [-1, 1]) { const at = g.r * 0.62 * s; rib((m) => { m.rotation.x = Math.PI / 2; m.position.y = at; }, at); }
  for (const s of [0, Math.PI]) k.badge(o, new THREE.SphereGeometry(g.r + 0.0008, 24, 16, Math.PI / 2 - 0.36, 0.72, Math.PI / 2 - 0.36, 0.72), () => mark(g.kg)).rotation.y = s;
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Надпись на мяче: вес. */
function mark(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.5}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.42);
  x.font = `700 ${S * 0.2}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.78);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Дорожка для прыжков в длину: резиновый мат толщиной thick, стартовые линии — в z = ±line, между ними деления через 10 см, каждые полметра длиннее. */
export interface JumpMat { kind: 'jumpmat'; length: number; width: number; thick: number; line: number }

export function jumpmat(k: Kit, g: JumpMat) {
  k.box(k.group, k.mat('rubber'), g.width, g.thick, g.length, 0, g.thick / 2, 0, 0.006);
  const face = new THREE.PlaneGeometry(g.width - 0.02, g.length - 0.02);
  face.rotateX(-Math.PI / 2);
  k.badge(k.group, face, () => {
    const m = 512, W = g.width - 0.02, L = g.length - 0.02, cv = document.createElement('canvas');
    cv.width = Math.round(W * m); cv.height = Math.round(L * m);
    const x = cv.getContext('2d')!, row = (z: number, from: number, to: number, w: number) => x.fillRect(from * m, (L / 2 + z - w / 2) * m, (to - from) * m, w * m);
    x.fillStyle = 'rgba(255,255,255,.8)';
    for (const s of [-1, 1]) row(s * g.line, 0.06, W - 0.06, 0.022);
    x.fillStyle = 'rgba(255,255,255,.42)';
    const n = Math.floor(g.line * 20 - 0.5);
    for (let i = 1; i <= n; i++) { // от каждой линии — по своему краю мата
      const z = i * 0.1, long = i % 5 === 0;
      if (z > 2 * g.line - 0.05) break;
      row(g.line - z, 0.06, long ? 0.2 : 0.12, long ? 0.012 : 0.007);
      row(z - g.line, W - (long ? 0.2 : 0.12), W - 0.06, long ? 0.012 : 0.007);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }).position.y = g.thick + 0.0006;
}

/**
 * Дорожка челночного бега: между линиями в z = ±half, у концов линий — фишки. Видна полоса length × width вокруг бегуна, у концов она тает;
 * путь lane — [где бегун на дорожке].
 */
export interface Shuttle { kind: 'shuttle'; half: number; length: number; width: number; top: number; cone: number }

export function shuttle(k: Kit, g: Shuttle) {
  const w = g.width - 0.04, l = g.length - 0.04, all = g.half * 2 + g.length + 0.6, n = 32;
  k.box(k.group, k.mat('rubber'), g.width, g.top, g.length, 0, g.top / 2, 0, 0.006);
  const face = new THREE.PlaneGeometry(w, l, 1, n), tone: number[] = [];
  face.rotateX(-Math.PI / 2);
  for (let i = 0; i < face.attributes.position.count; i++) tone.push(1, 1, 1, Math.min(1, (l / 2 - Math.abs(face.attributes.position.getZ(i))) / 0.22));
  face.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4));
  let moved = 0;
  const strip = k.badge(k.group, face, () => {
    const m = 256, cv = document.createElement('canvas');
    cv.width = Math.round(w * m); cv.height = Math.round(all * m);
    const x = cv.getContext('2d')!, row = (z: number, from: number, to: number, d: number) => x.fillRect(from * m, (all / 2 + z - d / 2) * m, (to - from) * m, d * m);
    x.fillStyle = 'rgba(255,255,255,.85)';
    for (const s of SIDES) row(s * g.half, 0.05, w - 0.05, 0.05);
    x.fillStyle = 'rgba(255,255,255,.5)';
    for (let z = 0.5 - g.half; z < g.half; z++) for (const e of [0.03, w - 0.07]) row(z, e, e + 0.04, 0.55);
    x.fillStyle = 'rgba(255,255,255,.14)';
    for (let z = 1 - g.half; z < g.half; z++) row(z, 0.14, w - 0.14, 0.01);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.repeat.y = l / all;
    t.offset.y = moved;
    return t;
  }), m = strip.material as THREE.MeshStandardMaterial;
  strip.position.y = g.top + 0.0006;
  m.vertexColors = true;
  const cones = SIDES.flatMap((s) => SIDES.map((e) => { // фишка: конус на круглом основании
    const o = new THREE.Group();
    o.userData.moving = true;
    k.group.add(o);
    k.add(o, new THREE.CylinderGeometry(0.105, 0.11, 0.014, 40), k.mat('frame'), 0, 0.007, 0);
    k.add(o, new THREE.CylinderGeometry(0.018, 0.08, 0.24, 40), k.mat('frame'), 0, 0.134, 0);
    k.add(o, new THREE.CylinderGeometry(0.0395, 0.0575, 0.07, 40), k.mat('plate'), 0, 0.15, 0);
    return { o, x: e * g.cone, z: s * g.half };
  }));
  k.poses.push(({ at: { lane } }) => {
    if (!lane) return;
    moved = 0.5 - (lane[0] + l / 2) / all;
    if (m.map) m.map.offset.y = moved;
    for (const { o, x, z } of cones) { // у края полосы фишка вырастает и исчезает вместе с разметкой
      const d = z - lane[0], size = Math.min(1, (g.length / 2 - 0.12 - Math.abs(d)) / 0.25);
      o.visible = size > 0.02;
      o.position.set(x, g.top, d);
      o.scale.setScalar(Math.max(0.02, size));
    }
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PlyoGear = SlamBall | JumpMat | Shuttle;
export const PLYO = { slamball, jumpmat, shuttle };
