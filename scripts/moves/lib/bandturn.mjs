// Лента (снаряд band) не должна перескакивать между соседними кадрами: поворачиваться ребром, выходить из другого конца кулака, обходить ногу с другой стороны.
// jumps находит такие кадры, steady закрепляет путь ленты на всё движение (Stop.keep в src/body/gear/bands.ts); где лента не перескакивает, ничего не меняется.
// Вызывают bake.mjs — при каждом расчёте — и scripts/moves/bandturn.mjs.
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';

const V = (...a) => new THREE.Vector3(...a), DEG = 180 / Math.PI, way = (a, b) => b.clone().sub(a).normalize();
const hand = (g) => g && { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) };

/** Где в каждом кадре руки и подвижные опоры: move — готовое движение или extra решателя, count — сколько в нём кадров. */
export const moments = ({ tracks = {}, grip, gripL }, count) => Array.from({ length: count }, (_, i) => ({
  at: Object.fromEntries(Object.entries(tracks).map(([k, l]) => [k, l[i]])), grip: hand(grip?.[i]), gripL: hand(gripL?.[i]),
}));

const WINDOW = 16; // на сколько рёбер вдоль ленты то же место может сдвинуться за кадр
const edge = (rib) => rib[4].clone().sub(rib[0]), tilt = (u, v) => { const a = u.angleTo(v) * DEG; return Math.min(a, 180 - a); }; // лицо и изнанка одинаковы
/**
 * Чем лента B отличается от ленты A кадром раньше: turn — на сколько градусов повёрнуто ребро, shift — на сколько мм сдвинута середина, over — какая доля ленты
 * легла другой стороной; turnAt и shiftAt — где. То же место — ближайшее из рёбер с почти тем же номером; если лента пошла в обратную сторону — просто ближайшее.
 * Быстрая рука уводит ленту вдоль неё самой, и ближайшим оказывается другой её кусок, поэтому ребро сравнивается ещё и с ребром того же номера: берётся меньший поворот.
 */
function change(A, B, loop) {
  const n = A.length, a = V(), b = V(), c = V(), e = V(), f = V(), out = { turn: 0, shift: 0, over: 0, turnAt: null, shiftAt: null };
  /** Куда смотрит лицевая сторона у ребра i: вдоль × поперёк. */
  const side = (R, i) => way(R[loop ? (i + n - 1) % n : Math.max(0, i - 1)][2], R[loop ? (i + 1) % n : Math.min(n - 1, i + 1)][2]).cross(way(R[i][0], R[i][4]));
  const closest = (p, from, to) => {
    let best = Infinity, k0 = 0, t0 = 0;
    for (let j = from; j <= to; j++) {
      if (!loop && (j < 0 || j > n - 2)) continue;
      const k = ((j % n) + n) % n;
      a.copy(A[k][2]); b.copy(A[(k + 1) % n][2]).sub(a); c.copy(p).sub(a);
      const l = b.lengthSq(), t = l ? Math.min(1, Math.max(0, c.dot(b) / l)) : 0, d = c.addScaledVector(b, -t).length();
      if (d < best) { best = d; k0 = k; t0 = t; }
    }
    return { d: best, k: k0, t: t0 };
  };
  B.forEach((rib, i) => {
    const same = closest(rib[2], i - WINDOW, i + WINDOW), any = closest(rib[2], 0, n - 1), { d, k, t } = same.d < any.d + 0.01 ? same : any, p = A[k], q = A[(k + 1) % n];
    e.copy(edge(p)); f.copy(edge(q)); if (e.dot(f) < 0) f.negate();
    e.lerp(f, t); f.copy(edge(rib));
    const turn = Math.min(tilt(e, f), tilt(edge(A[i]), f)), shift = d * 1000;
    if (turn > out.turn) { out.turn = turn; out.turnAt = rib[2]; }
    if (shift > out.shift) { out.shift = shift; out.shiftAt = rib[2]; }
    if (A[i][2].distanceTo(rib[2]) < 0.04 && side(A, i).dot(side(B, i)) < -0.5) out.over += 1 / n;
  });
  return out;
}

