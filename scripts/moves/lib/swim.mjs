// Плавание: общий расчёт для кроля с разным темпом, дыханием и снарядами, для доски, бортика, переката на спину, баттерфляя и комплекса.
// Пловец остаётся на месте, головой к +z, вода течёт ему навстречу. Кисть идёт по ключевым точкам, локоть смотрит в заданную сторону, ладонь —
// к воде; углы руки подбираются по кадрам. Гребки кроля и на спине — те же, что в outdoor-swim.mjs, но у каждой руки свои часы (clock):
// рука может подождать впереди, ускориться или остановиться у бедра.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, flip, flipQ, spin } from './body.mjs';
import { loop } from './gait.mjs';
import { openHand, planted } from './hands.mjs';

/** Высота воды у плывущих. */
export const LEVEL = 0.72;
export const TAU = Math.PI * 2;
export const wave = (f, a = 0) => Math.cos(TAU * (f - a));
export const frac = (f) => ((f % 1) + 1) % 1;
export const soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * k * (k * (6 * k - 15) + 10); };
/** Замкнутая кривая через [[доля, a, b, …], …]. */
export const path = (keys) => { const own = keys[0].slice(1).map((_, i) => loop(keys.map((k) => [k[0], k[i + 1]]))); return (f) => own.map((g) => g(f)); };
/** Замкнутая кривая по секундам: [[секунда, значение], …] на повтор длиной total. */
export const over = (total, keys) => { const g = loop(keys.map(([t, v]) => [t / total, v])); return (t) => g(t / total); };

/**
 * Плавная неубывающая зависимость через точки [[секунда, доля], …]: скорость нигде не скачет и не меняет знак. Через total секунд прибавляется gain.
 * Так рука ждёт впереди (доля почти не растёт) или быстро догоняет.
 */
export function clock(keys, total, gain) {
  const n = keys.length, turn = (i) => Math.floor(i / n), T = (i) => keys[i - turn(i) * n][0] + total * turn(i), G = (i) => keys[i - turn(i) * n][1] + gain * turn(i);
  const d = (i) => (G(i + 1) - G(i)) / (T(i + 1) - T(i));
  const slope = keys.map((_, i) => { const a = d(i - 1), b = d(i), h0 = T(i) - T(i - 1), h1 = T(i + 1) - T(i); return a <= 0 || b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b); });
  return (t) => {
    const round = Math.floor((t - keys[0][0]) / total), x = t - round * total;
    let i = keys.findLastIndex((k) => k[0] <= x);
    if (i < 0) i = 0;
    const h = T(i + 1) - T(i), u = (x - T(i)) / h, a = slope[i], b = slope[(i + 1) % n];
    return round * gain + G(i) * (1 + 2 * u) * (1 - u) ** 2 + h * a * u * (1 - u) ** 2 + G(i + 1) * u * u * (3 - 2 * u) + h * b * u * u * (u - 1);
  };
}

