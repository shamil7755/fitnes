// Планки на коврике: опора на предплечья или на прямые руки и на носки; удержания с дыханием, шаги стопами и ладонями, отведение и подъём ноги, касание коленом.
// Тело — Prone из pushfloor.mjs: прямая линия, которая считается точно. Здесь — то, что бывает только в планках.
// Голова — к +z, лицом вниз; правая сторона — x < 0; подушечки стоп — около z = 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, flip, flipQ, spin, xyz } from './body.mjs';
import { armTo, bones, footing, legBy } from './flow-limbs.mjs';
import { FIST, armPart, knees, lowest, onForearms, onKnees } from './prone.mjs';
import { root } from './solve.mjs';
import { BREATHING, tide } from './breath-air.mjs';
import { near, stand, tune, wave } from './pushfloor-flow.mjs';
import { mat } from './pushups.mjs';
import { MAT, Prone, SPINE, aloft, clock, ease, elbow, film, mirrored, newton, palm, placed } from './pushfloor.mjs';

const UPPER = 0.2708, LEAN = 0.85; // плечо фигуры, м; насколько пятки уходят вбок вслед за телом (как в Prone.lay)
const SINK = 0.0015, AXIS = V(0, Math.sin(rad(21)), Math.cos(rad(21))), clamp = (v, a, c) => Math.min(c, Math.max(a, v)); // ось, вокруг которой стопа переваливается на ребро, — вдоль прямой ноги

const quatOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/** Точки стопы, стоящей на подушечке под углом phi, — от сустава большого пальца; носок смотрит к +z и на yaw ° наружу. */
function forefoot(fig, s, yaw) {
  const w = fig.pose({}).world, A = fig.joint(w, 'foot_r'), T = fig.joint(w, 'toes_r'), part = fig.select(/^(foot|toes)_r/), it = fig.rig.index.get('toes_r'), flat = spin(Y, (Math.atan2(-(T.x - A.x), T.z - A.z) * 180) / Math.PI), turn = spin(Y, -yaw), roll = footing(fig).toesAt;
  const P = [...part.ids].map((v) => { let k = 0; for (let i = 0; i < 4; i++) if (fig.J[v * 4 + i] === it) k += fig.W[v * 4 + i]; return [V(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(T).applyQuaternion(flat), k]; }).filter((_, i) => i % 2 === 0);
  return (phi) => { const f = spin(X, phi), t = spin(X, roll(phi)); return P.map(([p, k]) => { const q = p.clone().applyQuaternion(f).multiplyScalar(1 - k).addScaledVector(p.clone().applyQuaternion(t), k).applyQuaternion(turn); return s === 'r' ? q : flip(q); }); };
}
/** Самая низкая точка стопы, повёрнутой на a ° вокруг ноги: её номер. */
const lowestOf = (P, a) => { const q = spin(AXIS, a), m = V(0, 1, 0).applyQuaternion(q.clone().invert()); let low = Infinity, id = 0; P.forEach((p, i) => { const y = p.dot(m); if (y < low) { low = y; id = i; } }); return { low, id }; };
/**
 * Стопа переваливается с подушечки на ребро и дальше на пятку, как жёсткое колесо: точка касания не скользит. Возвращает { shape, way(a, phi) → [x, z] }: на сколько ушёл по полу сустав большого пальца,
 * когда стопа с подошвой под углом phi повёрнута на a ° (знак — как у twist в Prone: плюс — правая сторона тела вниз).
 */
function roller(fig, s, yaw) {
  return ((fig._rollers ??= {})[`${s}${yaw}`] ??= (() => {
    const shape = forefoot(fig, s, yaw), tables = new Map(), STEP = 8;
    const table = (n) => {
      if (!tables.has(n)) {
        const P = shape(n * STEP);
        tables.set(n, [1, -1].map((dir) => {
          const list = [[0, 0]];
          for (let a = 0; a < 190; a++) { const p = P[lowestOf(P, dir * a).id], u = p.clone().applyQuaternion(spin(AXIS, dir * a)), v = p.clone().applyQuaternion(spin(AXIS, dir * (a + 1))), [x, z] = list.at(-1); list.push([x + u.x - v.x, z + u.z - v.z]); }
          return list;
        }));
      }
      return tables.get(n);
    };
    const at = (n, a) => { const l = table(n)[a < 0 ? 1 : 0], k = clamp(Math.abs(a), 0, 189.999), i = Math.floor(k); return [0, 1].map((c) => lerp(l[i][c], l[i + 1][c], k - i)); };
    return { shape, way: (a, phi) => { const n = Math.floor(phi / STEP), k = phi / STEP - n, u = at(n, a), v = at(n + 1, a); return [0, 1].map((c) => lerp(u[c], v[c], k)); } };
  })());
}

export class Plank extends Prone {
  /** Рука. У опоры на предплечье в spot есть ещё E — локоть: он стоит на месте, а плечо ходит вокруг него. */
  prop(s, spot, how) {
    if (!spot.E) return super.prop(s, spot, how);
    const own = (v) => (s === 'r' ? v.clone() : flip(v)), E = own(spot.E);
    return (this.info[s] = armTo(this, s, { p: own(spot.p), q: s === 'r' ? spot.q : flipQ(spot.q), pole: (S) => E.clone().sub(S) }, { straight: -4 }));
  }
  /** Стопа, которая может ещё и перевалиться на ребро: place.roll — на сколько ° тело повернулось вместе с ней вокруг своей длинной оси (0 — стоит на подушечке, −90 — левая лежит на наружном ребре, −180 — на пятке). */
  sole(s, place, phi, lean = 0) {
    const o = super.sole(s, place, phi, lean), a = place.roll ?? 0;
    if (!a) return o;
    const R = roller(this.fig, s, place.yaw ?? 4), L = spin(Y, lean), [x, z] = R.way(a, phi), T = spin(AXIS.clone().applyQuaternion(L), a), ball = V(x, 0, z).applyQuaternion(L).add(o.ball).setY(this.floor - SINK + (place.up ?? 0) - lowestOf(R.shape(phi), a).low);
    return { p: o.p.clone().sub(o.ball).applyQuaternion(T).add(ball), q: T.clone().multiply(o.q), toes: T.clone().multiply(o.toes), ball };
  }
  /** Куда смотрит поперечная ось коленей. */
  hinge() { return X.clone().applyQuaternion(this.turn()); }
  /**
   * Стопа этой стороны стоит в place — { x — наружу от середины, z, yaw, up — над полом, loose }, таз остаётся на месте. phi — угол подошвы к полу; если вместо него задан
   * knee — сгиб колена, угол подошвы находится сам.
   */
  step(s, place, { phi = this.phi[s], knee, axis = this.hinge(), from = phi } = {}) {
    const W = this.world(), hip = W[this.id('pelvis')], H = this.joint('thigh_' + s, W), foot = (a) => this.sole(s, place, a, this.yaw * LEAN);
    if (knee !== undefined) { const L = bones(this.fig, 'leg', s).span(knee); phi = root((a) => (foot(a).p.distanceTo(H) - L) * 1000, from, from + 1, 1e-5); }
    return { ...(this.info.legs[s] = legBy(this, s, { ...foot(phi), axis }, hip)), phi };
  }
  /** Сгиб бёдер, °: 0 — бедро продолжает корпус, плюс — таз выше прямой линии. */
  flex(s = 'r') { const W = this.world(), d = this.joint('thigh_' + s, W).sub(this.joint('shin_' + s, W)); return this.pitch - (Math.atan2(d.z, d.y) * 180) / Math.PI; }
  /** Насколько колени над ковриком, м. */
  under(s) { return lowest(this, s ? this.patch('колено ' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}`), (p, n) => n[2] > 0 && p[1] > 0.3 && p[1] < 0.48) : knees(this)) - this.floor; }
}

/**
 * Опора на предплечья: локти на half от середины, предплечья лежат вперёд. fists — кулаки ребром вниз, иначе раскрытые ладони.
 * Возвращает { hand — пальцы, at(z, x) → место правой руки, если её локоть в z и на x от середины: { E — локоть, p и q — кисть, long — от плеча до локтя } }.
 */
export function onElbows(fig, log, { fists = false, half = 0.2 } = {}) {
  let E, p, q, hand;
  if (fists) {
    const b = new Body(fig);
    b.spine = { flexion: SPINE }; b.neck = { flexion: -4 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: -4 });
    onForearms(b, { floor: MAT, half: [half, half - 0.032] }, log);
    const W = b.world(), h = W[b.id('hand_r')];
    hand = { fingers: FIST }; E = b.joint('forearm_r', W); p = b.joint('hand_r', W); q = b.turn().setFromRotationMatrix(h);
  } else {
    hand = palm(fig, log, 0);
    const b = new Prone(fig, { hand, feet: { x: 0.1 } }), spot = placed(hand, half, 1.565), key = { id: 'на предплечьях', line: 2, knee: 3, elbow: 96, phi: 60, tuck: 3, spine: SPINE, neck: [-4, -4, -4], blades: 8, lift: -4 };
    tune(b, key, ['elbow', 'phi', 'tuck'], (o) => [(lowest(o, armPart(o, 'r')) - o.floor + 0.004) * 100, (o.joint('upper_arm_r').z - o.joint('forearm_r').z) * 100, (o.joint('forearm_r').x + half) * 100], spot);
    E = b.joint('forearm_r'); p = spot.p; q = spot.q;
  }
  const d = p.clone().sub(E);
  log?.(`предплечье: локоть на высоте ${(E.y * 100).toFixed(1)} см, кисть впереди него на ${(d.z * 100).toFixed(1)} см`);
  return { hand, at: (z, x = half) => { const e = V(-x, E.y, z); return { E: e, p: e.clone().add(d), q, long: UPPER }; } };
}

export const NECK = [-2, -2, -2];
/** Прямая планка: излом в тазу, колени, позвоночник, лопатки — всё, кроме угла подошв. */
export const FLAT = { line: 2, knee: 3, spine: SPINE, neck: NECK, blades: 8, lift: -4 };
/** Плечи ушли от локтей (или кистей) на back м к ногам: угол подошв и всё, что в names, находится само. */
const over = (o, spot) => o.joint('upper_arm_r').z - (spot.E ?? spot.p).z;

/** Начинать с прямой планки на предплечьях: дальние позы находятся от неё. */
export function low(b, spot, back = 0) {
  b.origin = () => { b.blades(8, -4); b.spine = { flexion: SPINE }; b.lay({ at: V(0, spot.E.y + Math.sqrt(UPPER ** 2 - back ** 2) + 0.005, spot.E.z - back) }); return { ...FLAT, phi: b.phi.r }; };
  return b;
}
/** Поза key, в которой плечи — в back м за локтями или кистями: находится угол подошв. */
export const placedAt = (b, key, spot, how, back = 0) => tune(b, { phi: 62, ...key }, ['phi'], (o) => [(over(o, spot) + back) * 100], spot, how);
/** Отдых: колени лежат на коврике, таз чуть согнут (flex °), плечи — в back м за опорой. Находятся излом, сгиб коленей и угол подошв. */
export const kneesDown = (b, key, spot, how, { flex = 6, back = 0.01, from = { line: 14, knee: 30, phi: 78 } } = {}) => tune(b, { ...key, ...from, id: 'колени на коврике' }, ['line', 'knee', 'phi'], (o) => [(o.under() + 0.004) * 100, (o.flex() - flex) * 0.2, (over(o, spot) + back) * 100], spot, how);

/** Вдохи за время держать: n вдохов за hold секунд, потом ещё один — за остальное время до total. deep — [живот, рёбра], см. lib/breath-air.mjs. */
export function air({ hold, total, n = 1, deep = [0.12, 0.8] }) {
  const one = hold / n, keys = Array.from({ length: n }, (_, i) => [[i * one, 0, 0], [(i + 0.44) * one, ...deep]]).flat(), rest = total - hold;
  return tide([...keys, [hold, 0, 0], ...(rest > 0.1 ? [[hold + rest * 0.45, ...deep.map((v) => v * 0.8)], [total, 0, 0]] : [])]);
}
/** Кривая для позвоночника: на вдохе верх спины едва заметно разгибается. */
const inhale = (key, k) => ({ spine: key.spine.map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * k), neck: key.neck.map((v) => v + 0.3 * k), blades: key.blades - 1.2 * k });

/**
 * Удержание: поза on держится time[0] секунд с заметным дыханием (breaths вдохов), потом выход в off, пауза и возвращение. Показ начинается с удержания.
 * Остальное — как у wave из pushfloor-flow.mjs.
 */
export function hold(b, log, { spot, how, on, off, time = [3.2, 1.8, 0.4, 1.8], breaths = 1, deep, between = [], gear, ...rest }) {
  const FPS = 15, T = time.map((d) => Math.round(d * FPS) / FPS), [H, D, P, U] = T, total = H + D + P + U, one = H / breaths;
  const keys = [{ ...on, id: 'держит', t: 0 }, ...Array.from({ length: breaths }, (_, i) => [{ ...inhale(on, 1), id: 'вдох', t: (i + 0.44) * one }, { ...on, t: (i + 1) * one }]).flat(), { ...off, t: H + D }, { ...off, t: H + D + P }, ...between.map((k) => ({ ...k, t: H + k.t }))].sort((a, c) => a.t - c.t), wind = air({ hold: H, total, n: breaths, deep });
  return wave(b, log, { spot, how, keys, phases: [['hold', H], ['down', D], ['touch', P], ['up', U]], tracks: (t) => ({ air: wind(t) }), gear: (o) => [...gear(o), BREATHING], ...rest });
}
export { BREATHING, MAT, SPINE, V, clock, ease, elbow, film, lerp, near, palm, rad, stand, tune, wave };

/** Повтор, у которого после seconds всё записано в отражённом виде: дальше работает другая сторона, потом всё повторяется наоборот. */
export const swap = (fig, seconds, fps = 15) => (frames) => { const n = Math.round(seconds * fps), a = frames.slice(0, n), c = frames.slice(n), turn = (l) => l.map((f) => mirrored(fig, f)); return [...a, ...turn(c), ...turn(a), ...c]; };
/** Вторая половина повтора — отражение первой. */
export const both = (fig) => (frames) => [...frames, ...frames.map((f) => mirrored(fig, f))];

/** Опора на предплечья так, чтобы при угле подошв phi плечи были в back м за локтями. A — из onElbows. Возвращает { spot — место рук, at — середина плечевого пояса }. */
export function under(b, A, { back = 0, phi = 64, pose = FLAT, half } = {}) {
  b.spine = { flexion: pose.spine }; b.neck = { flexion: pose.neck }; b.blades(pose.blades, pose.lift);
  let z = 1.3, spot;
  // лопатка идёт за рукой, поэтому место плеча уточняется вместе с рукой
  const far = (h) => { b.lay({ at: V(0, h, 1.3), phi, line: pose.line, knee: pose.knee }); let S; for (let i = 0; i < 4; i++) { spot = A.at(z, half); S = b.prop('r', spot).S; z = S.z + back; } return (S.distanceTo(spot.E) - UPPER) * 100; };
  root(far, 0.34, 0.345, 1e-6);
  b.props(spot);
  return { spot, at: b.chest() };
}

/**
 * Планка на предплечьях, в которой таз поворачивается вокруг длинной оси и опускается боком к полу, а грудь, плечи и предплечья остаются на месте. at — середина плечевого пояса,
 * roll — насколько повёрнут таз внизу, °, drop — насколько он ниже прямой, м, foot — какую долю поворота проходят стопы. Возвращает pose(w): 1 — правый бок внизу, 0 — прямая планка, −1 — левый.
 */
export function hipDip(b, log, { spot, at: C, roll, drop, foot = 0.75, chest = 4, up = 0.015 }) {
  const F = b.feet.r;
  b.spine = { flexion: FLAT.spine }; b.lay({ at: C, line: FLAT.line }); b.props(spot);
  const W0 = b.world(), Q0 = quatOf(W0[b.crown]), H0 = b.hips(W0), P0 = b.pitch;
  const blade = { r: FLAT.blades, l: FLAT.blades };
  let x = [P0, 0, 0, 0, 0];
  const pose = (w) => {
    const a = roll * w, low = w * w, want = spin(V(0, 0, 1), chest * w).multiply(Q0), y = H0.y + up * (1 - low) - drop * low;
    b.twist = a; b.neck = { flexion: FLAT.neck, rotation: 0 };
    const f = ([pitch, yaw, flexion, bend, rotation]) => {
      Object.assign(b, { pitch, yaw }); b.spine = { flexion: FLAT.spine.map((v) => v + flexion), side_bend: Array(5).fill(bend), rotation: Array(5).fill(rotation) };
      b.shift.add(C.clone().sub(b.chest()));
      const W = b.world(), d = quatOf(W[b.crown]).multiply(want.clone().invert()), k = d.w < 0 ? -114.6 : 114.6, h = b.hips(W);
      return [d.x * k, d.y * k, d.z * k, (h.y - y) * 100, (h.x + 0.02 * w) * 100];
    };
    const r = newton(x, f, [0.01, 0.01, 0.01, 0.01, 0.01], 1e-4);
    x = r.x; b.info = { off: r.size, legs: {} };
    const legs = Object.fromEntries(SIDES.map((s) => [s, b.step(s, { ...F, roll: a * foot }, { knee: 4 + 5 * low, from: b.phi[s] })]));
    for (const s of SIDES) b.phi[s] = legs[s].phi;
    // грудь чуть поворачивается, а локти стоят: лопатка с одной стороны прижата, с другой отведена вперёд
    for (const s of SIDES) { const E = s === 'r' ? spot.E : flip(spot.E); blade[s] = root((p) => { b.blades({ ...blade, [s]: p }); return (b.prop(s, spot).S.distanceTo(E) - spot.long) * 100; }, blade[s], blade[s] + 1, 1e-4); }
    b.blades(blade); b.props(spot);
    return { legs, hip: b.gap(b.patch('таз сбоку', /^(pelvis|thigh)(_ease\d)?(_[rl])?$/, (p) => p[1] > 0.7), Y, b.floor) };
  };
  for (const w of [0, 0.25, 0.5, 0.75, 1, 0.5, 0]) { const r = pose(w); log(`поворот ${w}: не сошлось ${b.info.off.toFixed(4)}, корпус ${x[0].toFixed(0)}° ${x[1].toFixed(0)}°, позвоночник: сгиб ${x[2].toFixed(1)}, наклон ${x[3].toFixed(1)}, поворот ${x[4].toFixed(1)} на позвонок; бедро над ковриком ${(r.hip * 100).toFixed(1)} см, подошвы ${SIDES.map((s) => r.legs[s].phi.toFixed(0))}, колени ${SIDES.map((s) => r.legs[s].knee.toFixed(0))}, грудь ${(b.gapOf() * 100).toFixed(1)}, лопатки ${SIDES.map((s) => blade[s].toFixed(1))}`); }
  return pose;
}

/** Предплечья на коврике, ноги по одной встают на низкую скамью и по одной возвращаются на колени и носки. top — верх скамьи. */
export function onBench(fig, log, { top, levels, time = [3.2, 2.8, 0.4, 2.8] }) {
  const A = onElbows(fig, log, { half: 0.185 }), b = new Plank(fig, { hand: A.hand, floor: top, feet: { x: 0.085 } }), { spot, at } = under(b, A, { phi: 66 }), F = { x: 0.085, yaw: 4 };
  b.spine = { flexion: SPINE }; b.lay({ at, line: FLAT.line }); b.props(spot);
  const up = { pitch: b.pitch, phi: b.phi.r };
  log(`на скамье: ${b.text()}`);
  // на коленях: бёдра отвесны, колени лежат на коврике, носки упёрты в него
  const floorOf = (y) => { b.floor = y; }, body = (pitch, breath = 0) => { b.pitch = pitch; b.yaw = 0; b.twist = 0; b.spine = { flexion: SPINE.map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * breath) }; b.blades(FLAT.blades - 1.2 * breath, FLAT.lift); b.shift.add(at.clone().sub(b.chest())); };
  const low = { phi: 80, z: 0 }, behind = (z) => { b.step('r', { ...F, z }, { phi: low.phi }); return (b.joint('shin_r').z - b.joint('thigh_r').z) * 100; };
  floorOf(MAT);
  // бедро отвесно: сначала носки ставятся так, чтобы колено было под тазом, потом таз — на такой высоте, чтобы колено легло на коврик
  low.pitch = root((p) => { body(p); const z = b.hips().z; low.z = root(behind, z - 0.42, z - 0.41, 1e-5); behind(low.z); return (b.under('r') + 0.004) * 100; }, 104, 105, 1e-4);
  body(low.pitch);
  log(`на коленях: корпус ${low.pitch.toFixed(1)}°, таз ${b.hips().toArray().map((v) => v.toFixed(3))}, носки на ${low.z.toFixed(3)}, колено ${b.info.legs.r.knee.toFixed(0)}°, над ковриком ${(b.under('r') * 1000).toFixed(0)} мм`);
  // k — какая доля пути стопы с коврика на скамью; стопа сначала поднимается, потом уходит назад и опускается сверху
  const leg = (s, k) => {
    if (k <= 0) { floorOf(MAT); return b.step(s, { ...F, z: low.z }, { phi: low.phi }); }
    floorOf(top);
    if (k >= 1) return b.step(s, { ...F, z: 0 }, { knee: FLAT.knee, from: up.phi });
    const e = ease(k, 0.08, 1), y = lerp(MAT - top, 0, ease(k, 0, 0.62)) + 0.1 * (4 * k * (1 - k)) ** 1.5, phi = lerp(low.phi, up.phi, ease(k, 0.3, 1)) + 42 * (4 * k * (1 - k)) ** 1.2;
    return b.step(s, { ...F, z: lerp(low.z, 0, e), up: y, loose: Math.min(1, 6 * k * (1 - k)) }, { phi });
  };
  const pose = (r, l, breath = 0) => { body(lerp(low.pitch, up.pitch, ease(r, 0.4, 1) * ease(l, 0.4, 1)), breath); const o = [leg('r', r), leg('l', l)]; b.props(spot); return o; };
  for (const [r, l] of [[0, 0], [0.25, 0], [0.5, 0], [0.75, 0], [1, 0], [1, 0.25], [1, 0.5], [1, 0.75], [1, 1]]) { const o = pose(r, l); log(`ноги на скамье ${r} ${l}: колени ${o.map((v) => `${v.knee.toFixed(0)}°${v.miss > 0.5 ? ` НЕ ДОСТАЁТ ${v.miss.toFixed(0)}` : ''}`)}, колени над ковриком ${SIDES.map((s) => ((b.under(s) + b.floor - MAT) * 1000).toFixed(0))} мм, таз ${b.hips().toArray().map((v) => v.toFixed(3))}`); }
  const c = clock([['hold', time[0]], ['down', time[1]], ['touch', time[2]], ['up', time[3]]]), wind = air({ hold: time[0], total: c.total }), go = (x) => [clamp((x - 0.02) / 0.5, 0, 1), clamp((x - 0.48) / 0.5, 0, 1)];
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, tracks: (t) => ({ air: wind(t) }),
    pose: (t) => { const u = c.k(t); const [r, l] = u.id === 'hold' ? [1, 1] : u.id === 'touch' ? [0, 0] : u.id === 'up' ? go(u.x) : go(1 - u.x); pose(r, l, u.id === 'hold' ? wind(t)[1] : 0); },
    gear: () => { pose(1, 1); floorOf(MAT); const m = [{ kind: 'mat', width: 0.72, length: 1.5, thick: MAT, z: round(0.21 + 0.75) }, { kind: 'bench', top, width: 0.29, length: 1, thick: 0.07, from: -0.5, alone: true, at: [0, round(-0.005), 90] }, BREATHING]; return m; },
  });
}

/**
 * Прямые руки под плечами: при угле подошв phi плечи — на lead м впереди запястий, локти согнуты на bend °. x — ладонь от середины наружу, floor — на чём стоят ладони.
 * Возвращает { spot — место правой ладони, at — середина плечевого пояса }.
 */
export function onHands(b, H, { x = 0.2, phi = 64, lead = 0, bend = 5, pose = FLAT, how, floor = MAT } = {}) {
  b.spine = { flexion: pose.spine }; b.neck = { flexion: pose.neck }; b.blades(pose.blades, pose.lift);
  const D = bones(b.fig, 'arm', 'r').span(bend);
  let z = 1.27, spot;
  const far = (h) => { b.lay({ at: V(0, h, 1.27), phi, line: pose.line, knee: pose.knee }); let S; for (let i = 0; i < 4; i++) { spot = placed(H, x, z, floor); S = b.prop('r', spot, how).S; z = S.z - lead; } return (S.distanceTo(spot.p) - D) * 100; };
  root(far, 0.55, 0.555, 1e-6);
  b.props(spot, how);
  return { spot, at: b.chest() };
}

/** Стопа на доле k пути из a в c — { x, z, yaw }: сходит с пола и ложится плавно, вбок идёт, только когда уже поднята. */
export function footstep(a, c, k, { high = 0.045 } = {}) {
  const e = ease(k, 0.1, 0.9), up = k <= 0 || k >= 1 ? 0 : 16 * k * k * (1 - k) * (1 - k);
  return { x: lerp(a.x, c.x, e), z: lerp(a.z ?? 0, c.z ?? 0, e), yaw: lerp(a.yaw ?? 4, c.yaw ?? 4, e), up: high * up, loose: 0.8 * up };
}

/** Упор на коленях и прямых руках: от коленей до макушки — прямая. Отдых — таз уходит назад и вверх, ладони и колени стоят на месте. */
export function onKneesAndHands(fig, log, { levels, half = 0.09, x = 0.2, bend = 5, time = [3.2, 1.8, 0.4, 1.8] }) {
  const H = palm(fig, log, 6), b = new Plank(fig, { hand: H }), how = { straight: elbow(30), bent: elbow(30) }, K = onKnees(b, { floor: MAT, half, z: 0 }), D = bones(fig, 'arm', 'r').span(bend);
  const line = { spine: SPINE, neck: NECK, blades: 8, lift: -4 }, back = { spine: [1, 1, 0, 0, 0], neck: [-1, -1, -1], blades: 3, lift: 0 };
  let spot = placed(H, x, 0.75);
  const dress = (k, breath) => { const mix = (n) => line[n].map((v, i) => lerp(back[n][i], v, k)); b.spine = { flexion: mix('spine').map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * breath) }; b.neck = { flexion: mix('neck') }; b.blades(lerp(back.blades, line.blades, k) - 1.2 * breath, lerp(back.lift, line.lift, k)); };
  b.pitch = 72; K.set(70); dress(1, 0);
  // прямая линия: бедро продолжает корпус; наклон — такой, чтобы плечи стояли ровно над запястьями прямых рук
  const straight = (a) => { b.pitch = a + 2; K.set(a); let S; for (let i = 0; i < 4; i++) { S = b.prop('r', spot, how).S; spot = placed(H, x, S.z); } return (S.distanceTo(spot.p) - D) * 100; }, end = root(straight, 62, 63, 1e-5);
  straight(end);
  log(`прямая от коленей: бедро под ${end.toFixed(1)}° к отвесу, ладони на ${spot.p.z.toFixed(3)}, колено ${b.leg.r.shin.flexion.toFixed(0)}°`);
  // k — доля пути от отдыха к прямой; наклон корпуса — такой, чтобы прямые руки доставали до ладоней
  let last = b.pitch;
  const pose = (k, breath = 0) => {
    dress(k, breath); K.set(lerp(-4, end, k));
    const f = (p) => { b.pitch = p; b.hipsAt(K.hip); return (b.prop('r', spot, how).S.distanceTo(spot.p) - D) * 100; };
    last = root(f, last, last + 0.2, 1e-5); f(last); K.legs(); b.props(spot, how);
  };
  for (const k of [1, 0.75, 0.5, 0.25, 0, 0.5, 1]) { pose(k); const W = b.world(); log(`${k}: наклон ${b.pitch.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_r', W))}, таз ${xyz(b.joint('thigh_r', W))}, колено ${xyz(b.joint('shin_r', W))} над ковриком ${(b.under() * 1000).toFixed(0)} мм, локоть ${b.info.r.bend.toFixed(0)}°, бёдра согнуты на ${b.flex().toFixed(0)}°, лицо над ковриком ${(b.gapOf('face') * 100).toFixed(0)} см`); }
  const c = clock([['hold', time[0]], ['down', time[1]], ['touch', time[2]], ['up', time[3]]]), wind = air({ hold: time[0], total: c.total });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, tracks: (t) => ({ air: wind(t) }),
    pose: (t) => { const u = c.k(t); pose(u.id === 'hold' ? 1 : u.id === 'touch' ? 0 : u.id === 'up' ? ease(u.x, 0, 1) : 1 - ease(u.x, 0, 1), u.id === 'hold' ? wind(t)[1] : 0); },
    gear: () => [{ kind: 'mat', width: 0.7, length: 1.75, thick: MAT, z: round(spot.p.z / 2 - 0.13) }, BREATHING],
  });
}

/** Прямая планка на ладонях, в которой стопы переступают вбок: feet(t) → { r, l } — { x, up … }, sway(t) — на сколько тело сдвинуто вбок, м. */
export function stepper(b, { spot, at, how, line = FLAT.line, knee = 3 }) {
  return (feet, { x = 0, y = at.y, breath = 0, hands } = {}) => {
    b.spine = { flexion: SPINE.map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * breath) }; b.neck = { flexion: NECK }; b.blades(FLAT.blades - 1.2 * breath, FLAT.lift);
    b.feet = Object.fromEntries(SIDES.map((s) => [s, { ...feet[s], up: 0, loose: 0 }]));
    b.lay({ at: V(x, y, at.z), line, knee });
    for (const s of SIDES) if (feet[s].up > 0) b.step(s, feet[s], { phi: b.phi[s] + 60 * feet[s].up });
    for (const s of SIDES) b.prop(s, hands?.[s] ?? spot, how);
    return b.info;
  };
}

/** Угол между прямой рукой и корпусом в плечевом суставе, °: 180 — рука продолжает корпус. */
export const armToTrunk = (o, spot) => { const S = o.joint('upper_arm_r').setX(0), H = o.joint('thigh_r').setX(0), W = spot.p.clone().setX(0); return (H.sub(S).angleTo(W.sub(S)) * 180) / Math.PI; };

/** Нога этой стороны, стоявшая в планке, отводится вбок на out ° в плоскости тела: k — доля пути. Стопа сходит с пола и ложится на него мягко, носок смотрит в пол. */
export function aside(b, s, k, { out = 34, lift = 0.014, clear = 0.045 } = {}) {
  if (k <= 0) return b.info.legs[s];
  const W = b.world(), hip = W[b.id('pelvis')], H = b.joint('thigh_' + s, W), n = V(0, 0, -1).applyQuaternion(b.turn()), side = s === 'r' ? 1 : -1, near = ease(k, 0, 0.32), away = ease(k, 0.03, 1), up = lift * ease(k, 0, 0.2) + clear * k;
  const foot = b.sole(s, { ...b.feet[s], up: 0, loose: 0.7 * near }, b.phi[s], b.yaw * LEAN), v = foot.p.clone().sub(H), L = lerp(v.length(), bones(b.fig, 'leg', s).span(3), near), R = spin(n, side * out * lerp(away, k, k));
  v.applyQuaternion(R).add(V(0, up, 0)).setLength(L);
  return (b.info.legs[s] = legBy(b, s, { p: v.add(H), q: R.clone().multiply(foot.q), toes: R.clone().multiply(foot.toes), axis: b.hinge().applyQuaternion(R) }, hip));
}

/** Планка на прямых руках ↔ «медведь»: плечи всё время над ладонями, стопы по одной подходят под таз и по одной возвращаются. high — колени над ковриком внизу, м. */
export function bearWalk(fig, log, { levels, high = 0.025, x = 0.09, time = [0.7, 1.8, 0.4, 1.8] }) {
  const H = palm(fig, log, 6), how = { straight: elbow(30), bent: elbow(30) }, b = new Plank(fig, { hand: H, feet: { x } }), { spot, at } = onHands(b, H, { x: 0.19, phi: 64, how }), P0 = b.pitch, F = { x, z: 0, yaw: 4 }, PHI = 78;
  const FOUR = { spine: [1, 1, 0, 0, 0], neck: [-3, -3, -3] }, trunk = (pitch, k) => { b.pitch = pitch; b.yaw = 0; b.twist = 0; b.spine = { flexion: SPINE.map((v, i) => lerp(v, FOUR.spine[i], k)) }; b.neck = { flexion: NECK.map((v, i) => lerp(v, FOUR.neck[i], k)) }; b.shift.add(at.clone().sub(b.chest())); };
  // «медведь»: бёдра отвесны, колени на нужной высоте
  let near = 0;
  const under = (z) => { b.step('r', { ...F, z }, { phi: PHI }); return (b.joint('shin_r').z - b.joint('thigh_r').z) * 100; };
  const four = root((p) => { trunk(p, 1); const z = b.joint('thigh_r').z; near = root(under, z - 0.42, z - 0.41, 1e-5); under(near); return (b.under('r') - high) * 100; }, 84, 85, 1e-4);
  log(`«медведь»: корпус ${four.toFixed(1)}°, носки на ${near.toFixed(3)}, колено согнуто на ${b.info.legs.r.knee.toFixed(0)}°, над ковриком ${(b.under('r') * 1000).toFixed(0)} мм`);
  const HOME = { ...F, z: near }, leg = (s, k) => {
    if (k <= 0) return b.step(s, F, { knee: 3, from: 62 });
    if (k >= 1) return b.step(s, HOME, { phi: PHI });
    const { phi } = b.step(s, F, { knee: 3, from: 62 }), mid = 4 * k * (1 - k);
    return b.step(s, footstep(F, HOME, k, { high: 0.04 }), { phi: lerp(phi, PHI, ease(k, 0, 1)) + 10 * mid * mid });
  };
  // r и l — доля пути каждой стопы под таз; пока нога проносится под телом, таз чуть выше
  const pose = (r, l) => { const up = (v) => 1 - ease(v, 0, 0.62), k = 1 - up(r) * up(l), swing = (v) => 16 * v * v * (1 - v) * (1 - v); trunk(lerp(P0, four, k) + 2 * (swing(r) + swing(l)), k); const o = [leg('r', r), leg('l', l)]; b.props(spot, how); return o; };
  for (const [r, l] of [[1, 1], [0.75, 1], [0.5, 1], [0.25, 1], [0, 1], [0, 0.5], [0, 0]]) { const o = pose(r, l); log(`стопы под тазом ${r} ${l}: корпус ${b.pitch.toFixed(0)}°, колени согнуты на ${o.map((v) => v.knee.toFixed(0) + (v.miss > 0.5 ? ` НЕ ДОСТАЁТ ${v.miss.toFixed(0)}` : ''))}, над ковриком ${SIDES.map((s) => (b.under(s) * 1000).toFixed(0))} мм, подошвы ${o.map((v) => v.phi.toFixed(0))}, локоть ${b.info.r.bend.toFixed(0)}°`); }
  const c = clock([['top', time[0]], ['down', time[1]], ['touch', time[2]], ['up', time[3]]], { half: true }), part = (v, a, d) => clamp((v - a) / (d - a), 0, 1);
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, rest: both(fig),
    pose: (t) => { const u = c.k(t), v = u.x; if (u.id === 'top') pose(1, 1); else if (u.id === 'touch') pose(0, 0); else if (u.id === 'down') pose(1 - part(v, 0, 0.5), 1 - part(v, 0.5, 1)); else pose(part(v, 0, 0.5), part(v, 0.5, 1)); },
    gear: () => { pose(0, 0); return [mat(b, { from: -0.12, more: 0.04 })]; },
  });
}

