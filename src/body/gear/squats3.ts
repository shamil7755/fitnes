import * as THREE from 'three';
import { PLATES, loaded } from './free';
import { dipbelt, type DipBelt } from './hangs';
import { SIDES, creased, type Kit, type P3 } from './kit';

// Снаряды: приседания с другими снарядами — рама из круглых труб, клинья под стопы, тренажёр с поясом, рычажный тренажёр лицом к подушке.
const DEG = Math.PI / 180, POST = 0.07, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Рама из круглых труб: стойки у x = ±half, передние у z = front, задние у rear; hook — высота крюков на передних стойках. */
export interface TubeRack { kind: 'tuberack'; half: number; front: number; rear: number; r: number; height: number; hook: number }
/** Два клина под стопы: середина каждого у ±x, задний край rear выше, передний front — толщиной low; slope — наклон, °. */
export interface HeelWedges { kind: 'heelwedges'; x: number; slope: number; low: number; rear: number; front: number; width: number }

export function tuberack(k: Kit, g: TubeRack) {
  const { group, mat, bar, box, feet, knob, tube } = k, deep = g.front - g.rear, mid = (g.front + g.rear) / 2;
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), S = mat('steel', s), x = s * g.half;
    // полоз по полу и две стойки: у пола фланец, наверху дуга, которая их соединяет
    box(group, F, 0.075, 0.05, deep + 0.3, x, 0.033, mid);
    feet(group, [[x, 0, g.rear - 0.13], [x, 0, g.front + 0.13]], 0.09, 0.05, s);
    tube(group, F, [[x, 0.05, g.front], [x, g.height, g.front], [x, g.height, g.rear], [x, 0.05, g.rear]], g.r, 0.13, 32);
    for (const z of [g.front, g.rear]) {
      bar(group, F, [x, 0.056, z], [x, 0.07, z], g.r + 0.018, 36, g.r + 0.013);
      for (const a of [-1, 1]) box(group, F, 0.01, 0.1, 0.075, x, 0.1, z + a * (g.r + 0.03), 0.004);
    }
    // средняя связь стоек и крюк под гриф на муфте с фиксатором
    bar(group, F, [x, 0.42, g.rear], [x, 0.42, g.front], g.r * 0.8, 28);
    bar(group, R, [x, g.hook - 0.05, g.front], [x, g.hook + 0.05, g.front], g.r + 0.006, 36);
    const lip = g.front - g.r;
    tube(group, S, [[x, g.hook - 0.014, lip], [x, g.hook - 0.014, lip - 0.085], [x, g.hook + 0.04, lip - 0.105]], 0.011, 0.02, 18);
    knob(group, [x + s * (g.r + 0.004), g.hook, g.front], [x + s * (g.r + 0.045), g.hook, g.front], 0.017, s);
  }
  // поперечины сзади: у пола и наверху
  bar(group, mat('frame'), [-g.half, 0.42, g.rear], [g.half, 0.42, g.rear], g.r * 0.8, 28);
  bar(group, mat('frame'), [-g.half, g.height - 0.13, g.rear], [g.half, g.height - 0.13, g.rear], g.r * 0.8, 28);
  bar(group, mat('steel'), [-g.half, g.height - 0.13, g.front], [g.half, g.height - 0.13, g.front], 0.0165, 28);
}

