// Упоры лёжа на скользящих дисках: стопы или ладони стоят на дисках и едут вместе с ними по полу, ничего не отрывается.
// Где диски, не задаётся, а получается: корпус и углы в суставах известны, а стопа или ладонь — там, куда достают нога и рука.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, cm, spin, xyz } from './body.mjs';
import { bones, legBy } from './flow-limbs.mjs';
import { onKnees } from './prone.mjs';
import { root } from './solve.mjs';
import { between } from './pushfloor-flow.mjs';
import { placed } from './pushfloor.mjs';
import { FLAT, MAT, NECK, Plank, SPINE, clock, ease, elbow, film, onElbows, onHands, palm, under } from './matplank.mjs';

export const DISC = { r: 0.115, thick: 0.015 };
/** Середина диска — под пальцами и подушечкой: на столько м впереди сустава большого пальца; у ладони — впереди запястья. */
const TOES = 0.03, HAND = 0.075;
const discs = { kind: 'matsliders', ...DISC };
/** Предмет: коврик от from до to вдоль тела. */
const rug = (from, to, width = 0.66) => ({ kind: 'mat', width, length: round(to - from), thick: MAT, z: round((to + from) / 2) });

/** Упор, в котором стопы стоят на дисках: b.discs — где диски, [x, z]. */
export class Sliding extends Plank {
  constructor(fig, { hand, x = 0.128, yaw = 4 } = {}) { super(fig, { hand, feet: { x, yaw }, floor: DISC.thick }); this.discs = {}; }

  /**
   * Корпус на прямых руках, ладони стоят в spot. hip — на какой высоте тазобедренные суставы (наклон корпуса находится сам), lean — плечи впереди запястий, м, bend — сгиб локтей;
   * остальное — spine, neck, blades, lift, как у stand из pushfloor-flow.mjs.
   */
  trunk({ hip, spine, neck, blades, lift, lean = 0, bend = 5 }, spot, how) {
    const D = bones(this.fig, 'arm', 'r').span(bend);
    Object.assign(this, { yaw: 0, twist: 0 });
    this.spine = { flexion: spine }; this.neck = { flexion: neck }; this.blades(blades, lift);
    const set = (p) => {
      this.pitch = p;
      for (let i = 0; i < 6; i++) { const S = this.prop('r', spot, how).S; this.shift.x = 0; this.shift.z += spot.p.z + lean - S.z; this.shift.y += spot.p.y + Math.sqrt(D * D - (S.x - spot.p.x) ** 2 - lean * lean) - S.y; }
      return (this.joint('thigh_r').y - hip) * 100;
    };
    set(root(set, this.pitch, this.pitch + 0.5, 1e-6));
    this.props(spot, how);
    return this;
  }

