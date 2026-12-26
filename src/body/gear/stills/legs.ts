import * as THREE from 'three';
import { PLATES, SHAFT, loaded, plateGeometry } from '../free';
import { SIDES, corners, creased, type Kit, type P3 } from '../kit';

// Снаряды только для неподвижных картинок: ноги.

const DEG = Math.PI / 180;
/** Группа, которая стоит по числам из tracks: точка и поворот. */
function placed(k: Kit, name: string) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  const put = (v: number[]) => { o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]); };
  k.poses.push(({ at }) => put(at[name]));
  k.reach.push(({ at }) => { put(at[name]); return corners(o); });
  return o;
}

/** Гиря: w — половина ширины дужки у кистей, r — радиус дужки, size — радиус шара. Ноль — между кистями на боковых сторонах дужки. */
export interface Kettle { kind: 'kettle'; w: number; r: number; size: number }
function kettle(k: Kit, g: Kettle) {
  const o = placed(k, 'kettle'), y = -0.052 - g.size * 0.86, pts: THREE.Vector2[] = [new THREE.Vector2(0.0001, -g.size * 0.88), new THREE.Vector2(g.size * 0.47, -g.size * 0.88)];
  for (let a = -60; a <= 90; a += 6) pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a * DEG) * g.size), Math.sin(a * DEG) * g.size));
  k.add(o, new THREE.LatheGeometry(pts, 64), k.mat('plate'), 0, y, 0);
  k.tube(o, k.mat('steel'), [[-g.w * 0.92, y + g.size * 0.6, 0], [-g.w, 0, 0], [-g.w, 0.062, 0], [g.w, 0.062, 0], [g.w, 0, 0], [g.w * 0.92, y + g.size * 0.6, 0]], g.r, 0.034, 24);
}

/** Блин в руках: в tracks.disc — середина внутренней стороны и поворот, ось — x. */
export interface Disc { kind: 'stilldisc'; kg: number }
function disc(k: Kit, g: Disc) {
  const o = placed(k, 'disc'), [r, w] = PLATES[g.kg];
  k.add(o, plateGeometry(r, w), k.mat('plate'));
  k.bar(o, k.mat('steel'), [0.003, 0, 0], [w - 0.003, 0, 0], 0.0285, 32);
  k.bar(o, k.mat('rubber'), [0.002, 0, 0], [w - 0.002, 0, 0], 0.024, 32);
}

/** Шестигранный гриф: рукояти на высоте y, от середины на x; втулки с блинами по бокам. */
export interface TrapBar { kind: 'stilltrapbar'; y: number; z: number; x: number; r: number; plates: number[] }
function trapbar(k: Kit, g: TrapBar) {
  const o = new THREE.Group(), S = k.mat('steel'), side = g.x + 0.1, long = 0.38, t = 0.019;
  o.position.set(0, g.y, g.z);
  k.group.add(o);
  k.tube(o, S, [[-0.001, 0, long], [0.19, 0, long], [side, 0, 0.12], [side, 0, -0.12], [0.19, 0, -long], [-0.19, 0, -long], [-side, 0, -0.12], [-side, 0, 0.12], [-0.19, 0, long], [0.001, 0, long]], t, 0.03, 20);
  for (const s of SIDES) {
    const z = 0.12 + (long - 0.12) * (side - g.x) / (side - 0.19) - 0.004;
    k.bar(o, S, [s * g.x, 0, -z], [s * g.x, 0, z], g.r * 0.92);
    k.bar(o, k.mat('knurl'), [s * g.x, 0, -0.075], [s * g.x, 0, 0.075], g.r);
  }
  const moving = new THREE.Group(), own: Kit = { ...k, poses: [], reach: [] };
  o.add(moving);
  loaded(own, moving, g.plates, side + 0.012, 0.23);
  k.reach.push(() => own.reach.flatMap((f) => f({ bar: [g.y, g.z], at: {} })));
}

