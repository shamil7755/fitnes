// Раскатка мячом: мяч зажат между телом и опорой (стена, пол, стол), тело едет вдоль неё, а мяч катится вдвое медленнее и не скользит.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, Y, cm, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';

/** Радиус мяча и на сколько он вдавлен в кожу, м. */
export const R = 0.0325, SOFT = 0.007;

/**
 * Ход раскатки: steps — [[id, секунды, [куда…]], …]. Числа между остановками меняются плавно; где они не меняются — остановка, там дышат:
 * air(t) — вдох, от 0 до 1, по одному вдоху примерно на 3 с.
 */
export function route(steps) {
  let from = 0, was = steps.at(-1)[2];
  const list = steps.map(([id, dur, to]) => { const p = { id, from: round(from), to: round(from += dur), a: was, b: to }; was = to; return p; }), total = round(from);
  const find = (t) => { const x = ((t % total) + total) % total; return [list.find((p) => x < p.to) ?? list.at(-1), x]; };
  return {
    total, u: () => 1, phases: list.map(({ id, from: a, to }) => ({ id, from: a, to })),
    at(t) { const [p, x] = find(t), k = s5((x - p.from) / (p.to - p.from)); return p.a.map((v, i) => v + (p.b[i] - v) * k); },
    air(t) { const [p, x] = find(t); if (p.a.some((v, i) => v !== p.b[i])) return 0; const d = p.to - p.from; return (1 - Math.cos((2 * Math.PI * Math.max(1, Math.round(d / 3)) * (x - p.from)) / d)) / 2; },
  };
}

/** Место на коже: ближайшая к точке near (поза покоя) вершина участка on и кожа вокруг неё не дальше wide. at — её номер в участке. */
export function spotOn(b, near, { on = /./, wide = 0.1 } = {}) {
  const { P } = b.fig.rest, all = b.fig.select(on, (p) => Math.hypot(p[0] - near[0], p[1] - near[1], p[2] - near[2]) < wide + 0.03, 0.3);
  let best = Infinity, id = 0;
  for (const v of all.ids) { const d = Math.hypot(P[v * 3] - near[0], P[v * 3 + 1] - near[1], P[v * 3 + 2] - near[2]); if (d < best) { best = d; id = v; } }
  const c = [P[id * 3], P[id * 3 + 1], P[id * 3 + 2]], part = b.fig.select(on, (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < wide, 0.3);
  return { part, at: part.ids.indexOf(id), rest: c };
}
const pointOf = (P, i) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);

/** На сколько сдвинуть кожу P вдоль n (от опоры к телу), чтобы мяч с серединой c вдавился в неё на soft; у самых близких точек берётся среднее — так путь плавный. */
export function push(P, c, n, r, soft, even = 0.0003) {
  const k = r - soft, list = [];
  let top = -Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] - c.x, y = P[i + 1] - c.y, z = P[i + 2] - c.z, d = x * n.x + y * n.y + z * n.z, e = x * x + y * y + z * z - d * d;
    if (e < k * k) { const v = Math.sqrt(k * k - e) - d; list.push(v); if (v > top) top = v; }
  }
  if (!list.length) throw new Error('мяч не под кожей');
  let sum = 0, w = 0;
  for (const v of list) { const q = Math.exp((v - top) / even); sum += q * v; w += q; }
  return sum / w;
}

