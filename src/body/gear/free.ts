import * as THREE from 'three';
import { corners, creased, place, SIDES, type Kit, type Sample, type Side } from './kit';

// Скамьи, стойки, штанга, гантели, брусья, коврик.

/** Скамья без наклона: top — верх подушки над полом, from — край у головы (z). alone — без стоек: опоры с обеих сторон; at — сдвиг x, z и поворот, °. */
export interface Bench { kind: 'bench'; top: number; width: number; length: number; thick: number; from: number; alone?: boolean; at?: [number, number, number] }
/**
 * Наклонная скамья: top и z — высота и место сгиба подушек, tilt — наклон спинки к полу, °, back — её длина,
 * seat — длина сиденья, rise — на сколько ° приподнят его передний край. adjust — скамья с регулировкой и колёсами (под гантели).
 */
export interface Incline { kind: 'incline'; top: number; z: number; width: number; thick: number; tilt: number; back: number; seat: number; rise: number; adjust?: boolean }
/** Стойки с крюками: width — между стойками, z — их место, hook — высота, на которой лежит гриф. */
export interface Rack { kind: 'rack'; width: number; z: number; hook: number }
/** Штанга: блины с одной стороны, от тяжёлого к лёгкому, кг. */
export interface Barbell { kind: 'barbell'; plates: number[] }
/** EZ-штанга: гриф изогнут волной, кисти на нём стоят чуть наискось. flip — перевёрнута: хват за внутренние изгибы снизу. */
export interface EzBar { kind: 'ezbar'; plates: number[]; flip?: boolean }
/**
 * Пара гантелей: вес одной, кг; r — радиус рукояти; spin — поворот вокруг рукояти, чтобы надпись на картинке стояла прямо, радианы
 * (spinL — у левой, если она держится иначе). only — гантель только в одной руке.
 */
export interface Dumbbells { kind: 'dumbbells'; kg: number; r: number; spin?: number; spinL?: number; only?: 'r' | 'l' }
/** Одна гантель в обеих руках: где она и как повёрнута — в tracks.bell (ось рукояти — x), r — радиус рукояти. */
export interface Dumbbell { kind: 'dumbbell'; kg: number; r: number }
/** Параллельные брусья: height — верх поручня, width — между их осями, length — длина, z — середина, r — радиус трубы. */
export interface DipBars { kind: 'dipbars'; height: number; width: number; length: number; z: number; r: number }
/** Коврик на полу: z — середина. */
export interface Mat { kind: 'mat'; width: number; length: number; thick: number; z: number }

/** Блины: вес → [радиус, толщина]. */
export const PLATES: Record<number, [number, number]> = { 25: [0.225, 0.052], 20: [0.225, 0.044], 15: [0.2, 0.038], 10: [0.1625, 0.03], 5: [0.115, 0.024], 2.5: [0.095, 0.018] };
export const SHAFT = { r: 0.014, inner: 0.655, sleeve: 0.235, sleeveR: 0.025 };
/** Гантели: вес → [половина размера «под ключ», длина головы]; рукоять между головами — GRIP_LEN. */
export const DUMBBELLS: Record<number, [number, number]> = { 8: [0.05, 0.062], 10: [0.054, 0.068], 12: [0.058, 0.074], 16: [0.065, 0.082], 20: [0.071, 0.09], 24: [0.076, 0.097] };
export const GRIP_LEN = 0.128;

export function bench(k: Kit, g: Bench) {
  const { box, mat } = k, z = g.from + g.length / 2, under = g.top - g.thick, group = new THREE.Group();
  k.group.add(group);
  if (g.at) { group.position.set(g.at[0], 0, g.at[1]); group.rotation.y = g.at[2] * Math.PI / 180; }
  box(group, mat('pad'), g.width, g.thick, g.length, 0, g.top - g.thick / 2, z, 0.024);
  box(group, mat('frame'), g.width * 0.72, 0.012, g.length * 0.94, 0, under - 0.006, z, 0.004);
  box(group, mat('frame'), 0.06, 0.07, g.length + 0.02, 0, under - 0.045, z - 0.03);
  const feet = [g.from + g.length - 0.2, ...(g.alone ? [g.from + 0.16] : [])];
  for (const foot of feet) {
    box(group, mat('frame'), 0.06, under - 0.08, 0.06, 0, (under - 0.08) / 2 + 0.03, foot);
    box(group, mat('frame'), 0.44, 0.05, 0.06, 0, 0.032, foot);
    for (const s of SIDES) box(group, mat('rubber'), 0.045, 0.056, 0.07, s * 0.215, 0.03, foot, 0.012);
  }
  // балка по полу связывает опоры
  if (g.alone) box(group, mat('frame'), 0.05, 0.04, feet[0] - feet[1], 0, 0.034, (feet[0] + feet[1]) / 2);
}

