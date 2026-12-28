// Пилатес лёжа на боку: обе ноги вместе, «велосипед» верхней ногой, раскрытие руки. Голова — к +z, лицом к −x, снизу левый бок; верх коврика — F.
import { V, lerp, rad } from './kit.mjs';
import { Y, cm, flip, flipQ, xyz } from './body.mjs';
import { dress } from './hands.mjs';
import { armTo } from './flow-limbs.mjs';
import { armSpan } from './yoga-floor.mjs';
import { longHand } from './situps-floor.mjs';
import { glide, nearest, skinOf } from './pilates2-mat.mjs';
import { minimize } from './solve.mjs';
import { F, X0, floorText, leg, legAlong, lowest, partOf, ray, stacked } from './sidelying.mjs';

const THIGH = 0.4223, SHIN = 0.3995, sum = (a) => a.reduce((s, v) => s + v, 0);
/** Корень возрастающей функции f между lo и hi. */
export const bisect = (f, lo, hi, n = 24) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };

/** Плавная замкнутая кривая через точки [[t, значение], …] с периодом total: без выбросов, у крайних точек разворачивается мягко. */
export function around(list, total) {
  const n = list.length, X = (i) => list[((i % n) + n) % n][0] + Math.floor(i / n) * total, P = (i) => list[((i % n) + n) % n][1], d = (i) => (P(i + 1) - P(i)) / (X(i + 1) - X(i));
  const m = (i) => (d(i - 1) * d(i) <= 0 ? 0 : (2 * d(i - 1) * d(i)) / (d(i - 1) + d(i)));
  return (t) => {
    const x = ((((t - list[0][0]) % total) + total) % total) + list[0][0];
    let i = n - 1; while (i > 0 && list[i][0] > x) i--;
    const h = X(i + 1) - X(i), k = (x - X(i)) / h, k2 = k * k, k3 = k2 * k;
    return P(i) * (2 * k3 - 3 * k2 + 1) + m(i) * h * (k3 - 2 * k2 + k) + P(i + 1) * (3 * k2 - 2 * k3) + m(i + 1) * h * (k3 - k2);
  };
}

/**
 * Прямые ноги вместе: put(a) — нижняя под углом a ° к полу, верхняя лежит на ней от колена до стопы. ahead — на сколько ° обе вынесены вперёд, foot — стопы, turn — носки внутрь
 * (в покое они смотрят наружу), press — насколько прижаты друг к другу, м. Угол между ногами считается один раз для нескольких подъёмов, между ними — плавно.
 */
export function together(b, { ahead = 3, bend = 2, foot = -40, turn = 17, press = 0.012, from = -4, to = 24 } = {}) {
  const part = (s) => b.patch('нога вместе ' + s, new RegExp(`^(shin(_ease\\d)?|foot|toes)_${s}$`)), at = (s, a) => legAlong(b, s, { dir: ray(ahead, a), bend, foot, turn });
  let less = null;
  const fit = (a) => { at('l', a); return bisect((k) => { at('r', a + k); return stacked(b, part('r'), part('l')) + press; }, -14, 6); };
  return (a) => {
    less ??= glide([0, 1, 2, 3, 4].map((i) => { const x = lerp(from, to, i / 4); return [x, fit(x)]; }));
    at('l', a); at('r', a + less(a));
    return less(a);
  };
}

/** Верхняя нога на весу в одной плоскости: бедро вынесено вперёд на ahead °, колено согнуто на knee °, up — на сколько ° нога поднята над горизонталью. */
export function sweep(b, { ahead, knee, up = 1, foot = -20, toes = 0, turn = 0 }) {
  return leg(b, 'r', { p: b.joint('thigh_r').addScaledVector(ray(ahead, up), THIGH).addScaledVector(ray(ahead - knee, up), SHIN), pole: ray(ahead + 90), foot, toes, turn });
}
/** Просвет между верхней и нижней ногой по высоте, мм. */
export const legsApart = (b) => (stacked(b, b.patch('верхняя нога', /^(shin(_ease\d)?|foot|toes|thigh_ease2)_r$/), b.patch('нижняя нога', /^(shin(_ease\d)?|foot|toes|thigh_ease2)_l$/)) * 1000).toFixed(0);
/** Сколько между стопами по высоте, мм (минус — прижаты). */
export const feetApart = (b) => (stacked(b, partOf(b, 'стопа r'), partOf(b, 'стопа l')) * 1000).toFixed(0);
/** Просвет под талией, мм. */
export const waistText = (b) => ((lowest(b, b.patch('талия', /^spine_0[12]$/, (p) => p[0] > 0.05 && p[1] > 0.98 && p[1] < 1.12)) - F) * 1000).toFixed(0);

/**
 * Согнутые ноги лежат одна на другой: нижняя — коленом и стопой на коврике, верхняя — на ней, таз — на боку. thigh — бёдра к корпусу, °, knee — колени, foot — стопы.
 * Возвращает put(): поставить таз и ноги на место.
 */
