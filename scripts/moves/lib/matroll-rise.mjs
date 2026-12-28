// Пакет matroll: встать с пола без рук — из положения «по-турецки» и из положения сидя с прямыми ногами.
// Путь задан одним числом s: 0 — сидит, стопы уже на своих местах; 1 — наклонился, вес над стопами, таз вот-вот оторвётся; 2 — стоит. Меньше нуля — пока стопы только переставляются.
// Мир: y вверх, пол y = 0, верх коврика — F, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { swing } from './bodysquat.mjs';
import { cycle } from './cycle.mjs';
import { bones, footing } from './flow-limbs.mjs';
import { curve } from './jumps-air.mjs';
import { cushion } from './pilates2-mat.mjs';
import { ease } from './pushfloor.mjs';
import { root } from './solve.mjs';
import { bisect, floors, inside, table } from './yoga4.mjs';

export const F = 0.012;

/**
 * Стопа, которая стоит на наружном крае и перекатывается на всю подошву: roll — наклон на наружный край, ° (0 — стоит целиком). Край не скользит: голеностоп уходит в сторону ровно настолько, насколько стопа перекатилась.
 * place(s, { x, z, yaw, roll }) — x, z: где голеностоп стопы, стоящей целиком (x — от середины в свою сторону, минус — за середину), yaw — носок наружу. Возвращает { p, q, toes } для Body.legTo.
 */
