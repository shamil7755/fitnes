import * as THREE from 'three';
import { PLATES, loaded } from './free';
import { SIDES, type Kit, type P3 } from './kit';
import { tower } from './pull';

// Снаряды: тренажёры для ног.

/**
 * Жим ногами лёжа: платформа стоит, человек лежит на каретке и отъезжает от неё вдоль рельсов; трос от каретки поднимает груз за платформой. Голова — к −z.
 * top — высота подушки под тазом (у стоп), tilt — на сколько ° её изголовье выше, width и thick — ширина и толщина; from и to — изголовье и край под тазом (z), roll — где валики упираются в плечи (z).
 * hand — рукояти [от середины, высота, z, наклон, °], r — их радиус; plate — точка платформы под голеностопом [высота, z], tip — куда смотрят носки, ° к полу; run — ход каретки.
 * Всё записано для каретки у платформы; на сколько она от неё отъехала — tracks.ride.
 */
export interface LyingSled { kind: 'lyingsled'; top: number; tilt: number; width: number; thick: number; from: number; to: number; roll: number; hand: [number, number, number, number]; r: number; plate: [number, number]; tip: number; run: number }
/**
 * Становая тяга в рычажном тренажёре: человек стоит на площадке (top — её верх, z — середина) между двумя рычагами, их ось — позади него. Рукоятей две пары: нижние под рычагами, верхние — на них, ближе к оси.
 * axle — ось [высота, z], arm — от неё до середины нижних рукоятей вдоль рычага, drop — на сколько они ниже рычага, half — рукоять от середины тела, r — её радиус; plates — блины на каждом рычаге.
 * Угол рычагов — lever, радианы: плюс — рукояти выше; from — рычаги лежат на упорах.
 */
export interface LeverDead { kind: 'leverdead'; top: number; z: number; axle: [number, number]; arm: number; drop: number; half: number; r: number; from: number; plates: number[] }
/**
 * Кисть помощника: сама кисть с предплечьем, которое тает к локтю. mesh — точки (Int16, 0,1 мм), прозрачность точек (Uint8) и треугольники (Uint16), base64; их готовит scripts/moves/lib/legmach-partner.mjs.
 * Где она — tracks[track]: точка и поворот.
 */
export interface HelperHand { kind: 'helperhand'; track: string; mesh: [string, string, string] }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07, WHEEL = 0.045;

/** Площадка для стоп: стальной лист с резиновыми полосами. В её осях y — к носкам, z — вглубь. */
function platform(k: Kit, c: P3, tilt: number, w: number, h: number) {
  const { box, mat } = k, o = new THREE.Group(), n = Math.floor((h - 0.03) / 0.042);
  o.position.set(c[0], c[1], c[2]);
  o.rotation.x = (90 - tilt) * DEG;
  k.group.add(o);
  box(o, mat('frame'), w, h, 0.012, 0, 0, 0.009, 0.005);
  for (let i = 0; i < n; i++) box(o, mat('rubber'), w - 0.05, 0.024, 0.006, 0, (i - (n - 1) / 2) * 0.042, 0.003, 0.0025);
  return o;
}