/** Каретка на полозьях для приседания лёжа: подушка спины от from до to (z), roll — нижний край валиков у плеч, plate — середина стоп на платформе [высота, z], tip — её наклон. */
export interface LieSled { kind: 'liesled'; top: number; width: number; thick: number; tilt: number; from: number; to: number; roll: number; hand: [number, number, number, number]; r: number; plate: [number, number]; tip: number }
function liesled(k: Kit, g: LieSled) {
  const { group, box, beam, bar, handle, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), t = Math.tan(g.tilt * DEG), on = (z: number, deep: number, x = 0): P3 => [x, g.top - z * t - deep, z];
  const X = 0.23, rail = g.top - 0.23, z0 = g.from - 0.2, z1 = g.plate[1] + 0.12, head = g.roll - 0.06;
  // подушка спины и головы на подложке
  beam(group, mat('pad'), on(head + 0.005, g.thick / 2), on(g.to, g.thick / 2), g.width, g.thick, 0.026);
  beam(group, mat('pad'), on(g.from, g.thick / 2), on(head - 0.005, g.thick / 2), g.width - 0.06, g.thick, 0.026);
  beam(group, F, on(g.from + 0.03, g.thick + 0.012), on(g.to - 0.03, g.thick + 0.012), 0.24, 0.024, 0.005);
  // каретка: боковины с роликами на направляющих
  for (const s of SIDES) {
    beam(group, F, [s * (X - 0.06), rail + 0.075, g.from + 0.1], [s * (X - 0.06), rail + 0.075, g.to - 0.06], 0.05, 0.05);
    for (const z of [g.from + 0.16, g.to - 0.12]) {
      box(group, F, 0.045, g.top - rail - g.thick - 0.07, 0.06, s * 0.1, (g.top + rail - g.thick + 0.04) / 2, z);
      box(group, F, 0.1, 0.045, 0.06, s * 0.13, rail + 0.075, z);
      bar(group, R, [s * (X - 0.018), rail + 0.052, z], [s * (X + 0.018), rail + 0.052, z], 0.032, 32);
      bar(group, S, [s * (X - 0.05), rail + 0.052, z], [s * (X + 0.026), rail + 0.052, z], 0.01, 18);
    }
    bar(group, S, [s * X, rail, z0 + 0.03], [s * X, rail, z1], 0.021, 28);
    // валик у плеча
    const zr = g.roll - 0.045, y = on(zr, 0)[1];
    bar(group, mat('pad'), [s * 0.16, y + 0.02, zr], [s * 0.16, y + 0.2, zr], 0.045, 40);
    bar(group, F, [s * 0.16, y - g.thick - 0.02, zr], [s * 0.16, y + 0.212, zr], 0.014, 20);
    bar(group, F, [s * 0.04, y - g.thick - 0.012, zr], [s * 0.16, y - g.thick - 0.012, zr], 0.016, 20);
    // рукоять сбоку от таза
    const [x, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), at = (d: number): P3 => [s * x, yh + d * dy, zh + d * dz], yb = rail + 0.09;
    k.tube(group, F, [[s * (X - 0.06), yb, zh - 0.12], [s * x, yb, zh - 0.12], at(-0.075), at(0.07)], g.r * 0.86, 0.04, 20);
    handle(group, at(-0.062), at(0.066), g.r);
    // стойки рамы
    for (const z of [z0 + 0.03, z1 - 0.02]) box(group, F, 0.07, rail + 0.02, 0.07, s * X, (rail + 0.02) / 2 + 0.01, z);
    box(group, F, 0.07, 0.055, z1 + 0.42 - z0, s * X, 0.036, (z1 + 0.42 + z0) / 2);
    feet(group, [[s * X, 0, z0], [s * X, 0, z1 + 0.42]], 0.084, 0.06);
    // опора платформы
    box(group, F, 0.07, g.plate[0] + 0.16, 0.07, s * X, (g.plate[0] + 0.16) / 2 + 0.01, z1 + 0.05);
  }
  for (const z of [z0 + 0.03, z1 + 0.05]) box(group, F, X * 2, 0.05, 0.06, 0, rail - 0.05, z);
  box(group, F, X * 2, 0.06, 0.06, 0, g.plate[0] + 0.13, z1 + 0.05);
  const o = new THREE.Group(), h = 0.52;
  o.position.set(0, g.plate[0], g.plate[1]);
  o.rotation.x = (90 - g.tip) * DEG;
  group.add(o);
  box(o, F, 0.56, h, 0.012, 0, 0.03, 0.009, 0.005);
  for (let i = 0; i < 11; i++) box(o, R, 0.51, 0.024, 0.006, 0, 0.03 + (i - 5) * 0.044, 0.003, 0.0025);
  // груз за платформой, трос идёт к каретке под ней
  const zs = z1 + 0.27, high = 1.42, st = k.stack(group, { x: 0, z: zs, base: 0.12, width: 0.3, depth: 0.13, count: 14, picked: 6, height: high });
  st.lift(0.16);
  for (const s of SIDES) box(group, F, 0.06, high, 0.07, s * X, high / 2 + 0.01, zs);
  box(group, F, X * 2 + 0.06, 0.07, 0.09, 0, high, zs);
  k.pulley(group, [0, high - 0.09, zs], 'x', 0.05); k.pulley(group, [0, rail - 0.03, zs - 0.14], 'x', 0.05);
  k.still(group, [0, st.top.y + 0.16, zs], [0, high - 0.09, zs + 0.0]);
  k.still(group, [0, high - 0.12, zs - 0.05], [0, rail - 0.03, zs - 0.09]);
  k.still(group, [0, rail + 0.02, zs - 0.14], [0, rail + 0.03, g.to - 0.1]);
}

