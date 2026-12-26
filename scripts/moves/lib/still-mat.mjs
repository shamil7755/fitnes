// Неподвижные позы на коврике: корпус подбирается так, чтобы руки, ноги и опорные участки легли туда, куда нужно.
// Мир — как в body.mjs: y вверх, правая сторона тела — x < 0, если человек стоит лицом к +z. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { tiptoe } from './prone.mjs';
import { above } from './posterior-arms.mjs';
import { minimize } from './solve.mjs';
import { ONE } from './still.mjs';
import { F, armSpan, footTurn, kneel, legSpan, shinDown, touches } from './yoga-floor.mjs';

export { F, SIDES, THREE, V, Y, armSpan, cm, deg, dress, flip, flipQ, footTurn, kneel, legSpan, openHand, planted, rad, shinDown, sign };
export const DOWN = V(0, -1, 0);
/** Расслабленная кисть. */
export const LOOSE = { spread: -4, curl: [12, 16, 10] };
export const mat = (z, length = 1.8, width = 0.7) => ({ kind: 'mat', width, length, thick: F, z });

/** Поворот корпуса: куда смотрит макушка и куда — грудь. */
export function facingTo(head, front) {
  const y = head.clone().normalize(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
}

/** Тело, у которого поворот таза задан сразу (quat), а не тремя углами: можно лечь на бок, скрутиться и так далее. */
export class Pose extends Body {
  constructor(fig, head, front) { super(fig); this.quat = facingTo(head, front); this.note = []; }
  /** Продолжить позу, найденную другим помощником. */
  static from(b) { const p = new Pose(b.fig, Y, V(0, 0, 1)); p.quat = b.turn(); p.shift = b.shift.clone(); for (const k of ['spine', 'neck', 'arm', 'leg', 'fingers', 'holds']) p[k] = b[k]; return p; }
  turn() { return (this.quat ?? new THREE.Quaternion()).clone(); }
  bend(spine = {}, neck = {}, girdle = {}) { this.spine = spine; this.neck = neck; for (const s of SIDES) Object.assign(this.arm[s], girdle[s] ?? girdle); return this; }
  /** Направление в осях корпуса (вправо от человека −x, к макушке +y, вперёд +z) → в мире; bone — чьи оси. */
  dir(x, y, z, bone = 'pelvis') { return V(x, y, z).normalize().transformDirection(this.world()[this.id(bone)]); }

  /**
   * Подобрать поворот и место корпуса (и числа more: [[начало, как поставить, вес], …]): want(w) → ошибки в мм или градусах.
   * limbs() вызывается перед проверкой — ставит ноги, если от них что-то зависит. calm — насколько неохотно корпус уходит от начального поворота.
   */
  fit(want, { more = [], limbs, calm = [0.05, 0.05, 0.05, 0.02, 0.02, 0.02], iters = 60 } = {}) {
    const q0 = this.quat.clone(), s0 = this.shift.clone(), v = V(0, 0, 0);
    const set = (x) => {
      v.set(x[0], x[1], x[2]);
      const a = v.length();
      this.quat = a > 1e-9 ? new THREE.Quaternion().setFromAxisAngle(v.clone().divideScalar(a), rad(a)).multiply(q0) : q0.clone();
      this.shift.set(s0.x + x[3] / 100, s0.y + x[4] / 100, s0.z + x[5] / 100);
      more.forEach((m, i) => m[1](x[6 + i]));
      limbs?.();
    };
    const r = minimize([0, 0, 0, 0, 0, 0, ...more.map((m) => m[0])], (x) => { set(x); return [...want(this.world()).flat(3), ...x.map((k, i) => (i < 6 ? k * calm[i] : (k - more[i - 6][0]) * (more[i - 6][2] ?? 0.02)))]; }, [], { iters, h: 2e-3 });
    set(r.x);
    this.fitted = { cost: Math.sqrt(r.cost), more: r.x.slice(6) };
    return this.fitted;
  }
  /** Ошибка: от плеча до кисти p столько, сколько у руки, согнутой на e °, мм. */
  armOff(s, p, e, w) { return (this.joint('upper_arm_' + s, w).distanceTo(p) - armSpan(this.fig, e)) * 1000; }
  /** Насколько участок над полом (мм), если его нужно вдавить на sink м. */
  over(part, sink = 0.004, w) { return (this.gap(part, Y, F, w) + sink) * 1000; }

  // ---------- руки ----------
  /** Ладонь лежит на опоре высотой y: x, z — сустав кисти, dir — куда смотрят пальцы (в мире). */
  palm(s, hand, { x, z, y = F, dir = V(0, 0, 1) }) {
    this.fingers[s] = hand.fingers;
    return { s, p: V(x, y + hand.lift, z), q: s === 'r' ? hand.turn(Y, dir) : flipQ(hand.turn(Y, flip(dir))) };
  }
  /** Поставить кисть: { s, p, q }, pole — куда смотрит локоть, first — рука ставится впервые. */
  prop(at, pole, { first = true, twist = -80, wrist = -60, ...how } = {}) {
    if (first) this.aimAt(at.s, at.p, pole, twist);
    const r = planted(this, at.s, { ...at, pole, wrist, lim: { elbow: [-6, 150] }, ...how }, { iters: 80 }), off = this.joint('hand_' + at.s).distanceTo(at.p) * 1000;
    this.note.push(`рука ${at.s}: мимо ${off.toFixed(1)} мм, довёрнута ${r.tilt.toFixed(0)}°, ${this.text(at.s)}`);
    return { ...r, off };
  }
  /**
   * Ладонь лежит на теле: p — примерное место сустава кисти, n — от тела к ладони, dir — куда смотрят пальцы, on — на каких суставах она лежит.
   * Кисть сдвигается вдоль n до касания, потом каждый палец сгибается, пока не ляжет на кожу; slack — насколько соседние могут разойтись, °.
   */
  lay(s, hand, { p, n, dir, on, pole, twist = 0, wrist = -5, sink = 0.002, slack = 5 }) {
    const { fig } = this, m = n.clone().normalize(), f = (v) => (s === 'r' ? v : flip(v)), q = s === 'r' ? hand.turn(m, dir) : flipQ(hand.turn(f(m), f(dir))), FING = ['index', 'middle', 'ring', 'little'];
    const some = (re, step) => { let k = 0; return fig.select(re, () => k++ % step === 0); };
    const palm = some(new RegExp(`^(hand|(index|middle|ring|little)_01)_${s}$`), 6), tips = FING.map((k) => some(new RegExp(`^${k}_0[23]_${s}$`), 3)), body = fig.select(on);
    const deep = (part) => { const w = this.world(); return Math.min(...above(this.surface(part, w), fig.surface(w, body))); };
    this.fingers[s] = structuredClone(hand.fingers);
    let first = true, at = p.clone();
    for (let i = 0; i < 6; i++) { this.prop({ s, p: at, q }, pole, { first, wrist, twist }); first = false; const d = deep(palm); if (Math.abs(d + sink) < 0.0008) break; at = at.clone().addScaledVector(m, Math.max(-0.05, Math.min(0.05, -d - sink))); }
    const curl = FING.map((k, i) => {
      const set = (c) => [0.8, 1, 0.6].forEach((w, j) => { const nm = `${k}_0${j + 1}`; this.fingers[s][nm] = { ...hand.fingers[nm], flexion: hand.fingers[nm].flexion + c * w }; });
      let lo = -12, hi = 36;
      for (let j = 0; j < 9; j++) { const c = (lo + hi) / 2; set(c); if (deep(tips[i]) > -0.0015) lo = c; else hi = c; }
      return { lo, set };
    }), mid = curl.reduce((a, c) => a + c.lo, 0) / 4;
    curl.forEach((c) => c.set(Math.min(mid + slack, Math.max(mid - slack, c.lo))));
    this.note.push(`ладонь на теле: пальцы согнуты на ${curl.map((c) => c.lo.toFixed(0))}, ладонь ${(deep(palm) * 1000).toFixed(1)} мм`);
  }
  /** Свободная рука: u — куда смотрит плечо, m — куда сгибается предплечье, bend, twist — поворот ладони. */
  free(s, u, m, bend = 12, twist = 0, hand = {}) {
    this.fingers[s] = (this.soft ??= openHand(this.fig, LOOSE)).fingers;
    this.aim(s, { u, m, bend, twist });
    this.arm[s].hand = hand.flexion ?? 6; this.arm[s].deviation = hand.deviation ?? 0;
  }

  // ---------- ноги ----------
  /** Носок стоит на полу, стопа над ним: x, z — подушечка стопы (в мире), bend — сгиб колена. Угол подошвы подбирается. Возвращает { lift, knee, miss, off }: off — на сколько нога не достаёт (плюс) или не помещается (минус), м. */
  toe(s, { x, z, y = F, yaw = 3, bend = 3, pole = DOWN, lift }) {
    const k = `${s}${x.toFixed(4)}:${yaw}:${y}`, t = ((this._toes ??= {})[k] ??= tiptoe(this.fig, { x: s === 'r' ? -x : x, z: 0, yaw, floor: y })), H = this.joint('thigh_' + s);
    const on = (a) => { const o = t.on(a); o.p.z += z; return s === 'r' ? o : { p: flip(o.p), q: flipQ(o.q), toes: flipQ(o.toes) }; };
    if (lift === undefined) { let lo = 5, hi = 125; const far = legSpan(this.fig, bend), f = (a) => on(a).p.distanceTo(H) - far; const up = f(lo) > f(hi); for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (f(m) > 0 === up) lo = m; else hi = m; } lift = (lo + hi) / 2; }
    return { lift, off: on(lift).p.distanceTo(H) - legSpan(this.fig, bend), ...this.legTo(s, { ...on(lift), pole }) };
  }
  /** Стопа стоит целиком (heel — поднята пятка): x — в мире. */
  flat(s, { x, z, yaw = 8, pole, heel = 0, y = F }) { return this.step(s, { x: s === 'r' ? -x : x, z, y, yaw, heel, pole: pole ?? V(sign(s) * 0.08, 1, 0.4) }); }
  /** Голень лежит на коврике: x — от середины наружу, z — колено. */
  shin(s, how) { const k = JSON.stringify([s, how.x, how.inward, how.drop]), base = ((this._shin ??= {})[k] ??= shinDown(this.fig, { ...how, z: 0 })), spot = { ...base, K: base.K.clone().setZ(how.z), A: base.A.clone().setZ(base.A.z + how.z) }; (this.spots ??= {})[s] = s === 'r' ? spot : { ...spot, K: flip(spot.K), A: flip(spot.A) }; return kneel(this, s, spot); }
  /** Опора на пятку: x — в мире, up — наклон подошвы к полу. */
  heel(s, { x, z, yaw = 0, up, y = F, pole = Y }) { return this.legTo(s, { ...this.heelOn(s, { x: s === 'r' ? -x : x, z, y, yaw, up }), pole }); }
  /** Нога в воздухе: dir — от тазобедренного сустава к голеностопу, pole — куда смотрит колено, point — вытянут носок, °. */
  air(s, { dir, bend = 4, pole, point = 35 }) {
    const H = this.joint('thigh_' + s), p = H.clone().addScaledVector(dir.clone().normalize(), legSpan(this.fig, bend));
    this.legTo(s, { p, q: new THREE.Quaternion(), pole });
    const a = this.joint('foot_' + s), shin = a.clone().sub(this.joint('shin_' + s)).normalize(), front = pole.clone().addScaledVector(shin, -pole.dot(shin)).normalize();
    return this.legTo(s, { p, pole, q: this.foot(s, front.multiplyScalar(Math.cos(rad(point))).addScaledVector(shin, Math.sin(rad(point))), shin.clone().negate()) });
  }
  /** Согнутая нога в воздухе: куда смотрят бедро и голень (в мире), point — вытянут носок, °. */
  bent(s, { thigh, shin, point = 20 }) {
    const H = this.joint('thigh_' + s), t = thigh.clone().normalize(), n = shin.clone().normalize(), J = (k) => this.rig.joints[this.id(k + '_' + s)].offset.length();
    const p = H.addScaledVector(t, J('shin')).addScaledVector(n, J('foot')), pole = t.clone().addScaledVector(n, -1), front = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
    return this.legTo(s, { p, pole, q: this.foot(s, front.multiplyScalar(Math.cos(rad(point))).addScaledVector(n, Math.sin(rad(point))), n.clone().negate()) });
  }
  /** Поворот стопы: куда смотрит носок и куда — от подошвы к голени. */
  foot(s, toe, up) { return s === 'r' ? footTurn(this.fig, toe, up) : flipQ(footTurn(this.fig, flip(toe), flip(up))); }

  /** Записать позу. */
  done(log, { levels, gear }) {
    const w = this.world(), c = this.com([], w);
    log(`подбор ${this.fitted?.cost.toFixed(1) ?? '—'} [${this.fitted?.more.map((v) => v.toFixed(2)) ?? ''}]; ${this.note.slice(-2).join('; ')}`);
    log(`плечи ${['r', 'l'].map((s) => this.joint('upper_arm_' + s, w).toArray().map(cm).join(' ')).join(' | ')}, таз ${this.hips(w).toArray().map(cm).join(' ')}, колени ${['r', 'l'].map((s) => this.joint('shin_' + s, w).toArray().map(cm).join(' ')).join(' | ')}, центр ${cm(c.x)}:${cm(c.z)}`);
    touches(this, log, 'касания');
    return cycle(this, log, { rhythm: ONE, pose: () => {}, levels, gear: () => gear, warm: false });
  }
}