export function lyingsled(k: Kit, g: LyingSled) {
  const { group, box, beam, bar, tube, handle, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('pad');
  const t = Math.tan(g.tilt * DEG), on = (z: number, deep: number, x = 0): P3 => [x, g.top - (z - g.to) * t - deep, z];
  const X = 0.225, rail = g.top - 0.225, z0 = g.from - g.run - 0.1, [yp, zp] = g.plate, z1 = zp + 0.17, floor = 0.036;

  // ---------- рама: рельсы на четырёх стойках, полозья на полу ----------
  for (const s of SIDES) {
    const x = s * X;
    bar(group, S, [x, rail, z0 + 0.02], [x, rail, z1], 0.021, 30);
    for (const z of [z0 + 0.035, z1]) box(group, F, POST, rail + 0.035, POST, x, (rail + 0.035) / 2 + 0.005, z);
    box(group, R, POST + 0.006, 0.018, POST + 0.006, x, rail + 0.045, z0 + 0.035, 0.008);
    box(group, F, POST, 0.055, z1 - z0, x, floor, (z1 + z0) / 2);
    feet(group, [[x, 0, z0 + 0.005]], 0.084, 0.06);
    // упор каретки: буфер на рельсе
    bar(group, F, [x, rail, g.to + 0.075], [x, rail, g.to + 0.13], 0.034, 28);
    bar(group, R, [x, rail, g.to + 0.05], [x, rail, g.to + 0.076], 0.031, 28);
  }
  box(group, F, X * 2, 0.05, 0.06, 0, rail - 0.03, z0 + 0.035);
  box(group, F, X * 2, 0.05, 0.06, 0, floor, z0 + 0.035);

  // ---------- платформа: стойки за ней и косые опоры ----------
  const H = 0.5, tip = (90 - g.tip) * DEG, mid: P3 = [0, yp + 0.05, zp + 0.05 * Math.sin(tip)], pl = platform(k, mid, g.tip, 0.56, H);
  for (const s of SIDES) {
    box(pl, F, 0.045, H - 0.05, 0.045, s * X, 0, 0.036);
    box(group, F, POST, mid[1] + 0.12, POST, s * X, (mid[1] + 0.12) / 2 + 0.005, z1);
    box(group, R, POST + 0.006, 0.018, POST + 0.006, s * X, mid[1] + 0.13, z1, 0.008);
    for (const d of [-0.16, 0.13]) beam(group, F, [s * X, mid[1] + d * Math.cos(tip), mid[2] + d * Math.sin(tip) + 0.05], [s * X, mid[1] + d * Math.cos(tip), z1 - 0.02], 0.045, 0.045);
  }
  box(group, F, X * 2, 0.05, 0.05, 0, mid[1] + 0.07, z1);
  box(group, F, X * 2, 0.05, 0.05, 0, rail - 0.03, z1);

  // ---------- груз за платформой: трос спускается перед стойкой и у рельсов уходит к каретке ----------
  const zt = z1 + 0.2, yt = 1.46, drop = zt - 0.115, w = tower(k, { z1: zt, yt, nose: drop - 0.05, count: 15, picked: 8 }), line = rail - 0.075, rf = 0.04;
  k.pulley(group, [0, w.yw, drop + WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, w.yw - WHEEL / 2 - 0.008, drop + WHEEL, 0.002);
  k.still(group, [0, w.yw + WHEEL, w.zs - WHEEL], [0, w.yw + WHEEL, drop + WHEEL]);
  k.still(group, [0, w.yw, drop], [0, line + rf, drop]);
  k.pulley(group, [0, line + rf, drop - rf], 'x', rf);
  for (const s of SIDES) { box(group, F, 0.006, 0.05, zt - drop + rf + 0.01, s * 0.0165, line + rf, (zt + drop - rf - 0.01) / 2, 0.002); box(group, F, POST, 0.055, zt - z1, s * 0.1, floor, (zt + z1) / 2); }
  box(group, F, X * 2, 0.055, POST, 0, floor, z1);
  box(group, F, 0.3, 0.055, POST, 0, floor, zt);

  // ---------- каретка ----------
  const o = new THREE.Group(), head = g.roll - 0.075;
  o.userData.moving = true;
  group.add(o);
  beam(o, P, on(head + 0.004, g.thick / 2), on(g.to, g.thick / 2), g.width, g.thick, 0.026);
  beam(o, P, on(g.from, g.thick / 2), on(head - 0.004, g.thick / 2), g.width - 0.07, g.thick, 0.026);
  beam(o, F, on(g.from + 0.03, g.thick + 0.006), on(g.to - 0.03, g.thick + 0.006), g.width * 0.7, 0.012, 0.004);
  beam(o, F, on(g.from + 0.06, g.thick + 0.04), on(g.to - 0.05, g.thick + 0.04), 0.06, 0.056);
  const ends = [g.from + 0.17, g.to - 0.1];
  for (const z of ends) {
    box(o, F, X * 2 - 0.05, 0.045, 0.06, 0, rail + 0.07, z);
    box(o, F, 0.06, on(z, g.thick + 0.05)[1] - rail - 0.06, 0.06, 0, (on(z, g.thick + 0.05)[1] + rail + 0.06) / 2, z);
    for (const s of SIDES) {
      // ролик на рельсе и щека, на которой он сидит
      bar(o, R, [s * X - 0.017, rail + 0.05, z], [s * X + 0.017, rail + 0.05, z], 0.03, 32);
      bar(o, S, [s * (X - 0.045), rail + 0.05, z], [s * (X + 0.024), rail + 0.05, z], 0.009, 18);
      box(o, F, 0.01, 0.075, 0.07, s * (X - 0.028), rail + 0.062, z, 0.004);
    }
  }
  beam(o, F, [0, rail + 0.07, ends[0]], [0, rail + 0.07, ends[1]], 0.05, 0.045);
  box(o, F, 0.03, 0.12, 0.03, 0, line + 0.055, ends[1], 0.005); // проушина троса
  // валики для плеч на стойках
  const zr = g.roll - 0.045, yr = on(zr, 0)[1];
  for (const s of SIDES) {
    bar(o, P, [s * 0.155, yr + 0.012, zr], [s * 0.155, yr + 0.19, zr], 0.045, 44);
    for (const y of [yr + 0.009, yr + 0.193]) bar(o, R, [s * 0.155, y - 0.003, zr], [s * 0.155, y + 0.003, zr], 0.047, 44);
    bar(o, S, [s * 0.155, yr - g.thick - 0.03, zr], [s * 0.155, yr + 0.203, zr], 0.013, 20);
    bar(o, F, [0, yr - g.thick - 0.03, zr], [s * 0.17, yr - g.thick - 0.03, zr], 0.017, 24);
    // рукоять сбоку от таза: труба выходит из-под подушки и загибается вверх
    const [x, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), at = (d: number): P3 => [s * x, yh + d * dy, zh + d * dz], low = at(-0.1), yb = Math.min(low[1] - 0.02, on(zh, g.thick + 0.04)[1]);
    tube(o, S, [[0, yb, low[2]], [s * x, yb, low[2]], low, at(0.07)], g.r * 0.84, 0.04, 20);
    handle(o, at(-0.062), at(0.066), g.r);
  }
  const rope = k.cable(group);
  k.poses.push(({ at }) => { const d = at.ride?.[0] ?? 0; o.position.z = -d; w.lift(0.012 + d); rope.set(V(0, line, ends[1] - d), V(0, line, drop - rf)); });
  k.reach.push(({ at }) => { const d = at.ride?.[0] ?? 0; return SIDES.flatMap((s) => [V(s * g.width / 2, on(g.from, 0)[1], g.from - d), V(s * 0.2, yr + 0.2, zr - d)]); });
}

export function leverdead(k: Kit, g: LeverDead) {
  const { group, box, bar, beam, tube, handle, feet, mat } = k, [ya, za] = g.axle, x = g.half + 0.115, zt = za - 0.1, floor = 0.034;
  Object.assign(k.veil, { from: 0.8, to: 0.97, min: 0.22 });
  // stop и disc — упор и блины: сколько от оси; high — верхние рукояти позади нижних
  const back = zt - 0.18, front = g.z + 0.42, stop = 0.3, disc = 0.5, high = 0.24, low = ya - stop * Math.sin(-g.from) - 0.034;
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s), X = s * x;
    // полоз, стойка с вилкой, упор под рычагом и подкос
    box(group, F, POST, 0.055, front - back, X, floor, (front + back) / 2);
    feet(group, [[X, 0, back + 0.005], [X, 0, front - 0.005]], 0.082, 0.05, s);
    box(group, F, POST, ya + 0.08, POST, X, (ya + 0.08) / 2, zt);
    box(group, R, POST + 0.006, 0.02, POST + 0.006, X, ya + 0.086, zt, 0.008);
    for (const e of SIDES) box(group, F, 0.01, 0.1, 0.17, X + e * 0.0405, ya, za - 0.045, 0.004);
    bar(group, S, [X - 0.056, ya, za], [X + 0.056, ya, za], 0.0135, 20);
    for (const e of SIDES) bar(group, S, [X + e * 0.046, ya, za], [X + e * 0.054, ya, za], 0.023, 6);
    box(group, F, 0.06, low - 0.03, 0.06, X, (low - 0.03) / 2, za + stop);
    box(group, R, 0.062, 0.03, 0.075, X, low - 0.015, za + stop, 0.01);
    beam(group, F, [X, 0.05, za + stop - 0.02], [X, ya * 0.6, zt + 0.02], 0.045, 0.05);
    // рычаг: втулка на оси, балка вдоль бока, колпачок на конце
    const end = g.arm + 0.13;
    bar(o, F, [X - 0.034, 0, 0], [X + 0.034, 0, 0], 0.037, 32);
    box(o, F, 0.045, 0.065, end + 0.02, X, 0, (end - 0.02) / 2);
    box(o, R, 0.05, 0.07, 0.016, X, 0, end + 0.004, 0.006);
    // две пары рукоятей: нижние висят на скобе под рычагом, верхние — на самом рычаге
    const on = (dx: number, dy: number, dz: number): P3 => [s * (g.half + dx), dy, g.arm + dz], d = g.drop;
    tube(o, S, [on(0.115, 0, 0.088), on(0.115, -d, 0.088), on(0, -d, 0.088), on(0, -d, -0.088), on(0.115, -d, -0.088), on(0.115, 0, -0.088)], g.r * 0.82, 0.028, 18);
    handle(o, on(0, -d, 0.064), on(0, -d, -0.064), g.r, s);
    tube(o, S, [on(0.115, 0, 0.082 - high), on(0, 0, 0.082 - high), on(0, 0, -0.082 - high), on(0.115, 0, -0.082 - high)], g.r * 0.82, 0.026, 18);
    handle(o, on(0, 0, 0.062 - high), on(0, 0, -0.062 - high), g.r, s);
  }
  // поперечины и площадка с резиновыми рёбрами
  const F = mat('frame'), R = mat('rubber'), wide = x * 2 - POST, deck = 0.7, n = 16;
  for (const z of [zt, front - 0.05]) box(group, F, wide, 0.05, 0.06, 0, floor, z);
  box(group, F, wide, 0.06, 0.05, 0, ya - 0.06, zt);
  box(group, F, wide, g.top - 0.004 - 0.02, deck, 0, (g.top - 0.004 + 0.02) / 2, g.z, 0.005);
  for (let i = 0; i < n; i++) box(group, R, wide - 0.07, 0.008, 0.016, 0, g.top - 0.004, g.z + (i - (n - 1) / 2) * (deck - 0.07) / (n - 1), 0.003);
  // блины на втулках снаружи рычагов
  const load = new THREE.Group(), inner = x + 0.0225, r = PLATES[g.plates[0]][0];
  load.position.z = disc;
  o.add(load);
  loaded(k, load, g.plates, inner, 0.2);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; });
  k.reach.push(({ lever: a = g.from }) => SIDES.flatMap((s) => {
    const y = ya + disc * Math.sin(a), z = za + disc * Math.cos(a), end = g.arm + 0.14;
    return [V(s * (inner + 0.222), y, z), V(s * x, ya + end * Math.sin(a) + 0.04, za + end * Math.cos(a)), ...Array.from({ length: 12 }, (_, i) => V(s * (inner + 0.03), y + r * Math.cos(i * Math.PI / 6), z + r * Math.sin(i * Math.PI / 6)))];
  }));
}

export function helperhand(k: Kit, g: HelperHand) {
  const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), [p, a, i] = g.mesh.map(raw), pos = new Int16Array(p.buffer), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos, (v) => v / 1e4), 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(i.buffer), 1));
  geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: a.length * 4 }, (_, n) => (n % 4 === 3 ? a[n >> 2] / 255 : 1)), 4));
  // свой материал: предплечье тает к локтю, поэтому прозрачность — по точкам; сторона сбоку не исчезает
  Object.assign(k.veil, { min: 1 });
  const m = k.mat('plate', 1), o = new THREE.Group();
  Object.assign(m, { vertexColors: true, transparent: true });
  o.userData.moving = true;
  k.group.add(o);
  k.add(o, geo, m);
  k.poses.push(({ at }) => { const v = at[g.track]; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); });
  k.reach.push(({ at }) => { const v = at[g.track]; return [V(v[0], v[1] + 0.05, v[2])]; });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type LegmachGear = LyingSled | LeverDead | HelperHand;
export const LEGMACH = { lyingsled, leverdead, helperhand };