export function curledLegs(b, { thigh = 74, knee = 88, foot = -22, hips = 0.2, sink = 0.017 } = {}, log) {
  const near = (n, s) => b.patch(`${n} сбоку ${s}`, ...{ бедро: [new RegExp(`^thigh(_ease\\d)?_${s}`), (p) => p[1] > 0.45 && p[1] < 0.72], колено: [new RegExp(`^(thigh|shin)(_ease\\d)?_${s}`), (p) => p[1] > 0.36 && p[1] < 0.52], стопа: [new RegExp(`^(foot|toes|shin)(_ease\\d)?_${s}`), (p) => p[1] < 0.25] }[n]);
  const whole = b.patch('вся нижняя нога', /^(thigh|shin|foot|toes)(_ease\d)?_l/);
  let x = [0, 0, 0, 5];
  const set = (v) => { ['l', 'r'].forEach((s, i) => { b.leg[s] = { thigh: { flexion: thigh, abduction: v[i * 2], rotation: v[i * 2 + 1] }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: {} }; }); };
  b.hipsAt(V(X0, hips, 0));
  x = [...minimize(x.slice(0, 2), (v) => { set([...v, x[2], x[3]]); const w = b.world(); return [(b.gap(near('бедро', 'l'), Y, F, w) + sink) * 1000, (b.gap(near('стопа', 'l'), Y, F, w) + 0.003) * 1000]; }, [[-30, 30], [-40, 40]], { h: 0.05, iters: 40 }).x, x[2], x[3]];
  set(x);
  const skin = skinOf(b, whole, undefined, 0.05);
  x = [x[0], x[1], ...minimize(x.slice(2), (v) => { set([x[0], x[1], ...v]); const w = b.world(); return [(nearest(b, near('колено', 'r'), skin, w).gap + 0.004) * 1000, (nearest(b, near('стопа', 'r'), skin, w).gap + 0.002) * 1000]; }, [[-30, 20], [-40, 40]], { h: 0.05, iters: 40 }).x];
  set(x);
  const w = b.world(), mm = (v) => (v * 1000).toFixed(0);
  log?.(`ноги ${x.map((v) => v.toFixed(1)).join(' ')}; колени ${xyz(b.joint('shin_l', w))} | ${xyz(b.joint('shin_r', w))}, стопы ${xyz(b.joint('foot_l', w))} | ${xyz(b.joint('foot_r', w))}; до коврика, мм: бедро ${mm(b.gap(near('бедро', 'l'), Y, F, w))}, колено ${mm(b.gap(b.patch('само колено l', /^(thigh|shin)(_ease\d)?_l/, (p) => p[1] > 0.4 && p[1] < 0.5), Y, F, w))}, стопа ${mm(b.gap(near('стопа', 'l'), Y, F, w))}; друг от друга: колени ${mm(nearest(b, near('колено', 'r'), skin, w).gap)}, стопы ${mm(nearest(b, near('стопа', 'r'), skin, w).gap)}, бёдра ${mm(nearest(b, b.patch('бедро изнутри r', /^thigh(_ease\d)?_r/, (p) => p[1] > 0.5 && p[1] < 0.7), skin, w).gap)}`);
  return () => { set(x); b.hipsAt(V(X0, hips, 0)); };
}

/**
 * Раскрытие руки: таз и согнутые ноги лежат неподвижно, голова — на подушке, прямые руки вытянуты вперёд ладонь на ладони. Верхняя рука по дуге уходит назад, за ней — грудь и взгляд.
 * turn — на сколько ° грудь раскрывается назад, up — где рука в конце (° от «вперёд» через верх), pillow — высота подушки над ковриком, м, curl — изгиб спины [вначале, в конце].
 * Возвращает { pose(u), pillow: снаряд }: u = 0 — ладони вместе, 1 — рука открыта.
 */
