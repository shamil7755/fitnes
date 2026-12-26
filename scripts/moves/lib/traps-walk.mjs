// Ходьба на месте: пол едет назад, как на дорожке, опорная стопа стоит на нём и едет вместе с ним.
// Шаг: пятка касается пола → стопа ложится целиком → пятка поднимается, опора на носок → нога переносится вперёд.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { cycle } from './cycle.mjs';

/** Плавная кривая: значения, скорости и ускорения на концах заданы. */
const smooth5 = (x, [p0, v0, a0], [p1, v1, a1]) => {
  const x2 = x * x, x3 = x2 * x, x4 = x3 * x, x5 = x4 * x;
  return p0 * (1 - 10 * x3 + 15 * x4 - 6 * x5) + v0 * (x - 6 * x3 + 8 * x4 - 3 * x5) + a0 * (0.5 * x2 - 1.5 * x3 + 1.5 * x4 - 0.5 * x5)
    + p1 * (10 * x3 - 15 * x4 + 6 * x5) + v1 * (-4 * x3 + 7 * x4 - 3 * x5) + a1 * (0.5 * x3 - x4 + 0.5 * x5);
};
const mod1 = (x) => x - Math.floor(x);

/** Как стопа перекатывается: голеностоп над полом и насколько он сдвинут вдоль стопы от места, где она стоит целиком. Угол — в градусах. */
function rolling(fig) {
  if (fig._rolling) return fig._rolling;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r').sub(a), part = fig.select(/^(foot|toes)_r/), yaw = deg(Math.atan2(-t.x, t.z)), q = spin(Y, yaw);
  const pts = part.ids.map((i) => V(...fig.rest.P.subarray(i * 3, i * 3 + 3)).sub(a).applyQuaternion(q)).map((p) => [p.y, p.z]);
  const low = (up) => { const c = Math.cos(rad(up)), s = Math.sin(rad(up)); let y = Infinity, z = 0; for (const [py, pz] of pts) { const k = py * c + pz * s; if (k < y) { y = k; z = pz * c - py * s; } } return { y: -y, z }; };
  // пятка: перекат без скольжения — стопа всё время поворачивается вокруг точки, которой касается пола
  const table = [{ y: low(0).y, d: 0 }], STEP = 0.25;
  for (let i = 1; i <= 140; i++) {
    const was = low((i - 0.5) * STEP), now = low(i * STEP), turn = rad(STEP);
    table.push({ y: now.y, d: table[i - 1].d - was.y * turn });
  }
  const T = t.clone().applyQuaternion(q), lift = table[0].y;
  return (fig._rolling = {
    yaw, lift,
    /** Носок поднят на up °, опора на пятку. */
    heel: (up) => { const x = up / STEP, i = Math.min(table.length - 2, Math.floor(x)), k = x - i; return { y: lerp(table[i].y, table[i + 1].y, k), d: lerp(table[i].d, table[i + 1].d, k) }; },
    /** Пятка поднята на up °: поворот вокруг основания пальцев, сами пальцы лежат на полу. */
    toe: (up) => { const c = Math.cos(rad(up)), s = Math.sin(rad(up)); return { y: lift + T.y - (T.y * c - T.z * s), d: T.z - (T.y * s + T.z * c) }; },
  });
}

/**
 * Походка: где стопа и таз в долю цикла f (0 — правая пятка коснулась пола, 1 — прошло два шага).
 * step — длина шага, м; duty — какую часть цикла стопа на полу; floor — высота пола; width — стопа от середины; yaw — носок наружу, °; ahead — в какую долю цикла опорная стопа проходит под тазом;
 * heel — носок поднят, когда пятка касается пола, °; flat — к какой доле цикла стопа легла; off — когда пятка отрывается; toe — насколько она поднята, когда нога уходит вперёд, °, rise — насколько плавно начинается подъём; clear — на сколько выше пронести стопу над полом, м.
 */
export function gait(fig, { step, duty = 0.6, floor = 0, width = 0.07, yaw = 6, ahead = 0.245, heel = 15, flat = 0.1, off = 0.42, toe = 34, rise = 1.65, clear = 0.025, sink = 0.002 }) {
  const R = rolling(fig), way = step * 2, dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), side = Y.clone().cross(dir).normalize(), rest = spin(Y, R.yaw - yaw);
  /** Наклон стопы на полу: плюс — носок вверх. */
  const tilt = (f) => (f < flat ? heel * (1 - f / flat) ** 2 : f < off ? 0 : -toe * ((f - off) / (duty - off)) ** rise);
  const ground = (f) => { const a = tilt(f), c = a > 0 ? R.heel(a) : R.toe(-a); return { d: c.d - way * (f - ahead) / dir.z, y: floor + c.y - sink, tilt: a, ext: a > 0 ? a * 0.7 : -a }; };
  // перенос: место, скорость и ускорение на концах — те же, что у стопы на полу (по точкам через 0,01 цикла: перекат посчитан по граням подошвы, мельче — уже дрожь)
  const ends = (k) => {
    const e = 0.01, L = 1 - duty, at = (f) => ground(f)[k];
    const [a, b, c] = [at(duty), at(duty - e), at(duty - 2 * e)], [p, q, r] = [at(0), at(e), at(2 * e)];
    return [[a, ((3 * a - 4 * b + c) / (2 * e)) * L, ((a - 2 * b + c) / e ** 2) * L * L], [p, ((-3 * p + 4 * q - r) / (2 * e)) * L, ((p - 2 * q + r) / e ** 2) * L * L]];
  };
  const D = ends('d'), H = ends('y'), slope = -toe * rise / (duty - off) * (1 - duty);
  const air = (f) => {
    const x = (f - duty) / (1 - duty), a = smooth5(x, [-toe, slope, -4 * slope], [heel, 0, 0]);
    return { d: smooth5(x, D[0], D[1]), y: smooth5(x, H[0], H[1]) + clear * 28.94 * x * x * (1 - x) ** 3, tilt: a, ext: smooth5(Math.min(1, x / 0.6), [toe, slope * -0.6, 0], [heel * 0.7, 0, 0]) };
  };
  /** Правая стопа: голеностоп p, поворот стопы q и пальцев toes. */
  return (f, s = 'r') => {
    const k = mod1(f), { d, y, tilt: a, ext } = k <= duty ? ground(k) : air(k), turn = (up) => new THREE.Quaternion().setFromAxisAngle(side, rad(-up)).multiply(rest);
    const p = V(-width, 0, 0).addScaledVector(dir, d).setY(y), q = turn(a), toes = turn(a + ext);
    return { down: k <= duty, tilt: a, ...(s === 'r' ? { p, q, toes, pole: dir.clone() } : { p: flip(p), q: flipQ(q), toes: flipQ(toes), pole: flip(dir) }) };
  };
}