/** Складка в упоре: с четверенек колени отрываются от коврика, ноги выпрямляются, таз уходит вверх — руки и спина становятся одной прямой. Ладони и носки стоят на месте. */
export function pikeHold(fig, log, { levels, x = 0.09, time = [3.2, 1.8, 0.5, 1.8] }) {
  const H = palm(fig, log, 6), how = { straight: elbow(30), bent: elbow(30) }, b = new Plank(fig, { hand: H, feet: { x } }), { spot, at: C } = onHands(b, H, { x: 0.2, phi: 64, how }), F = { x, z: 0, yaw: 4 }, D = bones(fig, 'arm', 'r').span(4);
  // четвереньки: плечи над ладонями, бёдра отвесны, колени лежат на коврике
  const FOUR = { spine: [1, 1, 0, 0, 0], neck: [-3, -3, -3], blades: 4, lift: -2, phi: 80 }, dress = (o) => { b.yaw = 0; b.twist = 0; b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck }; b.blades(o.blades, o.lift); };
  let step = 0;
  const trunk = (pitch) => { b.pitch = pitch; dress(FOUR); b.shift.add(C.clone().sub(b.chest())); }, under = (z) => { b.step('r', { ...F, z }, { phi: FOUR.phi }); return (b.joint('shin_r').z - b.joint('thigh_r').z) * 100; };
  FOUR.pitch = root((p) => { trunk(p); const z = b.joint('thigh_r').z; step = root(under, z - 0.42, z - 0.41, 1e-5); under(step); return (b.under('r') + 0.004) * 100; }, 84, 85, 1e-4);
  trunk(FOUR.pitch); b.props(spot, how);
  FOUR.lean = b.info.r.S.z - spot.p.z;
  log(`на четвереньках: корпус ${FOUR.pitch.toFixed(1)}°, носки на ${step.toFixed(3)}, колено ${b.info.legs.r.knee.toFixed(0)}°`);
  // складка находится от планки: сначала таз поднимается, потом стопы подходят ближе
  const at = (z) => { b.feet = { r: { ...F, z }, l: { ...F, z } }; }, plank = { ...FLAT, elbow: 5, phi: 64 }, pike = { ...FLAT, id: 'складка', line: 104, elbow: 4, phi: 50, spine: [2, 2, 1, 0, -1], neck: [3, 3, 3], blades: 4, lift: 9 };
  const from = () => { b.origin = null; at(0); near(b, plank, spot, how); near(b, { ...pike, line: 88 }, spot, how, 40); for (let i = 1; i <= 24; i++) { at((step * i) / 24); stand(b, { ...pike, line: lerp(88, pike.line, i / 24) }, spot, how); } b.origin = from; return pike; };
  b.origin = from;
  const on = tune(b, pike, ['line'], (o) => [(armToTrunk(o, spot) - 172) * 0.2], spot, how), TOP = { ...on, pitch: b.pitch, lean: b.joint('upper_arm_r').z - spot.p.z, phi: b.phi.r };
  log(`складка: излом ${on.line.toFixed(1)}°, ${b.text()}, таз ${xyz(b.joint('thigh_r'))}`);
  b.origin = null;
  // u — от четверенек (0) до складки (1): плечи идут по дуге вокруг ладоней, корпус наклоняется вниз, ноги выпрямляются сами
  const pose = (u, breath = 0) => {
    const mix = (n) => (Array.isArray(TOP[n]) ? FOUR[n].map((v, i) => lerp(v, TOP[n][i], u)) : lerp(FOUR[n], TOP[n], u)), o = Object.fromEntries(['spine', 'neck', 'blades', 'lift', 'pitch', 'lean', 'phi'].map((n) => [n, mix(n)]));
    o.spine = o.spine.map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * breath); o.blades -= 1.2 * breath;
    b.pitch = o.pitch; dress(o);
    for (let i = 0; i < 6; i++) { const S = b.prop('r', spot, how).S, z = spot.p.z + o.lean; b.shift.x = 0; b.shift.z += z - S.z; b.shift.y += spot.p.y + Math.sqrt(D * D - (S.x - spot.p.x) ** 2 - o.lean ** 2) - S.y; }
    b.info.legs = Object.fromEntries(SIDES.map((s) => [s, b.step(s, { ...F, z: step }, { phi: o.phi })]));
    b.props(spot, how);
    return b.info;
  };
  // руки в складке чуть прямее, чем в стойке: наклон корпуса уточняется, чтобы колени легли на коврик
  root((p) => { FOUR.pitch = p; pose(0); return (b.under('r') + 0.004) * 100; }, FOUR.pitch, FOUR.pitch + 0.5, 1e-4);
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { const { legs } = pose(u); log(`${u}: корпус ${b.pitch.toFixed(0)}°, плечо от запястья ${xyz(b.joint('upper_arm_r').sub(spot.p))}, таз ${xyz(b.joint('thigh_r'))}, колено ${legs.r.knee.toFixed(0)}°${legs.r.miss > 0.5 ? ` НЕ ДОСТАЁТ ${legs.r.miss.toFixed(1)}` : ''}, над ковриком ${(b.under('r') * 1000).toFixed(0)} мм, рука к корпусу ${armToTrunk(b, spot).toFixed(0)}°, локоть ${b.info.r.bend.toFixed(1)}°`); }
  const c = clock([['hold', time[0]], ['down', time[1]], ['touch', time[2]], ['up', time[3]]]), wind = air({ hold: time[0], total: c.total });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, tracks: (t) => ({ air: wind(t) }),
    pose: (t) => { const u = c.k(t); pose(u.id === 'hold' ? 1 : u.id === 'touch' ? 0 : u.id === 'up' ? ease(u.x, 0, 1) : 1 - ease(u.x, 0, 1), u.id === 'hold' ? wind(t)[1] : 0); },
    gear: () => { pose(0); return [mat(b, { from: step - 0.28, more: 0.04 }), BREATHING]; },
  });
}

