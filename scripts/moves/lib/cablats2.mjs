// Пуловеры и тяги на блоке: прямые руки ведут рукоять по дуге, тяга одной рукой от ролика впереди, посадка у нижнего блока и лёжа грудью на скамье.
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { SIDES, X, cm, toLine } from './body.mjs';
import { sit, square } from './base.mjs';
import { barEnd, shortest } from './cable.mjs';
import { elbows } from './elbow.mjs';
import { OVER } from './hang.mjs';
import { axisOf, curve, press, row, trunk } from './row.mjs';
import { chestOn, toesBehind } from './rows-chest.mjs';
import { LATS, R, fromTop, right, toWheel } from './cablats1.mjs';
import { strand } from './cablats1-more.mjs';

/** Прямые руки: бицепс не работает, помогает длинная головка трицепса. */
export const STRAIGHT = { ...LATS, biceps_brachii_long: 0, biceps_brachii_short: 0, brachialis: 0, triceps_long: 0.4 };
/** Повтор начинается с вытянутых рук: это кадр для картинки. */
export const fromFar = ({ touch: low = 0.35, up = 1.6, top = 0.4, down = 2.2 } = {}) => tempo([{ id: 'touch', dur: low }, { id: 'up', dur: up }, { id: 'top', dur: top }, { id: 'down', dur: down }]);
/** Одна сторона человека и вся его середина: right() ставит «справа» каждой мышце, а пресс и поясница работают с обеих. */
export const oneSide = (levels, both = {}) => ({ ...right(levels), ...both });

/**
 * Пуловер: почти прямые руки ведут гриф или канат по дуге к бёдрам. from и to — угол рук [в начале, у бёдер]: 0 — отвесно вниз, 90 — вперёд, 180 — вверх, °;
 * bend — сгиб между плечом и предплечьем [в начале, у бёдер]: меньше 17° сустав не разгибается, и движение начинает дрожать;
 * side — насколько руки расходятся в стороны [в начале, у бёдер], half — кисть от середины грифа (у каната его нет), elevation — плечи [в начале, у бёдер].
 */
export function arcDown(b, log, { C, from, to, side, bend = [20, 18], half = null, twist = [-90, -90], wrist = -4, elevation = [0, 0], protraction = [0, 0], rhythm = fromFar(), levels = STRAIGHT, gear = [], near }) {
  const end = C.hold === 'rope' ? (h) => strand(C, h).end : (h) => barEnd(C, h.hold);
  return elbows(b.fig, log, {
    b, rhythm, levels, grips: 'r', near,
    arm: (k) => {
      const a = rad(lerp(from, to, k)), u = V(lerp(side[0], side[1], k), -Math.cos(a), Math.sin(a)).normalize();
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: lerp(elevation[0], elevation[1], k), protraction: lerp(protraction[0], protraction[1], k) });
      return { u, m: square(u, V(0, Math.sin(a), Math.cos(a))), bend: lerp(bend[0], bend[1], k), twist: lerp(twist[0], twist[1], k), wrist, ...(half ? { axis: OVER, half } : {}) };
    },
    gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => end(body.hand('r', f.world)))) }, ...gear],
  });
}

/** Направление рукояти поперёк троса d: a — ладонь, °: 0 — вниз, 90 — к середине тела, 180 — вверх; tilt — конец у мизинца отклонён от ролика. */
export function palm(a, d, tilt = 0) {
  const x = X.clone().addScaledVector(d, -d.x).normalize(), n = x.clone().cross(d);
  return x.multiplyScalar(-Math.cos(rad(a))).addScaledVector(n, Math.sin(rad(a))).addScaledVector(d, -tilt).normalize();
}

/**
 * Где рукоять в конце тяги, чтобы запястье не заламывалось: плечо смотрит вдоль dir (от сустава sh к локтю), предплечье — вдоль троса к ролику wheel;
 * lift — на сколько ° кисть выше этой линии.
 */
export function endAt(wheel, sh, dir, lift = 0) {
  const el = sh.clone().addScaledVector(dir.clone().normalize(), 0.2708), p = el.clone();
  for (let i = 0; i < 8; i++) { const c = toWheel(wheel, p); p.copy(el).addScaledVector(c.applyAxisAngle(X, rad(-lift)), 0.33); }
  return p;
}