// ---------- гребок кролем ----------
// Доля гребка: 0 — кисть входит в воду, 0.1 — рука вытянута, 0.2–0.3 — захват, 0.57 — кисть у бедра, 0.63 — вышла из воды, дальше пронос.
const UNDER = [[0, 0.19, -0.03, 1.0], [0.1, 0.18, -0.12, 1.07], [0.2, 0.2, -0.23, 1.03], [0.3, 0.23, -0.43, 0.79], [0.4, 0.17, -0.5, 0.52], [0.49, 0.17, -0.41, 0.255], [0.57, 0.22, -0.21, 0.075]];
/** Спокойный гребок: пронос с высоким локтем. hand — запястье [доля, наружу от середины, над водой, вперёд от таза], pole — куда смотрит локоть, face — ладонь. */
export const CALM = {
  hand: path([...UNDER, [0.63, 0.26, 0.0, 0.03], [0.72, 0.37, 0.07, 0.185], [0.81, 0.4, 0.09, 0.46], [0.91, 0.29, 0.07, 0.79]]),
  pole: path([[0, 0.6, 0.8, 0.1], [0.2, 0.75, 0.7, 0.2], [0.35, 0.9, 0.5, 0.2], [0.5, 0.8, 0.6, -0.1], [0.62, 0.45, 1, -0.2], [0.8, 0.3, 1, 0], [0.92, 0.45, 0.9, 0.1]]),
  face: path([[0, 0.1, -1, 0], [0.12, 0, -1, -0.1], [0.3, 0, -0.5, -1], [0.42, 0.1, 0, -1], [0.55, 0, 0.1, -1], [0.65, -0.8, 0.1, -0.7], [0.8, -0.5, -0.4, -0.8], [0.92, 0, -1, -0.4]]),
  hips: 17, chest: 35, look: 72,
};
/** Спринт: почти прямая рука проносится высоко над водой. */
export const FAST = {
  hand: path([...UNDER, [0.63, 0.3, 0.05, 0.055], [0.7, 0.41, 0.26, 0.175], [0.78, 0.41, 0.42, 0.45], [0.86, 0.35, 0.39, 0.72], [0.94, 0.25, 0.17, 0.93]]),
  pole: path([[0, 0.6, 0.8, 0.1], [0.2, 0.75, 0.7, 0.2], [0.35, 0.9, 0.5, 0.2], [0.5, 0.8, 0.6, -0.1], [0.62, 0.45, 1, -0.2], [0.71, 0, 0.9, 0.4], [0.79, -0.4, 0.5, 0.75], [0.87, 0, 1, 0.2], [0.94, 0.5, 0.9, 0.05]]),
  face: path([[0, 0.1, -1, 0], [0.12, 0, -1, -0.1], [0.3, 0, -0.5, -1], [0.42, 0.1, 0, -1], [0.55, 0, 0.1, -1], [0.64, -0.75, 0.1, -0.7], [0.72, -0.2, -0.1, -1], [0.8, 0.15, -0.2, -1], [0.88, 0.2, -0.75, -0.6], [0.94, 0.1, -1, -0.2]]),
  hips: 17, chest: 35, look: 70, sup: [-95, 0.02],
};
/** Насколько повёрнута голова на вдохе, пока идёт гребок руки с этой стороны. */
export const BREATH = loop([[0, 0], [0.3, 0], [0.47, 0.25], [0.6, 0.95], [0.7, 1], [0.84, 0.35], [0.94, 0]]);