/**
 * Шаги вбок в планке на прямых руках: рука и нога одной стороны вместе уходят в сторону, потом другие подтягиваются. Записана дорога от левого края коврика к правому (count шагов),
 * обратная — её отражение. half и feet — ладонь и стопа от середины в обычной планке, step — длина шага, м.
 */
export function sideWalk(b, log, { spot, at, how, half, feet, step, levels, bend = 10, count = 2, one = 0.8, rest = 0.3 }) {
  const { fig } = b, far = (step * count) / 2, D = bones(fig, 'arm', 'r').span(bend), T = count * 2 * one + rest, FOOT = { yaw: 4, z: 0 };
  const go = (t, i) => clamp((t - rest / 2 - i * one - 0.07) / (one - 0.14), 0, 1); // доля i-го шага
  // сколько шагов уже сделала сторона: правая начинает
  const way = (t, s) => { let sum = 0, k = 0; for (let n = 0; n < count; n++) { const v = go(t, n * 2 + (s === 'r' ? 0 : 1)); sum += ease(v, 0.1, 0.9); if (v > 0 && v < 1) k = v; } return { sum, k }; };
  const lifted = (k) => 16 * k * k * (1 - k) * (1 - k);
  const hand = (s, t) => { const { sum, k } = way(t, s), up = lifted(k), own = (s === 'r' ? -1 : 1) * half + far - step * sum, p = { ...spot, p: spot.p.clone().setX(s === 'r' ? own : -own) }; return up > 0 ? aloft(p, { tilt: 9 * up, up: 0.03 * up }) : p; };
  const foot = (s, t) => { const { sum, k } = way(t, s), up = lifted(k), own = (s === 'r' ? -1 : 1) * feet + far - step * sum; return { ...FOOT, x: s === 'r' ? -own : own, up: 0.035 * up, loose: 0.8 * up }; };
  // тело идёт ровно; перед шагом оно чуть уходит к опоре
  const x = (t) => { const c = (way(t, 'r').sum + way(t, 'l').sum) / 2; return far - step * c; };
  const smooth = (f, t, w = 0.16) => { let sum = 0; for (let i = -4; i <= 4; i++) sum += f(clamp(t + (w * i) / 4, 0, T)); return sum / 9; };
  const pose = (t) => {
    const hands = { r: hand('r', t), l: hand('l', t) }, legs = { r: foot('r', t), l: foot('l', t) }, X0 = smooth(x, t), twist = 2.5 * (lifted(way(t, 'l').k) - lifted(way(t, 'r').k));
    b.spine = { flexion: SPINE }; b.neck = { flexion: NECK }; b.blades(FLAT.blades, FLAT.lift);
    b.feet = Object.fromEntries(SIDES.map((s) => [s, { ...legs[s], up: 0, loose: 0 }]));
    // высота плеч — такая, чтобы дальняя из стоящих рук была прямой
    let y = at.y;
    for (let i = 0; i < 3; i++) {
      b.lay({ at: V(X0, y, at.z), twist, line: FLAT.line });
      const need = SIDES.map((s) => { const h = hands[s].p.clone(); if (s === 'l') h.x = -h.x; const S = b.prop(s, hands[s], how).S; return { w: 1 - Math.min(1, 1.6 * lifted(way(t, s).k)), up: h.y + Math.sqrt(Math.max(0.01, D * D - (S.x - h.x) ** 2 - (S.z - h.z) ** 2)) - S.y }; });
      // плавный минимум: у поднятой руки веса нет
      const k = 260, sum = need.reduce((a, n) => a + n.w * Math.exp(-k * n.up), 0), min = -Math.log(sum / (need[0].w + need[1].w)) / k;
      y += min - 0.0008;
    }
    b.lay({ at: V(X0, y, at.z), twist, line: FLAT.line });
    for (const s of SIDES) if (legs[s].up > 0) b.step(s, legs[s], { phi: b.phi[s] + 60 * legs[s].up });
    for (const s of SIDES) b.prop(s, hands[s], how);
    return y;
  };
  for (const t of [0, 0.35, 0.55, 0.75, 0.95, 1.15, 1.35, 1.75]) { const y = pose(t); log(`${t}: плечи ${xyz(b.chest())}, поворот ${b.yaw.toFixed(1)}°, кисти ${SIDES.map((s) => b.joint('hand_' + s).x.toFixed(2))}, стопы ${SIDES.map((s) => b.joint('foot_' + s).x.toFixed(2))}, локти ${SIDES.map((s) => b.info[s].bend.toFixed(0) + (b.info[s].miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info[s].miss.toFixed(0)}` : ''))}, колени ${SIDES.map((s) => b.info.legs[s].knee.toFixed(0) + (b.info.legs[s].miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info.legs[s].miss.toFixed(0)}` : ''))}, высота ${y.toFixed(3)}`); }
  // показ начинается, когда правые рука и нога только что встали широко
  const start = Math.round((rest / 2 + one) * 15) / 15, all = [['touch', rest / 2], ...Array.from({ length: count }, () => [['up', one], ['down', one]]).flat(), ['touch', rest / 2]], c = clock(all, { first: start, half: true });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, pose: (t) => pose(c.k(t).t),
    // дорога разрезана началом показа: сначала идёт её хвост, потом — уже в другую сторону — начало
    rest: (l) => { const n = Math.round((c.total - start) * 15), a = l.slice(0, n), z = l.slice(n), turn = (m) => m.map((f) => mirrored(fig, f)); return [...a, ...turn(z), ...turn(a), ...z]; },
    gear: () => { pose(0); return [{ kind: 'mat', width: round(2 * (far + half + 0.2)), length: 1.75, thick: MAT, z: round(at.z / 2 + 0.06) }]; },
  });
}