export function edgeFoot(fig, { floor = F, sink = 0.002 } = {}) {
  const w = fig.pose({}).world, A = fig.joint(w, 'foot_r'), T = fig.joint(w, 'toes_r'), part = fig.select(/^(foot|toes)_r/), flat = spin(Y, deg(Math.atan2(-(T.x - A.x), T.z - A.z))), out = V(0, 0, 1), STEP = 0.5;
  const pts = part.ids.map((v) => V(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(A).applyQuaternion(flat)); // носок к +z
  const high = (r) => { const c = Math.cos(rad(r)), s = Math.sin(rad(r)); let low = Infinity; for (const p of pts) low = Math.min(low, p.y * c + p.x * s); return -low; };
  const H = [high(0)], D = [0];
  for (let i = 1; i <= 160; i++) { H.push(high(i * STEP)); D.push(D[i - 1] + ((H[i] + H[i - 1]) / 2) * rad(STEP)); }
  const read = (L, r) => { const x = Math.max(0, r) / STEP, i = Math.min(L.length - 2, Math.floor(x)); return lerp(L[i], L[i + 1], x - i); };
  return (s, { x, z, yaw = 0, roll = 0 }) => {
    const turn = spin(Y, -yaw), q = turn.clone().multiply(spin(out, roll)).multiply(flat), p = V(-read(D, roll), read(H, roll) + floor - sink, 0).applyQuaternion(turn).add(V(-x, 0, z));
    return s === 'r' ? { p, q, toes: q } : { p: flip(p), q: flipQ(q), toes: flipQ(q) };
  };
}

/** Плавная кривая для чисел и для списков чисел: [[s, значение, скорость?], …]. */
export function track(knots) {
  if (!Array.isArray(knots[0][1])) return curve(knots);
  const each = knots[0][1].map((_, i) => curve(knots.map(([s, v, d]) => (d === undefined ? [s, v[i]] : [s, v[i], d]))));
  return (s) => each.map((f) => f(s));
}

/** Всё, чем можно сидеть: таз и бёдра со всех сторон — при наклоне вперёд опора уходит с ягодиц к промежности. */
const lowPart = (b) => b.patch('таз и бёдра', /^(pelvis|spine_01|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.62);

/**
 * Встать с пола. trunk(s, P) ставит корпус (P — наклон в миг отрыва), legs(s) — ноги, arms(s) — руки; from — с какого s начинается путь.
 * over — [над чем центр тяжести, когда таз отрывается (по этому подбирается P; null — P остаётся равным lean); над чем — потом], z; top — на какой высоте таз стоя. Таз отрывается только тогда, когда вес уже над стопами;
 * пока он на коврике, то наклоняется вперёд перекатом: slip — на сколько метров он при этом подаётся вперёд за радиан наклона.
 */
export function riser(b, { trunk, legs, arms, over, top, from = 0, lean = 45, volume = 3e-5, slip = 0.045, knots = 10, side = () => 0 }) {
  const bed = cushion(b, { part: lowPart(b), top: F, volume }), own = (v) => (v - from) / (1 - from);
  let P = lean, ys = () => [0.08];
  const tip = (v) => { trunk(v, P); return b.pitch; }, base = () => tip(0);
  const seat = (v) => { const z = slip * rad(-base() + tip(v)); arms(v); b.hipsAt(V(side(v), ys(own(v))[0], z)); return legs(v); };
  const plan = () => { for (let i = 0; i < 2; i++) ys = table(knots, (k) => { seat(from + (1 - from) * k); return [b.hips().y + bed.press().up]; }); };
  const weight = (v) => { seat(v); return b.com().z; };
  if (over[0] !== null) P = root((p) => { P = p; plan(); return (weight(1) - over[0]) * 100; }, lean, lean + 3, 1e-3);
  plan();
  const e = 0.01, d = (f) => (f(1) - f(1 - e)) / e, high = (v) => ys(own(v))[0], h = curve([[1, high(1), d(high)], [2, top, 0]]), c = curve([[1, weight(1), d(weight)], [1.4, over[1], 0], [2, over[1], 0]]);
  let z = (seat(1), b.hips().z);
  const start = z;
  const pose = (v) => {
    if (v <= 1) { z = start; return seat(v); }
    trunk(v, P); arms(v);
    const put = (to) => { b.hipsAt(V(side(v), h(v), to)); return legs(v); };
    z = root((to) => { put(to); return (b.com().z - c(v)) * 100; }, z, z + 0.003, 1e-5);
    return put(z);
  };
  return { pose, lean: P, bed };
}

/** Насколько голень наклонена к стопе вперёд (сгиб голеностопа от прямого угла) и вбок (плюс — стопа подвёрнута внутрь), °. */
export function ankleOf(b, s) {
  const W = b.world(), K = b.joint('shin_' + s, W), A = b.joint('foot_' + s, W), T = b.joint('toes_' + s, W), m = W[b.id('foot_' + s)], rest = b.fig.pose({}).world[b.id('foot_' + s)];
  const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromRotationMatrix(rest).invert()), up = Y.clone().applyQuaternion(q), ahead = T.sub(A), shin = K.sub(A).normalize();
  ahead.addScaledVector(up, -ahead.dot(up)).normalize();
  const out = ahead.clone().cross(up).multiplyScalar(s === 'r' ? 1 : -1).normalize(); // наружу
  return { flex: deg(Math.atan2(shin.dot(ahead), shin.dot(up))), tilt: deg(Math.atan2(shin.dot(out), shin.dot(up))) };
}

/** На какой высоте таз, когда человек стоит и колено ноги s согнуто на knee °. */
function standing(b, { trunk, legs, arms, over, side = () => 0 }, s, knee) {
  const L = bones(b.fig, 'leg', s).span(knee);
  let z = over - 0.05;
  trunk(2, 45); arms(2);
  return bisect((y) => { z = root((to) => { b.hipsAt(V(side(2), y, to)); legs(2); return (b.com().z - over) * 100; }, z, z + 0.003, 1e-5); return b.joint('thigh_' + s).distanceTo(b.joint('foot_' + s)) - L; }, 0.7, 0.95, 26);
}
const LEGS = ['бедро r/бедро l', 'бедро r/голень l', 'голень r/бедро l', 'голень r/голень l', 'стопа r/голень l', 'голень r/стопа l', 'стопа r/бедро l', 'бедро r/стопа l', 'стопа r/стопа l', 'корпус/бедро r', 'корпус/бедро l'];
const cached = (make) => { let was = null, out = null; return (P) => (P === was ? out : ((was = P), (out = make(P)))); };
const say = (b, m, s) => { const l = m.pose(s), W = b.world(); return `s ${s.toFixed(2)}: наклон ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips(W))}, над ковриком ${cm(b.gap(lowPart(b), Y, F))}, центр тяжести ${xyz(b.com([], W))}; ${SIDES.map((k) => { const a = ankleOf(b, k); return `${k}: колено ${l[k].knee.toFixed(0)}°${l[k].miss > 0.05 ? ` НОГА НЕ ДОСТАЁТ ${l[k].miss.toFixed(0)} мм` : ''} в ${xyz(b.joint('shin_' + k, W))}, голеностоп ${xyz(b.joint('foot_' + k, W))} вперёд ${a.flex.toFixed(0)} вбок ${a.tilt.toFixed(0)}`; }).join('; ')}`; };

/** Тело, у которого таз повёрнут вокруг длинной оси корпуса (twist: плюс — правый бок вперёд), а наклон остаётся прямо вперёд. */
class Upright extends Body {
  turn() { return spin(X, this.pitch).multiply(spin(Y, this.twist ?? 0)).multiply(spin(Z, -this.roll)); }
}
/**
 * Время пути: seat — сидит, step — переставляет стопы (s от −1 до 0), lean — наклон до отрыва, rise — подъём, top — стоит, down — опускание до коврика, back — корпус выпрямляется; first — с какого s начинается показ (это место — на картинке).
 * Возвращает { total, phases, s(t) }.
 */
export function route({ seat = 0.6, lean = 1.05, rise = 1.8, top = 0.5, down = 2.1, back = 1.15, first = 1.2, step = 0 }) {
  const v = (a, c) => 2 / (a + c), up = curve([...(step ? [[-step, -1, 0.9 / step], [0, 0, v(step, lean)]] : [[0, 0, 0.9 / lean]]), [lean, 1, v(lean, rise)], [lean + rise, 2, 0.9 / rise]]);
  const low = curve([[0, 2, -0.9 / down], [down, 1, -v(down, back)], ...(step ? [[down + back, 0, -v(back, step)], [down + back + step, -1, -0.9 / step]] : [[down + back, 0, -0.9 / back]])]);
  const list = [['up', step + lean + rise, (x) => up(x - step)], ['top', top, () => 2], ['down', down + back + step, low], ['touch', seat, () => (step ? -1 : 0)]];
  const total = Math.round(list.reduce((t, [, d]) => t + d, 0) * 15) / 15;
  let t0 = 0; while (list[0][2](t0) < first) t0 += 1 / 15; // с этого мгновения начинается показ
  const at = (t) => { let x = (t + t0) % total; for (const [id, d, f] of list) { if (x < d - 1e-9) return [id, f(x)]; x -= d; } return ['touch', step ? -1 : 0]; };
  const phases = [], N = Math.round(total * 15);
  for (let i = 0; i < N; i++) { const [id] = at(i / 15); if (phases.at(-1)?.id !== id) phases.push({ id, from: i / 15, to: 0 }); phases.at(-1).to = (i + 1) / 15; }
  for (const p of phases) { p.from = Math.round(p.from * 1e4) / 1e4; p.to = Math.round(p.to * 1e4) / 1e4; }
  return { total, phases, s: (t) => at(t)[1], u: (t) => at(t)[1] / 2 };
}

/** Из положения «по-турецки»: голени скрещены, правая впереди; стопы стоят на наружных краях и, пока таз поднимается, перекатываются на всю подошву. Вниз — тем же путём. */
export function crossRise(fig, log, { levels, gear, grip, over = [0.25, 0.31], bend = [6, 6, 5, 4, 2], left = [-1, 0.1, -0.1], legz = [0.4, 0.22] }) {
  const b = new Upright(fig, { grip }), foot = edgeFoot(fig), FEET = { r: { x: -0.1, z: legz[0], yaw: 10 }, l: { x: -0.1, z: legz[1], yaw: 2 } };
  const flat = [0, 0, 0, 0, 0], pole = (k) => track([[0, [-1, 0.36, 0.1], 0], [1, k === 'l' ? left : [-1, 0.5, 0.2]], [1.35, [-1, 0.9, 0.4], 0], [1.6, [-0.72, 0.45, 0.7]], [2, [-0.42, 0, 1], 0]]);
  const pitch = cached((P) => track([[0, 3, 0], [1, P], [1.25, P + 3, 0], [2, 3, 0]])), roll = track([[0, 50, 0], [1, 47], [1.5, 28], [2, 0, 0]]), K = {
    spine: track([[0, flat, 0], [1, bend], [1.25, bend, 0], [2, flat, 0]]), neck: track([[0, [-1, -1, -1], 0], [1, [-9, -9, -9]], [1.3, [-10, -10, -10], 0], [2, [-1, -1, -1], 0]]), twist: track([[0, 0, 0], [1, 4], [2, 33, 0]]), hip: track([[0, 0, 0], [1.2, 0, 0], [2, -5, 0]]),
    up: track([[0, 60, 0], [1, 92], [1.3, 92, 0], [2, 24, 0]]), blade: track([[0, 2, 0], [1, 10], [1.3, 10, 0], [2, 0, 0]]), roll: { r: roll, l: roll }, pole: { r: pole('r'), l: pole('l') },
  };
  const M = {
    trunk(s, P) { const y = K.twist(s), h = K.hip(s); Object.assign(b, { pitch: pitch(P)(s), twist: y, roll: h }); b.spine = { flexion: K.spine(s), rotation: Array(5).fill(-y / 5), side_bend: [-h * 0.5, -h * 0.35, -h * 0.15, 0, 0] }; b.neck = { flexion: K.neck(s) }; },
    arms(s) { swing(b, { up: K.up(s), side: 2, bend: 12, out: 0.5, twist: -58, protraction: K.blade(s) }); },
    legs(s) { return Object.fromEntries(SIDES.map((k) => { const o = foot(k, { ...FEET[k], roll: K.roll[k](s) }), v = V(...K.pole[k](s)); return [k, b.legTo(k, { ...o, pole: k === 'r' ? v : flip(v) })]; })); },
  };
  const top = standing(b, { ...M, over: over[1] }, 'l', 5), R = riser(b, { ...M, over, top });
  log(`отрыв при наклоне ${R.lean.toFixed(1)}°, стоя таз на ${top.toFixed(3)}`);
  for (const s of [0, 0.5, 1, 1.1, 1.25, 1.5, 1.65, 1.75, 1.9, 2]) { log(say(b, R, s)); log('   кожа: ' + inside(b, LEGS) + '\n   коврик: ' + floors(b) + `; плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}`); }
  const rhythm = route({});
  return cycle(b, log, { rhythm, pose: (_, t) => { R.pose(rhythm.s(t)); }, levels, gear });
}

/**
 * Из положения сидя с прямыми ногами: стопы по одной ставятся близко к тазу (правая, потом левая), вес уходит на них — и только тогда таз отрывается. Вниз — тем же путём.
 * Колени при этом высоко, поэтому вперёд уходит не таз, а грудь: спина округляется, таз же до отрыва отклонён назад — иначе бедро ушло бы за корпус.
 * tilt — наклон таза, curl — сгиб спины по пути: ноги прямые; стопа в воздухе; обе стоят; отрыв; подъём.
 */
export function floorRise(fig, log, { levels, gear, grip, stand = { x: 0.23, z: 0.225, yaw: 32 }, over = 0.28, out = 1.1, tilt = [4, -10, -16, -4, 8, 24], curl = [6, 22, 34, 85, 30] }) {
  const b = new Upright(fig, { grip }), sole = b.patch('стопа', /^(foot|toes)_r$/), hold = footing(fig).place;
  const heel = b.heelOn('r', { x: 0.1, z: 0, y: F, yaw: 8, up: 76 }), long = { p: heel.p.clone().add(V(0, 0, 0.8163 - heel.p.z)), q: heel.q }, flat = hold('r', { ...stand, floor: F });
  const SHARE = [0.24, 0.24, 0.22, 0.18, 0.12], round = cached((P) => track([[-1, curl[0], 0], [-0.5, curl[1]], [0, curl[2]], [1, P], [1.25, P * 0.9], [1.6, curl[4]], [2, 0, 0]])), K = {
    pitch: track([[-1, tilt[0], 0], [-0.5, tilt[1]], [0, tilt[2], 0], [1, tilt[3]], [1.25, tilt[4]], [1.55, tilt[5], 0], [2, 3, 0]]), neck: track([[-1, [-1, -1, -1], 0], [0, [-4, -4, -4]], [1, [-11, -12, -12]], [1.3, [-10, -11, -11]], [2, [-1, -1, -1], 0]]),
    up: track([[-1, 72, 0], [0, 88], [1, 92], [1.3, 92, 0], [2, 24, 0]]), blade: track([[-1, 2, 0], [0, 7], [1, 10], [1.3, 10, 0], [2, 0, 0]]), pole: track([[-1, [-0.35, 1, 0.6], 0], [0, [-out, 1, 0.7]], [1.3, [-out, 0.8, 1], 0], [2, [-0.36, 0, 1], 0]]),
  };
  /** Правая стопа на пути от вытянутой ноги (0) к месту у таза (1): поднимается, переносится и мягко ставится. */
  const carried = (e) => {
    if (e <= 0) return long;
    if (e >= 1) return flat;
    const p = long.p.clone().lerp(flat.p, e), q = long.q.clone().slerp(flat.q, e), rest = sole.ids.length;
    return { p, q, high: 0.055 * Math.sin(Math.PI * e) ** 2, rest };
  };
  const when = { r: [-1, -0.42], l: [-0.58, 0] };
  const M = {
    trunk(s, P) { const c = round(P)(s); b.pitch = K.pitch(s); b.spine = { flexion: SHARE.map((k) => k * c) }; b.neck = { flexion: K.neck(s) }; },
    arms(s) { swing(b, { up: K.up(s), side: 1, bend: 12, out: 0.5, twist: -58, protraction: K.blade(s) }); },
    legs(s) {
      const v = V(...K.pole(s)), put = (e) => {
        const o = carried(e), go = () => b.legTo('r', { p: o.p, q: o.q, pole: v });
        let r = go();
        if (o.high !== undefined) for (let i = 0; i < 2; i++) { o.p.y += F - 0.002 + o.high - b.gap(sole, Y, 0); r = go(); } // самая низкая точка стопы — на нужной высоте
        return r;
      };
      const out = {};
      for (const k of ['l', 'r']) { out[k] = put(ease(s, ...when[k])); if (k === 'l') b.mirror('r', ['leg']); }
      return out;
    },
  };
  const top = standing(b, { ...M, over }, 'r', 5), R = riser(b, { ...M, over: [null, over], top, from: -1, lean: curl[3], knots: 16 });
  log(`стоя таз на ${top.toFixed(3)}`);
  for (const s of [-1, -0.75, -0.5, -0.25, 0, 0.5, 1, 1.1, 1.25, 1.5, 1.75, 2]) { log(say(b, R, s)); log('   кожа: ' + inside(b, ['предплечье r/бедро r', 'плечо r/бедро r', 'предплечье r/голень r', 'кисть r/голень r', 'корпус/бедро r', 'корпус/голень r', 'плечо r/голень r']) + '\n   коврик: ' + floors(b)); }
  const rhythm = route({ seat: 0.5, step: 1.5, lean: 0.95, rise: 1.7, top: 0.4, down: 2, back: 1, first: 1.3 });
  return cycle(b, log, { rhythm, pose: (_, t) => { R.pose(rhythm.s(t)); }, levels, gear });
}