export class Swimmer {
  /** hand — пальцы: { spread, curl, thumb } для openHand; depth — насколько ось тела ниже воды. */
  constructor(fig, log, { hand, depth = 0.1 } = {}) {
    const palm = openHand(fig, { spread: 1, curl: [5, 7, 5], ...hand });
    Object.assign(this, { fig, log, b: new Body(fig), palm, axis: LEVEL - depth, turn: 0, ready: {} });
    for (const s of SIDES) this.b.fingers[s] = palm.fingers;
    this.fresh();
  }
  fresh() { this.seen = { miss: 0, when: 0, elbow: [180, 0], hand: [0, 0], sup: [0, -180], leg: 0 }; }
  /** Точка или направление, повёрнутые вместе с телом вокруг его длинной оси (turn, °; плюс — правая сторона вниз). */
  rolled(v, point = true, turn = this.turn) {
    if (!turn) return v.clone();
    const q = spin(Z, turn), c = V(0, this.axis, 0);
    return point ? v.clone().sub(c).applyQuaternion(q).add(c) : v.clone().applyQuaternion(q);
  }
  /**
   * Рука: запястье в точке P, локоть смотрит вдоль pole, ладонь — вдоль face (для правой; у левой всё отражено, потом повёрнуто вместе с телом).
   * bend — насколько важно направление локтя (у прямой руки — почти нет), ahead — насколько важно, чтобы пальцы смотрели вперёд, а не к середине,
   * sup — [к какому повороту предплечья тянуться, насколько]: у прямой руки ладонь иначе может вывернуться не в ту сторону.
   */
  arm(s, { P, pole, face, k = 8, girdle = {}, ahead = 0, bend = 90, sup, lim }) {
    const { b, seen } = this, side = (v, point) => this.rolled(s === 'r' ? v : flip(v), point), p = side(P, true), e = side(pole, false), w = side(face, false).normalize();
    if (!this.ready[s]) { b.aimAt(s, p, e, -40); this.ready[s] = true; }
    Object.assign(b.arm[s], { protraction: 0, elevation: 0, ...girdle });
    b.reach(s, (h) => [at(h.wrist, p, 1500), elbowTo(h, e, bend), (1 - h.palm.dot(w)) * k, ahead * h.hold.clone().sub(h.wrist).normalize().x, sup ? (h.a.supination - sup[0]) * sup[1] : 0], { iters: 60, calm: 0.03, stiff: 1.2, lim: { elbow: [4, 145], supination: [-170, 0], hand: [-30, 40], deviation: ahead ? [-28, 28] : [-15, 20], ...lim } });
    const a = b.arm[s], miss = b.hand(s).wrist.distanceTo(p) * 1000, span = (l, v) => { l[0] = Math.min(l[0], v); l[1] = Math.max(l[1], v); };
    if (miss > seen.miss) Object.assign(seen, { miss, when: this.now }); span(seen.elbow, a.elbow); span(seen.hand, a.hand); span(seen.sup, a.supination);
    return miss;
  }
  /** Удары ногами от бедра: beat — сколько ударов сделала правая нога (левая — навстречу); thigh, knee — [середина, размах]. */
  kick(beat, { thigh = [6, 9], knee = [13, 11], out = 1, turn = -7, point = 38 } = {}) {
    for (const [s, at0] of [['r', 0], ['l', 0.5]]) {
      const a = TAU * (beat + at0), up = Math.cos(a), lag = Math.cos(a + Math.PI / 2);
      this.b.leg[s] = { thigh: { flexion: thigh[0] + thigh[1] * up, abduction: out, rotation: turn }, shin: { flexion: knee[0] + knee[1] * lag }, foot: { dorsiflexion: -point - 5 * lag, inversion: 6 }, toes: { extension: -8 } };
    }
  }
  /** Таз на своём месте; up — на сколько он выше обычного. */
  float(up = 0) { this.b.hipsAt(V(0, this.axis + up, 0)); }
  /** Как лежит тело: pitch — 90 ровно на груди, меньше — грудь выше таза; turn — перекат вокруг длинной оси (плюс — правая сторона вниз), hips — ещё поворот одного таза. */
  axes(pitch, turn = 0, hips = 0) { this.turn = turn; this.b.turn = () => spin(X, pitch - 90).multiply(spin(Z, turn)).multiply(spin(X, 90)).multiply(spin(Y, hips)); }
  /** Тело без гребка: spine и neck — углы на каждый сустав. */
  lie({ pitch = 87, turn = 0, hips = 0, spine = {}, neck = {}, pelvis = {}, up = 0 }) { this.axes(pitch, turn, hips); Object.assign(this.b, { pelvis, spine, neck }); this.float(up); }
  /** Кисть лежит на плоскости с нормалью n: p — точка под запястьем, dir — куда смотрят пальцы, pole — локоть; всё — для правой, у левой отражается. */
  palmOn(s, { p, n = Y, dir = Z, pole, girdle = {}, wrist = 0 }) {
    const { b, palm } = this, side = (v) => (s === 'r' ? v : flip(v)), q = palm.turn(n, dir), at0 = p.clone().addScaledVector(n, palm.lift);
    if (!this.ready[s]) { b.aimAt(s, side(at0), side(pole), -60); this.ready[s] = true; }
    Object.assign(b.arm[s], { protraction: 0, elevation: 0, ...girdle });
    planted(b, s, { p: side(at0), q: s === 'r' ? q : flipQ(q), pole: side(pole), wrist, k: 90 }, { iters: 60 });
    const miss = b.hand(s).wrist.distanceTo(side(at0)) * 1000, a = b.arm[s], span = (l, v) => { l[0] = Math.min(l[0], v); l[1] = Math.max(l[1], v); };
    if (miss > this.seen.miss) Object.assign(this.seen, { miss, when: this.now }); span(this.seen.elbow, a.elbow); span(this.seen.hand, a.hand); span(this.seen.sup, a.supination);
    return miss;
  }