/** Катится без скольжения: повороты мяча вдоль пути середины list (замкнутого и пройденного туда и обратно); n — от опоры к мячу. */
export function rolls(list, n, r) {
  const q = new THREE.Quaternion(), out = [];
  for (let i = 0; i < list.length; i++) {
    if (i) { const d = list[i].clone().sub(list[i - 1]), l = d.length(); if (l > 1e-7) q.premultiply(new THREE.Quaternion().setFromAxisAngle(n.clone().cross(d).normalize(), l / r)); }
    out.push(q.clone().normalize());
  }
  // малая невязка круга раскладывается по всему кругу
  const d = list[0].clone().sub(list.at(-1)), last = q.clone();
  if (d.length() > 1e-7) last.premultiply(new THREE.Quaternion().setFromAxisAngle(n.clone().cross(d).normalize(), d.length() / r));
  const back = last.invert();
  return out.map((v, i) => v.premultiply(new THREE.Quaternion().slerp(back, (i + 1) / list.length)));
}
export const seven = (p, q) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
/** Знаки соседних поворотов одинаковые: приложение идёт между кадрами коротким путём. */
export const signed = (list) => list.map((q, i) => { if (i && q.dot(list[i - 1]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); return q; });
/** Ровнее по кругу: среднее по соседним кадрам. */
export const calm = (a, n = 2) => a.map((_, i) => { let s = 0; for (let k = -n; k <= n; k++) s += a[(i + k + a.length) % a.length]; return s / (2 * n + 1); });

/**
 * Мяч катится между кожей и опорой n·p = plane (n — от опоры к телу); с half — два мяча в одном носке, axis — от правого к левому.
 * way — route, spots — места мячей на коже (поза покоя, см. spotOn). place(s, air, d) ставит всё тело по числам way; d — насколько оно поднято над опорой: оно подбирается так,
 * чтобы мяч вдавился в кожу на soft (число или функция от чисел way). gain — на сколько подвинуть d, если кожу надо поднять на 1. Середина пути (все числа — нули) — мяч точно под выбранным местом.
 * Кожа над мячом проехала x — мяч проехал x / 2: он катится, а не скользит; share 0 — мяч стоит, кожа поворачивается на нём.
 * after(s, air) — то, что от мяча не зависит (руки, свободная нога): ставится последним, только в готовых кадрах. Возвращает { N, road, show(i), tracks(i), keys } — кадры по 1/15 с.
 */
export function pressed(b, { n, plane = 0, way, spots, place, after = null, r = R, soft = SOFT, start = 0.12, gain = 1, half = 0, axis = null, share = 0.5, iters = 8, even = 2 }) {
  const A = spots.map((s) => spotOn(b, s.near, s)), N = Math.round(way.total * 15), flat = (p) => p.clone().addScaledVector(n, plane - p.dot(n)), press = typeof soft === 'function' ? soft : () => soft;
  const middle = (P) => A.reduce((m, a, i) => m.add(pointOf(P[i], a.at)), V(0, 0, 0)).divideScalar(A.length);
  const need = (P, c, sink) => (half ? [-1, 1].map((k, i) => push(P[i], c.clone().addScaledVector(axis, k * half), n, r, sink)) : [push(P[0], c, n, r, sink)]);
  let d = start, zero = null;
  const touch = (s, air, centre, times = iters) => {
    let P;
    for (let i = 0; i < times; i++) {
      place(s, air, d);
      const w = b.world(); P = A.map((a) => b.surface(a.part, w));
      const k = need(P, centre(P), press(s)), more = k.reduce((x, v) => x + v, 0) / k.length;
      d += more * gain;
      if (Math.abs(more) < 2e-5) break;
    }
    return centre(P);
  };
  const rest = way.at(0).map(() => 0), c0 = touch(rest, 0, (P) => flat(middle(P)).addScaledVector(n, r - 0.0005), 40);
  place(rest, 0, d);
  { const w = b.world(); zero = flat(middle(A.map((a) => b.surface(a.part, w)))); }
  const ball = (P) => c0.clone().add(flat(middle(P)).sub(zero).multiplyScalar(share));
  const road = Array.from({ length: N }, (_, i) => { const s = way.at(i / 15), air = way.air(i / 15), c = touch(s, air, ball); return { s, air, c, d }; });
  const flatD = calm(road.map((k) => k.d), even), turn = signed(rolls(road.map((k) => k.c), n, r));
  return {
    N, road, d: flatD, show: (i) => { const o = place(road[i].s, road[i].air, flatD[i]); after?.(road[i].s, road[i].air); return o; }, tracks: (i) => ({ [half ? 'sock' : 'ball']: seven(road[i].c, turn[i]) }),
    /** Кадры, с которых начинаются отрезки: для записи в журнал. */
    keys: way.phases.map((p) => ({ id: p.id, i: Math.round(p.from * 15) % N, t: p.from })),
  };
}
/** Повтор из кадров pressed. Перед ним — конец круга: рука, которая ищет своё место шагами, приходит к первому кадру оттуда же, откуда и к последнему. */
export const play = (b, log, way, M, { levels, gear }) => { for (let i = M.N - 12; i < M.N; i++) M.show(i); return cycle(b, log, { rhythm: way, pose: (_, time) => { const i = Math.round(time * 15) % M.N; M.show(i); return { tracks: M.tracks(i) }; }, levels, gear: () => gear, warm: false }); };

/** Стопы для стены face: середина между ними — в out от стены и в along вдоль неё, half — половина расстояния между голеностопами; split — на сколько правая стопа впереди левой. */
export function feetAt(face, { out, along = 0, half = 0.11, yaw = 8, split = 0 }) {
  const n = V(Math.sin(rad(face)), 0, Math.cos(rad(face))), c = Y.clone().cross(n).multiplyScalar(along).addScaledVector(n, out);
  return { r: { x: half - c.x, z: c.z + split / 2, yaw }, l: { x: half + c.x, z: c.z - split / 2, yaw } };
}

const PARTS = { спина: /^(spine|scapula|clavicle)/, таз: /^(pelvis|thigh)/, голова: /^(head|neck)/, 'рука r': /^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb)\w*_r$/, 'рука l': /^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb)\w*_l$/, голени: /^(shin|foot|toes)/ };