export function pageArm(b, { turn = 47, up = 160, pillow = 0.125, curl = [[3, 4, 4, 3, 2], [0, -1, -1.5, -1, -0.5]], bend = 18, near = 0.03 }, log) {
  const { fig } = b, H = longHand(fig), SHARE = [6, 8, 10, 11, 11].map((v) => v / 46);
  dress(b, H);
  b.yaw = -90; b.roll = 90; b.pitch = 0;
  const side = b.patch('бок груди снизу', /^(spine|scapula|clavicle|upper_arm)(_\d\d)?(_ease\d)?(_l)?$/, (p) => p[1] > 1.2 && p[1] < 1.42 && p[0] > -0.13), head = b.patch('череп', /^head/);
  let lean = 0, nod = 0;
  /** Грудь повёрнута на a ° (плюс — вперёд, к полу); face — поворот головы к груди, u — доля пути. */
  const trunk = (a, face, u) => {
    const set = () => { b.spine = { flexion: curl[0].map((v, i) => lerp(v, curl[1][i], u)), rotation: SHARE.map((k) => k * a), side_bend: lean }; b.neck = { flexion: [3, 3, 2], rotation: face / 3, side_bend: nod }; };
    Object.assign(b.arm.r, { protraction: lerp(28, -14, u), elevation: -4 }); Object.assign(b.arm.l, { protraction: lerp(2, -14, u), elevation: 0 });
    lean = -bisect((v) => { lean = -v; set(); return b.gap(side, Y, F) + 0.008; }, -6, 10); set();
    nod = -bisect((v) => { nod = -v; set(); return b.gap(head, Y, F + pillow) + 0.012; }, -14, 14); set();
  };
  const legs = curledLegs(b, {}, log);
  legs(); trunk(0, 0, 0);
  // нижняя рука: кисть лежит тылом на коврике, рука почти прямая и остаётся на месте
  const spot = V(0, F + 0.016, 0), fingers = V(-1, 0, 0.06), palm = V(0, -1, 0), elbow = V(0.1, 0.75, -0.7), far = armSpan(fig, bend);
  const lower = () => armTo(b, 'l', { p: spot, q: flipQ(H.turn(flip(palm), flip(fingers))), pole: elbow }, { straight: 2 });
  const start = () => spot.clone().add(V(near, 0.058, 0.004)), S = () => b.joint('upper_arm_r');
  const place = (a) => { trunk(a, -a * 0.6, 0); const sh = b.joint('upper_arm_l'); spot.set(sh.x - Math.sqrt(far ** 2 - (sh.y - spot.y) ** 2), spot.y, sh.z + 0.01); };
  // насколько грудь завалена вперёд, чтобы верхняя рука легла на нижнюю почти прямой; лопатка идёт за рукой, поэтому рука ставится каждый раз
  const upper = (p, back, d) => armTo(b, 'r', { p, q: H.turn(back, d), pole: back.clone().multiplyScalar(0.4).add(V(0, 0, -1)) }, { straight: 2 });
  place(10); b.aimAt('l', spot, elbow, 60); b.aimAt('r', start(), V(0.1, 0.5, -1), -60);
  const lying = (a) => { place(a); lower(); return upper(start(), V(0, 1, 0), V(-1, 0, 0.06)); };
  const first = bisect((a) => { const r = lying(a); return r.bend - r.miss - 7; }, 0, 32, 14);
  lying(first);
  const from = start().sub(S()), a0 = Math.atan2(from.y, -from.x), r0 = Math.hypot(from.x, from.y), z0 = from.z;
  log?.(`грудь в начале завалена вперёд на ${first.toFixed(1)}°, плечи ${xyz(S())} | ${xyz(b.joint('upper_arm_l'))}, кисть ${xyz(spot)}, верхняя рука от ${(a0 * 57.3).toFixed(0)}°`);
  const soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const pose = (u) => {
    legs(); trunk(lerp(first, -turn, u), lerp(-first * 0.6, -40, u), u);
    // сначала ладонь поднимается с нижней, оставаясь к ней лицом, потом рука идёт по дуге
    const l = lower(), a = lerp(a0, rad(up), u), R = lerp(r0, armSpan(fig, 8), soft(u * 2)), h = a - a0 * (1 - soft(u * 2)), dz = lerp(z0, 0.05, u);
    const d = V(-Math.cos(h), Math.sin(h), 0.06), back = V(Math.sin(h), Math.cos(h), 0);
    const r = upper((s) => s.clone().add(V(-Math.cos(a) * R, Math.sin(a) * R, dz)), back, d);
    return { l, r };
  };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { l, r } = pose(u), w = b.world(); log?.(`u ${u}: спина вбок ${lean.toFixed(1)}°, шея ${nod.toFixed(1)}°, плечи ${xyz(b.joint('upper_arm_r', w))} | ${xyz(b.joint('upper_arm_l', w))}, верхняя кисть ${xyz(b.joint('hand_r', w))}, локти ${r.bend.toFixed(0)}° и ${l.bend.toFixed(0)}°, скрутка ${r.supination.toFixed(0)}° и ${l.supination.toFixed(0)}°, мимо ${r.miss.toFixed(1)} и ${l.miss.toFixed(1)}; ${floorText(b)}`); }
  // подушка — под серединой головы между крайними положениями, чуть дальше к макушке
  const middle = (u) => { pose(u); const P = b.surface(head), c = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) c.add(V(P[i], P[i + 1], P[i + 2])); return c.multiplyScalar(3 / P.length); }, c = middle(0).add(middle(1)).multiplyScalar(0.5), round2 = (v) => Math.round(v * 100) / 100;
  return { pose, pillow: { kind: 'pillow', top: F + pillow, base: F, at: [round2(c.x - 0.03), round2(c.z + 0.03)], size: [0.42, 0.28] } };
}
export { F, X0, cm, partOf, sum };
