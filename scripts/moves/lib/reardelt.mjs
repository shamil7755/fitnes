// Задняя дельта: разводки лёжа грудью на скамье, рука на ножке скамьи, лоб на краю спинки, подъёмы рук буквами Y, T, W, L.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, along, at, cm, elbowTo } from './body.mjs';
import { arc } from './sideraise.mjs';
import { chestOn, slopeOf } from './rows-chest.mjs';
import { root } from './solve.mjs';

// ---------- скамьи ----------
/** Высокая горизонтальная скамья: гантели в опущенных руках не достают до пола. edge — верхний край подушки по z (плечевые суставы — в z = 0). */
export const FLAT = { top: 0.61, width: 0.27, thick: 0.07, tilt: 0, back: 1.24, seat: 0, leg: [0.28, 0.115, 0.0165], low: 0.2 };
/** Скамья с небольшим наклоном: верхний край длинной подушки приподнят, колени лежат на сиденье. */
export const SLIGHT = { top: 0.43, width: 0.27, thick: 0.07, tilt: 15, back: 0.8, seat: 0.42, leg: [0.31, 0.115, 0.0165], low: 0.2 };
/** Снаряд для приложения: z — место сгиба подушек. */
export const benchOf = ({ rise, ...s }, z = 0) => ({ kind: 'flybench', z: round(z), ...s });
/** Где стоит передняя ножка скамьи: x (левая стойка), z и докуда она свободна (top) — как в src/body/gear/reardelt.ts. */
export const legOf = (s, z = 0) => { const a = rad(s.tilt); return { x: s.leg[1], z: z + (s.back - s.leg[0]) * Math.cos(a) + (s.thick + 0.007) * Math.sin(a), top: s.top + (s.back - s.leg[0]) * Math.sin(a) - (s.thick + 0.014) * Math.cos(a) }; };

/**
 * Лечь животом на горизонтальную скамью: грудь, таз и бёдра на подушке, голова и верх плеч — за её краем edge (по z), голени лежат вдоль неё, стопы свисают с дальнего конца.
 * Плечевые суставы — в z = 0. (То же, что prone в neck.mjs: там она не вынесена.)
 */
export function flat(b, { top, width }, { edge = -0.05, sink = 0.014, spine = 0, neck = 0, apart = 5, knee = 4, foot = -38 } = {}, log) {
  const n = Y, half = width / 2, up = b.joint('upper_arm_r').y; // пока фигура стоит
  const chest = b.patch('chest', /^(spine_0[345]|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < half && p[1] < up + edge - 0.01 && p[1] > up - 0.24);
  const belly = b.patch('belly', /^(pelvis|spine_01|thigh)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < half && p[1] > 0.78 && p[1] < 1);
  const front = b.patch('thighs', /^thigh/, (p, k) => k[2] > 0.2 && p[1] > 0.5 && p[1] < 0.74);
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  const lean = (p) => { b.pitch = 90 + p; return b.gap(belly, n, 0) - b.gap(chest, n, 0); };
  b.shift.set(0, 0, 0);
  lean(root(lean, 0, 4));
  b.shift.y += top - sink - b.gap(chest, n, 0);
  b.shift.z -= b.joint('upper_arm_r').z;
  // ноги прямые: бёдра лежат, голени продолжают их, носки вытянуты
  const legs = (t) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: t, abduction: apart, rotation: 4 }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: { extension: -6 } }; return b.gap(front, n, top - sink); };
  legs(root(legs, 0, 4));
  log?.(`лежит на животе: наклон ${b.pitch.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, колени ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}`);
  return b;
}

/**
 * Сесть верхом лицом к наклонной скамье: грудь на спинке, стопы целиком на полу по сторонам. s — скамья { top, tilt, width, rise }, длина спинки подбирается так,
 * чтобы таз лёг на сиденье, а плечевые суставы были на over выше края. Возвращает скамью с этой длиной; место сгиба — z = 0.
 */
export function astride(b, s, { over = 0.03, spine = [0, -1, -1, -1, 0], neck = [-6, -6, -6], sink = 0.016, feet }, log) {
  const a = rad(s.tilt), r = rad(s.rise ?? 0), m = V(0, Math.cos(r), Math.sin(r)); // сиденье уходит от сгиба к −z и чуть приподнято
  const under = b.patch('under', /^(pelvis|thigh)/, (p) => Math.abs(p[0]) < s.width / 2 && p[1] > 0.6 && p[1] < 0.95);
  let back = s.back ?? 0.56, legs;
  const lay = (say) => chestOn(b, { edge: V(0, s.top + back * Math.sin(a), back * Math.cos(a)), slope: s.tilt, width: s.width, length: back }, { over, spine, neck, sink: 0.01 }, say);
  for (let i = 0; i < 6; i++) {
    lay(i === 5 ? log : null);
    legs = b.steps(feet);
    // сколько от таза до сиденья: по коже, которая лежит за сгибом
    const P = b.surface(under);
    let low = Infinity;
    for (let k = 0; k < P.length; k += 3) if (P[k + 2] < 0.02 && P[k + 2] > -0.34) low = Math.min(low, (P[k + 1] - s.top) * m.y + P[k + 2] * m.z);
    if (i < 5) back -= (low + sink) / Math.sin(a);
  }
  log?.(`верхом на скамье: спинка ${cm(back)} см, таз ${b.hips().toArray().map(cm).join(' ')}, колени ${legs[0].knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}${legs.some((l) => l.miss > 0.5) ? ', НОГА НЕ ДОСТАЁТ' : ''}`);
  return { ...s, back: round(back) };
}

