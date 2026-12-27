// Плие, релеве, выпад и перегибы: обе стопы на полу, таз ходит отвесно, спина длинная. Человек у станка — AtBarre из barre1.mjs, здесь — обе ноги вместе и рука, которая ведёт дугу.
import { V, deg, lerp, rad } from './kit.mjs';
import { curve, foot, legLength, onBall } from './jumps-air.mjs';
import { AtBarre, DANCE_HAND, FIRST, dir, soft } from './barre1.mjs';
import { Body, X } from './body.mjs';
import { into } from './stretch2-skin.mjs';

const BALL = 0.14; // от голеностопа до подушечки по полу, м

/**
 * Обе стопы стоят в позиции place: таз на высоте y (или колени согнуты на knee °), пятки подняты на heel °, колени смотрят на out ° наружу, центр тяжести — на over м вперёд от середины.
 * Возвращает { l, w } — левая и правая нога.
 */
export function onFeet(b, place, { y = null, knee = null, heel = 0, out = place.yaw, over }) {
  const pole = V(-Math.sin(rad(out)), 0, Math.cos(rad(out)));
  let l, w;
  for (let i = 0; i < 14; i++) {
    for (let k = 0; k < (y === null ? 2 : 1); k++) {
      const h = b.hips(); b.shift.x -= h.x;
      if (y !== null) b.shift.y += y - h.y;
      else { const a = onBall(b, { ...place, heel }).p, j = b.joint('thigh_r'), L = legLength(b, knee); b.shift.y += a.y + Math.sqrt(Math.max(0, L * L - (j.x - a.x) ** 2 - (j.z - a.z) ** 2)) - j.y; }
    }
    l = foot(b, 'l', { ...place, heel, pole }); w = foot(b, 'r', { ...place, heel, pole });
    const d = over - b.com().z;
    if (Math.abs(d) < 1e-5) break;
    b.shift.z += d;
  }
  return { l, w };
}

