import * as THREE from 'three';
import { treadmill, type Treadmill } from './cardio2';
import { creased, SIDES, type Kit } from './kit';

// Снаряды: ходьба и бег. Дорожка и дорога — в cardio2.ts, здесь — дорожка в других положениях и палки.

type Belt = Omit<Treadmill, 'kind'>;
/** Та же беговая дорожка, но человек стоит на ней спиной к пульту: полотно едет туда, куда он смотрит. */
export interface TreadmillBack extends Belt { kind: 'treadmillback' }
/** Дорожка с подъёмом: tilt — наклон полотна, °, hinge — линия [y, z] сзади, вокруг которой она поднимается. */
export interface TreadmillUp extends Belt { kind: 'treadmillup'; tilt: number; hinge: [number, number] }
/**
 * Палки для скандинавской ходьбы. length — от середины рукояти до наконечника, r — радиус рукояти.
 * Где они — в tracks.poleR и poleL: [рукоять x, y, z, наконечник x, y, z]. band — лента темляка: точки по коже вокруг правого запястья в осях
 * кости предплечья, а сами оси — в tracks.cuffR и cuffL: точка и поворот.
 */
export interface Poles { kind: 'poles'; length: number; r: number; band: number[][] }

export function treadmillback(k: Kit, g: TreadmillBack) {
  const group = new THREE.Group();
  group.rotation.y = Math.PI;
  k.group.add(group);
  // стороны поменялись местами: ближняя к зрителю по-прежнему должна становиться прозрачной
  const swap = <T extends -1 | 1 | undefined>(s: T) => (s ? -s : undefined) as T;
  treadmill({ ...k, group, mat: (n, s) => k.mat(n, swap(s)), handle: (to, a, b, r, s) => k.handle(to, a, b, r, swap(s)) }, { ...g, kind: 'treadmill' });
  Object.assign(k.veil, { from: 0.9, to: 0.99, min: 0.16 });
}

export function treadmillup(k: Kit, g: TreadmillUp) {
  const { mat, beam, rod } = k, group = new THREE.Group(), a = THREE.MathUtils.degToRad(g.tilt), [y0, z0] = g.hinge;
  group.rotation.x = -a;
  group.position.set(0, y0, z0).sub(new THREE.Vector3(0, y0, z0).applyEuler(group.rotation));
  k.group.add(group);
  // спереди рама поднята: резиновые ножки остаются только сзади
  treadmill({ ...k, group, feet: (to, ends, w, d, s) => k.feet(to, ends.slice(0, 1), w, d, s) }, { ...g, kind: 'treadmill' });
  // подъёмник: рычаги от рамы вниз к колёсам, между ними — ось и электроцилиндр
  const at = (y: number, z: number) => { const v = new THREE.Vector3(0, y, z).applyEuler(group.rotation).add(group.position); return [v.y, v.z] as const; };
  const [ty, tz] = at(0.075, 0.42), wheel = 0.045, wz = tz + 0.3;
  for (const s of SIDES) {
    const x = s * 0.3;
    beam(k.group, mat('frame'), [x, ty, tz], [x, wheel, wz], 0.04, 0.05, 0.008);
    rod(k.group, mat('rubber'), wheel, 0.034, s * 0.342, wheel, wz, 28);
    rod(k.group, mat('steel'), 0.018, 0.012, s * 0.364, wheel, wz, 20);
  }
  rod(k.group, mat('steel'), 0.014, 0.7, 0, wheel, wz, 18);
  rod(k.group, mat('steel'), 0.014, 0.64, 0, ty, tz, 18);
}