/**
 * Прямое тело поворачивается на левой прямой руке: правый бок поднимается, стопы переваливаются на рёбра, каждая на своём месте, ладонь не сдвигается.
 * Возвращает { pose(k), text() }. k — поза: { roll — поворот тела, ° (−90 — тело боком), feet — { r, l } как в Prone.sole, phi — { r, l } углы подошв, weight — { r, l } насколько стопа несёт вес,
 * line, spine, neck, blades, lift, over — плечо опорной руки от запястья по x, м, pole — куда смотрит локоть опорной руки, apart — голеностоп от середины тела, м }.
 * Находятся наклон и место тела: ноги и корпус — одна прямая, обе опорные ноги достают до пола (если одной не хватает, таз чуть наклоняется вбок, а колено ближней ноги сгибается).
 */
export function turner(b, log, { spot, how, start, bend = 4, knee = 6, first }) {
  const { fig } = b, W = flip(spot.p), D = bones(fig, 'arm', 'r').span(bend), L = bones(fig, 'leg', 'r').span(knee), SOFT = 0.003;
  let x = [...start, 0], was = null, off = 0;
  const dress = (k, tilt) => {
    b.twist = k.roll; b.feet = k.feet; b.neck = { flexion: k.neck ?? NECK }; b.blades(k.blades ?? FLAT.blades, k.lift ?? FLAT.lift);
    b.spine = { flexion: k.spine ?? SPINE, side_bend: [0.3, 0.3, 0.2, 0.1, 0.1].map((v) => v * tilt) };
  };
  const solve = (k) => {
    const own = k.pole ? { straight: k.pole, bent: k.pole } : how, w = k.weight ?? { r: 1, l: 1 }, both = Math.min(w.r, w.l), sum = w.r + w.l, apart = k.apart ?? 0.09;
    const f = ([pitch, yaw, cx, cy, cz, tilt]) => {
      dress(k, tilt); Object.assign(b, { pitch, yaw });
      b.shift.add(V(cx, cy, cz).sub(b.chest()));
      const S = b.prop('l', spot, own).S, H = b.world(), T = b.turn(), back = T.clone().invert(), mid = V(0, 0, 0), foot = V(0, 0, 0), far = {};
      for (const s of SIDES) {
        const hip = b.joint('thigh_' + s, H), p = b.sole(s, k.feet[s], k.phi[s]).p;
        far[s] = p.distanceTo(hip); mid.addScaledVector(hip, 0.5); foot.addScaledVector(p.add(V(s === 'r' ? apart : -apart, 0, 0).applyQuaternion(T)), w[s] / sum);
      }
      const g = mid.sub(foot).applyQuaternion(back), gap = far.r - far.l, ang = (a, c) => (Math.atan2(a, c) * 180) / Math.PI;
      // длиннее та опорная нога, до стопы которой дальше: она прямая; когда опорная нога одна — прямая она
      const long = w.r >= w.l ? far.r : far.l, most = lerp(long, (far.r + far.l + Math.sqrt(gap * gap + SOFT * SOFT) - SOFT) / 2, both);
      return [ang(g.z, g.y) + k.line, ang(g.x, g.y) - tilt, (S.x - W.x - k.over) * 100, (S.distanceTo(W) - D) * 100, (most - L) * 100, lerp(-0.3 * tilt, gap * 100 - 0.12 * tilt, both)];
    };
    const r = newton(x, f, [0.01, 0.01, 1e-4, 1e-4, 1e-4, 0.01], 1e-3);
    x = r.x; off = r.size; f(x);
    const H = b.world(), hip = H[b.id('pelvis')], axis = b.hinge();
    b.info.legs = {};
    for (const s of SIDES) if (w[s] > 0) { b.phi[s] = k.phi[s]; b.info.legs[s] = legBy(b, s, { ...b.sole(s, k.feet[s], k.phi[s]), axis }, hip); }
    return k;
  };
  // дальние позы находятся по дороге от первой
  const pose = (u, at) => { const n = was === null ? 1 : Math.max(1, Math.ceil(Math.abs(u - was) / 0.04)), a = was ?? u; for (let i = 1; i <= n; i++) solve(at(lerp(a, u, i / n))); was = u; return b.info; };
  if (first) pose(...first);
  const text = () => {
    const w = b.world(), S = b.info.l.S, C = b.chest(w), P = b.hips(w), M = b.joint('foot_r', w).add(b.joint('foot_l', w)).multiplyScalar(0.5), tilt = (v, n) => (Math.atan2(v.y, Math.hypot(v.x, v.z)) * 180) / Math.PI;
    return `${off > 1e-3 ? `НЕ СОШЛОСЬ ${off.toFixed(3)} ` : ''}корпус ${b.pitch.toFixed(0)}° ${b.yaw.toFixed(1)}°, таз вбок ${x[5].toFixed(1)}°, подъём над полом: ноги ${tilt(P.clone().sub(M)).toFixed(0)}°, корпус ${tilt(C.clone().sub(P)).toFixed(0)}°; грудь ${xyz(C)}, таз ${xyz(P)}, плечо от запястья ${xyz(S.clone().sub(W))}, локоть ${b.info.l.bend.toFixed(1)}° (${b.info.l.supination.toFixed(0)}), колени ${SIDES.map((s) => { const g = b.info.legs[s]; return g ? g.knee.toFixed(0) + (g.miss > 0.5 ? ` НЕ ДОСТАЁТ ${g.miss.toFixed(1)}` : '') : 'нога свободна'; })}, голеностопы ${SIDES.map((s) => xyz(b.joint('foot_' + s, w)))}`;
  };
  return { pose, text };
}