/** Кадры, перед которыми лента G перескочила: повернулась или сдвинулась намного сильнее, чем кадром раньше и кадром позже, или легла другой стороной. S — из moments. */
export function jumps(G, S, { turn = 25, mm = 12, times = 2.5 } = {}) {
  const n = S.length, all = S.map((s) => lay(G, s).ribs), d = all.map((B, i) => change(all[(i + n - 1) % n], B, G.loop));
  const near = (i, k) => Math.max(d[(i + n - 1) % n][k], d[(i + 1) % n][k]);
  return d.flatMap((v, i) => {
    const what = [];
    if (v.turn > turn && (v.turn > times * near(i, 'turn') || v.turn > 50)) what.push(`поворот ${v.turn.toFixed(0)}°`);
    if (v.shift > mm && v.shift > times * near(i, 'shift')) what.push(`сдвиг ${v.shift.toFixed(0)} мм`);
    if (!what.length && v.over > 0.25) what.push('легла другой стороной');
    return what.length ? [{ i, ...v, what: what.join(', ') }] : [];
  });
}
/** Скачки словами: время и что случилось. */
export const tell = (list, fps) => list.slice(0, 6).map((v) => `${(v.i / fps).toFixed(2)} с — ${v.what}`).join('; ') + (list.length > 6 ? ` и ещё ${list.length - 6}` : '');

/** Углы по кадрам без скачков на целый period; closed — за повтор угол вернулся к началу, step — самый большой шаг за кадр. */
function unwrap(list, period) {
  const out = [list[0]], next = (from, v) => v + period * Math.round((from - v) / period);
  for (const v of list.slice(1)) out.push(next(out.at(-1), v));
  return { out, closed: Math.abs(next(out.at(-1), list[0]) - list[0]) < 1, step: Math.max(...out.map((v, i) => Math.abs(v - (i ? out[i - 1] : next(v, out.at(-1)))))) };
}

/**
 * Закрепить путь ленты G на всё движение (S — из moments), если она перескакивает. Сначала — конец кулака и сторону обхода, потом — как лежит ребро, пока лента
 * выходит почти вдоль опоры, потом — поворот на каждом участке; что уже закреплено, остаётся. Возвращает { gear, before, left, bent }: gear — лента
 * (та же самая, если она не перескакивала или закрепить её не удалось), before и left — скачки до и после, bent — под каким углом она выходит из закреплённого
 * кулака, когда загнута сильнее всего: 90 — поперёк, больше — назад, мимо кулака.
 */