/**
 * Стоя у стены: мяч зажат между ней и телом, стопы не сходят с места, ноги чуть приседают и везут тело вдоль стены.
 * face — где стена: 0 — за спиной, 90 — справа, 180 — перед лицом; стена проходит через начало координат. spot — место мяча на коже (поза покоя), см. spotOn;
 * hips — [вдоль стены, высота] таза в середине пути; way — route: [вдоль стены, вверх, ещё числа…]; shape(b, s, air) ставит корпус, шею и свободные руки;
 * hands(b, s, air) — руки с опорой (после того как тело встало); feet — для Body.steps (см. feetAt).
 */
export function atWall(fig, log, { face = 0, spot, hips, way, shape, hands = null, feet, levels, r = R, soft = SOFT, wall = {}, off = 0, prep = null }) {
  const b = new Body(fig), n = V(Math.sin(rad(face)), 0, Math.cos(rad(face))), t = Y.clone().cross(n);
  prep?.(b);
  const place = (s, air, d) => {
    shape(b, s, air);
    const h = b.hips(); b.shift.add(t.clone().multiplyScalar(hips[0] + s[0]).addScaledVector(Y, hips[1] + s[1]).addScaledVector(n, d)).sub(h);
    const l = b.steps(feet);
    hands?.(b, s, air);
    return l;
  };
  const M = pressed(b, { n, way, spots: [spot], place, r, soft });
  for (const { id, i, t: at } of M.keys) {
    const l = M.show(i), w = b.world(), gaps = Object.entries(PARTS).map(([name, re]) => `${name} ${(b.gap(b.patch('к стене ' + name, re), n, 0, w) * 1000).toFixed(0)}`);
    log(`${id} ${at.toFixed(1)} с: колени ${l.map((k) => `${k.knee.toFixed(0)}°${k.miss > 0.5 ? ` НЕ ДОСТАЁТ ${k.miss.toFixed(0)}` : ''}`).join(' и ')}, таз ${xyz(b.hips())}, мяч ${xyz(M.road[i].c)}, центр тяжести ${cm(b.com().dot(n))} от стены, до стены, мм: ${gaps.join(', ')}`);
  }
  return play(b, log, way, M, { levels, gear: [{ kind: 'mfrball', r }, { kind: 'wall', x: round(t.x * off), z: round(t.z * off), turn: round(deg(Math.atan2(n.x, -n.z)), 10), width: 0.9, height: 1.9, ...wall }] });
}
export { SIDES, V, Y, rad, deg };
