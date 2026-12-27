// Кисти и предплечья: рычаг в опущенной руке, предплечье на опоре, которое только поворачивается, и ритм удержаний.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, spin } from './body.mjs';
import { stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { SOFT } from './gait.mjs';

/** Только с правой стороны. */
export const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [k + '@r', v]));
/** Обычный повтор: цикл начинается наверху — это кадр для картинки. */
export const LIFTS = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }];
/** Удержание: стоит, потом выход из позы и вход обратно. */
export const HOLD = [{ id: 'hold', dur: 4 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }];
/** Дыхание во время удержания: 0…1…0, dur — сколько оно длится; два вдоха за удержание. */
export const breath = (t, dur = 4, times = 2) => (t < dur ? (1 - Math.cos((2 * Math.PI * times * t) / dur)) / 2 : 0);

/** Стойка: стопы на ширине таза, корпус прямой. */
export const STANCE = { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 1, spine: [0, 0, 0, 0, 0], neck: 0 };

/** Свободная рука просто висит. */
export function loose(b, s = 'l') {
  b.fingers[s] = SOFT;
  b.aim(s, { u: V(s === 'r' ? -0.14 : 0.14, -1, 0.03).normalize(), m: V(s === 'r' ? 0.35 : -0.35, 0, 1), bend: 14, twist: -8 });
}

/**
 * Рука опущена вдоль тела, ладонь к бедру; почти прямая рука у этой фигуры согнута на 16°. side, fore — плечо в сторону и вперёд, bend — угол между плечом и предплечьем, °.
 * Кисть стоит так, что отклоняется ровно в плоскости yz: снаряд в ней ходит вперёд-назад, а не вбок. Возвращает руку (Body.hand).
 */
export function armDown(b, { side = 0.17, fore = -0.1, bend = 16.5, palm = X } = {}, log) {
  const u = V(-side, -1, fore).normalize(), m = Z.clone().addScaledVector(u, -u.z).normalize(), f = u.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(m, Math.sin(rad(bend))), axle = V(0, 0, 0);
  Object.assign(b.arm.r, { protraction: 0, elevation: -2 });
  b.aim('r', { u, m, bend, twist: 0 });
  let r;
  for (let i = 0; i < 3; i++) r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u), along(h.wrist.clone().sub(h.elbow).normalize(), f), along(axle.copy(Z).transformDirection(h.m), palm), h.a.deviation * 2], { stiff: 0.2 });
  b.arm.r.deviation = 0;
  const h = b.hand('r');
  log?.(`рука опущена: ошибка ${r.error.toFixed(2)}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, при прямой кисти конец у большого пальца под ${deg(Math.asin(-h.dir.y)).toFixed(0)}° к полу, ${b.text()}`);
  return h;
}

/**
 * Рычаг в опущенной руке: гантель с блинами на одном конце или кувалда. Стоя, работает только кисть: она отклоняется в сторону большого пальца или мизинца.
 * range — [внизу, наверху]: отклонение кисти, ° (плюс — к мизинцу); toe — конец рукояти, где груз: −1 — у большого пальца, 1 — у мизинца; load — [доля веса тела, от кулака до груза, м].
 */
export function lever(fig, log, { b, range, toe, load, rhythm, levels, gear, arm, neck = 0, lean = 1 }) {
  b.neck = {};
  const at0 = V(-0.27, 0.8, toe < 0 ? 0.25 : -0.2);
  stand(b, { ...STANCE, neck, lean, load: [[load[0], at0]] }, log);
  loose(b);
  armDown(b, arm, log);
  const hold = rhythm.phases.find((p) => p.id === 'hold'), rest = [...STANCE.spine];
  const pose = (u, t = 0) => {
    const k = hold ? 0.45 * breath(t, hold.to) : 0;
    b.spine.flexion = rest.map((v, i) => (i > 1 ? v - k : v));
    b.arm.r.deviation = lerp(...range, u);
    const h = b.hand('r');
    return { at: { r: h.hold }, tracks: {} };
  };
  for (const [u, name] of [[0, 'внизу'], [1, 'наверху']]) {
    pose(u);
    const h = b.hand('r'), tip = h.dir.clone().multiplyScalar(toe), end = h.hold.clone().addScaledVector(tip, load[1]);
    log(`${name}: конец с грузом под ${deg(Math.asin(tip.y)).toFixed(0)}° к полу, сам груз ${end.toArray().map(cm).join(' ')}, кулак ${h.hold.toArray().map(cm).join(' ')}`);
  }
  return cycle(b, log, { rhythm, pose, levels, gear: (frames) => gear(b, frames), grips: 'r', warm: false });
}

export { SIDES, X, Y, Z, V, along, at, cm, deg, elbowTo, lerp, rad, round, spin, tempo };
