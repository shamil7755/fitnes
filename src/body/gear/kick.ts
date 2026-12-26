import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: отведение ноги назад: тренажёр и блок.

/**
 * Отведение ноги назад стоя: человек лежит грудью на наклонной подушке, предплечья — на подлокотниках, одна стопа — на подставке, другая толкает площадку рычага.
 * step — подставка [верх, z от, z до]; chest — середина грудной подушки [высота, z] и её наклон к полу, °; rest — подлокотники [от середины, верх, z от, z до];
 * hand — рукояти [от середины, высота, z, наклон вперёд, °], r — их радиус; axle — ось рычага [высота, z], arm — от неё до голеностопа;
 * foot — площадка [наклон к рычагу, °, от голеностопа до подошвы, пятка, носок]; from — угол рычага, при котором груз стоит на месте.
 */
export interface GluteKick {
  kind: 'glutekick';
  step: [number, number, number]; chest: [number, number, number]; rest: [number, number, number, number]; hand: [number, number, number, number]; r: number;
  axle: [number, number]; arm: number; foot: [number, number, number, number]; from: number;
}

/** Поручень на блочной стойке, за него держатся стоя: z — стойка, y — высота, out — от неё до поручня (к человеку), half — половина его длины, r — радиус накладок. */
export interface GrabBar { kind: 'grabbar'; z: number; y: number; out: number; half: number; r: number }