  /**
   * Кроль в одном мгновении: g — доля гребка { r, l }, air — вдох (плюс — вправо, минус — влево, 0…1), style — CALM, FAST или свой;
   * turn — перекат вокруг длинной оси сверх обычного (180 — на спине), up — таз выше обычного, size — насколько велико качание,
   * rest — рука отдыхает: { r: [доля, { P, pole, face }] } — насколько она ушла с пути гребка в эту точку.
   */
  crawl({ g, air = 0, style = CALM, turn = 0, up = 0, pitch = 87, size = 1, rest = {} }) {
    const { b } = this, c = (x) => wave(x, 0.17), sway = size * (c(g.r) - c(g.l)) / 2, hips = style.hips * sway, chest = style.chest * sway, a = Math.abs(air), side = Math.sign(air);
    this.axes(pitch, turn, hips);
    b.pelvis = {}; b.spine = { flexion: 0, rotation: (chest - hips) / 5 };
    // голова: в воде смотрит на дно, на вдохе поворачивается вслед за плечами; когда человек перекатывается, она едет вместе с телом
    const far = Math.abs((((turn + 180) % 360) + 360) % 360 - 180), own = 1 - soft(far / 75), over = soft(far / 180);
    b.neck = { flexion: lerp(-5, 3, over), rotation: own * (-chest * (1 - a) - side * a * style.look) / 3, side_bend: -own * side * a * 6 };
    this.float(up);
    for (const s of SIDES) {
      const [o, y, z] = style.hand(g[s]), [po, py, pz] = style.pole(g[s]), [fo, fy, fz] = style.face(g[s]), long = Math.max(0, wave(g[s], 0.1));
      const way = { P: V(-o, LEVEL + y, z - 0.016 * long * (1 - Math.max(0, s === 'r' ? sway : -sway))), pole: V(-po, py, pz), face: V(-fo, fy, fz) }, [k, to] = rest[s] ?? [0];
      if (k) for (const n of ['P', 'pole', 'face']) way[n].lerp(to[n], k);
      this.arm(s, { ...way, girdle: { elevation: -2 + 14 * long, protraction: 4 * long }, sup: style.sup });
    }
  }

  /** Рот: точка на лице, откуда выходит воздух. */
  mouth(world = this.b.world()) { return V(0, -0.012, 0.124).applyMatrix4(world[this.b.id('head')]); }