/**
 * Лоб касается верхнего края спинки: скамья стоит перед человеком спинкой к нему. s — скамья { top, thick, tilt, width, seat, rise }; длина спинки и место скамьи подбираются под лоб. Возвращает снаряд incline.
 */
export function browOn(b, s, { press = 0.004, corner = 0.024 } = {}, log) {
  const a = rad(s.tilt), P = b.surface(b.patch('brow', /^head/, (p, n) => n[2] > 0.5 && p[1] > 1.6 && Math.abs(p[0]) < 0.05));
  let low = V(0, Infinity, 0);
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] < low.y) low = V(0, P[i + 1], P[i + 2]);
  // скруглённый верхний край подушки: его высшая точка — под самой низкой точкой лба
  const back = corner + (low.y + press - corner + corner * Math.cos(a) - s.top) / Math.sin(a), z = low.z + (back - corner) * Math.cos(a) + corner * Math.sin(a);
  log?.(`лоб на высоте ${cm(low.y)} см, z ${cm(low.z)}: спинка ${cm(back)} см, сгиб скамьи z ${cm(z)}`);
  return { kind: 'incline', ...s, back: round(back), z: round(z), adjust: true };
}

/** Левая рука держится за отвесную круглую стойку в (x, z) на высоте около y: большой палец сверху, локоть смотрит в pole. free — насколько высота хвата может сдвинуться. */
export function onPost(b, { x, z, y, pole = V(0.35, -1, 0.3), start = -90, free = 0.02, axis = V(0, -1, 0) }, log) {
  const P = V(x, y, z), S = b.joint('upper_arm_l');
  Object.assign(b.arm.l, { protraction: 6, elevation: 2 });
  const tries = [start].flat().map((twist) => {
    b.aimAt('l', P.clone().add(V(0.03, 0.02, 0.06)), pole, twist);
    let e;
    for (let i = 0; i < 4; i++) e = b.reach('l', (h, [d]) => [at(h.hold, P.clone().setY(y + d * 0.1)), along(h.dir, axis), elbowTo(h, pole, 160), d * 2], { extra: [[0, -free * 10, free * 10]], iters: 150, stiff: 2, lim: { hand: [-32, 32] } });
    return { twist, e, arm: { ...b.arm.l } };
  }), best = tries.reduce((p, q) => (q.e.error < p.e.error ? q : p));
  b.arm.l = best.arm;
  const h = b.hand('l');
  log?.(`левая рука на ножке скамьи: ${h.hold.toArray().map(cm).join(' ')} (плечо ${S.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}), разворот ${best.twist}, ошибка ${best.e.error.toFixed(2)}, ${b.text('l')}`);
  return h;
}

// ---------- руки ----------
/**
 * Подъём почти прямой руки в стороны из виса: рука идёт по дуге от low до out (направления от плеча к запястью), локоть смотрит по ходу дуги и чуть к тазу (back).
 * axis — рукоять внизу и наверху (от большого пальца к мизинцу) или функция (k, d, go): go — куда сейчас идёт рука. girdle — лопатка внизу и наверху; сводится она в конце подъёма.
 */
export function rear({ low = V(-0.1, -1, 0.04), out = V(-1, -0.05, 0.06), bend = 15, back = 0.6, axis = [V(-0.04, 0.15, -1), V(0.1, 0.06, -1)], girdle = [[10, 0], [-8, 0]] } = {}) {
  const a = low.clone().normalize(), b = out.clone().normalize(), all = Math.acos(a.dot(b)), side = b.addScaledVector(a, -b.dot(a)).normalize();
  return (k) => {
    const c = Math.cos(all * k), s = Math.sin(all * k), d = a.clone().multiplyScalar(c).addScaledVector(side, s), go = side.clone().multiplyScalar(c).addScaledVector(a, -s);
    return { d, bend, pole: go.clone().setZ(-back), axis: typeof axis === 'function' ? axis(k, d, go) : axis[0].clone().lerp(axis[1], k), girdle: girdle[0].map((v, i) => lerp(v, girdle[1][i], k ** 1.6)) };
  };
}

/** Направления у тела, лежащего грудью на подушке с наклоном slope: out — от середины наружу (правая рука), head — к голове, up — от подушки вверх. */
export const inTrunk = (slope) => { const { n, d } = slopeOf(slope); return (out, head, up) => V(-out, 0, 0).addScaledVector(d, head).addScaledVector(n, up); };

/**
 * Дорога между двумя положениями руки a и b — { upper, fore, axis, girdle }: плечо, предплечье и рукоять поворачиваются кратчайшим путём каждое. lag — на сколько предплечье отстаёт от плеча (0 — идут вместе).
 */
export function between(a, b, { lag = 0 } = {}) {
  const n = (v) => v.clone().normalize(), turn = (p, q) => (n(p).angleTo(n(q)) < 1e-4 ? () => n(q) : arc(p, q)), [u, f, x] = ['upper', 'fore', 'axis'].map((k) => turn(a[k], b[k])), late = (k) => (lag ? Math.max(0, (k - lag) / (1 - lag)) : k);
  return (k) => ({ upper: u(k), fore: f(late(k)), axis: x(k), girdle: a.girdle.map((v, i) => lerp(v, b.girdle[i], k)) });
}
export { deg };