/** Плоская лента по замкнутой линии: w — ширина, t — толщина (наружу). */
function bandGeometry(p: THREE.Vector3[], w: number, t: number) {
  const n = p.length, c = p.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(n), axis = p[0].clone().sub(c).cross(p[Math.round(n / 4)].clone().sub(c)).normalize();
  const pos: number[] = [], idx: number[] = [], v = new THREE.Vector3(), out = new THREE.Vector3();
  p.forEach((q, i) => {
    out.copy(p[(i + 1) % n]).sub(p[(i + n - 1) % n]).cross(axis).normalize();
    for (const [a, b] of [[-1, 0], [-1, 1], [1, 1], [1, 0]]) pos.push(...v.copy(q).addScaledVector(axis, a * w / 2).addScaledVector(out, b * t).toArray());
    for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, e = ((i + 1) % n) * 4 + k, f = ((i + 1) % n) * 4 + (k + 1) % 4; idx.push(a, b, e, b, f, e); }
  });
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return creased(g);
}

export function poles(k: Kit, g: Poles) {
  const { mat, bar, add } = k, up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const hands = SIDES.map((side) => {
    const o = new THREE.Group(), L = g.length, R = mat('rubber');
    o.userData.moving = true;
    k.group.add(o);
    // y — вверх вдоль палки, начало — середина рукояти
    bar(o, R, [0, -0.075, 0], [0, 0.06, 0], g.r * 0.92, 24, g.r * 1.06);
    add(o, new THREE.SphereGeometry(g.r * 1.3, 24, 16), R, 0, 0.062, 0).scale.y = 0.75;
    bar(o, mat('frame'), [0, -L * 0.62, 0], [0, -0.075, 0], 0.0075, 20, 0.0085);
    bar(o, mat('steel'), [0, -L + 0.045, 0], [0, -L * 0.62, 0], 0.0055, 20, 0.0068);
    bar(o, R, [0, -L * 0.62 - 0.012, 0], [0, -L * 0.62 + 0.012, 0], 0.0105, 20);
    // резиновый «башмачок»: скошен назад, стоит на земле
    bar(o, R, [0, -L + 0.012, 0], [0, -L + 0.06, 0], 0.013, 20, 0.0095);
    add(o, new THREE.SphereGeometry(0.0135, 20, 12), R, 0, -L + 0.0135, 0);
    // темляк: лента вокруг запястья и ремешок от неё к верху рукояти
    const cuff = new THREE.Group(), ring = g.band.map(([x, y, z]) => new THREE.Vector3(x * -side, y, z));
    cuff.userData.moving = true;
    k.group.add(cuff);
    add(cuff, bandGeometry(side < 0 ? ring : [...ring].reverse(), 0.018, 0.0022), R);
    const strap = k.cable(k.group, undefined, 0.0045);
    strap.mesh.material = R;
    strap.mesh.userData.moving = true;
    return { o, cuff, ring, strap, name: side < 0 ? 'R' : 'L' };
  });
  const top = new THREE.Vector3(), from = new THREE.Vector3(), spot = new THREE.Vector3();
  const put = (at: Record<string, number[]>) => hands.forEach(({ o, cuff, ring, strap, name }) => {
    const p = at['pole' + name], c = at['cuff' + name];
    if (!p || !c) return;
    o.position.set(p[0], p[1], p[2]);
    d.set(p[0] - p[3], p[1] - p[4], p[2] - p[5]).normalize();
    o.quaternion.setFromUnitVectors(up, d);
    top.copy(o.position).addScaledVector(d, 0.054);
    cuff.position.set(c[0], c[1], c[2]);
    cuff.quaternion.set(c[3], c[4], c[5], c[6]);
    // ремешок выходит из той части ленты, что ближе к рукояти, и плавно переходит по ней, когда кисть поворачивается
    let sum = 0;
    from.set(0, 0, 0);
    for (const q of ring) { spot.copy(q).applyQuaternion(cuff.quaternion).add(cuff.position); const w = Math.exp(-spot.distanceTo(top) / 0.004); sum += w; from.addScaledVector(spot, w); }
    strap.set(from.divideScalar(sum), top);
  });
  k.poses.push(({ at }) => put(at));
  k.reach.push(({ at }) => ['poleR', 'poleL'].flatMap((n) => (at[n] ? [new THREE.Vector3(...at[n].slice(0, 3)), new THREE.Vector3(...at[n].slice(3, 6))] : [])));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type WalksGear = TreadmillBack | TreadmillUp | Poles;
export const WALKS = { treadmillback, treadmillup, poles };