  /** Стопа s встаёт на диск: A — sole() для z = 0, z — на сколько м диск впереди. */
  glide(s, A, yaw, z, axis, W) {
    const k = s === 'r' ? -1 : 1;
    this.discs[s] = [A.ball.x + k * Math.sin(rad(yaw)) * TOES, A.ball.z + z + Math.cos(rad(yaw)) * TOES];
    this.info.legs ??= {};
    return { ...(this.info.legs[s] = legBy(this, s, { ...A, p: V(A.p.x, A.p.y, A.p.z + z), axis }, W[this.id('pelvis')])), z };
  }
  /** Нога вытянута назад, диск — там, куда она достаёт. x и yaw — стопа (как в feet), phi — угол подошвы, knee — сгиб колена, turn — на сколько ° колено развёрнуто внутрь. */
  long(s, { x, yaw = 4, phi = 64, knee = 3, turn = 0 }) {
    const W = this.world(), H = this.joint('thigh_' + s, W), A = this.sole(s, { x, z: 0, yaw }, phi), L = bones(this.fig, 'leg', s).span(knee), dx = A.p.x - H.x, dy = A.p.y - H.y;
    return this.glide(s, A, yaw, H.z - A.p.z - Math.sqrt(Math.max(0, L * L - dx * dx - dy * dy)), this.hinge().applyQuaternion(spin(Y, s === 'r' ? turn : -turn)), W);
  }
  /**
   * Колено идёт вперёд под корпус, стопа едет на диске: k — доля пути от вытянутой ноги, thigh — угол бедра от отвеса в конце (плюс — колено впереди таза).
   * Пятка сама приподнимается и опускается вслед за голенью: share — на какую долю её наклона.
   */
  draw(s, place, k, { thigh, share = 0.7, most = 79 }) {
    const o = this.long(s, place);
    if (k <= 0) return o;
    const W = this.world(), J = (n) => this.joint(`${n}_${s}`, W), H = J('thigh'), K0 = J('shin'), A0 = J('foot'), B = bones(this.fig, 'leg', s), T = B.a.length(), S = B.c.length();
    const d = K0.clone().sub(H).divideScalar(T), a = lerp(Math.atan2(d.z, -d.y), rad(thigh), k), c = Math.sqrt(1 - d.x * d.x), K = H.clone().add(V(d.x, -Math.cos(a) * c, Math.sin(a) * c).multiplyScalar(T));
    const slope = (from, to) => deg(Math.atan2(from.y - to.y, Math.hypot(from.x - to.x, from.z - to.z))), e0 = slope(K0, A0);
    let { phi } = place, A, z;
    for (let i = 0; i < 9; i++) {
      A = this.sole(s, { x: place.x, z: 0, yaw: place.yaw }, phi);
      const h = Math.sqrt(Math.max(0, S * S - (K.y - A.p.y) ** 2 - (K.x - A.p.x) ** 2));
      z = K.z - h - A.p.z;
      if (i < 8) phi = Math.min(most, place.phi + share * (e0 - slope(K, V(A.p.x, A.p.y, K.z - h))));
    }
    return { ...this.glide(s, A, place.yaw, z, this.hinge(), W), phi };
  }
  track() { return { slideR: this.discs.r.map((v) => round(v)), slideL: this.discs.l.map((v) => round(v)) }; }
  /** Где таз, колени и диски — одной строкой. */
  say() {
    const W = this.world(), S = this.joint('upper_arm_r', W);
    return `наклон ${this.pitch.toFixed(0)}°, плечо ${cm(S.y)}, таз ${xyz(this.joint('thigh_r', W))}, согнут на ${SIDES.map((s) => this.flex(s).toFixed(0))}°, колени ${SIDES.map((s) => `${this.info.legs[s].knee.toFixed(0)}°${this.info.legs[s].miss > 0.3 ? ` НЕ ДОСТАЁТ ${this.info.legs[s].miss.toFixed(1)}` : ''}`)} над полом ${SIDES.map((s) => cm(this.under(s) + this.floor))}, диски ${SIDES.map((s) => this.discs[s].map((v) => v.toFixed(3)).join(' ')).join(' | ')}, локоть ${this.info.r.bend.toFixed(0)}°, живот над полом ${cm(this.gapOf() + this.floor)}, лицо ${cm(this.gapOf('face') + this.floor)}`;
  }
}

/** Планка на прямых руках: ладони на полу, стопы на дисках. Возвращает { b, spot, how, place — стопы, plank — корпус для trunk }. */
export function onDiscs(fig, log, { x = 0.128, hand = 0.2, phi = 64 } = {}) {
  const H = palm(fig, log, 6), how = { straight: elbow(30), bent: elbow(30) }, b = new Sliding(fig, { hand: H, x }), { spot } = onHands(b, H, { x: hand, phi, how, floor: 0 });
  return { b, spot, how, place: { x, yaw: 4, phi }, plank: { hip: b.joint('thigh_r').y, spine: SPINE, neck: NECK, blades: FLAT.blades, lift: FLAT.lift, lean: 0, bend: 5 } };
}
/** Записать повтор на дисках: pose(t). */
const slides = (b, log, { pose, gear = () => [discs], ...rest }) => film(b, log, { pose, tracks: (t) => { pose(t); return b.track(); }, gear, ...rest });

/** Ноги скользят, корпус почти на месте. at(u) → { trunk — корпус, r и l — { place, k, to } для draw }. time — отрезки, first — с какой секунды начинается показ. */
export function legsSlide(b, log, { spot, how, at, time, first, way, ...rest }) {
  const pose = (u) => { const o = at(u); b.trunk(o.trunk, spot, how); for (const s of SIDES) b.draw(s, o[s].place, o[s].k ?? 0, o[s].to ?? {}); };
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) { pose(u); log(`${u}: ${b.say()}`); }
  const c = clock(time, { first });
  return slides(b, log, { dur: c.total, phases: c.phases, pose: (t) => pose(way(c.k(t))), ...rest });
}
/** Доля пути по отрезку: up — от 0 к 1, down — обратно. */
export const upDown = ({ id, x }) => (id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(x, 0, 1) : 1 - ease(x, 0, 1));

/**
 * Планка на предплечьях, стопы на дисках: всё тело едет вперёд и назад, плечи качаются вокруг локтей. ahead и back — где плечи от локтей, м.
 * Предплечья лежат на коротком коврике, диски — на голом полу.
 */