/** Большая покрышка: at — середина, tilt — на сколько ° поднят ближний край. */
export interface Tyre { kind: 'tyre'; r: number; width: number; at: [number, number, number]; tilt: number }
function tyre(k: Kit, g: Tyre) {
  const o = new THREE.Group(), { r: R, width: w } = g, h = w / 2, V2 = (a: number, b: number) => new THREE.Vector2(a, b), hole = R * 0.52;
  o.position.set(...g.at);
  o.rotation.x = g.tilt * DEG;
  k.group.add(o);
  const p = [V2(hole, -h * 0.62), V2(hole + 0.02, -h * 0.8), V2(R * 0.72, -h), V2(R * 0.88, -h * 0.97), V2(R - 0.045, -h * 0.86), V2(R - 0.028, -h * 0.72), V2(R - 0.028, h * 0.72), V2(R - 0.045, h * 0.86), V2(R * 0.88, h * 0.97), V2(R * 0.72, h), V2(hole + 0.02, h * 0.8), V2(hole, h * 0.62), V2(hole + 0.03, h * 0.5), V2(R - 0.1, h * 0.6), V2(R - 0.1, -h * 0.6), V2(hole + 0.03, -h * 0.5), V2(hole, -h * 0.62)];
  k.add(o, creased(new THREE.LatheGeometry(p, 96)), k.mat('rubber'));
  // протектор: косые грунтозацепы ёлочкой
  const n = 30;
  for (let i = 0; i < n; i++) for (const s of SIDES) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2, lug = new THREE.Group();
    lug.rotation.y = a;
    o.add(lug);
    const b = k.box(lug, k.mat('plate'), 0.055, h * 0.98, 0.034, 0, s * h * 0.46, R - 0.018, 0.008);
    b.rotation.z = s * 0.38;
  }
  for (const s of SIDES) for (const q of [0.66, 0.8]) { const ring = k.add(o, new THREE.TorusGeometry(R * q, 0.006, 10, 90), k.mat('plate'), 0, s * h * (q > 0.7 ? 1.0 : 0.95), 0); ring.rotation.x = Math.PI / 2; }
}

/** Сани для толкания: x и z — стойки, r — их радиус, high — верх стоек, plates — сколько блинов по 20 кг. */
export interface PushSled { kind: 'pushsled'; x: number; z: number; r: number; high: number; plates: number }
function pushsled(k: Kit, g: PushSled) {
  const { group, box, beam, bar, tube, mat } = k, F = mat('frame'), S = mat('steel'), X = 0.31, z1 = g.z + 0.82, z0 = g.z - 0.1, y = 0.075;
  for (const s of SIDES) {
    // полоз с загнутыми концами
    tube(group, S, [[s * X, 0.1, z0 - 0.07], [s * X, 0.018, z0 + 0.02], [s * X, 0.018, z1 - 0.02], [s * X, 0.12, z1 + 0.1]], 0.018, 0.06, 18);
    box(group, F, 0.06, 0.075, z1 - z0 - 0.02, s * X, y, (z0 + z1) / 2);
    // стойка в гнезде и подкос
    bar(group, S, [s * g.x, 0.08, g.z], [s * g.x, g.high, g.z], g.r, 32);
    bar(group, mat('rubber'), [s * g.x, g.high, g.z], [s * g.x, g.high + 0.012, g.z], g.r * 1.08, 32);
    bar(group, F, [s * g.x, 0.06, g.z], [s * g.x, 0.3, g.z], g.r + 0.012, 32);
    beam(group, F, [s * g.x, 0.27, g.z + 0.02], [s * g.x, 0.1, g.z + 0.27], 0.045, 0.045);
    beam(group, F, [s * g.x, y, g.z + 0.02], [s * g.x, y, z1 - 0.05], 0.05, 0.05);
  }
  for (const z of [g.z, g.z + 0.32, z1 - 0.06]) box(group, F, X * 2, 0.06, 0.07, 0, y + 0.002, z);
  box(group, F, X * 2 - 0.06, 0.012, 0.42, 0, y + 0.036, g.z + 0.47, 0.004);
  // блины лежат на штыре
  const [r, w] = PLATES[20], zp = g.z + 0.47;
  bar(group, S, [0, y, zp], [0, y + 0.5, zp], SHAFT.sleeveR, 28);
  for (let i = 0; i < g.plates; i++) { const m = k.add(group, plateGeometry(r, w), mat('plate'), 0, y + 0.044 + i * (w + 0.002), zp); m.rotation.z = Math.PI / 2; }
}