const DEG = Math.PI / 180, POST = 0.07, WHEEL = 0.045;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Тренажёр для ягодиц стоя: рычаг качается слева от человека, широкая площадка подходит к любой ноге; башня с грузом впереди. */
export function glutekick(k: Kit, g: GluteKick) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  Object.assign(k.veil, { from: 0.8, to: 0.96, min: 0.16 });
  const [ya, za] = g.axle, [xr, yr, zr0, zr1] = g.rest, [xh, yh, zh, tip] = g.hand;
  const xb = 0.345, xc = 0.285, xl = 0.24, rc = 0.15; // от середины: боковая балка, кулачок с тросом, рычаг; радиус кулачка
  const zs = zh + 0.27, yt = 1.56, zp = 0.03; // груз, верхняя балка, задняя поперечина

  // ---------- башня: портал, между стойками — груз ----------
  for (const s of SIDES) {
    const Fs = mat('frame', s);
    box(group, Fs, POST, yt, POST, s * xb, yt / 2, zs);
    box(group, Fs, POST, 0.055, 0.6, s * xb, 0.034, zs);
    feet(group, [[s * xb, 0, zs - 0.285], [s * xb, 0, zs + 0.285]], 0.084, 0.05, s);
    for (const e of SIDES) beam(group, Fs, [s * xb, 0.05, zs + e * 0.22], [s * xb, 0.29, zs + e * 0.02], 0.035, 0.035);
  }
  box(group, F, xb * 2 + POST, 0.08, POST, 0, yt, zs);
  for (const s of SIDES) box(group, R, 0.014, 0.086, POST + 0.006, s * (xb + POST / 2 + 0.003), yt, zs, 0.006);
  box(group, F, xb * 2, 0.05, 0.06, 0, 0.034, zs);
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: 0.34, depth: 0.12, count: 14, picked: 6, height: yt - 0.04 });

  // трос: кулачок → ролик у стойки → вверх → два ролика над балкой → груз
  const yw = yt + 0.04 + WHEEL + 0.012, yc = ya - rc;
  k.pulley(group, [xc, yc + WHEEL, zs - WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, 0.05, 0.1, xc + s * 0.0165, yc + WHEEL, zs - 0.025, 0.002);
  bar(group, S, [xc - 0.022, yc + WHEEL, zs - 0.005], [xb - 0.03, yc + WHEEL, zs - 0.005], 0.009, 16);
  for (const x of [WHEEL, xc - WHEEL]) {
    k.pulley(group, [x, yw, zs], 'z', WHEEL);
    for (const s of SIDES) box(group, F, 0.036, WHEEL + 0.05, 0.005, x, yw - WHEEL / 2 - 0.008, zs + s * 0.0165, 0.002);
  }
  k.still(group, [xc, yc, za], [xc, yc, zs - WHEEL]);
  k.still(group, [xc, yc + WHEEL, zs], [xc, yw, zs]);
  k.still(group, [xc - WHEEL, yw + WHEEL, zs], [WHEEL, yw + WHEEL, zs]);
  const drop = k.cable(group), lift = (h: number) => { pack.lift(h); drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs)); };

  // ---------- рама ----------
  // боковая балка несёт ось рычага, под её концом — стойка
  box(group, F, 0.06, POST, zs - za + 0.05, xb, ya, (zs + za - 0.05) / 2);
  box(group, R, 0.066, POST + 0.006, 0.014, xb, ya, za - 0.053, 0.006);
  box(group, F, 0.06, ya, 0.06, xb, ya / 2, zp);
  beam(group, F, [xb, ya - 0.26, zp + 0.02], [xb, ya - 0.02, zp + 0.24], 0.035, 0.04);
  beam(group, F, [xb, ya - 0.26, zs - 0.02], [xb, ya - 0.02, zs - 0.24], 0.035, 0.04);
  // балка по полу и задняя поперечина
  box(group, F, POST, 0.05, zs - zp, 0, 0.034, (zs + zp) / 2);
  box(group, F, xb * 2 + 0.03, 0.055, POST, 0, 0.034, zp);
  feet(group, [[-xb - 0.01, 0, zp], [xb + 0.01, 0, zp]], 0.05, 0.082);

  // подставка для опорной ноги: рифлёная резина на раме
  const [top, z0, z1] = g.step, wide = 0.42, zc = (z0 + z1) / 2, len = z1 - z0;
  box(group, F, wide, 0.028, len, 0, top - 0.022, zc, 0.006);
  box(group, R, wide - 0.02, 0.009, len - 0.02, 0, top - 0.0045, zc, 0.004);
  for (const s of SIDES) for (const z of [z0 + 0.03, z1 - 0.03]) box(group, F, 0.04, top - 0.03, 0.04, s * (wide / 2 - 0.04), (top - 0.03) / 2 + 0.004, z, 0.004);

  // ---------- опора для корпуса ----------
  // стойка: труба в трубе, высоту держит фиксатор; сверху — поперечина с подлокотниками
  const th = 0.055, ys = yr - th - 0.034, zv = zr0 + (zr1 - zr0) * 0.62, mid = 0.6;
  box(group, F, 0.075, mid, 0.075, 0, mid / 2, zv);
  box(group, S, 0.055, ys - mid, 0.055, 0, (ys + mid) / 2, zv, 0.006);
  box(group, R, 0.082, 0.02, 0.082, 0, mid + 0.004, zv, 0.006);
  knob(group, [-0.036, mid - 0.06, zv], [-0.076, mid - 0.06, zv], 0.024);
  for (let i = 0; i < 5; i++) bar(group, R, [-0.0282, mid + 0.06 + i * 0.045, zv], [-0.0274, mid + 0.06 + i * 0.045, zv], 0.0055, 14);
  beam(group, F, [0, 0.05, zv + 0.2], [0, 0.3, zv + 0.02], 0.04, 0.045);
  box(group, F, xr * 2 + 0.05, 0.05, 0.05, 0, ys, zv);
  const lean = tip * DEG;
  for (const s of SIDES) {
    const Fs = mat('frame', s), zc2 = (zr0 + zr1) / 2, x = s * xr;
    box(group, mat('pad', s), 0.115, th, zr1 - zr0, x, yr - th / 2, zc2, 0.024);
    box(group, Fs, 0.085, 0.01, zr1 - zr0 - 0.04, x, yr - th - 0.005, zc2, 0.004);
    // рукоять: труба выходит из-под подлокотника и поднимается к кисти
    const on = (d: number): P3 => [s * xh, yh + d * Math.cos(lean), zh + d * Math.sin(lean)], low = (ys - yh) / Math.cos(lean);
    tube(group, mat('steel', s), [[s * xh, ys, zr0 + 0.05], [s * xh, ys, zh + low * Math.sin(lean)], on(0.075)], 0.0135, 0.045, 20);
    handle(group, on(-0.062), on(0.066), g.r, s);
  }
  // грудная подушка на кронштейне от стойки
  const [yq, zq, tilt] = g.chest, a = tilt * DEG, thick = 0.07, long = 0.34;
  const at = (along: number, deep: number): P3 => [0, yq + along * Math.sin(a) - deep * Math.cos(a), zq + along * Math.cos(a) + deep * Math.sin(a)];
  beam(group, mat('pad'), at(-long / 2, thick / 2), at(long / 2, thick / 2), 0.27, thick, 0.026);
  beam(group, F, at(-long / 2 + 0.04, thick + 0.006), at(long / 2 - 0.04, thick + 0.006), 0.18, 0.012, 0.004);
  beam(group, F, at(0.03, thick + 0.012), [0, ys, zv - 0.01], 0.05, 0.05);

  // ---------- рычаг ----------
  // висит на оси отвесно при угле 0; назад — плюс
  bar(group, F, [xb - 0.042, ya, za], [xb + 0.042, ya, za], 0.042, 32);
  bar(group, S, [xl - 0.045, ya, za], [xb + 0.052, ya, za], 0.0165, 24);
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  bar(o, F, [xl - 0.036, 0, 0], [xl + 0.032, 0, 0], 0.036, 32);
  const cam = k.pulley(o, [xc, 0, 0], 'x', rc, undefined, false);
  for (const s of SIDES) k.add(cam, new THREE.CylinderGeometry(rc * 0.8, rc * 0.8, 0.004, 48), F, 0, s * 0.008, 0);
  for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; k.add(cam, new THREE.CylinderGeometry(0.013, 0.013, 0.0215, 20), R, Math.cos(t) * rc * 0.56, 0, Math.sin(t) * rc * 0.56); }
  // площадка в своих осях: подошва — плоскость y = −under, носок — вдоль z
  const [nu, under, heel, toe] = g.foot, f = new THREE.Group();
  f.position.y = -g.arm;
  f.rotation.x = nu * DEG;
  o.add(f);
  const px0 = -0.19, px1 = 0.17, pw = px1 - px0, xm = (px0 + px1) / 2, pz0 = heel - 0.014, pz1 = toe + 0.02, pzm = (pz0 + pz1) / 2, P = mat('plate');
  box(f, P, pw, 0.01, pz1 - pz0, xm, -under - 0.012, pzm, 0.004);
  for (const x of [px0 + 0.006, px1 - 0.006]) box(f, F, 0.012, 0.022, pz1 - pz0 + 0.006, x, -under - 0.014, pzm, 0.004);
  for (const x of [px0 + 0.09, px1 - 0.09]) box(f, F, 0.03, 0.014, pz1 - pz0 - 0.02, x, -under - 0.022, pzm, 0.004);
  for (let i = 0, n = 8; i < n; i++) box(f, R, pw - 0.03, 0.0075, 0.02, xm, -under - 0.0036, pz0 + 0.028 + ((pz1 - pz0 - 0.042) * i) / (n - 1), 0.003);
  // бортик за пяткой: на него она и давит
  box(f, F, pw, 0.066, 0.01, xm, -under + 0.014, heel - 0.018, 0.005);
  box(f, R, pw - 0.02, 0.05, 0.013, xm, -under + 0.024, heel - 0.0075, 0.006);
  // поперечина под площадкой, к ней приходит выдвижная труба рычага
  const c = nu * DEG, zt = 0.055, yt2 = -under - 0.028 - 0.021, end = V(0, -g.arm + yt2 * Math.cos(c) - zt * Math.sin(c), yt2 * Math.sin(c) + zt * Math.cos(c));
  bar(f, F, [px0 + 0.01, yt2, zt], [xl, yt2, zt], 0.022, 28);
  bar(f, R, [px0 + 0.002, yt2, zt], [px0 + 0.012, yt2, zt], 0.0235, 28);
  bar(o, F, [xl, 0, 0], [xl, end.y * 0.56, end.z * 0.56], 0.025, 28);
  bar(o, R, [xl, end.y * 0.55, end.z * 0.55], [xl, end.y * 0.575, end.z * 0.575], 0.028, 28);
  bar(o, S, [xl, end.y * 0.56, end.z * 0.56], [xl, end.y, end.z], 0.019, 24);
  k.add(o, new THREE.SphereGeometry(0.0265, 24, 16), F, xl, end.y, end.z);
  knob(o, [xl, end.y * 0.52, end.z * 0.52 + 0.024], [xl, end.y * 0.52, end.z * 0.52 + 0.062], 0.02);

  lift(0.012); // трос сразу на месте: по нему считается кадр
  k.poses.push(({ lever: q = g.from }) => { o.rotation.x = q; lift(0.012 + rc * Math.max(0, q - g.from)); });
  k.reach.push(({ lever: q = g.from }) => {
    const turn = new THREE.Matrix4().makeRotationX(q).setPosition(0, ya, za), own = new THREE.Matrix4().makeRotationX(c).setPosition(0, -g.arm, 0);
    return [px0, xl + 0.03].flatMap((x) => [[-under - 0.05, pz0], [-under - 0.03, pz1], [-under + 0.05, pz0]].map(([y, z]) => V(x, y, z).applyMatrix4(own).applyMatrix4(turn)));
  });
}

/** Поручень: хомут на стойке, от него две трубы обходят трос с боков и держат перекладину. */
export function grabbar(k: Kit, g: GrabBar) {
  const { group, box, bar, tube, knob, mat } = k, S = mat('steel'), R = mat('rubber'), zb = g.z - g.out;
  box(group, mat('plate'), 0.1, 0.09, 0.098, 0, g.y, g.z, 0.01);
  knob(group, [0.05, g.y, g.z], [0.088, g.y, g.z], 0.022);
  for (const s of SIDES) {
    tube(group, S, [[s * 0.036, g.y, g.z - 0.045], [s * 0.036, g.y, g.z - 0.075], [s * 0.066, g.y, zb]], 0.0115, 0.03, 18);
    bar(group, R, [s * 0.1, g.y, zb], [s * (g.half - 0.012), g.y, zb], g.r, 28);
    for (const x of [0.1, g.half - 0.012]) bar(group, R, [s * (x - 0.004), g.y, zb], [s * (x + 0.004), g.y, zb], g.r * 1.22, 28);
  }
  bar(group, S, [-g.half, g.y, zb], [g.half, g.y, zb], g.r * 0.86, 24);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type KickGear = GluteKick | GrabBar;
export const KICK = { glutekick, grabbar };
