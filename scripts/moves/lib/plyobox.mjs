// Прыжки с тумбой: на неё, с неё и через неё, толчок ногой, которая на ней стоит. Любые следы стоп на любой высоте, две ноги или одна.
// Время — от отрыва: t = 0 — толчок закончен. Высоты центра тяжести подбираются по сгибу коленей (weigh из hops2-land.mjs), полёт — парабола (leap).
import { V, lerp, rad, tempo } from './kit.mjs';
import { SIDES, cm } from './body.mjs';
import { G, curve, loop, onBall } from './jumps-air.mjs';
import { dress, planted } from './hands.mjs';
import { seatOn } from './hipmob-seat.mjs';
import { goblet } from './lunge-goblet.mjs';
import { hullOf, nearBox, swingArm, tracks, trunk, under } from './plyo-body.mjs';
import { turned } from './calves3-skater.mjs';
import { weigh } from './hops2-land.mjs';

/** Опора, сдвинутая на d секунд. */
export const later = (p, d) => ({ ...p, on: p.on + d, off: p.off + d, ...Object.fromEntries(['heel', 'pivot'].filter((k) => typeof p[k] === 'function').map((k) => [k, (t) => p[k](t - d)])) });

/** Пятка ноги, которая стоит ниже тумбы: встаёт с носка, перед отрывом поднимается заранее — нога кончается раньше, чем распрямится другая. */
export const light = ({ from, to, land = 22, off = 46, down = 0.2, up = 0.34 }) => {
  const a = curve([[from, land, -land * 4], [from + down, 0, 0]]), b = curve([[to - up, 0, 0], [to - up * 0.36, off * 0.42], [to, off, off * 5]]);
  return (t) => (t < from + down ? a(t) : t > to - up ? b(t) : 0);
};

/** Тумба для снаряда и для проверок: x, z — середина. */
export const crate = ({ top, width, depth, x = 0, z = 0 }) => ({
  gear: { kind: 'stepbox', top, width, depth, at: [x, z] }, solid: { x: [x - width / 2, x + width / 2], y: [0, top], z: [z - depth / 2, z + depth / 2] },
});

/**
 * Круг из двух отражённых половин по H секунд. Опоры и рука — правой стороны на весь круг, левая делает то же на H позже (x опоры — от середины наружу);
 * корпус, x и z центра тяжести — узлы одной половины: наклон вбок, повороты и x в другой меняют знак. both — узлы рук, если обе машут вместе (одна половина).
 */
export function mirrored(H, { plants, arm, both, body, x, z, ...rest }) {
  const T = 2 * H, odd = ['roll', 'twist', 'turn', 'look'].filter((k) => Array.isArray(body[k])), hand = both ? tracks(both, H) : tracks(arm, T);
  const even = tracks(Object.fromEntries(Object.entries(body).filter(([k]) => !odd.includes(k))), H), uneven = tracks(Object.fromEntries(odd.map((k) => [k, turned(body[k], H)])), T);
  return {
    ...rest, T, plants: { r: plants, l: plants.map((p) => later(p.at ? { ...p, at: [-p.at[0], p.at[1]] } : p, H)) },
    body: (t) => ({ ...even(t), ...uneven(t) }), arm: { r: hand, l: (t) => hand(t - H) }, x: curve(turned(x, H), T), z: curve(z, H),
  };
}

/**
 * Весь повтор. T — круг, from — с какого момента начинается показ; S — за сколько секунд до отрыва начинается счёт: в этот момент обе стопы стоят (мах не должен переходить через начало счёта).
 * plants — { r, l }: опоры, как у mover; body(t) — корпус для trunk, arm — { r, l }: руки для swingArm по времени (или arms(t) — своя функция);
 * half — следующий круг повторяет этот, развёрнутый на 180° (head(t) — куда за круг разворачивается тело); path(h, rel) → { y(t), z(t) } — вместо height и z (см. weigh);
 * x(t), z(t) — путь центра тяжести; marks — [{ id, t, leg, knee, y }] — когда и какая нога насколько согнута; height(h) — узлы высоты по найденным значениям (период — circle);
 * hits — моменты касания после полёта; flights — [откуда, куда, сколько секунд] по именам из marks — для журнала; boxes — тумбы (crate) для проверки; gear — снаряды; extra(t) — пути снарядов { tracks, at }.
 */