/** Свободная правая рука при таком повороте: сначала её поднимает само тело, потом она идёт через сторону груди вверх, в одну линию с опорной. hands — из twoHands. */
export function openArm(b, { spot, how, hands, bend = 4, pole = V(0.35, -0.2, -0.9) }) {
  const span = (e) => bones(b.fig, 'arm', 'r').span(e), above = hands.soft.turn(V(1, 0, 0.1).normalize(), V(0, 1, 0)), Z = V(0, 0, -1), D = 180 / Math.PI;
  return (u) => {
    b.fingers.r = hands.between(u);
    const from = (S) => { const d = spot.p.clone().sub(S); return { d, a: Math.atan2(-d.x, -d.y) }; }, lift = (a) => D * (Math.PI - a) * u ** 1.6, ground = from(b.joint('upper_arm_r')).a, R = spin(Z, lift(ground)), end = spin(Z, lift(ground) - D * (Math.PI - ground)).multiply(above);
    return (b.info.r = armTo(b, 'r', {
      p: (S) => { const { d, a } = from(S), n = d.length(), t = a + rad(lift(a)), flat = lerp(Math.hypot(d.x, d.y) / n, 1, u); return V(-Math.sin(t) * flat, -Math.cos(t) * flat, (d.z / n) * (1 - u)).multiplyScalar(Math.min(n, span(bend + 14 * (4 * u * (1 - u)) ** 0.6))).add(S); },
      q: u > 0 ? R.multiply(spot.q.clone()).slerp(end, ease(u, 0.06, 0.6)) : spot.q, pole: how.straight.clone().lerp(pole, u),
    }, { straight: -8 }));
  };
}