export function heelwedges(k: Kit, g: HeelWedges) {
  const { group, mat, add } = k, tall = g.low + (g.front - g.rear) * Math.tan(g.slope * Math.PI / 180), T = 0.004;
  /** Клин шириной w: профиль в плоскости yz, приподнятый над нижней гранью на from и опущенный от верхней на cut. */
  const wedge = (w: number, from: number, cut: number, inset: number) => {
    const sh = new THREE.Shape([new THREE.Vector2(-g.front + inset, from), new THREE.Vector2(-g.rear - inset, from), new THREE.Vector2(-g.rear - inset, tall - cut), new THREE.Vector2(-g.front + inset, g.low - cut)]);
    return new THREE.ExtrudeGeometry(sh, { depth: w - 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelOffset: -0.003, bevelSegments: 3 }).translate(0, 0, -(w - 0.006) / 2).rotateY(Math.PI / 2);
  };
  for (const s of SIDES) {
    const o = new THREE.Group();
    o.position.x = s * g.x;
    group.add(o);
    add(o, creased(wedge(g.width, 0, T, 0)), mat('frame'));
    // резина сверху: тонкий слой с поперечными рёбрами, чтобы стопа не съезжала
    const n = Math.atan2(tall - g.low, g.front - g.rear), len = Math.hypot(tall - g.low, g.front - g.rear), top = new THREE.Group();
    top.position.set(0, (tall + g.low) / 2, (g.rear + g.front) / 2);
    top.rotation.x = n;
    o.add(top);
    k.box(top, mat('rubber'), g.width - 0.008, T, len - 0.008, 0, -T / 2, 0, 0.0018);
    // ручки-вырезы по бокам
    for (const e of SIDES) { const p = (x: number): P3 => [x, tall * 0.36, g.rear + 0.03]; k.bar(o, mat('rubber'), p(e * (g.width / 2 - 0.002)), p(e * (g.width / 2 + 0.0012)), 0.014, 24); }
  }
}

/** Рифлёная платформа: середина верха — в c, tilt — на сколько ° дальний край выше, w × h — ширина и длина. */
function tread(k: Kit, to: THREE.Object3D, c: P3, tilt: number, w: number, h: number) {
  const { box, mat } = k, o = new THREE.Group(), n = Math.floor((h - 0.03) / 0.042);
  o.position.set(c[0], c[1], c[2]);
  o.rotation.x = -tilt * DEG;
  to.add(o);
  box(o, mat('frame'), w, 0.014, h, 0, -0.012, 0, 0.005);
  for (let i = 0; i < n; i++) box(o, mat('rubber'), w - 0.05, 0.008, 0.026, 0, -0.004, (i - (n - 1) / 2) * 0.042, 0.003);
  return o;
}

/**
 * Приседания с поясом: человек стоит на помосте высотой top, трос от пояса уходит в отверстие hole (z), под помостом — к раме спереди и через верхний блок держит каретку с блинами.
 * rail — поручень [высота, z], r — его радиус. Пути: belt — пояс (точка и поворот), hang — середина между его кольцами, load — высота каретки.
 */