export function incline(k: Kit, g: Incline) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame');
  const a = g.tilt * Math.PI / 180, b = g.rise * Math.PI / 180;
  // точка на подушке: along — вдоль неё от сгиба, deep — вглубь от поверхности
  const onBack = (along: number, deep: number): [number, number, number] => [0, g.top + along * Math.sin(a) - deep * Math.cos(a), g.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): [number, number, number] => [0, g.top + along * Math.sin(b) - deep * Math.cos(b), g.z + along * Math.cos(b) + deep * Math.sin(b)];
  const pads = [[g.back, onBack, 0.012, -a], [g.seat, onSeat, 0.02, b]] as const;
  for (const [len, on, gap] of pads) {
    beam(group, mat('pad'), on(gap, g.thick / 2), on(len, g.thick / 2), g.width, g.thick, 0.024);
    beam(group, F, on(gap + 0.03, g.thick + 0.006), on(len - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  }
  const deep = g.thick + 0.045;
  beam(group, F, onBack(0.02, deep), onBack(g.back - 0.02, deep), 0.06, 0.06);
  beam(group, F, onSeat(-0.02, deep), onSeat(g.seat - 0.02, deep), 0.06, 0.06);
  // нижняя рама: балка вдоль, поперечины спереди и сзади
  const hold = onBack(g.back * 0.62, deep + 0.03), foot = hold[2] - 0.16; // foot — где подпорка с регулировкой упирается в нижнюю раму
  const front = g.z + g.seat * 0.62, rear = Math.min(g.z - g.back * Math.cos(a) * 0.8, g.adjust ? foot - 0.05 : Infinity), y = 0.045;
  box(group, F, 0.06, 0.05, front - rear, 0, y, (front + rear) / 2);
  for (const [z, w] of [[front, 0.44], [rear, 0.56]] as const) { box(group, F, w, 0.05, 0.06, 0, 0.032, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.045, 0.07); }
  // стойка под сгибом и подпорка спинки
  const pivot = onBack(-0.02, deep + 0.02);
  beam(group, F, [0, y, pivot[2] + 0.02], [0, pivot[1], pivot[2] + 0.02], 0.06, 0.07);
  k.rod(group, mat('steel'), 0.016, 0.11, 0, pivot[1] - 0.005, pivot[2] + 0.02);
  if (g.adjust) {
    // подпорка-«лесенка»: вставлена в гнездо на нижней балке, наклон меняют штырём
    const sit: [number, number, number] = [0, y + 0.03, foot];
    beam(group, F, sit, hold, 0.05, 0.03);
    for (let i = 1; i <= 5; i++) { const t = 0.12 + i * 0.11; k.rod(group, mat('rubber'), 0.008, 0.053, 0, sit[1] + (hold[1] - sit[1]) * t, sit[2] + (hold[2] - sit[2]) * t, 14); }
    box(group, F, 0.09, 0.07, 0.09, 0, y + 0.045, sit[2] + 0.01, 0.012);
    knob(group, [0.045, y + 0.05, sit[2] + 0.01], [0.085, y + 0.05, sit[2] + 0.01]);
    k.rod(group, mat('steel'), 0.013, 0.09, 0, hold[1], hold[2]);
    // шарнир: балка сиденья доходит до стойки, спинку держат две щеки на той же оси
    beam(group, F, onSeat(-0.02 - (g.z - pivot[2]) + 0.02, deep), onSeat(0.02, deep), 0.052, 0.05);
    const [, ey, ez] = onBack(0.07, deep);
    for (const s of SIDES) beam(group, F, [s * 0.036, pivot[1] - 0.01, pivot[2] + 0.02], [s * 0.036, ey, ez], 0.01, 0.05, 0.004);
    for (const s of SIDES) { k.rod(group, mat('rubber'), 0.045, 0.026, s * 0.31, 0.045, rear, 28); k.rod(group, mat('steel'), 0.02, 0.03, s * 0.31, 0.045, rear, 20); }
    // ручка для переноски под сиденьем
    k.tube(group, mat('steel'), [[-0.07, y, front + 0.02], [-0.07, y + 0.05, front + 0.075], [0.07, y + 0.05, front + 0.075], [0.07, y, front + 0.02]], 0.011, 0.03);
  } else {
    beam(group, F, [0, y, hold[2] + 0.02], [0, hold[1], hold[2] + 0.02], 0.06, 0.07);
    beam(group, F, [0, y + 0.01, hold[2] + 0.22], [0, hold[1] * 0.62, hold[2] + 0.03], 0.045, 0.045);
    bar(group, mat('steel'), [-0.05, hold[1] - 0.01, hold[2] + 0.02], [0.05, hold[1] - 0.01, hold[2] + 0.02], 0.013);
  }
}

export function rack(k: Kit, g: Rack) {
  const { group, box, mat } = k, frame = mat('frame'), rubber = mat('rubber'), h = g.hook + 0.1, w = g.width / 2;
  for (const s of SIDES) {
    box(group, frame, 0.06, h, 0.06, s * w, h / 2, g.z);
    box(group, rubber, 0.066, 0.03, 0.066, s * w, h, g.z, 0.012);
    box(group, frame, 0.06, 0.05, 0.62, s * w, 0.03, g.z + 0.1);
    for (const e of SIDES) box(group, rubber, 0.07, 0.056, 0.045, s * w, 0.03, g.z + 0.1 + e * 0.305, 0.012);
    // крюк: полка и бортик, чтобы гриф не скатился
    box(group, rubber, 0.05, 0.022, 0.085, s * w, g.hook - SHAFT.r - 0.011, g.z + 0.07, 0.006);
    box(group, frame, 0.05, 0.06, 0.016, s * w, g.hook - 0.002, g.z + 0.108, 0.006);
  }
  box(group, frame, g.width, 0.05, 0.05, 0, 0.2, g.z);
}

/** Втулки с блинами и замками на обоих концах грифа; inner — от середины до бортика втулки. */
export function loaded(k: Kit, moving: THREE.Group, plates: number[], inner: number, sleeve: number) {
  const { add, rod, mat } = k, { sleeveR } = SHAFT;
  for (const s of SIDES) {
    rod(moving, mat('steel', s), 0.037, 0.022, s * (inner + 0.011));
    rod(moving, mat('steel', s), sleeveR, sleeve, s * (inner + 0.022 + sleeve / 2));
    let x = inner + 0.022;
    for (const kg of plates) {
      const [pr, w] = PLATES[kg];
      const m = add(moving, plateGeometry(pr, w), mat('plate', s), s * x, 0, 0);
      if (s < 0) m.rotation.y = Math.PI;
      x += w;
      const face = k.badge(moving, new THREE.RingGeometry(pr * 0.36, pr * 0.8, 72, 1), () => plateText(kg), s);
      face.position.set(s * (x - w * 0.2 + 0.0008), 0, 0);
      face.rotation.y = s * Math.PI / 2;
      x += 0.002;
    }
    rod(moving, mat('frame', s), 0.034, 0.026, s * (x + 0.013), 0, 0, 32);
    rod(moving, mat('frame', s), 0.012, 0.03, s * (x + 0.013), 0.036, 0, 16);
  }
  k.poses.push(({ bar }) => { if (bar) { moving.position.set(0, bar[0], bar[1]); moving.rotation.x = bar[2] ?? 0; } });
  // в кадр вписываются круги блинов, а не углы коробок: те торчали бы дальше самих блинов
  const edge = plates.slice(0, 1).flatMap((kg) => SIDES.flatMap((s) => Array.from({ length: 12 }, (_, i) => new THREE.Vector3(s * (inner + 0.03), PLATES[kg][0] * Math.cos(i * Math.PI / 6), PLATES[kg][0] * Math.sin(i * Math.PI / 6))).concat(new THREE.Vector3(s * (inner + 0.022 + sleeve), 0, 0))));
  k.reach.push(({ bar }) => (bar ? edge.map((p) => new THREE.Vector3(p.x, p.y + bar[0], p.z + bar[1])) : []));
  moving.userData.moving = true;
}

export function barbell(k: Kit, g: Barbell) {
  const { rod, mat } = k, { r, inner, sleeve } = SHAFT, moving = new THREE.Group();
  k.group.add(moving);
  rod(moving, mat('steel'), r, inner * 2, 0);
  // насечка: от середины ладони до колец, с гладким кольцом-меткой
  for (const s of SIDES) {
    rod(moving, mat('knurl'), r + 0.0004, 0.2, s * 0.24);
    rod(moving, mat('knurl'), r + 0.0004, 0.2, s * 0.446);
  }
  loaded(k, moving, g.plates, inner, sleeve);
}

/** Волна EZ-грифа: [от середины, насколько отклонён], м. Кисти стоят на скосах: внутренних (0.108) и внешних (0.221). */
export const EZ: [number, number][] = [[0, 0], [0.05, 0], [0.166, -0.052], [0.276, 0], [0.37, 0]];
export function ezbar(k: Kit, g: EzBar) {
  const { tube, mat } = k, { r } = SHAFT, moving = new THREE.Group(), f = g.flip ? -1 : 1;
  k.group.add(moving);
  const at = (s: number, x: number) => { // точка на волне
    const i = Math.max(1, EZ.findIndex(([e]) => e >= x)), [x0, y0] = EZ[i - 1], [x1, y1] = EZ[i];
    return [s * x, f * (y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)), 0] as const;
  };
  tube(moving, mat('steel'), [...EZ.slice(1).reverse().map(([x, y]) => [-x, f * y, 0] as const), ...EZ.slice(1).map(([x, y]) => [x, f * y, 0] as const)], r, 0.022, 24);
  for (const s of SIDES) for (const [a, b] of [[0.064, 0.152], [0.18, 0.262]]) k.bar(moving, mat('knurl'), at(s, a), at(s, b), r + 0.0004, 24);
  loaded(k, moving, g.plates, 0.36, 0.17);
}