export function steady(G, S, limits) {
  const before = jumps(G, S, limits);
  if (!before.length) return { gear: G, before, left: before, bent: 0 };
  const count = G.over.length, keep = G.over.map((o) => ({ ...o.keep }));
  const gear = () => ({ ...G, over: G.over.map(({ keep: _, ...o }, k) => (Object.keys(keep[k]).length ? { ...o, keep: { ...keep[k] } } : o)) });
  const look = () => { const g = gear(); return S.map((s) => lay(g, s)); };
  const next = (k) => (k + 1 < count ? k + 1 : G.loop ? 0 : -1), prev = (k) => (k ? k - 1 : G.loop ? count - 1 : -1);
  let L = look();
  const straight = L[0].seats.map((o) => o.half > 0);
  /** У опоры k в кадре l: x — куда лента идёт сквозь неё, ends — откуда пришла и куда ушла. */
  const ways = (l, k) => { const o = l.seats[k], p = l.seats[prev(k)], q = l.seats[next(k)]; return { x: way(o.a, o.b), ends: [p && way(p.b, o.a), q && way(o.b, q.a)] }; };
  const bent = (k) => Math.max(...L.flatMap((l) => { const { x, ends } = ways(l, k); return ends.filter(Boolean).map((t) => t.angleTo(x) * DEG); }));

  // конец кулака и сторона обхода: как в большинстве кадров и как в первом, но не загибаясь назад
  G.over.forEach((_, k) => {
    const name = straight[k] ? 'out' : 'side', free = L.map(({ seats: { [k]: o } }) => (straight[k] ? Math.sign(o.b.clone().sub(o.a).dot(o.x)) : o.side)), plus = free.filter((v) => v > 0).length / free.length;
    if (keep[k][name] || plus === 0 || plus === 1) return;
    const cost = (v) => { keep[k][name] = v; L = look(); return (straight[k] ? Math.max(0, bent(k) - 90) / 30 : 0) + (v > 0 ? 1 - plus : plus) + (v === free[0] ? 0 : 0.2); };
    keep[k][name] = cost(1) < cost(-1) ? 1 : -1;
    L = look();
  });

  // ребро у прямой опоры: само оно поворачивается так, чтобы лента загибалась плашмя, а когда она выходит почти прямо, направление берётся закреплённое
  G.over.forEach((_, k) => {
    if (!straight[k] || keep[k].rib !== undefined) return;
    const flat = (l, e) => { const { x, ends } = ways(l, k); return ends[e]?.clone().cross(x); }, sum = V();
    const both = [0, 1].filter((e) => { const all = L.map((l) => flat(l, e)?.length()); return all[0] !== undefined && Math.min(...all) < 0.32 && Math.max(...all) > 0.3; });
    if (!both.length) return; // всегда загнута или всегда прямая
    for (const e of both) for (const l of L) { const m = flat(l, e), o = l.seats[k], w = V(0, m.dot(o.y), m.dot(o.z)); if (m.length() < 0.5) sum.addScaledVector(w, w.dot(sum) < 0 ? -1 : 1); }
    /** Самый резкий поворот ребра за кадр, если закрепить его так; переворот на пол-оборота не виден, но лучше обойтись без него. */
    const swing = (rib) => {
      keep[k].rib = rib;
      const g = gear(), list = S.map((s) => { const own = lay(g, s).own[k]; return both.map((e) => (e ? own.at(-1) : own[0])).map((r) => r[4].clone().sub(r[0])); });
      return Math.max(...list.flatMap((now, i) => now.map((r, e) => { const v = r.angleTo(list[(i + list.length - 1) % list.length][e]) * DEG; return Math.min(v, 180 - v) + (v > 90 ? 90 : 0); })));
    };
    /** То же с запасом: чтобы и соседние направления были спокойными. */
    const calm = (rib) => Math.max(swing(rib - 15), swing(rib), swing(rib + 15));
    // лучше всего — как лежало бы и так, вдоль местной z; потом — ближе к тому, как лента загибается сама
    const mean = Math.atan2(sum.z, sum.y) * DEG, all = [90, -90, ...Array.from({ length: 24 }, (_, i) => mean + (i % 2 ? 15 : -15) * Math.ceil(i / 2))].map((rib) => ({ rib, v: calm(rib) })), best = Math.min(...all.map((a) => a.v));
    keep[k].rib = Math.round(all.find((a) => a.v < best + 3).rib);
    L = look();
  });

  // поворот на участках — в том порядке, в котором lay раскладывает ленту: от опоры, которую она огибает, к соседям
  const wrap = Math.max(0, straight.indexOf(false)), order = G.loop ? Array.from({ length: count }, (_, i) => (wrap + i) % count) : [...Array.from({ length: count - 1 - wrap }, (_, i) => wrap + i), ...Array.from({ length: wrap }, (_, i) => wrap - 1 - i)];
  order.forEach((k, step) => {
    L = look();
    const turns = L.map((l) => l.turns[k]), last = G.loop && step === count - 1;
    // ребро прямой опоры можно развернуть на пол-оборота, у огибаемой — нельзя; где петля замыкается, на пол-оборота разворачивается выход из последней опоры, но только если участок сам перескакивает
    const period = last ? (straight[k] && unwrap(turns, 360).step > 90 ? 180 : 360) : straight[!G.loop && k < wrap ? k : next(k)] ? 180 : 360;
    const { out, closed } = unwrap(turns, period), low = Math.min(...out), high = Math.max(...out), mid = (low + high) / 2, zero = period * Math.round(mid / period);
    if (keep[k].turn !== undefined || !closed || (low - zero > 10 - period / 2 && high - zero < period / 2 - 10)) return;
    keep[k].turn = Math.round((mid - zero) / 5) * 5;
  });

  const now = gear(), left = jumps(now, S, limits);
  if (left.length >= before.length) return { gear: G, before, left: before, bent: 0 };
  L = look();
  return { gear: now, before, left, bent: Math.max(0, ...keep.map((v, k) => (v.out ? bent(k) : 0))) };
}
/** Что закреплено у ленты, словами. */
export const kept = (G) => G.over.flatMap((o, i) => (o.keep ? [`опора ${i + 1} ${JSON.stringify(o.keep)}`] : [])).join(', ');
