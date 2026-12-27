// Пресс сидя: римский стул и тренажёр для наклонов в сторону. Здесь же — где у снаряда валики, упоры и ось: их места снимаются с самой фигуры.
import { V, deg, lerp, round } from './kit.mjs';
import { SIDES, Y, cm, sign, toLine, xyz } from './body.mjs';
import { root } from './solve.mjs';
import { air } from './supine.mjs';
import { lean, turnOf } from './crunches.mjs';

const seatOf = (b) => b.patch('на сиденье', /^(pelvis|thigh)/, (p) => p[1] > 0.6 && p[1] < 1);
/** Сесть: тазобедренные суставы над z = 0, ягодицы и бёдра на высоте top (подушка мягкая: sink). legs() ставит ноги. */
function sit(b, top, legs, sink = 0.014) {
  for (let i = 0; i < 3; i++) { legs(); b.rest(seatOf(b), Y, top, sink); b.hipsAt(V(0, b.hips().y, 0)); }
  return legs();
}
/** Место оси валика радиуса r у кожи: от точки from в сторону dir, пока он не прижмётся на press, м. */
function drumAt(P, from, dir, r, press) {
  let d = 0.2;
  for (let step = 0.02; step > 1e-4; step /= 2) while (d > 0 && toLine(P, V(-0.2, from.y + dir.y * (d - step), from.z + dir.z * (d - step)), V(-0.045, from.y + dir.y * (d - step), from.z + dir.z * (d - step))).gap > r - press) d -= step;
  return [round(from.y + dir.y * d), round(from.z + dir.z * d)];
}

/**
 * Римский стул: стопы держат валики, корпус ходит в тазобедренных суставах. leg — ноги для air, back — углы корпуса к полу [внизу, наверху], °.
 * Возвращает { put(u), gear, angle(u) }.
 */
export function romanSeat(b, { top = 0.74, leg, back, r = 0.05, pad = [-0.13, 0.27] }, log) {
  b.pitch = -45;
  sit(b, top, () => SIDES.map((s) => air(b, s, leg)));
  const w = b.world(), feet = Object.fromEntries(SIDES.map((s) => [s, { p: b.joint('foot_' + s, w), q: turnOf(w[b.id('foot_' + s)]), pole: V(sign(s) * 0.12, 1, 0.4) }])), legs = () => SIDES.map((s) => b.legTo(s, feet[s]));
  const A = b.joint('foot_r', w), down = A.clone().sub(b.joint('shin_r', w)).setX(0).normalize(), front = V(0, down.z, -down.y), P = b.surface(b.patch('у валиков', /^(shin|foot|toes)/), w);
  const upper = drumAt(P, A.clone().addScaledVector(down, -0.035), front, r, 0.008), lower = drumAt(P, A.clone().addScaledVector(down, -0.1), front.clone().negate(), r, 0.008);
  const at = (angle) => root((p) => { b.pitch = p; sit(b, top, legs); return lean(b) - angle; }, -50, -49, 0.02), P0 = back.map(at);
  log?.(`римский стул: таз наклонён от ${P0.map((v) => v.toFixed(0)).join('° до ')}°, сиденье ${cm(top)} см, валики ${upper.map(cm).join(' ')} и ${lower.map(cm).join(' ')}`);
  return { put: (u) => { b.pitch = lerp(...P0, u); return sit(b, top, legs); }, gear: { kind: 'romanchair', seat: [top, ...pad], upper, lower, r } };
}

/**
 * Тренажёр для наклонов в сторону: bend(u) гнёт спину. Ось рычага ставится туда, вокруг чего поворачивается грудь, поэтому упоры едут вместе с плечами.
 * Возвращает { put(u) → { a — угол рычага, радианы }, gear }.
 */