/** Гантель: шестигранные головы, рукоять с насечкой. Ось рукояти — x, середина — в нуле. */
function oneDumbbell(k: Kit, o: THREE.Object3D, kg: number, gr: number, side?: Side) {
  const [r, len] = DUMBBELLS[kg], half = GRIP_LEN / 2;
  k.rod(o, k.mat('steel', side), gr * 0.9, GRIP_LEN + 0.02, 0);
  k.rod(o, k.mat('knurl', side), gr, GRIP_LEN - 0.024, 0);
  for (const s of SIDES) {
    k.rod(o, k.mat('steel', side), gr * 1.35, 0.008, s * (half - 0.003));
    const head = k.add(o, hexHead(r, len), k.mat('plate', side), s * half, 0, 0);
    if (s < 0) head.rotation.y = Math.PI;
    const face = k.badge(o, new THREE.CircleGeometry(r * 0.8, 40), () => plateText(kg, true), side);
    face.position.set(s * (half + len + 0.0006), 0, 0);
    face.rotation.y = s * Math.PI / 2;
  }
}

/** Пара гантелей: каждая держится за рукоять в своей руке. */
export function dumbbells(k: Kit, g: Dumbbells) {
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.42 }); // гантель меньше блина: сбоку остаётся видна
  const sides = SIDES.filter((s) => !g.only || (g.only === 'r') === (s < 0));
  const hands = sides.map((side: Side) => {
    const hand = new THREE.Group(), o = new THREE.Group();
    k.group.add(hand);
    hand.add(o);
    o.rotation.x = (side > 0 ? g.spinL ?? g.spin : g.spin) ?? 0;
    hand.userData.moving = true;
    oneDumbbell(k, o, g.kg, g.r, side);
    return hand;
  });
  k.poses.push((s) => hands.forEach((o, i) => place(o, sides[i], s)));
  k.reach.push((s) => hands.flatMap((o, i) => { place(o, sides[i], s); return corners(o); }));
}