/** Плавный разгон и остановка, а между ними — ровный ход; k — какая доля пути по времени уходит на разгон. */
export const cruise = (x, k = 0.35) => { const t = clamp(x, 0, 1), v = 1 / (1 - k), up = (a) => a ** 3 - a ** 4 / 2; return t < k ? v * k * up(t / k) : t > 1 - k ? 1 - v * k * up((1 - t) / k) : v * (t - k / 2); };

/**
 * Та же рука дальше: из отвесного положения через сторону и за спину — на коврик, пальцами к голове. land — место ладони, как spot. Возвращает (v) — от 0 (рука вверх) до 1 (ладонь на коврике).
 * tilt — насколько рука по дороге уходит к ногам, °, pole — куда смотрит локоть: [вверху, на коврике].
 */
export function overArm(b, { land, hands, bend = 4, tilt = 30, pole }) {
  const span = (e) => bones(b.fig, 'arm', 'r').span(e), above = hands.soft.turn(V(1, 0, 0.1).normalize(), V(0, 1, 0)), axisOf = (k) => V(0, 1, 0).cross(V(Math.cos(rad(k)), 0, -Math.sin(rad(k)))).normalize(), D = 180 / Math.PI, back = spin(axisOf(tilt), 180).invert();
  // ладонь у коврика: сначала пальцы — вдоль руки вниз, потом кисть разгибается и ложится
  const straight = back.clone().multiply(spin(X, 90).multiply(land.q.clone())), lay = spin(X, -90), az = (v) => D * Math.atan2(v.z, v.x), from = az(pole[0]), to = az(pole[1].clone().applyQuaternion(back));
  return (v) => {
    const a = D * (4.33 * v - (4.33 - Math.PI) * v ** (4.33 / (4.33 - Math.PI))), R = spin(axisOf(tilt * ease(v, 0, 0.6)), a), e = ease(v, 0.45, 0.97), soft = 12 * (4 * v * (1 - v)) ** 1.5;
    b.fingers.r = hands.between(1 - ease(v, 0.55, 0.95));
    const flat = R.clone().multiply(above.clone().slerp(straight, ease(v, 0, 0.8))), q = spin(X, 0).slerp(lay, e).multiply(flat).slerp(land.q, ease(v, 0.7, 1));
    return (b.info.r = armTo(b, 'r', {
      p: (S) => { const d = land.p.clone().sub(S), n = d.length(), w = ease(v, 0.35, 1), dir = V(0, 1, 0).applyQuaternion(R).add(d.normalize().add(V(0, 1, 0)).multiplyScalar(w)).normalize(); return dir.multiplyScalar(Math.min(span(bend), lerp(span(bend + soft), n, ease(v, 0.6, 1)))).add(S); },
      q, pole: V(1, 0, 0).applyQuaternion(spin(Y, -lerp(from, to, v))).applyQuaternion(R),
    }, { straight: -8 }));
  };
}