export interface BeltSquat { kind: 'beltsquat'; top: number; hole: number; rail: [number, number]; r: number; plates: number[]; belt: DipBelt }
export function beltsquat(k: Kit, g: BeltSquat) {
  const { group, box, bar, beam, tube, handle, pulley, cable, still, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const W = 0.46, D = 0.46, X = 0.3, zt = 0.8, tall = 1.56, zc = zt + 0.075, zb = zt - 0.075, up = tall - 0.09, line = 0.11;
  // ---------- помост: рама на ножках, две резиновые половины и стальная вставка с отверстием под трос ----------
  box(group, F, W * 2, 0.05, D * 2, 0, g.top - 0.032, 0, 0.012);
  for (const s of SIDES) box(group, R, W - 0.075, 0.008, D * 2 - 0.05, s * (W / 2 + 0.03), g.top - 0.004, 0, 0.003);
  box(group, S, 0.09, 0.005, D * 2 - 0.05, 0, g.top - 0.0055, 0, 0.002);
  bar(group, R, [0, g.top - 0.004, g.hole], [0, g.top + 0.004, g.hole], 0.03, 32, 0.026);
  for (const s of SIDES) {
    const x = s * (W - 0.05);
    for (const z of [-D + 0.05, D - 0.05]) box(group, F, 0.06, g.top - 0.08, 0.06, x, (g.top - 0.08) / 2 + 0.03, z);
    box(group, F, 0.06, 0.05, zt + D + 0.02, s * X, 0.034, (zt - D) / 2 + 0.02);
    feet(group, [[s * X, 0, -D + 0.02], [s * X, 0, zt + 0.16], [x, 0, -D + 0.05], [x, 0, D - 0.05]], 0.08, 0.06);
    box(group, F, 0.06, 0.05, 0.3, s * X, 0.034, zt + 0.06);
    // ---------- рама спереди: стойки, по которым ходит каретка ----------
    const own = mat('frame', s);
    box(group, own, 0.06, tall - 0.05, 0.06, s * X, tall / 2 + 0.02, zt);
    beam(group, own, [s * X, 0.05, zt + 0.2], [s * X, 0.42, zt + 0.03], 0.04, 0.04);
    for (let y = 0.5; y < tall - 0.2; y += 0.1) for (const e of SIDES) { const o = k.add(group, new THREE.CircleGeometry(0.009, 14), mat('rubber', s), s * X, y, zt + e * 0.0306); if (e < 0) o.rotation.y = Math.PI; o.castShadow = false; }
    // отбойники: ниже них каретка не опустится
    box(group, own, 0.05, 0.05, 0.09, s * X, 0.2, zt + 0.07);
    bar(group, R, [s * X, 0.225, zc], [s * X, 0.25, zc], 0.02, 24);
  }
  box(group, F, X * 2, 0.06, 0.06, 0, tall - 0.01, zt);
  box(group, F, X * 2, 0.05, 0.05, 0, 0.034, zt);
  box(group, F, X * 2, 0.05, 0.05, 0, 0.034, -D + 0.05);
  // поручень: гнутая труба от стоек к человеку, под руками — резина
  const [yr, zr] = g.rail;
  tube(group, S, [[-X, yr, zt - 0.02], [-X, yr, zr], [X, yr, zr], [X, yr, zt - 0.02]], g.r * 0.9, 0.06, 20);
  for (const s of SIDES) { handle(group, [s * 0.125, yr, zr], [s * 0.232, yr, zr], g.r); box(group, F, 0.075, 0.075, 0.075, s * X, yr, zt, 0.008); }

  // ---------- трос: отверстие → под помостом → вверх по раме → каретка ----------
  pulley(group, [0, up, zt], 'x', 0.075);
  pulley(group, [0, line + 0.045, zb - 0.045], 'x', 0.045);
  pulley(group, [0, line + 0.045, g.hole + 0.045], 'x', 0.045);
  for (const [y, z] of [[line + 0.045, zb - 0.045], [line + 0.045, g.hole + 0.045]] as const) for (const s of SIDES) box(group, F, 0.008, 0.09, 0.05, s * 0.025, y - 0.03, z, 0.003);
  box(group, F, 0.07, 0.03, zt + 0.02 - g.hole, 0, 0.03, (zt + g.hole) / 2);
  still(group, [0, up, zb], [0, line + 0.045, zb]);
  still(group, [0, line, zb - 0.045], [0, line, g.hole + 0.045]);
  still(group, [0, line + 0.045, g.hole], [0, g.top - 0.02, g.hole]);

  // ---------- каретка с блинами ----------
  const car = new THREE.Group(), from = X + 0.045;
  car.position.set(0, 0.3, zc);
  group.add(car);
  box(car, F, X * 2 + 0.08, 0.06, 0.05, 0, 0, 0);
  for (const s of SIDES) { box(car, mat('frame', s), 0.09, 0.15, 0.035, s * X, 0, -0.022, 0.006); for (const y of [-0.052, 0.052]) bar(car, mat('rubber', s), [s * (X + 0.031), y, -0.075], [s * (X + 0.05), y, -0.075], 0.021, 24); }
  bar(car, S, [0, 0.03, 0], [0, 0.075, 0], 0.012, 18);
  loaded(k, car, g.plates, from, 0.14);
  const lift = cable(group), hang = V(), top = V(0, up, zc);
  k.poses.push(({ at }) => { const [y] = at.load; car.position.y = y; lift.set(hang.set(0, y + 0.07, zc), top); });
  const edge = PLATES[g.plates[0]][0];
  k.reach.push(({ at }) => { const [y] = at.load; return SIDES.flatMap((s) => [0, 1, 2, 3].map((i) => V(s * (from + 0.16), y + edge * Math.sin(i * Math.PI / 2), zc + edge * Math.cos(i * Math.PI / 2)))); });

  // ---------- пояс: сам он — как у пояса с цепью, но вместо цепи две стропы сходятся к карабину на тросе ----------
  const own = new THREE.Group(), half = g.belt.half;
  group.add(own);
  dipbelt({ ...k, group: own }, g.belt);
  own.remove(own.children[1]);
  const rings = new THREE.Group(), hook = new THREE.Group(), straps = SIDES.map(() => cable(group, undefined, 0.006)), rope = cable(group), hole = V(0, g.top - 0.02, g.hole), p = V(), j = V(), d = V(), q = V();
  for (const o of [rings, hook]) { o.userData.moving = true; group.add(o); }
  for (const s of SIDES) k.add(rings, new THREE.TorusGeometry(0.0135, 0.0032, 10, 28), S, s * half, -0.002, 0);
  k.add(hook, new THREE.TorusGeometry(0.016, 0.0042, 12, 32).scale(0.8, 1.35, 1), S);
  bar(hook, R, [0, -0.02, 0], [0, -0.055, 0], 0.0085, 18);
  k.poses.push(({ at }) => {
    p.fromArray(at.hang); d.copy(hole).sub(p).normalize(); j.copy(p).addScaledVector(d, 0.17);
    rings.position.copy(p); hook.position.copy(j); hook.quaternion.setFromUnitVectors(q.set(0, -1, 0), d);
    straps.forEach((c, i) => c.set(q.copy(p).add(V(SIDES[i] * half, -0.015, 0)), V().copy(j).add(V(SIDES[i] * 0.006, 0.014, 0))));
    rope.set(q.copy(j).addScaledVector(d, 0.05), hole);
  });
}

/**
 * Рычажный тренажёр, в котором приседают лицом к подушке. Рычаги качаются на оси axle позади человека; всё подвижное описано от плеч (hub — их место от оси) в осях корпуса: e — вдоль него вверх, n — вперёд.
 * face — плоскость подушки, top — середина упоров над плечами; pad — [низ, верх, ширина, толщина], roll — [от середины, ширина, половина толщины, задний и передний конец], grip — [от середины, e, n от подушки, радиус];
 * arm — рычаги от середины, cross — высота поперечины с блинами, low — наклон внизу, рад. foot, tip, high — платформа. Путь lever — наклон корпуса, рад.
 */
export interface VSquat { kind: 'vsquat'; axle: [number, number]; hub: [number, number]; low: number; arm: number; face: number; top: number; pad: [number, number, number, number]; roll: [number, number, number, number, number]; grip: [number, number, number, number]; frame: number; cross: number; plates: number[]; foot: [number, number]; tip: number; high: number }
export function vsquat(k: Kit, g: VSquat) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), P = mat('pad'), [ya, za] = g.axle, [h0, h1] = g.hub, X = g.arm, floor = 0.036;
  Object.assign(k.veil, { from: 0.8, to: 0.97, min: 0.16 });
  const o = new THREE.Group(), at = (e: number, n: number, x = 0): P3 => [x, h0 + e, h1 + n];
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  const [e0, e1, wide, th] = g.pad, nf = g.face + th + 0.012 + 0.03, low = e0 + 0.035;
  // подушка для груди на подложке
  beam(o, P, at(e0, g.face + th / 2), at(e1, g.face + th / 2), wide, th, 0.028);
  beam(o, F, at(e0 + 0.03, g.face + th + 0.006), at(e1 - 0.03, g.face + th + 0.006), wide * 0.8, 0.012, 0.004);
  // упоры для плеч: трубы поднимаются за подушкой и уходят назад над плечами
  const [rx, rw, rh, n0, n1] = g.roll, [gx, ge, gn, gr] = g.grip, nh = g.face + gn;
  for (const s of SIDES) {
    tube(o, F, [at(low, nf, s * rx), at(g.top, nf, s * rx), at(g.top, n0 + 0.02, s * rx)], 0.019, 0.07, 24);
    beam(o, P, at(g.top, n0, s * rx), at(g.top, n1, s * rx), rw, rh * 2, 0.032);
    // рукоять сбоку от подушки: выходит из поперечины и кончается свободно, чтобы внизу не мешать бёдрам
    tube(o, S, [at(g.cross, nf, s * gx), at(g.cross, nh, s * gx), at(ge - 0.058, nh, s * gx)], gr * 0.85, 0.035, 20);
    bar(o, S, at(ge - 0.055, nh, s * gx), at(ge - 0.064, nh, s * gx), gr * 1.22, 28);
    handle(o, at(ge + 0.056, nh, s * gx), at(ge - 0.056, nh, s * gx), gr);
    // рычаг от оси к поперечине
    const own = mat('frame', s);
    beam(o, own, [s * X, 0, 0], at(g.cross, nf, s * X), 0.05, 0.085);
    bar(o, own, [s * (X - 0.034), 0, 0], [s * (X + 0.034), 0, 0], 0.058, 36);
  }
  box(o, F, X * 2 + 0.05, 0.055, 0.055, ...at(g.cross, nf));
  const w = new THREE.Group(), [, wy, wz] = at(g.cross, nf);
  w.position.set(0, wy, wz);
  o.add(w);
  loaded(k, w, g.plates, X + 0.028, 0.15);

  // ---------- рама: две стойки с подшипниками позади человека, полозья, упоры под рычагами ----------
  const rear = za - 0.26, front = g.foot[1] + g.high * 0.5 + 0.32, turned = (e: number, n: number, a: number): [number, number] => { const c = Math.cos(a), m = Math.sin(a); return [ya + e * c - n * m, za + e * m + n * c]; };
  for (const s of SIDES) {
    const own = mat('frame', s), rub = mat('rubber', s), x = s * (X + 0.0);
    box(group, own, POST, 0.055, front - rear, x, floor, (front + rear) / 2);
    feet(group, [[x, 0, rear + 0.01], [x, 0, front - 0.01]], 0.084, 0.06, s);
    // вилка: рычаг ходит между двумя щеками стойки
    box(group, own, POST, ya - 0.11, POST, x, (ya - 0.11) / 2 + 0.02, za);
    for (const e of SIDES) box(group, own, 0.012, 0.2, 0.09, x + e * 0.044, ya - 0.05, za, 0.004);
    bar(group, mat('steel', s), [x - 0.062, ya, za], [x + 0.062, ya, za], 0.016, 28);
    beam(group, own, [x, 0.05, za + 0.4], [x, ya * 0.62, za + 0.03], 0.045, 0.045);
    beam(group, own, [x, 0.05, rear + 0.03], [x, ya * 0.42, za - 0.03], 0.045, 0.045);
    const q = 0.14, [ys, zs] = turned((h0 + g.cross) * q, (h1 + nf) * q, g.low), top = ys - 0.085;
    box(group, own, 0.055, top - 0.03, 0.055, x, (top - 0.03) / 2 + 0.02, zs);
    bar(group, rub, [x, top - 0.02, zs], [x, top + 0.022, zs], 0.026, 28);
    knob(group, [x + s * 0.03, top - 0.09, zs], [x + s * 0.062, top - 0.09, zs], 0.018, s);
  }
  for (const z of [rear + 0.06, front - 0.06]) box(group, F, X * 2, 0.05, 0.06, 0, floor, z);
  // платформа для стоп: носки чуть выше пяток
  const n = Math.tan(g.tip * DEG), mid = g.foot[1] + 0.05, fy = g.foot[0] + 0.05 * n;
  tread(k, group, [0, fy, mid], g.tip, X * 2 - 0.1, g.high);
  for (const z of [mid - g.high / 2 + 0.05, mid + g.high / 2 - 0.05]) {
    const y = fy + (z - mid) * n - 0.02;
    box(group, F, X * 2, 0.045, 0.05, 0, floor, z);
    for (const s of SIDES) box(group, F, 0.05, y - 0.05, 0.05, s * (X - 0.1), (y - 0.05) / 2 + 0.05, z, 0.006);
  }

  const put = (a: number) => { o.rotation.x = a; }, edge = PLATES[g.plates[0]][0];
  put(g.low);
  k.poses.push(({ lever = g.low }) => put(lever));
  k.reach.push(({ lever: a = g.low }) => SIDES.flatMap((s) => [...[0, 1, 2, 3].map((i): [number, number, number] => [h0 + g.cross + edge * Math.sin(i * Math.PI / 2), h1 + nf + edge * Math.cos(i * Math.PI / 2), s * (X + 0.17)]), [h0 + g.top + rh, h1 + nf, s * rx] as [number, number, number]].map(([e, m, x]) => { const [y, z] = turned(e, m, a); return V(x, y, z); })));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Squats3Gear = TubeRack | HeelWedges | BeltSquat | VSquat;
export const SQUATS3 = { tuberack, heelwedges, beltsquat, vsquat };