  /**
   * Весь повтор: pose(t) ставит тело, tracks(t) — подвижные снаряды. Перед показом тело проходит разгон, чтобы повтор замкнулся.
   * speed — скорость воды навстречу, м/с (tracks.belt — часы воды); 0 — вода стоит.
   */
  film({ total, fps = 30, warm = 1.6, pose, tracks, phases, speed = 1.1, levels, gear = [], water, fit, blow }) {
    const n = Math.round(total * fps), { b, log } = this;
    if (Math.abs(n / fps - total) > 1e-6) throw new Error('повтор не делится на кадры');
    for (let i = -Math.round(warm * fps); i < 0; i++) pose(i / fps, i);
    this.fresh();
    let from = 0;
    const list = phases ? phases.map((p) => ({ id: p.id, from: round(from), to: round(from += p.dur) })) : [{ id: 'hold', from: 0, to: round(total) }];
    if (Math.abs(list.at(-1).to - total) > 2e-3) throw new Error(`отрезки не закрывают повтор: ${list.at(-1).to} и ${total}`);
    list.at(-1).to = round(total);
    const rhythm = { total, phases: list, u: () => 1 };
    const res = b.repeat(rhythm, (t, i) => {
      this.now = t;
      pose(t, i);
      if (process.env.TABLE && i % Number(process.env.TABLE) === 0) log(`${t.toFixed(2)} ${this.table()}`);
      const a = TAU * t / total, tick = [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)];
      return { tracks: { ...(speed ? { belt: tick } : { clock: tick }), ...tracks?.(t, b) } };
    }, { fps, log });
    const { miss, when, elbow, hand, sup, leg } = this.seen, deg0 = (l) => l.map((v) => v.toFixed(0)).join('…');
    log(`кисть от пути до ${miss.toFixed(1)} мм${miss > 3 ? ` (в ${when.toFixed(2)} с)` : ''}, локоть ${deg0(elbow)}°, запястье ${deg0(hand)}°, поворот предплечья ${deg0(sup)}°${leg > 1 ? `, НОГА НЕ ДОСТАЁТ ${leg.toFixed(0)} мм` : ''}`);
    const pool = { kind: 'water', level: LEVEL, length: 2.7, width: 1.5, loop: round((speed || 1.4 / total) * total), z: 0.12, ...water };
    const air = blow ? [{ kind: 'swimair', level: pool.level, list: airOf(this, res.frames, { fps, total, level: pool.level, flow: speed, ...blow }) }] : [];
    if (air.length) log(`пузырей ${air[0].list.length}`);
    return { frames: res.frames, tempo: rhythm, extra: { fps, tracks: res.tracks, levels, gear: [pool, ...gear, ...air], ...(fit ? { fit } : {}) } };
  }
  table() {
    const { b } = this, w = b.world(), J = (n) => b.joint(n, w).toArray().map(cm).join(' ');
    return `плечо ${J('upper_arm_r')} локоть ${J('forearm_r')} кисть ${J('hand_r')} ${b.text()} | голова ${J('head')}, рот ${this.mouth(w).toArray().map(cm).join(' ')}, таз ${b.hips(w).toArray().map(cm).join(' ')}, колено ${J('shin_r')}, голеностоп ${J('foot_r')}`;
  }
}

// ---------- пузыри ----------
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/**
 * Воздух, который пловец выдыхает в воду, пока рот под водой: blow.when(t) — сила выдоха 0…1. Каждый пузырь поднимается к поверхности, а поток сносит его назад.
 * wide и ahead — на сколько пузыри расходятся в стороны и отходят вперёд от лица (у стоящего они поднимаются перед ним).
 * Для снаряда swimair: [когда появился и сколько живёт — доли повтора, точка x, y, z, на сколько снесёт по x и z, радиус].
 */
function airOf(S, frames, { fps, total, level, flow, when, every = 0.017, rise = 0.3, size = [0.004, 0.0135], seed = 11, spread = 0.03, wide = 0.15, ahead = 0 }) {
  const rnd = dice(seed), n = frames.length, out = [];
  for (let t = 0; t < total - 1e-6; t += every) {
    if (rnd() > when(t)) continue;
    const m = S.mouth(frames[Math.round(t * fps) % n].world);
    if (m.y > level - 0.03) continue;
    const r = lerp(size[0], size[1], rnd() ** 1.25), p = [m.x + (rnd() - 0.5) * spread, m.y - 0.008 + (rnd() - 0.5) * 0.012, m.z + (rnd() - 0.5) * spread];
    const life = Math.max(0.35, (level - p[1]) / (rise * (0.75 + 0.5 * rnd()))) / 0.6, side = rnd() < 0.5 ? -1 : 1;
    out.push([t / total, life / total, ...p, side * wide * (0.75 + 0.6 * rnd()), ahead * (0.7 + 0.6 * rnd()) - flow * life * 0.5, r].map((v) => round(v)));
  }
  return out;
}
export { V, X, Y, Z, flip, flipQ, lerp, rad, spin };