/** Насколько уехал пол — для дорожки (tracks.way): поворот вокруг x, полный оборот — одна метка. Так счёт не прыгает на стыке повтора. */
export const wayTrack = (moved, mark) => { const a = Math.PI * moved / mark; return [0, 0, 0, round(Math.sin(a), 1e6), 0, 0, round(Math.cos(a), 1e6)]; };

/**
 * Ходьба: strides двойных шагов в повторе, каждый — period секунд; walk — походка (см. gait), first — с какой доли цикла начинать.
 * hip — высота таза, bob — на сколько он поднимается и опускается, sway — вбок, turn и drop — поворот и наклон таза, °; всё это гасит спина: плечи смотрят вперёд и стоят ровно.
 * arms(b, f, t) ставит руки → { at, tracks }.
 */
export function stroll(b, log, { walk, period, strides, first = 0, hip, bob = 0.0075, sway = 0.016, turn = 4, drop = 2, lean = 2, spine = [0, 0, 0, 0, 0], neck = 0, breath = 0.4, arms, mark, rhythm, levels, gear, grips = 'rl' }) {
  const foot = gait(b.fig, walk), wave = (f) => Math.sin(2 * Math.PI * f), seen = { miss: 0, knee: [] };
  const pose = (_, t) => {
    const f = first + t / period, mid = ((walk.duty ?? 0.6) - 0.5) / 2, r = turn * wave(f + 0.25), l = drop * wave(f + 0.05), air = breath * wave(t / rhythm.total);
    b.pitch = lean;
    b.pelvis = { rotation: r, side_bend: l };
    b.spine = { flexion: spine.map((v, i) => v - (i > 1 ? air / 3 : 0)), rotation: -r * 1.15 / 5, side_bend: -l / 5 };
    b.neck = { flexion: neck, rotation: r * 0.05 };
    b.hipsAt(V(-sway * wave(f - mid), hip - bob * Math.cos(4 * Math.PI * (f - mid)), 0)); // ниже всего — когда на полу обе стопы
    for (const s of SIDES) { const k = foot(s === 'r' ? f : f + 0.5, s), { knee, miss } = b.legTo(s, k); seen.miss = Math.max(seen.miss, miss); if (s === 'r') seen.knee.push([mod1(f), knee]); }
    const out = arms(b, f, t) ?? {};
    return { ...out, tracks: { ...out.tracks, way: wayTrack(walk.step * 2 * (t / period), mark) } };
  };
  const res = cycle(b, log, { rhythm, levels, gear, grips, pose });
  const knees = [...new Map(seen.knee.map(([f, k]) => [f.toFixed(2), k])).entries()].sort((p, q) => p[0] - q[0]);
  log(`шаг ${cm(walk.step)} см за ${(period / 2).toFixed(2)} с, колено по циклу: ${knees.map(([f, k]) => `${f} ${k.toFixed(0)}°`).join(', ')}${seen.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${seen.miss.toFixed(0)} мм` : ''}`);
  underfoot(b, log, res, { walk, period, first, foot });
  return res;
}

/** Проверка: стопы не проваливаются сквозь пол, в переносе проходят над ним, а опорная не скользит. */
function underfoot(b, log, { frames }, { walk, period, first, foot }) {
  const floor = walk.floor ?? 0, part = b.patch('sole_r', /^(foot|toes)_r/), n = Math.round(period * 15);
  let low = Infinity, near = Infinity, slip = 0, was = null;
  for (let i = 0; i <= n; i++) {
    const { world } = frames[i % frames.length], f = mod1(first + i / n), P = b.surface(part, world), y = Math.min(...Array.from({ length: P.length / 3 }, (_, k) => P[k * 3 + 1])) - floor;
    low = Math.min(low, y);
    const k = foot(f);
    if (!k.down) near = Math.min(near, y);
    // основание пальцев неподвижно относительно пола, пока стопа стоит
    const t = b.joint('toes_r', world), z = t.z + walk.step * 2 * f, stands = f >= (walk.flat ?? 0.1) - 1e-6 && f <= (walk.duty ?? 0.6) + 1e-6;
    if (stands && was) slip = Math.max(slip, Math.abs(z - was));
    was = stands ? z : null;
  }
  log(`стопа: ниже пола до ${(-low * 1000).toFixed(1)} мм, в переносе не ближе ${(near * 1000).toFixed(1)} мм, скольжение опорной ${(slip * 1000).toFixed(2)} мм за кадр`);
}