export class Plie extends AtBarre {
  /** place — где стоят обе стопы (как FIRST); flat и high — над чем держится тело на всей стопе и на подушечках: м вперёд от свода и от самих подушечек; остальное — как у AtBarre. */
  constructor(fig, log, { place = FIRST, flat = 0.02, high = 0, ...more } = {}) {
    super(fig, log, { left: place, right: place, hips: [0, -0.005], ...more });
    this.place = place; this.level = 0;
    this.flat = this.b.arch(place) + flat; this.high = place.z + Math.cos(rad(place.yaw)) * BALL + high;
  }
  /** Где должен быть центр тяжести, когда пятки подняты на heel °. */
  over(heel) { return lerp(this.flat, this.high, soft(heel / 24)); }
  /** Встать или присесть, тело — над стопами; что можно задать — см. onFeet. */
  sit({ heel = 0, over = this.over(heel), ...how }) { return { ...onFeet(this.b, this.place, { ...how, heel, over }), heel, y: this.b.hips().y }; }
  /** Насколько голень наклонена вперёд к стопе, °: 0 — под прямым углом, минус — носок вытянут. */
  ankle(heel, s = 'r') {
    const { b, place } = this, v = b.joint('shin_' + s).sub(b.joint('foot_' + s)), k = s === 'r' ? -1 : 1;
    return deg(Math.atan2(v.x * k * Math.sin(rad(place.yaw)) + v.z * Math.cos(rad(place.yaw)), v.y)) - heel;
  }
  /**
   * Пятки в глубоком плие: они стоят на полу, пока голеностопу есть куда сгибаться (most °), и только потом отрываются. Возвращает y → подъём пятки.
   * low, high — самое низкое и самое высокое положение таза; body() ставит корпус и руки.
   */
  heels({ low, high, most = 39, blur = 1.8, n = 40 }) {
    const free = (x) => (x > 40 * blur ? x : blur * Math.log1p(Math.exp(x / blur))), list = [];
    for (let i = 0; i <= n; i++) {
      const y = lerp(low, high, i / n);
      let a = 0, z = 62;
      for (let k = 0; k < 16; k++) { const m = (a + z) / 2; this.sit({ y, heel: m }); if (free(this.ankle(0) - most) > m) a = m; else z = m; }
      list.push([y, (a + z) / 2]);
    }
    for (const p of list) if (p[1] < 0.25) p[1] = 0;
    return curve(list);
  }
  say2(name, r) {
    const { b, log } = this, p = (n) => b.joint(n).toArray().map((v) => (v * 100).toFixed(1)).join(' '), K = b.joint('shin_r'), H = b.joint('thigh_r'), A = b.joint('foot_r'), c = b.com();
    log(`${name}: таз ${(b.hips().y * 100).toFixed(1)} / ${(b.hips().z * 100).toFixed(1)}, колено ${r.w.knee.toFixed(0)}°, пятки ${r.heel.toFixed(0)}°, голеностоп ${this.ankle(r.heel).toFixed(0)}°, бедро ниже горизонта на ${deg(Math.asin((H.y - K.y) / H.distanceTo(K))).toFixed(0)}°, колено ${p('shin_r')} (наружу от бедра ${deg(Math.atan2(H.x - K.x, K.z - H.z)).toFixed(0)}°, от голеностопа ${deg(Math.atan2(A.x - K.x, K.z - A.z)).toFixed(0)}°), голеностоп ${p('foot_r')}, центр тяжести ${(c.x * 100).toFixed(1)} ${(c.z * 100).toFixed(1)}${r.w.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.w.miss.toFixed(0)}` : ''}`);
  }
}

/**
 * Широкий выпад у станка: правая стопа впереди стоит целиком, левая сзади — на подушечке, левая кисть лежит на перекладине.
 * front и rear — места стоп, как FIRST (z — вдоль), heel — насколько поднята задняя пятка, °.
 */
export class Lunge extends AtBarre {
  constructor(fig, log, { front, rear, heel, ...more }) { super(fig, log, more); Object.assign(this, { front, rear, heel, level: 0 }); }
  /** Таз на высоте y, центр тяжести — на доле weight пути от задней подушечки до середины передней стопы. */
  drop({ y, weight = 0.62, heel = this.heel }) {
    const { b, front, rear } = this, from = rear.z + BALL, to = b.arch(front), over = lerp(from, to, weight);
    let l, w;
    for (let i = 0; i < 14; i++) {
      const h = b.hips(); b.shift.x -= h.x; b.shift.y += y - h.y;
      l = foot(b, 'l', { ...rear, heel }); w = foot(b, 'r', front);
      const d = over - b.com().z;
      if (Math.abs(d) < 1e-5) break;
      b.shift.z += d;
    }
    return { l, w };
  }
}

/** Человек без станка: стопы в первой позиции, ноги прямые, корпус наклоняется от бёдер, обе руки одинаковые и движутся вместе с грудью. */
export class Centre {
  constructor(fig, log, { place = FIRST, flat = 0.02 } = {}) { const b = new Body(fig, { grip: DANCE_HAND }); Object.assign(this, { b, fig, log, place, over: b.arch(place) + flat }); }
  /** pitch — наклон таза, spine и neck — как у Body, arm — положение правой руки относительно груди (как для port). */
  set({ pitch = 0, spine = [0, 0, 0, 0, 0], neck = {}, arm, knee = 3 }) {
    const { b, place, over } = this, lean = rad(pitch + spine.reduce((x, v) => x + v, 0)), { u, m, bend, twist, hand, protraction, elevation } = posed(arm);
    b.pitch = pitch; b.spine = { flexion: spine }; b.neck = neck;
    Object.assign(b.arm.r, { protraction, elevation });
    b.aim('r', { u: u.applyAxisAngle(X, lean), m: m.applyAxisAngle(X, lean), bend, twist });
    b.arm.r.hand = hand;
    b.mirror('r', ['arm']);
    return onFeet(b, place, { knee, over });
  }
}

/**
 * Насколько отвести носок от опорной ноги, чтобы рабочая стопа только прикасалась к ней. pose(q, gap) ставит позу, knots — доли пути, где это меряется; deep — насколько стопа вдавливается, мм;
 * from — доля пути, до которой отступа нет: стопа ещё стоит на полу. Возвращает q → отступ, м.
 */
export function lightly(d, pose, knots, { gap = 0.008, deep = 4, from = null } = {}) {
  const { b, log } = d, leg = b.patch('опорная нога', /^(thigh|shin|foot)(_ease\d)?_l$/), list = knots.map((q) => {
    let g = gap, mm;
    for (let i = 0; i < 5; i++) { pose(q, g); mm = Math.min(into(b, d.sole, leg).mm, into(b, leg, d.sole).mm); if (mm > -deep - 0.5) break; g += (-mm - deep) / 1000; }
    log(`доля ${q}: носок в ${(g * 1000).toFixed(0)} мм от ноги, стопа ${mm > 90 ? 'далеко' : `${mm.toFixed(1)} мм`}`);
    return [q, g];
  });
  if (from !== null) list.unshift([from, 0]);
  return list.length > 1 ? curve(list) : () => list[0][1];
}

// ---------- рука ----------
/** Положения правой руки: внизу перед собой, перед грудью, в стороне. up и out — плечо: ° от отвеса и куда (0 — вперёд, 90 — в сторону). */
export const LOW = { up: 33, out: 40, m: [0.92, 0.06, 0.42], bend: 50, twist: 80, hand: 0, protraction: 5, elevation: -3 };
export const FRONT = { up: 54, out: 32, m: [1, 0.12, 0.35], bend: 60, twist: 78, hand: 0, protraction: 6, elevation: -3 };
export const OPEN = { up: 75, out: 87, m: [0.25, 0.26, 1], bend: 21, twist: 86, hand: 0, protraction: 2, elevation: -3 };
const flat = (a) => [a.up, a.out, ...a.m, a.bend, a.twist, a.hand, a.protraction, a.elevation];
const posed = (a) => { const [up, out, x, y, z, bend, twist, hand, protraction, elevation] = Array.isArray(a) ? a : flat(a); return { u: dir(up, out), m: V(x, y, z), bend, twist, hand, protraction, elevation }; };
/** Между двумя положениями руки. */
export const blend = (a, b, k) => { const p = Array.isArray(a) ? a : flat(a), q = Array.isArray(b) ? b : flat(b); return p.map((v, i) => lerp(v, q[i], k)); };
/** Рука плавно проходит через положения [[время, положение], …], повторяясь через period с. Возвращает t → описание для AtBarre.arm. */
export function port(points, period) {
  const tracks = flat(points[0][1]).map((_, i) => curve(points.map(([t, a]) => [t, flat(a)[i]]), period));
  return (t) => posed(tracks.map((f) => f(t)));
}