/**
 * Из планки через бок в обратную планку и тем же путём назад: тело катится над левой прямой рукой, левая стопа переваливается с подушечки на наружное ребро и на пятку, правая нога и правая рука проходят сверху
 * и встают с другой стороны. Возвращает { pose(u), text() }: u — от 0 (планка) до 1 (обратная планка).
 */
export function rollOver(b, log, { H, hands, spot, how, at, phi, foot, wide = 0.4 }) {
  const { fig } = b, flat = { ...foot }, land = { ...spot, p: V(-spot.p.x + wide, spot.p.y, spot.p.z) }, S0 = b.info.l.S.x + spot.p.x, TOP = V(0.85, 0, -0.5);
  const mix = (a, m, c, u) => (u < 0.5 ? lerp(a, m, ease(u, 0, 0.5)) : lerp(m, c, ease(u, 0.5, 1)));
  const still = (u) => {
    const roll = -180 * u, f = { ...flat, roll }, tuck = lerp(30, 172, u);
    return {
      roll, feet: { r: { ...flat, roll: Math.max(roll, -100) }, l: f }, phi: { r: phi, l: phi }, weight: { r: 1 - ease(u, 0.2, 0.34), l: 1 }, apart: flat.x, line: mix(FLAT.line, 0, 0, u), over: mix(S0, 0, 0.012, u),
      spine: SPINE.map((v) => mix(v, 0, 0, u)), neck: NECK.map((v) => mix(v, 0, 2, u)), pole: elbow(tuck),
      blades: { r: mix(FLAT.blades, 0, -6, u), l: mix(FLAT.blades, 3, -6, u) }, lift: { r: mix(FLAT.lift, 0, -6, u), l: mix(FLAT.lift, -5, -6, u) },
    };
  };
  const T = turner(b, log, { spot, how, start: [b.pitch, b.yaw, at.x, at.y, at.z], first: [0, still] }), open = openArm(b, { spot, how, hands, pole: TOP }), over = overArm(b, { land, hands, pole: [TOP, V(0.05, 0, 1)] });
  // правая нога: пока стопа несёт вес, она на коврике; потом нога поднимается, становится вровень с левой и вместе с телом опускается на пятку с другой стороны
  const leg = (u) => {
    const e = ease(u, 0.22, 0.46);
    if (e <= 0) return;
    const W = b.world(), hip = W[b.id('pelvis')], turnBack = b.turn().invert(), Hr = b.joint('thigh_r', W), Hl = b.joint('thigh_l', W), k = still(u), l = b.sole('l', k.feet.l, phi), r = b.sole('r', k.feet.r, phi);
    const local = (o, h) => ({ p: o.p.clone().sub(h).applyQuaternion(turnBack), q: turnBack.clone().multiply(o.q), toes: turnBack.clone().multiply(o.toes) }), a = local(r, Hr), c = local(l, Hl), reach = bones(fig, 'leg', 'r').span(5), far = Math.min(reach, lerp(a.p.length(), c.p.length(), e)), p = a.p.lerp(flip(c.p), e).setLength(far), T0 = b.turn();
    b.info.legs.r = legBy(b, 'r', { p: p.applyQuaternion(T0).add(Hr), q: T0.clone().multiply(a.q.slerp(flipQ(c.q), e)), toes: T0.clone().multiply(a.toes.slerp(flipQ(c.toes), e)), axis: b.hinge() }, hip);
  };
  const pose = (u) => { b.fingers.l = b.fingers.r = H.fingers; T.pose(u, still); leg(u); if (u <= 0.5) open(u * 2); else over(u * 2 - 1); };
  const text = () => { const g = (n, re) => (b.gap(b.patch(n, re), Y, b.floor) * 1000).toFixed(0); return `${T.text()}, правая рука: локоть ${b.info.r.bend.toFixed(0)}° (${b.info.r.supination.toFixed(0)})${b.info.r.miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info.r.miss.toFixed(1)}` : ''}, кисть ${xyz(b.joint('hand_r'))} над ковриком ${g('кисть r', /^(hand|thumb|index|middle|ring|pinky)_.*r$|^hand_r/)} мм; стопы над ковриком ${g('стопа r', /^(foot|toes)_r/)} ${g('стопа l', /^(foot|toes)_l/)} мм`; };
  return { pose, text };
}