export function saw(fig, log, { ahead, back, phi = 64, half = 0.185, x = 0.128, time, first, way, ...rest }) {
  const A = onElbows(fig, log, { half }), b = new Sliding(fig, { hand: A.hand, x }), { spot } = under(b, A, { phi }), F = { x, yaw: 4, z: 0 };
  let y = b.chest().y, dz = 0;
  const pose = (d) => {
    b.spine = { flexion: FLAT.spine }; b.neck = { flexion: FLAT.neck }; b.blades(FLAT.blades, FLAT.lift);
    for (let i = 0; i < 6; i++) {
      b.feet = { r: F, l: F }; b.lay({ at: V(0, y, 1.3), phi, line: FLAT.line, knee: FLAT.knee });
      b.shift.z += dz;
      const S = b.prop('r', spot).S, dx = S.x - spot.E.x, e = spot.E.z + d - S.z;
      dz += e; b.shift.z += e;
      y += spot.E.y + Math.sqrt(spot.long ** 2 - d * d - dx * dx) - S.y;
    }
    b.lay({ at: V(0, y, 1.3), phi, line: FLAT.line, knee: FLAT.knee }); b.shift.z += dz;
    const [r, l] = SIDES.map((s) => b.sole(s, F, phi).ball);
    b.discs = { r: [r.x - Math.sin(rad(4)) * TOES, r.z + dz + TOES], l: [l.x + Math.sin(rad(4)) * TOES, l.z + dz + TOES] };
    b.props(spot);
  };
  for (const d of [ahead, 0, back / 2, back]) { pose(d); log(`плечи от локтей ${cm(d)} см: ${b.say()}`); }
  const c = clock(time, { first });
  return slides(b, log, { dur: c.total, phases: c.phases, pose: (t) => pose(lerp(ahead, back, way(c.k(t)))), gear: () => [discs, rug(round(spot.E.z - 0.42, 100), round(spot.p.z + 0.27, 100), 0.72)], ...rest });
}

/**
 * Выкат с колен: ладони на дисках уходят вперёд, пока тело не вытянется в линию от коленей до кистей. near — под плечами, far — далеко впереди:
 * { thigh — бёдра от отвеса, arms — руки от отвеса, spine, neck, blades, lift, bend }. way(отрезок) → [доля пути рук, доля пути бёдер].
 */
export function rollOut(fig, log, { near, far, x = 0.2, knee = 0.095, time, first, way, ...rest }) {
  const H = palm(fig, log, 4), b = new Plank(fig, { hand: H, floor: DISC.thick }), K = onKnees(b, { floor: MAT, half: knee, z: 0 }), how = { straight: elbow(55), bent: elbow(55) };
  let spot = placed(H, x, 0.5, DISC.thick), leg;
  const pose = (u, w = u) => {
    const o = between(near, far, u), D = bones(fig, 'arm', 'r').span(o.bend), a = rad(o.arms);
    K.set(lerp(near.thigh, far.thigh, w));
    b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck }; b.blades(o.blades, o.lift);
    for (let i = 0; i < 5; i++) {
      const lay = (p) => { b.pitch = p; b.hipsAt(K.hip); const S = b.prop('r', spot, how).S; return (S.y - spot.p.y - Math.sqrt(D * D - (S.x - spot.p.x) ** 2) * Math.cos(a)) * 100; };
      lay(root(lay, b.pitch, b.pitch + 0.5, 1e-6));
      const S = b.prop('r', spot, how).S;
      spot = placed(H, x, S.z + Math.sqrt(D * D - (S.x - spot.p.x) ** 2) * Math.sin(a), DISC.thick);
    }
    leg = K.legs(); b.props(spot, how);
  };
  b.pitch = 75;
  const say = () => { const W = b.world(), P = (n) => b.joint(n, W), S = P('upper_arm_r').setX(0), T = P('thigh_r').setX(0), k = P('shin_r').setX(0), h = P('hand_r').setX(0), off = (p) => { const v = h.clone().sub(k).normalize(), n = V(0, v.z, -v.y); return cm(p.clone().sub(k).dot(n)); }; return `корпус ${b.pitch.toFixed(0)}°, таз ${xyz(T)}, плечо ${xyz(S)}, от прямой колено — кисть: таз ${off(T)} плечо ${off(S)} см, колено ${leg.knee.toFixed(0)}°, локоть ${b.info.r.bend.toFixed(0)}°${b.info.r.miss > 0.3 ? ` НЕ ДОСТАЁТ ${b.info.r.miss.toFixed(1)}` : ''}, кисть ${spot.p.z.toFixed(3)}, грудь и живот над полом ${cm(b.gapOf() + b.floor)}, лицо ${cm(b.gapOf('face') + b.floor)}`; };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); log(`${u}: ${say()}`); }
  const track = () => { const p = [round(-x + spot.ahead.x * HAND), round(spot.p.z + spot.ahead.z * HAND)]; return { slideR: p, slideL: [-p[0], p[1]] }; };
  const c = clock(time, { first });
  return film(b, log, { dur: c.total, phases: c.phases, pose: (t) => pose(...way(c.k(t))), tracks: (t) => { pose(...way(c.k(t))); return track(); }, gear: () => [discs, rug(-0.62, 0.2)], ...rest });
}
export { FLAT, MAT, SIDES, V, between, cm, ease, lerp, rug, xyz };