/**
 * Тяга правой рукой от ролика впереди: рука вытянута вдоль троса, потом рукоять идёт к корпусу. S — откуда трос (onColumn);
 * near(sh, T) — рукоять у корпуса: sh — плечевой сустав, T — ось корпуса (axisOf), оба в конце тяги; turn — ладонь [вытянута, у корпуса] (см. palm);
 * bow — на сколько путь выгнут [вбок, вверх, вперёд], м. body(u) — поза и свободная рука.
 */
export function oneRow(b, log, { S, near: spot, turn, tilt = 0.12, bow = [0, 0, 0], half = 0.5, body, straight = 10, twist = -40, wrist = [0, 0], pole, protraction = [16, -16], elevation = [2, -4], rhythm = fromTop(), levels = right(LATS), gear = [], lim }) {
  const { wheel } = S;
  body?.(1);
  const near = spot(b.joint('upper_arm_r'), axisOf(b));
  body?.(0);
  const sh = b.joint('upper_arm_r'), out = toWheel(wheel, sh), far = sh.clone().addScaledVector(out, 0.56);
  log(`трос: на вытянутой руке ${deg(Math.asin(out.y)).toFixed(0)}° к полу, у корпуса ${deg(Math.asin(toWheel(wheel, near).y)).toFixed(0)}°; до ролика ${cm(wheel.distanceTo(far))} см`);
  const res = row(b, log, {
    one: true, grips: 'r', straight, far, out, body, twist, wrist, pole, protraction, elevation, rhythm, levels, lim,
    path: (v, from) => { const m = from.clone().lerp(near, half).add(V(...bow)), p = curve(from, m, near, v); return { p, axis: palm(lerp(turn[0], turn[1], v), toWheel(wheel, p), tilt * v) }; },
    gear: (frames) => [S.gear(b, frames), ...gear],
  });
  // насколько трос и предплечье идут не по одной линии: от этого заламывается запястье
  const f = res.frames[0].world, h = b.hand('r', f);
  log(`у корпуса: предплечье и трос расходятся на ${deg(h.wrist.clone().sub(h.elbow).normalize().angleTo(toWheel(wheel, h.hold))).toFixed(0)}°, до корпуса от рукояти ${cm(toLine(b.surface(trunk(b), f), h.hold.clone().addScaledVector(h.dir, -0.07), h.hold.clone().addScaledVector(h.dir, 0.07)).gap)} см`);
  return res;
}

/** Нижний блок со скамьёй и упорами для стоп — как у обычной тяги сидя. */
export const LOW = { kind: 'column', z: 1.38, pulley: 0.62, r: R }, SEAT = { kind: 'rowbench', top: 0.42, z: 0, plate: [0.215, 0.8, 62], to: LOW.z };
/** Сесть у нижнего блока: стопы на упорах. top — на какой высоте сидят, plate — упоры. */
export function atLow(b, log, { top = SEAT.top, lean = 0, spine = [0, 0, -1, -1, 0], neck = 0, seat = [-0.25, 0.2], plate: [y, z, tip] = SEAT.plate }) { return sit(b, { top, z: 0, lean, spine, neck, feet: { x: 0.13, z, y, yaw: 6, tip }, seat }, log); }

/** Скамья под грудь, развёрнутая к человеку верхним краем (как у тяги гантелей лёжа). */
export const PRONE = { top: 0.41, width: 0.27, thick: 0.07, back: 0.88, seat: 0.36, rise: 4 };
/** Лечь грудью на скамью, ноги по сторонам сиденья, носки в полу. Возвращает верхний край и направления подушки: d — вдоль неё вверх, n — от неё. */
export function prone(b, log, bench, { over, spine = [0, -1, -1, -1, 0], neck = [-5, -5, -5], sink = 0.008, feet = { x: 0.33, yaw: 14, heel: 44, knee: 5 } }) {
  const a = rad(bench.tilt), edge = V(0, bench.top + bench.back * Math.sin(a), bench.back * Math.cos(a)), way = chestOn(b, { edge, slope: bench.tilt, width: bench.width, length: bench.back }, { over, spine, neck, sink }, log);
  toesBehind(b, feet, log);
  return { ...way, edge, gear: { ...bench, kind: 'curlincline', z: 0, turned: true } };
}

/** Подвести рукоять к корпусу спереди: k — место от плеч (0) до таза (1), gap — от её оси до кожи. */
export function against(b, k, gap) { const T = axisOf(b); return press(b, trunk(b), T.point(k).addScaledVector(T.front, 0.3), T.front.clone().negate(), gap); }
/** Стойка со штангой-рукоятью: досчитать длину троса. */
export const barOn = (C, b) => (frames) => ({ ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) });
export { round };