/** Йок: перекладина на высоте y, стойки от середины на x, lift — просвет до пола. */
export interface YokeFrame { kind: 'yokeframe'; y: number; z: number; x: number; r: number; post: number; lift: number; plates: number[] }
function yokeframe(k: Kit, g: YokeFrame) {
  const { group, box, bar, beam, mat } = k, F = mat('frame'), S = mat('steel'), o = new THREE.Group();
  o.position.z = g.z;
  group.add(o);
  bar(o, S, [-g.x - 0.02, g.y, 0], [g.x + 0.02, g.y, 0], g.r, 36);
  const low = g.lift + 0.03, top = g.y + 0.16;
  for (const s of SIDES) {
    const x = s * g.x;
    bar(o, F, [x, low, 0], [x, top, 0], g.post, 32);
    bar(o, mat('rubber'), [x, top, 0], [x, top + 0.014, 0], g.post * 1.06, 32);
    bar(o, F, [x, g.y - 0.055, 0], [x, g.y + 0.055, 0], g.post + 0.013, 32);
    k.knob(o, [x + s * 0.03, g.y, 0], [x + s * 0.06, g.y, 0], 0.02);
    box(o, F, 0.075, 0.06, 1.1, x, low, 0);
    for (const e of SIDES) {
      beam(o, F, [x, low + 0.02, e * 0.42], [x, 0.62, e * 0.02], 0.045, 0.045);
      box(o, mat('rubber'), 0.08, 0.066, 0.05, x, low, e * 0.545, 0.012);
      // блины на штырях у концов полоза
      const [pr, w] = PLATES[g.plates[0]];
      g.plates.forEach((_, i) => { const m = k.add(o, plateGeometry(pr, w), mat('plate'), x + s * (0.045 + i * (w + 0.002)), low + 0.215, e * 0.3); if (s < 0) m.rotation.y = Math.PI; });
      bar(o, S, [x, low + 0.215, e * 0.3], [x + s * 0.2, low + 0.215, e * 0.3], SHAFT.sleeveR, 26);
      box(o, F, 0.05, 0.24, 0.05, x, low + 0.12, e * 0.3);
    }
  }
}

