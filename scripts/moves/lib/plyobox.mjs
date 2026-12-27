// Прыжки с тумбой: на неё, с неё и через неё, толчок ногой, которая на ней стоит. Любые следы стоп на любой высоте, две ноги или одна.
// Время — от отрыва: t = 0 — толчок закончен. Высоты центра тяжести подбираются по сгибу коленей (weigh из hops2-land.mjs), полёт — парабола (leap).
import { V, tempo } from './kit.mjs';
import { SIDES, cm } from './body.mjs';
import { G, curve, loop } from './jumps-air.mjs';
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