export function flankSeat(b, { top = 0.5, foot, bend, sink = 0.014 }, log) {
  const legs = () => SIDES.map((s) => b.step(s, { ...foot, pole: V(sign(s) * 0.12, 1, 0.2) })), chest = b.id('spine_05'), put = (u) => { bend(u); return sit(b, top, legs, sink); };
  put(0);
  const w0 = b.world(), up0 = V(0, 1, 0).transformDirection(w0[chest]), tilt = (w) => { const v = V(0, 1, 0).transformDirection(w[chest]); return Math.atan2(-v.x, v.y) - Math.atan2(-up0.x, up0.y); }, p0 = V(0, 0, 0).setFromMatrixPosition(w0[chest]);
  const skin = (re, w, y, z, dy, dz, k) => { const P = b.surface(b.patch('упор ' + re.source, re), w); let m = 0; for (let i = 0; i < P.length; i += 3) if (P[i] * k > 0 && Math.abs(P[i + 1] - y) < dy && Math.abs(P[i + 2] - z) < dz) m = Math.max(m, P[i] * k); return m; };
  // где прижаты упоры: у таза — сбоку от тазобедренных суставов, у плеч — на середине дельты
  const hip = b.hips(w0), sh = b.joint('upper_arm_r', w0), HIP = /^(pelvis|thigh)/, ARM = /^(upper_arm|scapula|clavicle)/, yh = hip.y + 0.02, zh = -0.005, yp = sh.y - 0.085, zp = sh.z + 0.035;
  const hips = [round(skin(HIP, w0, yh, zh, 0.075, 0.1, -1) - 0.005), round(yh), zh], pads = [round(skin(ARM, w0, yp, zp, 0.1, 0.07, -1) - 0.005), round(yp), round(zp)];
  const back = (() => { const y = sh.y - 0.13, P = b.surface(b.patch('спина', /^(spine|scapula)/), w0); let z = Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.1 && Math.abs(P[i]) < 0.15) z = Math.min(z, P[i + 2]); return [round(y), round(z + 0.006)]; })();
  // середина поворота груди: точка, которая остаётся на месте
  put(1);
  const w1 = b.world(), a1 = tilt(w1), p1 = V(0, 0, 0).setFromMatrixPosition(w1[chest]), c = Math.cos(a1), s = Math.sin(a1), dx = p1.x - (p0.x * c - p0.y * s), dy = p1.y - (p0.x * s + p0.y * c), k = 2 * (1 - c), axle = [((1 - c) * dy + s * dx) / k, ((1 - c) * dx - s * dy) / k];
  const g = { kind: 'flankmachine', seat: [top, -0.16, 0.24], hips, axle: [round(axle[0]), round(back[1] - 0.12)], pads, back };
  log?.(`тренажёр: рычаг ${deg(a1).toFixed(1)}°, ось на высоте ${cm(axle[0])} см (от середины ${cm(axle[1])}), упоры у таза ${hips.map(cm).join(' ')}, у плеч ${pads.map(cm).join(' ')}, подушка ${back.map(cm).join(' ')}`);
  /** Сколько от упоров до кожи, мм: у правого плеча, у левого и у спины (в осях рычага). */
  const touch = (a, w = b.world()) => {
    const C = Math.cos(-a), S = Math.sin(-a), own = (P, i) => { const x = P[i], y = P[i + 1] - g.axle[0]; return [x * C - y * S, x * S + y * C + g.axle[0], P[i + 2]]; };
    const A = b.surface(b.patch('упор ' + ARM.source, ARM), w), B = b.surface(b.patch('спина', /^(spine|scapula)/), w), out = [0, 0, Infinity];
    for (let i = 0; i < A.length; i += 3) { const [x, y, z] = own(A, i); if (Math.abs(y - pads[1]) < 0.1 && Math.abs(z - pads[2]) < 0.07) { out[0] = Math.max(out[0], -x); out[1] = Math.max(out[1], x); } }
    for (let i = 0; i < B.length; i += 3) { const [x, y, z] = own(B, i); if (Math.abs(x) < 0.15 && Math.abs(y - back[0]) < 0.1) out[2] = Math.min(out[2], z); }
    return [(pads[0] - out[0]) * 1000, (pads[0] - out[1]) * 1000, (out[2] - back[1]) * 1000];
  };
  return { gear: g, touch, put: (u) => { const r = put(u); return { legs: r, a: tilt(b.world()) }; } };
}
export { lean, xyz };