/** Гантель, которую держат двумя руками. */
export function dumbbell(k: Kit, g: Dumbbell) {
  const o = new THREE.Group(), put = ({ at }: Sample) => { const b = at.bell; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  o.userData.moving = true;
  k.group.add(o);
  oneDumbbell(k, o, g.kg, g.r);
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Брусья: с каждой стороны гнутая рама из трубы, снизу полозья и поперечины, на поручнях — резиновые накладки. */
export function dipbars(k: Kit, g: DipBars) {
  const { group, tube, box, bar, beam, feet, mat } = k, y = g.height - g.r;
  const z0 = g.z - g.length / 2, z1 = g.z + g.length / 2;
  for (const s of SIDES) {
    const x = s * g.width / 2, F = mat('frame'), low = s * (g.width / 2 + 0.1);
    tube(group, F, [[low, 0.05, z0 - 0.06], [x, 0.62, z0], [x, y, z0], [x, y, z1], [x, 0.62, z1], [low, 0.05, z1 + 0.06]], g.r * 0.94, 0.11, 22);
    bar(group, mat('rubber'), [x, y, g.z - 0.17], [x, y, g.z + 0.17], g.r, 28);
    for (const e of SIDES) bar(group, mat('rubber'), [x, y, g.z + e * 0.17], [x, y, g.z + e * 0.178], g.r * 1.16, 28);
    box(group, F, 0.07, 0.05, g.length + 0.34, low, 0.032, g.z);
    feet(group, [[low, 0, z0 - 0.17], [low, 0, z1 + 0.17]], 0.08, 0.05);
    // подкос между передней и задней стойкой
    beam(group, F, [x + s * 0.004, 0.6, z0], [x + s * 0.004, 0.6, z1], 0.035, 0.04);
  }
  const low = g.width / 2 + 0.1;
  for (const z of [z0 - 0.02, z1 + 0.02]) box(group, mat('frame'), low * 2, 0.05, 0.06, 0, 0.034, z);
}

/** Коврик: тонкий, края скруглены. */
export function floorMat(k: Kit, g: Mat) {
  const s = new THREE.Shape(), w = g.width / 2, l = g.length / 2, r = 0.05;
  s.moveTo(-w + r, -l);
  s.lineTo(w - r, -l); s.absarc(w - r, -l + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w, l - r); s.absarc(w - r, l - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w + r, l); s.absarc(-w + r, l - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -l + r); s.absarc(-w + r, -l + r, r, Math.PI, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(s, { depth: g.thick - 0.006, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2);
  k.add(k.group, geo, k.mat('pad'), 0, 0.003, g.z);
}

/** Блин: ось — x, внутренняя сторона в нуле. Обод толще середины, у отверстия — ступица. */
export function plateGeometry(r: number, w: number) {
  const b = 0.006, d = w * 0.2; // скругление обода и глубина выемки
  const half: [number, number][] = [
    [SHAFT.sleeveR, 0], [r * 0.3, 0], [r * 0.34, d], [r * 0.82, d], [r * 0.86, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b],
  ];
  const profile = [...half.map(([y, x]) => new THREE.Vector2(y, x)), ...[...half].reverse().map(([y, x]) => new THREE.Vector2(y, w - x))];
  const g = new THREE.LatheGeometry(profile, 72);
  g.rotateZ(-Math.PI / 2); // ось y → x
  return creased(g);
}

/** Голова гантели: шестигранник с фасками, ось — x, внутренняя сторона в нуле; r — до середины грани. */
function hexHead(r: number, len: number) {
  const s = new THREE.Shape(), bevel = Math.min(0.013, r * 0.2), R = (r - bevel) / Math.cos(Math.PI / 6);
  // грань внизу: гантель ровно стоит на полу
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3 + Math.PI / 6; if (i) s.lineTo(R * Math.cos(a), R * Math.sin(a)); else s.moveTo(R * Math.cos(a), R * Math.sin(a)); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.translate(0, 0, bevel);
  g.rotateY(Math.PI / 2);
  return creased(g);
}

/** Надпись на блине: вес сверху и снизу, тонкое кольцо по краю. solid — один вес посередине (торец гантели). */
function plateText(kg: number, solid = false) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = solid ? 9 : 5;
  x.beginPath(); x.arc(0, 0, S * (solid ? 0.45 : 0.485), 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const text = `${kg} КГ`.replace('.', ',');
  if (solid) {
    x.font = `700 ${S * 0.36}px Unbounded, Manrope, sans-serif`;
    x.fillText(String(kg), 0, -S * 0.07);
    x.font = `700 ${S * 0.15}px Unbounded, Manrope, sans-serif`;
    x.fillText('КГ', 0, S * 0.2);
  } else {
    x.font = `700 ${S * 0.13}px Unbounded, Manrope, sans-serif`;
    for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(text, 0, -S * 0.36); x.restore(); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type FreeGear = Bench | Incline | Rack | Barbell | EzBar | Dumbbells | Dumbbell | DipBars | Mat;
export const FREE = { bench, incline, rack, barbell, ezbar, dumbbells, dumbbell, dipbars, mat: floorMat };