export function course(fig, log, { b, T, circle = T, S = 0, from = 0, plants, body, arm, arms, x = () => 0, z, marks, height, path, half = false, head = () => 0, hits = [], flights = [], load, phases, levels, gear, boxes = [], extra = () => ({}), meet, rounds, every = 3 }) {
  const full = half ? 2 * T : T, total = phases.reduce((a, p) => a + p.dur, 0);
  if (Math.abs(total - full) > 1e-6) throw new Error(`отрезки вместе ${total.toFixed(3)} с, а круг ${full.toFixed(3)} с`);
  const late = (g) => (t) => g(t - S), list = Object.fromEntries(SIDES.map((s) => [s, (plants[s] ?? plants).map((p) => later(p, S + (p.off + S <= 1e-9 ? T : p.on + S >= T - 1e-9 ? -T : 0))).sort((p, q) => p.on - q.on)]));
  for (const s of SIDES) if (!list[s].some((p) => [0, T].some((t) => p.on <= t + 1e-9 && p.off >= t - 1e-9))) throw new Error(`в начале счёта стопа ${s} в воздухе`);
  const posture = (t) => {
    trunk(b, body(t));
    if (arms) { arms(t); return; }
    swingArm(b, 'l', arm.l(t)); swingArm(b, 'r', arm.r(t));
  };
  b.hipsAt(V(0, 1, 0));
  const wrap = (t) => (((t + S) % full) + full) % full, lateWay = (w) => ({ y: late(w.y), z: late(w.z) }), way = path ?? ((h) => ({ y: curve(height(h), circle), z }));
  const { M, h } = weigh(b, { T, plants: list, posture: late(posture), x: late(x), marks: marks.map((m) => ({ ...m, t: wrap(m.t) % T })), path: (e, rel) => lateWay(way(e, (t) => rel(t + S))), hits: hits.map((t) => wrap(t) % T), load: load && late(load), meet, rounds, warm: true, half, head: late(head) });
  log(`центр тяжести: ${Object.entries(h).map(([k, e]) => `${k} ${cm(e)}`).join(', ')}`);
  for (const [p, q, air] of flights) { const v = (h[q] - h[p]) / air + (G * air) / 2; log(`полёт ${p} — ${q}: отрыв ${v.toFixed(2)} м/с, вверх на ${cm(v * v / (2 * G))} см, касание ${(v - G * air).toFixed(2)} м/с`); }
  const legs = b.patch('legs', /^(thigh|shin|foot|toes)/), rows = [];
  const res = loop(b, log, {
    rhythm: tempo(phases), levels, gear: () => gear,
    pose: (time) => {
      const t = time + from;
      M.solve(wrap(t));
      const near = boxes.length ? Math.min(...boxes.map((e) => nearBox(b.surface(legs), e.solid).m)) : null;
      rows.push(`${time.toFixed(2)} (${(((t % full) + full) % full).toFixed(2)}) x ${cm(b.com(load?.(t)).x)} ${M.text(wrap(t)).slice(5)}${near === null ? '' : ` | до тумбы ${cm(near)}`} | пол ${under(b).toFixed(0)} мм`);
      return extra(t);
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % (Number(process.env.EVERY) || every) === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}

/**
 * Гантель у груди двумя кистями («гоблет»): прижата к ней и наклоняется вместе с ней. Руки подбираются один раз по всему кругу, через каждые 1/60 с.
 * body(t) — корпус для trunk. Возвращает pose(t) — корпус и руки, load() и track() — вес и путь гантели для позы, в которой тело стоит сейчас.
 */
export function chestBell(b, { kg, body, T, step = 1 / 60, c = [-0.1, 0.22] }, log) {
  const C = goblet(b.fig, kg, {}, log), n = Math.round(T / step), table = [], chest = () => b.joint('spine_05'), copy = (a) => ({ ...a, quat: a.quat.clone(), ...(a.fixed ? { fixed: a.fixed.clone() } : {}) });
  const lean = (t) => { const e = body(t), p = rad((e.pitch ?? 0) + (e.spine ?? 0)); return { pole: V(-0.3, -Math.cos(p), -Math.sin(p)), w: V(0, Math.cos(p), Math.sin(p)), off: V(0, c[0] * Math.cos(p) - c[1] * Math.sin(p), c[0] * Math.sin(p) + c[1] * Math.cos(p)) }; };
  dress(b, C);
  let worst = 0, tilt = 0, now = null;
  for (let k = 0; k <= n; k++) {
    const { w, off, pole } = lean((k % n) * step), { q, from } = C.place(w);
    trunk(b, body((k % n) * step));
    if (!k) b.aimAt('r', b.joint('upper_arm_r').add(V(0.1, -0.1, 0.18)), V(-0.3, -1, 0), 0);
    let r, m;
    for (let i = 0; i < (k ? 1 : 4); i++) { m = SIDES.reduce((p, s) => p.add(b.joint('upper_arm_' + s)), V(0, 0, 0)).multiplyScalar(0.5).add(off); r = planted(b, 'r', { p: m.clone().add(from), q, pole, wrist: -40, lim: { hand: [-85, 60], deviation: [-20, 30] } }); b.mirror('r', ['arm']); }
    if (process.env.EVERY && k % 6 === 0) log(`  ${(k * step).toFixed(2)} кисть мимо ${r.error.toFixed(2)} мм, довёрнуто ${r.tilt.toFixed(1)}°, локоть ${b.arm.r.elbow.toFixed(0)}, супинация ${b.arm.r.supination.toFixed(0)}`);
    worst = Math.max(worst, r.error); tilt = Math.max(tilt, r.tilt);
    table[k % n] = { arm: copy(b.arm.r), d: m.sub(chest()), w };
  }
  log(`гантель у груди: кисть мимо не больше чем на ${worst.toFixed(2)} мм, довёрнута до ${tilt.toFixed(1)}°`);
  const mix = (p, q, u) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v?.isQuaternion ? v.clone().slerp(q[k], u) : typeof v === 'number' ? lerp(v, q[k], u) : v]));
  return {
    pose: (t) => {
      const u = (((t % T) + T) % T) / step, i = Math.floor(u + 1e-5), k = Math.max(0, u - i), p = table[i % n], q = table[(i + 1) % n];
      trunk(b, body(t));
      b.arm.r = k < 1e-4 ? copy(p.arm) : mix(p.arm, q.arm, k); b.mirror('r', ['arm']);
      now = { d: p.d.clone().lerp(q.d, k), w: p.w.clone().lerp(q.w, k).normalize() };
    },
    load: () => [[kg / 72, chest().add(now.d)]], track: () => C.track(chest().add(now.d), now.w),
  };
}

/** Высота таза сидя при разном наклоне: seat — опора { top, z: [от, до] }, hips — где таз вдоль z, foot — { x, z, yaw }, pitch(t) — наклон таза, spine — сгиб спины. Возвращает y(наклон). */
export function sitting(b, { top, z, hips, foot, sink = 0.018, leans = [0, 15, 30, 45] }) {
  const o = onBall(b, { x: -foot.x, z: foot.z - hips, yaw: foot.yaw, heel: 0 }), legs = () => { b.legTo('r', { p: o.p, q: o.q, toes: o.q, pole: V(-0.15, 1, 0.4) }); b.mirror('r', ['leg']); };
  return curve(leans.map((pitch) => { trunk(b, { pitch, spine: 4 }); return [pitch, seatOn(b, { top, seat: [z[0] - hips, z[1] - hips], sink }, legs)]; }));
}
