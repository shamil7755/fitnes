import * as THREE from 'three';
import { column } from '../cable';
import { plateGeometry, PLATES } from '../free';
import type { Kit, P3, Sample } from '../kit';

// Снаряды для неподвижных картинок: подъёмы, вращения и круги для плеч.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const put = (o: THREE.Object3D, b?: number[]) => { if (b) { o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); } };
const moving = (k: Kit) => { const o = new THREE.Group(); o.userData.moving = true; k.group.add(o); return o; };
/** Точки снаряда, которые должны поместиться в кадр. */
const fits = (k: Kit, o: THREE.Object3D, track: string, pts: P3[]) => k.reach.push(({ at }) => { put(o, at[track]); o.updateMatrix(); return pts.map((p) => V(...p).applyMatrix4(o.matrix)); });

/** Блин в руках: ось — местная x, место — tracks.plate. */
function raiseplate(k: Kit, g: { kg: number }) {
  const o = moving(k), [r, w] = PLATES[g.kg];
  k.add(o, plateGeometry(r, w), k.mat('plate'), -w / 2, 0, 0);
  k.add(o, new THREE.TorusGeometry(0.0255, 0.0024, 10, 40).rotateY(Math.PI / 2), k.mat('steel'), w * 0.3, 0, 0);
  k.add(o, new THREE.TorusGeometry(0.0255, 0.0024, 10, 40).rotateY(Math.PI / 2), k.mat('steel'), -w * 0.3, 0, 0);
  for (const s of [-1, 1]) {
    const face = k.badge(o, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => weight(g.kg));
    face.position.x = s * (w * 0.3 + 0.0008);
    face.rotation.y = (s * Math.PI) / 2;
  }
  k.poses.push(({ at }) => put(o, at.plate));
  fits(k, o, 'plate', [[0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]]);
}
function weight(kg: number) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, S * 0.485, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.13}px Unbounded, Manrope, sans-serif`;
  for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(`${kg} КГ`, 0, -S * 0.36); x.restore(); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Гиря: местная y — от шара к рукояти, начало — в середине шара. Боковины дужки прямые: за них держатся в круге вокруг головы. Место — tracks.kettle. */
function raisekettle(k: Kit, g: { r: number; half: number; grip: number; top: number }) {
  const o = moving(k), R = g.r, body: THREE.Vector2[] = [new THREE.Vector2(0.0005, -R * 0.82), new THREE.Vector2(R * 0.55, -R * 0.82)];
  for (let i = 0; i <= 26; i++) { const a = -0.93 + (i / 26) * 2.2; body.push(new THREE.Vector2(R * Math.cos(a), R * Math.sin(a))); }
  body.push(new THREE.Vector2(0.0005, R * 0.965));
  k.add(o, new THREE.LatheGeometry(body, 56), k.mat('plate'));
  const h = g.half;
  k.tube(o, k.mat('steel'), [[-h * 0.86, R * 0.66, 0], [-h, R + 0.012, 0], [-h, g.top, 0], [h, g.top, 0], [h, R + 0.012, 0], [h * 0.86, R * 0.66, 0]], g.grip, 0.036, 22);
  k.poses.push(({ at }) => put(o, at.kettle));
  fits(k, o, 'kettle', [[0, -R * 0.82, 0], [R, 0, 0], [-R, 0, 0], [0, 0, R], [0, 0, -R], [0, g.top, 0]]);
}

/** Гимнастическая палка вдоль x: середина — bar [высота, z]. */
function raisestick(k: Kit, g: { length: number; r: number }) {
  const o = moving(k), L = g.length / 2;
  k.bar(o, k.mat('cord'), [-L, 0, 0], [L, 0, 0], g.r, 28);
  for (const s of [-1, 1]) k.bar(o, k.mat('rubber'), [s * (L - 0.03), 0, 0], [s * (L + 0.006), 0, 0], g.r * 1.18, 28);
  k.poses.push(({ bar }) => { if (bar) o.position.set(0, bar[0], bar[1]); });
  k.reach.push(({ bar }) => (bar ? [V(-L, bar[0], bar[1]), V(L, bar[0], bar[1])] : []));
}

/** SZ-рукоять на тросе: стойка обычная (cable.ts), место рукояти — tracks.ez: середина и поворот (x — вдоль рукояти, y — куда изогнута волна). */
function raiseez(k: Kit, g: { z: number; pulley: number; face: 1 | -1; r: number; rope: number }) {
  const inner = new THREE.Group(), poses: Kit['poses'] = [];
  k.group.add(inner);
  column({ ...k, group: inner, poses, reach: [] }, { kind: 'column', hold: 'bar', width: 0.5, ...g });
  const plain = inner.children.find((c) => c.userData.moving)!;
  plain.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  plain.removeFromParent();
  const o = moving(k), S = k.mat('steel'), wave: [number, number][] = [[0, 0], [0.05, 0], [0.166, 0.052], [0.276, 0], [0.31, 0]];
  k.tube(o, S, [...wave.slice(1).reverse().map(([x, y]) => [-x, y, 0] as P3), ...wave.slice(1).map(([x, y]) => [x, y, 0] as P3)], g.r, 0.022, 24);
  const on = (s: number, x: number): P3 => { const i = wave.findIndex(([e]) => e >= x), [a, b] = [wave[i - 1], wave[i]]; return [s * x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]), 0]; };
  for (const s of [-1, 1]) {
    k.bar(o, k.mat('knurl'), on(s, 0.18), on(s, 0.262), g.r + 0.0004, 24);
    k.bar(o, k.mat('rubber'), [s * 0.306, 0, 0], [s * 0.322, 0, 0], g.r * 1.45, 28);
  }
  k.bar(o, S, [-0.024, 0, 0], [0.024, 0, 0], g.r * 1.35, 28);
  // вертлюг с карабином смотрит на ролик
  const eye = moving(k), wheel = V(0, g.pulley, g.z + g.face * 0.107), y = V(0, 0, 0), x = V(1, 0, 0), m = new THREE.Matrix4();
  k.box(eye, S, 0.012, 0.05, 0.026, 0, 0.034, 0, 0.004);
  k.tube(eye, S, [[0, 0.052, 0.012], [0, 0.052, -0.012], [0, 0.1, -0.012], [0, 0.1, 0.012], [0, 0.052, 0.012]], 0.0036, 0.011, 10);
  k.add(eye, new THREE.SphereGeometry(0.0155, 20, 14), k.mat('rubber'), 0, 0.114, 0);
  k.poses.push(({ at }: Sample) => {
    if (!at.ez) return;
    put(o, at.ez);
    eye.position.copy(o.position);
    y.copy(wheel).sub(o.position).setX(0).normalize();
    eye.quaternion.setFromRotationMatrix(m.makeBasis(x, y, V(0, 0, 0).crossVectors(x, y)));
    const q = new THREE.Quaternion(), p = o.position;
    poses.forEach((f) => f({ at: {}, grip: { p: V(-0.2, p.y, p.z), q }, gripL: { p: V(-0.2, p.y, p.z), q } }));
  });
  fits(k, o, 'ez', [[-0.32, 0, 0], [0.32, 0, 0]]);
}

/**
 * Боевой канат: два конца в кулаках (выходят со стороны больших пальцев), волны бегут к креплению на полу: anchor — его z.
 * high — на сколько волна поднимается, waves — сколько их.
 */
function raiseropes(k: Kit, g: { anchor: number; r: number; high: number; waves: number }) {
  const { mat } = k, F = mat('frame'), S = mat('steel');
  k.box(k.group, mat('rubber'), 0.34, 0.012, 0.24, 0, 0.006, g.anchor + 0.05, 0.004);
  k.box(k.group, F, 0.3, 0.016, 0.2, 0, 0.02, g.anchor + 0.05, 0.005);
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.bar(k.group, S, [s * 0.12, 0.027, g.anchor + 0.05 + e * 0.07], [s * 0.12, 0.037, g.anchor + 0.05 + e * 0.07], 0.011, 6);
  k.tube(k.group, S, [[-0.05, 0.02, g.anchor + 0.03], [-0.05, 0.1, g.anchor + 0.03], [0.05, 0.1, g.anchor + 0.03], [0.05, 0.02, g.anchor + 0.03]], 0.0085, 0.04, 14);
  const lines: THREE.Mesh[] = [], line = (i: number, geo: THREE.BufferGeometry) => { if (lines[i]) { lines[i].geometry.dispose(); lines[i].geometry = geo; } else { lines[i] = k.add(k.group, geo, mat('cord')); lines[i].userData.live = true; } };
  const path = (s: Sample, i: number) => {
    const grip = i ? s.gripL ?? s.grip! : s.grip!, side = i ? 1 : -1, p = grip.p.clone(), t = V(-1, 0, 0).applyQuaternion(grip.q);
    if (i) { p.x = -p.x; t.x = -t.x; }
    const pts = [p.clone().addScaledVector(t, -0.085), p.clone(), p.clone().addScaledVector(t, 0.09)], a = p.clone().addScaledVector(t, 0.13), end = V(side * 0.02, 0.085, g.anchor), w = Math.PI * 2 * g.waves;
    const phase = Math.acos(Math.min(1, Math.max(-1, (2 * a.y) / g.high - 1))) * (i ? 1 : -1);
    for (let j = 1; j <= 40; j++) {
      const u = j / 40, e = (1 - u) ** 0.9, y = (e * g.high * (1 + Math.cos(phase - w * u))) / 2;
      pts.push(V(a.x + (end.x - a.x) * u, g.r + 0.002 + Math.max(0, y - g.r) + (u > 0.92 ? ((u - 0.92) / 0.08) * end.y : 0), a.z + (end.z - a.z) * u));
    }
    return pts;
  };
  k.poses.push((s) => { if (s.grip) for (const i of [0, 1]) { const pts = path(s, i); line(i, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 700, g.r, 20)); } });
  k.reach.push((s) => (s.grip ? [...path(s, 0), ...path(s, 1), V(0, 0, g.anchor + 0.15)] : []));
}

export const GEAR = { raiseplate, raisekettle, raisestick, raiseez, raiseropes };
