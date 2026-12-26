import * as THREE from 'three';
import { incline } from '../free';
import { SIDES, corners, place, type Kit, type P3, type Side } from '../kit';

// Снаряды неподвижных картинок: жимы над головой — гири, силовая рама с упорами, мяч и мишень.

/** Гири в руках: r — радиус рукояти, R — шара, far — между их серединами; to — куда от рукояти смотрит шар (в осях рукояти), toL — у левой. only — в одной руке. */
interface Bells { kind: 'pressbells'; r: number; R: number; far: number; to: [number, number, number]; toL?: [number, number, number]; only?: 'r' | 'l' }

function oneBell(k: Kit, o: THREE.Group, g: Bells, to: P3, side: Side) {
  const y = new THREE.Vector3(...to).normalize().negate(), x = new THREE.Vector3(1, 0, 0), body = new THREE.Group(); // y — от шара к рукояти
  x.addScaledVector(y, -x.dot(y)).normalize();
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  o.add(body);
  const { R, far, r } = g, iron = k.mat('plate', side), flat = R * 0.9, pts: THREE.Vector2[] = [new THREE.Vector2(0.0001, -flat)];
  for (let i = 0; i <= 40; i++) { const a = -Math.asin(0.9) + (i / 40) * (Math.asin(0.9) + Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0001, R * Math.cos(a)), R * Math.sin(a))); }
  k.add(body, new THREE.LatheGeometry(pts, 48), iron, 0, -far, 0);
  // дужка: прямая рукоять, плавно расходится к шару
  k.tube(body, k.mat('steel', side), [[-0.05, -far + R * 0.72, 0], [-0.072, -0.034, 0], [-0.058, 0, 0], [0.058, 0, 0], [0.072, -0.034, 0], [0.05, -far + R * 0.72, 0]], r, 0.03, 20);
  k.rod(body, k.mat('knurl', side), r + 0.0004, 0.08, 0);
  // светлое кольцо на шаре
  const ring = k.add(body, new THREE.TorusGeometry(R * 0.955, 0.004, 10, 60), k.mat('steel', side), 0, -far + R * 0.28, 0);
  ring.rotation.x = Math.PI / 2;
}
function pressbells(k: Kit, g: Bells) {
  Object.assign(k.veil, { from: 0.98, to: 1, min: 0.9 });
  const sides = SIDES.filter((s) => !g.only || (g.only === 'r') === (s < 0)), list = sides.map((s) => {
    const o = new THREE.Group();
    o.userData.moving = true;
    k.group.add(o);
    oneBell(k, o, g, s > 0 ? g.toL ?? g.to : g.to, s);
    return o;
  });
  // у левой руки шар — отражение правого: сам он симметричен, отражается только направление
  k.poses.push((s) => list.forEach((o, i) => place(o, sides[i], s)));
  k.reach.push((s) => list.flatMap((o, i) => { place(o, sides[i], s); return corners(o); }));
}

/** Силовая рама: half — стойки от середины, z0 и z1 — задние и передние, pin — высота оси упоров, под которые давит гриф, low — нижних страховочных. */
interface Cage { kind: 'presscage'; half: number; z0: number; z1: number; height: number; pin: number; low: number; r: number }
function presscage(k: Kit, g: Cage) {
  const { group, box, bar, feet, mat } = k;
  Object.assign(k.veil, { from: 0.6, to: 0.85, min: 0.2 });
  for (const s of SIDES) {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s), x = s * g.half, mid = (g.z0 + g.z1) / 2;
    for (const z of [g.z0, g.z1]) {
      box(group, F, 0.06, g.height, 0.06, x, g.height / 2, z);
      for (let y = 0.35; y < g.height - 0.1; y += 0.1) for (const e of SIDES) bar(group, R, [x, y, z + e * 0.0295], [x, y, z + e * 0.0308], 0.008, 12);
    }
    box(group, F, 0.06, 0.06, g.z1 - g.z0 + 0.3, x, 0.034, mid);
    feet(group, [[x, 0, g.z0 - 0.14], [x, 0, g.z1 + 0.14]], 0.072, 0.05, s);
    box(group, F, 0.06, 0.06, g.z1 - g.z0, x, g.height - 0.03, mid);
    for (const y of [g.pin, g.low]) { bar(group, S, [x, y, g.z0 - 0.06], [x, y, g.z1 + 0.06], g.r, 20); bar(group, R, [x, y, g.z1 + 0.034], [x, y, g.z1 + 0.06], g.r * 1.7, 20); }
  }
  for (const [y, z] of [[g.height - 0.03, g.z0], [g.height - 0.03, g.z1], [0.034, g.z0]]) box(group, mat('frame'), g.half * 2, 0.06, 0.06, 0, y, z);
}

/** Набивной мяч: середина и радиус. */
interface Ball { kind: 'pressball'; at: [number, number, number]; r: number }
function pressball(k: Kit, g: Ball) {
  const o = new THREE.Group();
  o.position.set(...g.at);
  o.rotation.set(0.5, 0.3, 0.35);
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 48, 32), k.mat('plate'));
  for (const a of [0, 1, 2]) { const t = k.add(o, new THREE.TorusGeometry(g.r * 0.9995, 0.0035, 8, 72), k.mat('steel')); if (a === 1) t.rotation.x = Math.PI / 2; if (a === 2) t.rotation.y = Math.PI / 2; }
}

/** Мишень на стене: круг радиуса r на высоте y, лицом к человеку. */
interface Aim { kind: 'presstarget'; y: number; z: number; r: number }
function presstarget(k: Kit, g: Aim) {
  k.bar(k.group, k.mat('rubber'), [0, g.y, g.z], [0, g.y, g.z - 0.012], g.r, 64);
  for (const q of [1, 0.55]) k.add(k.group, new THREE.TorusGeometry(g.r * q, 0.009, 10, 72), k.mat('steel'), 0, g.y, g.z - 0.013);
  k.bar(k.group, k.mat('steel'), [0, g.y, g.z - 0.01], [0, g.y, g.z - 0.016], 0.03, 32);
}

/** Скамья с поднятой спинкой, за верх которой держатся: at — место верхнего края [x, z], turn — куда смотрит лицо спинки, °, top — его высота. */
interface Lean { kind: 'presslean'; at: [number, number]; turn: number; top: number }
function presslean(k: Kit, g: Lean) {
  const own = { ...k, group: new THREE.Group() }, tilt = 75, back = 0.6, a = tilt * Math.PI / 180, seat = g.top - back * Math.sin(a);
  incline(own, { kind: 'incline', top: seat, z: back * Math.cos(a), width: 0.29, thick: 0.07, tilt, back, seat: 0.36, rise: 4, adjust: true });
  own.group.position.set(g.at[0], 0, g.at[1]);
  own.group.rotation.y = g.turn * Math.PI / 180;
  k.group.add(own.group);
}

export const GEAR = { presslean, pressbells, presscage, pressball, presstarget };