/** Сгибание ног стоя: knee — ось рычага у колена правой ноги, roll — ось валика [высота, z], thigh и belly — где подушки касаются бёдер и живота [высота, z], hand — рукояти. */
export interface StandCurl { kind: 'stillstandcurl'; knee: P3; roll: [number, number]; rr: number; thigh: [number, number]; belly: [number, number]; hand: [number, number, number, number]; r: number }
function standcurl(k: Kit, g: StandCurl) {
  const { group, box, beam, bar, handle, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), post = Math.max(g.thigh[1], g.belly[1]) + 0.17, zt = post + 0.33, high = 1.55, X = 0.2;
  // подушки для бёдер и живота на передней стойке
  for (const [[y, z], h, w] of [[g.thigh, 0.13, 0.42], [g.belly, 0.24, 0.3]] as const) {
    box(group, mat('pad'), w, h, 0.07, 0, y, z + 0.035 - 0.012, 0.026);
    box(group, F, w * 0.75, h * 0.75, 0.012, 0, y, z + 0.064, 0.004);
    beam(group, F, [0, y, z + 0.06], [0, y, post], 0.05, 0.05);
  }
  box(group, F, 0.07, g.belly[0] + 0.1, 0.07, 0, (g.belly[0] + 0.1) / 2 + 0.01, post);
  // рукояти
  const [x, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), yb = g.belly[0] + 0.06;
  for (const s of SIDES) {
    const at = (d: number): P3 => [s * x, yh + d * dy, zh + d * dz];
    k.tube(group, F, [at(-0.06), at(0.085), [s * x, yb, post + 0.02], [0, yb, post + 0.02]], g.r * 0.88, 0.04, 20);
    handle(group, at(-0.062), at(0.062), g.r);
  }
  // пол: площадка под стопой, балки к башне
  box(group, F, 0.07, 0.05, zt + 0.2 - post, 0, 0.034, (zt + 0.2 + post) / 2);
  box(group, F, 0.62, 0.055, 0.07, 0, 0.034, post); feet(group, [[-0.3, 0, post], [0.3, 0, post]], 0.05, 0.082);
  box(group, F, 0.62, 0.055, 0.07, 0, 0.034, zt + 0.2); feet(group, [[-0.3, 0, zt + 0.2], [0.3, 0, zt + 0.2]], 0.05, 0.082);
  // рычаг: ось сбоку от правого колена
  const xa = g.knee[0] - 0.13, [, ky, kz] = g.knee;
  beam(group, F, [xa - 0.03, ky, kz], [xa - 0.03, ky, post], 0.045, 0.06);
  box(group, F, Math.abs(xa) + 0.05, 0.06, 0.06, xa / 2 - 0.02, ky, post);
  bar(group, S, [xa - 0.06, ky, kz], [xa + 0.03, ky, kz], 0.016, 24);
  bar(group, F, [xa - 0.012, ky, kz], [xa + 0.018, ky, kz], 0.05, 40);
  beam(group, F, [xa + 0.006, ky, kz], [xa + 0.006, g.roll[0], g.roll[1]], 0.028, 0.045);
  bar(group, S, [xa - 0.01, g.roll[0], g.roll[1]], [g.knee[0] + 0.1, g.roll[0], g.roll[1]], 0.012, 20);
  bar(group, mat('pad'), [xa + 0.028, g.roll[0], g.roll[1]], [g.knee[0] + 0.09, g.roll[0], g.roll[1]], g.rr, 40);
  // груз в башне впереди
  const st = k.stack(group, { x: 0, z: zt, base: 0.12, width: 0.28, depth: 0.13, count: 13, picked: 4, height: high });
  st.lift(0.2);
  for (const s of SIDES) box(group, F, 0.055, high, 0.07, s * X, high / 2 + 0.01, zt);
  box(group, F, X * 2 + 0.055, 0.07, 0.09, 0, high, zt);
  box(group, F, X * 2, 0.05, 0.07, 0, 0.034, zt);
  k.pulley(group, [0, high - 0.09, zt - 0.05], 'x', 0.05); k.pulley(group, [0, ky, zt - 0.13], 'x', 0.045);
  k.still(group, [0, st.top.y + 0.2, zt], [0, high - 0.09, zt]);
  k.still(group, [0, high - 0.09, zt - 0.1], [0, ky, zt - 0.09]);
  k.still(group, [0, ky + 0.045, zt - 0.13], [0, ky + 0.045, post]);
  bar(group, R, [xa - 0.062, ky, kz], [xa - 0.07, ky, kz], 0.02, 24);
}

/** Скользящие диски под пятками. */
export interface Gliders { kind: 'gliders'; x: number; z: number; r: number; thick: number }
function gliders(k: Kit, g: Gliders) {
  for (const s of SIDES) {
    k.bar(k.group, k.mat('plate'), [s * g.x, 0, g.z], [s * g.x, g.thick, g.z], g.r, 56, g.r - 0.006);
    k.bar(k.group, k.mat('rubber'), [s * g.x, g.thick - 0.002, g.z], [s * g.x, g.thick + 0.0006, g.z], g.r * 0.8, 56);
  }
}

/** Лента через точки [место, направление её ширины]: концы сходятся за стойкой. */
export interface Sling { kind: 'sling'; pts: [P3, P3][]; width: number; thick: number }
function sling(k: Kit, g: Sling) {
  const v = (p: P3) => new THREE.Vector3(...p), way = new THREE.CatmullRomCurve3(g.pts.map(([p]) => v(p)), false, 'centripetal'), n = 260, last = g.pts.length - 1;
  const pos: number[] = [], idx: number[] = [], side = new THREE.Vector3(), prev = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, f = Math.min(last - 1e-6, t * last), j = Math.floor(f), p = way.getPoint(t), d = way.getTangent(t), a = v(g.pts[j][1]), b = v(g.pts[j + 1][1]);
    if (a.dot(b) < 0) b.negate();
    side.copy(a).lerp(b, f - j).addScaledVector(d, -side.dot(d)).normalize();
    if (i && side.dot(prev) < 0) side.negate();
    prev.copy(side);
    const m = side.clone().cross(d).normalize();
    for (const [s, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(...p.clone().addScaledVector(side, s * g.width / 2).addScaledVector(m, h * g.thick / 2).toArray());
    if (i) for (let e = 0; e < 4; e++) { const [q, w] = [(i - 1) * 4 + e, (i - 1) * 4 + ((e + 1) % 4)]; idx.push(q, w, q + 4, w, w + 4, q + 4); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  k.add(k.group, creased(geo), k.mat('cord'));
}

export const GEAR = { sling, kettle, stilldisc: disc, stilltrapbar: trapbar, liesled, tyre, pushsled, yokeframe, stillstandcurl: standcurl, gliders };
