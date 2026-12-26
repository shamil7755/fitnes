// Ходьба и бег на месте: под человеком едет полотно дорожки или земля. Опорная стопа едет вместе с ним и перекатывается без скольжения,
// таз идёт по своей кривой (в беге в полёте — по параболе), маховая нога повторяет обычные для человека углы.
// Правая нога считается для доли цикла f (0 — касание опоры, цикл — два шага), левая — то же самое, но отражённое и на полцикла позже.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { minimize } from './solve.mjs';

const TAU = Math.PI * 2, G = 9.81;
const wave = (f, at = 0) => Math.cos(TAU * (f - at));
const frac = (f) => ((f % 1) + 1) % 1;

// ---------- кривые ----------
/** Плавная замкнутая кривая через точки [[доля цикла, значение], …]: доли по возрастанию, от 0 до 1. */
export function loop(keys) {
  const n = keys.length, x = keys.map((k) => k[0]), y = keys.map((k) => k[1]), h = x.map((v, i) => (i < n - 1 ? x[i + 1] - v : 1 + x[0] - v));
  const A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n;
    A[i][p] += h[p]; A[i][i] += 2 * (h[p] + h[i]); A[i][q] += h[i];
    A[i][n] = 6 * ((y[q] - y[i]) / h[i] - (y[i] - y[p]) / h[p]);
  }
  for (let c = 0; c < n; c++) for (let r = 0; r < n; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let e = c; e <= n; e++) A[r][e] -= k * A[c][e]; }
  const m = A.map((row, i) => row[n] / row[i]);
  return (f) => {
    const t = frac(f - x[0]) + x[0];
    let i = n - 1;
    while (i > 0 && x[i] > t) i--;
    const q = (i + 1) % n, b = (t - x[i]) / h[i], a = 1 - b;
    return a * y[i] + b * y[q] + ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[q]) * h[i] * h[i] / 6;
  };
}
const slope = (g, f, h = 1e-4) => (g(f + h) - g(f - h)) / (2 * h);

// ---------- стопа ----------
/**
 * Перекат стопы по опоре. Углы — к опоре, ° (носок выше пятки — плюс). at(a, t) — где голеностоп [вдоль, вверх] от того места,
 * где он был над стоящей целиком стопой: a > 0 — стопа катится на пятке, a < 0 — поднимается на носок, t < 0 — отрываются и пальцы.
 */
export function rolling(fig) {
  if (fig._rolling) return fig._rolling;
  const w = fig.pose({}).world, ankle = fig.joint(w, 'foot_r'), ball = fig.joint(w, 'toes_r'), yaw = deg(Math.atan2(ankle.x - ball.x, ball.z - ankle.z)), q = spin(Y, yaw), v = V(0, 0, 0);
  const points = (re, from) => fig.select(re).ids.map((i) => { v.fromArray(fig.rest.P, i * 3).sub(from).applyQuaternion(q); return [v.z, v.y]; });
  const turn = ([z, y], a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [z * c - y * s, z * s + y * c]; };
  // многоугольник катится по прямой: опора переходит с вершины на вершину, и каждая ложится на пол ровно на своём расстоянии от прошлой
  const roll = (P, dir, max = 85, step = 0.25) => {
    const low = (a) => P.reduce((b, p) => { const y = turn(p, a)[1]; return y < b.y ? { y, p } : b; }, { y: Infinity }).p, out = [];
    let c = low(dir * 0.01), s = c[0];
    for (let k = 0; k * step <= max; k++) {
      const n = low(dir * Math.max(0.01, k * step));
      if (n !== c) { s -= dir * Math.hypot(n[0] - c[0], n[1] - c[1]); c = n; }
      const [z, y] = turn(c, dir * k * step);
      out.push([s - z, -y]);
    }
    return (a) => { const x = Math.min(out.length - 1.001, Math.abs(a) / step), i = Math.floor(x); return [0, 1].map((k) => lerp(out[i][k], out[i + 1][k], x - i)); };
  };
  const all = points(/^(foot|toes)_r/, ankle), heel = roll(all, 1), tip = roll(points(/^toes_r/, ball), -1);
  const B = [Math.hypot(ball.x - ankle.x, ball.z - ankle.z), ball.y - ankle.y], sole = heel(0)[1], t0 = tip(0), soft = 0.001;
  return (fig._rolling = {
    yaw, sole, ball: B,
    at(a, t = 0) {
      // подошва у пятки на 3 мм выше, чем у носка: без сглаживания голеностоп «нырял» бы, когда стопа становится целиком
      if (a > 0) { const [z, y] = heel(a); return [z, sole + soft * Math.log(1 + Math.exp((y - sole) / soft))]; }
      const t1 = tip(-t), [z, y] = turn([-B[0], -B[1]], a);
      return [B[0] + t1[0] - t0[0] + z, sole + B[1] + t1[1] - t0[1] + y];
    },
    /** Насколько голеностоп выше самой низкой точки стопы, повёрнутой на a (пальцы разогнуты на e). */
    low: (a, e = 0) => Math.max(...all.map((p) => { const far = p[0] > B[0], u = far && e ? turn([p[0] - B[0], p[1] - B[1]], e).map((x, i) => x + B[i]) : p; return -turn(u, a)[1]; })),
  });
}

// ---------- ноги ----------
/** Длины бедра и голени, полуширина таза. */
const bonesOf = (fig) => { const o = (n) => fig.rig.joints[fig.rig.index.get(n)].offset; return { thigh: o('shin_r').length(), shin: o('foot_r').length(), half: Math.abs(o('thigh_r').x) }; };

/**
 * Подогнать шаг под фигуру. Известно, как стопа касается опоры и уходит с неё; подбираются высота и ход таза и угол отрыва пятки —
 * так, чтобы углы колена, бедра и голеностопа на опоре были ближе всего к обычным (spec.curves).
 * Возвращает leg(f) — правая нога и таз в доле цикла f.
 */
export function solveLegs(fig, spec, log) {
  const roll = rolling(fig), { thigh: l1, shin: l2, half } = bonesOf(fig), full = l1 + l2;
  const { speed, period, duty, track, foot, pelvis, curves } = spec, stride = speed * period, run = duty < 0.5;
  const goal = Object.fromEntries(Object.entries(curves).map(([k, v]) => [k, loop(v)])), fast = (duty - 0.5) / 2; // таз быстрее всего посередине двойной опоры или полёта
  const turnOf = (f) => ({ flexion: pelvis.tilt, side_bend: pelvis.list[0] * wave(f, pelvis.list[1]), rotation: pelvis.turn[0] * wave(f, pelvis.turn[1]) });
  const sway = (f) => -pelvis.sway * wave(f, duty / 2);
  /**
   * Высота таза. Ходьба: волна с двумя подъёмами за цикл. Бег: в полёте — парабола, на опоре — плавная впадина с теми же скоростями по краям;
   * gain — насколько в отрыве таз выше, чем при касании (нога уходит с опоры почти прямой, а встаёт на неё согнутой).
   */
  const flight = (0.5 - duty) * period, stand = duty * period;
  const height = run
    ? (f, [y, dip, skew, gain]) => {
      const x = frac(f * 2) / 2, v0 = G * flight / 2 - gain / flight;
      if (x > duty) { const t = (x - duty) * period; return y + gain + v0 * t - G * t * t / 2; }
      const s = (2 * x) / duty - 1, up = v0 * stand / 2, down = (v0 - G * flight) * stand / 2, u = (s + 1) / 2, h = (a, b, c, d) => a + u * (b + u * (c + u * d));
      const base = y + gain * h(0, 0, 3, -2) + 2 * down * h(0, 1, -2, 1) + 2 * up * h(0, 0, -1, 1), mid = y + gain / 2 + (down - up) / 4;
      return base + (1 - s * s) ** 2 * (y - dip - mid + skew * s);
    }
    : (f, [y, ...h]) => { for (let k = 0; k < h.length; k++) y += h[k] * (k % 2 ? Math.sin : Math.cos)(TAU * f * 2 * (1 + (k >> 1))); return y; };
  const HEIGHT = run ? 4 : 1 + 2 * (pelvis.waves ?? 4);
  /** Угол стопы и пальцев к опоре, пока она на ней стоит. */
  const heelUp = (f, [off, pow, rise]) => {
    if (f < foot.flat) { const s = f / foot.flat; return foot.land * (1 - s) ** 2 * (1 + 2 * s); }
    return f < rise ? 0 : -off * ((f - rise) / (duty - rise)) ** pow;
  };
  const toesUp = (f, tip) => (f < foot.toes ? 0 : -tip * ((f - foot.toes) / (duty - foot.toes)) ** 2);
  /** Сгиб колена при расстоянии L от таза до голеностопа; если ноги не хватает — отрицательный. */
  const bend = (L) => (L < full ? deg(Math.acos((L * L - l1 * l1 - l2 * l2) / (2 * l1 * l2))) : -deg(Math.sqrt(2 * (L - full) * full / (l1 * l2))));
  const hip = (o, x, y, z) => V(-half, 0, 0).applyQuaternion(fig.rig.compose(fig.rig.index.get('pelvis'), o)).add(V(x, y, z));
  const parts = (x) => ({ up: x.slice(0, HEIGHT), z0: x[HEIGHT], drift: x[HEIGHT + 1], heel: x.slice(HEIGHT + 2, HEIGHT + 5), tip: x[HEIGHT + 5] });
  const body = (f, p) => { const o = turnOf(f), at = V(sway(f), height(f, p.up), p.drift * Math.sin(2 * TAU * (f - fast))); return { o, at, hip: hip(o, at.x, at.y, at.z) }; };
  const onGround = (f, p) => {
    const b = body(f, p), a = heelUp(f, p.heel), t = toesUp(f, p.tip), [z, y] = roll.at(a, t), cy = Math.cos(rad(track.yaw)), sy = Math.sin(rad(track.yaw));
    const ankle = V(-track.x - z * sy, y - (spec.sink ?? 0.0015), p.z0 - stride * f + z * cy), dz = ankle.z - b.hip.z, dy = b.hip.y - ankle.y, L = Math.hypot(dz, dy);
    const c = Math.min(L, full), th = deg(Math.atan2(dz, dy) + Math.acos(Math.min(1, (l1 * l1 + c * c - l2 * l2) / (2 * l1 * c)))), k = bend(L);
    return { ...b, ankle, long: Math.hypot(L, ankle.x - b.hip.x), thigh: th, knee: k, ankleBend: a - th + k, a, e: t - a };
  };

  // ---------- подбор ----------
  const N = 26, w = { knee: 1, thigh: 0.4, ankle: 0.35, land: 1, ...spec.weights }, start = spec.start;
  const x0 = [...(run ? [start.height, start.dip, 0, start.gain] : [start.height, -start.bob, 0, ...new Array(HEIGHT - 3).fill(0)]), start.ahead, start.drift, foot.off, foot.power, foot.rise, foot.tip];
  const fit = minimize(x0, (x) => {
    const p = parts(x), e = [];
    for (let i = 0; i <= N; i++) {
      const f = duty * i / N, s = onGround(f, p);
      e.push((s.knee - goal.knee(f)) * w.knee * (i < 3 ? w.land : 1), (s.thigh - goal.thigh(f)) * w.thigh, (s.ankleBend - goal.ankle(f)) * w.ankle, Math.max(0, s.long - full + 0.0007) * 8000);
    }
    const [off, pow, rise] = p.heel;
    e.push((off - foot.off) * 0.4, (pow - foot.power) * 4, (rise - foot.rise) * 100, (p.tip - foot.tip) * 0.3, (p.drift - start.drift) * 1500);
    if (run) e.push((p.up[1] - start.dip) * 1000, p.up[2] * 1500, (p.up[3] - start.gain) * 1000); else for (let k = 2; k < p.up.length; k++) e.push(p.up[k] * 800 * (1 + (k >> 1)));
    return e;
  }, [], { iters: 300, h: 1e-5 });
  const P = parts(fit.x);

  // ---------- мах: обычные углы, подведённые к концам опоры ----------
  // отрыв — без скачка и без излома; касание — без скачка: стопа и в жизни встаёт на опору чуть быстрее, чем та едет
  const near = spec.blend ?? [0.14, 0.12];
  const curve = (key, name) => {
    const d = 1e-4, own = (f) => onGround(f, P)[key], off = own(duty) - goal[name](duty), k = (own(duty) - own(duty - d)) / d - slope(goal[name], duty), land = own(0) - goal[name](0);
    return (f) => { const u = (f - duty) / near[0], v = (1 - f) / near[1]; return goal[name](f) + (u < 1 ? (off * (1 + 2 * u) + k * near[0] * u) * (1 - u) ** 2 : 0) + (v < 1 ? land * (1 + 2 * v) * (1 - v) ** 2 : 0); };
  };
  const swing = { thigh: curve('thigh', 'thigh'), knee: curve('knee', 'knee'), ankle: curve('ankleBend', 'ankle') }, e1 = onGround(duty, P).e;
  const toes = (f) => { // разгиб пальцев: после отрыва расправляются, перед касанием чуть приподняты
    if (f <= duty) return f < foot.flat ? foot.curl * (1 - f / foot.flat) ** 2 : null;
    const u = (f - duty) / (1 - duty), s = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
    return lerp(lerp(e1, foot.loose ?? 4, s(u / 0.45)), foot.curl, s((u - 0.6) / 0.4));
  };
  /** Правая нога и таз: f — доля цикла. air — стопа в воздухе. */
  const leg = (f0) => {
    const f = frac(f0), b = body(f, P);
    let ankle, a, e, knee, thigh;
    const air = f > duty;
    if (!air) { ({ ankle, a, e, knee, thigh } = onGround(f, P)); if (f < foot.flat) e = toes(f); } else {
      thigh = swing.thigh(f); knee = swing.knee(f);
      const shin = thigh - knee, u = (f - duty) / (1 - duty);
      a = shin + swing.ankle(f); e = toes(f);
      const x = (g) => onGround(g, P).ankle.x, d = 1e-4, x0 = x(duty), x1 = x(0), k0 = (x(duty) - x(duty - d)) / d * (1 - duty), k1 = (x(d) - x(0)) / d * (1 - duty);
      // сбоку нога идёт от следа к следу, чуть обходя опорную
      const side = x0 * (1 + 2 * u) * (1 - u) ** 2 + k0 * u * (1 - u) ** 2 + x1 * u * u * (3 - 2 * u) + k1 * u * u * (u - 1) - (track.wide ?? 0) * 16 * u * u * (1 - u) ** 2;
      ankle = V(side, b.hip.y - l1 * Math.cos(rad(thigh)) - l2 * Math.cos(rad(shin)), b.hip.z + l1 * Math.sin(rad(thigh)) + l2 * Math.sin(rad(shin)));
    }
    return { f, air, body: b, ankle, a, e, knee, thigh, low: ankle.y - roll.low(a, e) };
  };
  const all = Array.from({ length: 200 }, (_, i) => leg(i / 200)), lift = all.filter((s) => s.air && s.f > duty + 0.06 && s.f < 0.96), pick = (list, g) => list.reduce((p, s) => (g(s) < g(p) ? s : p)), high = Array.from({ length: 100 }, (_, i) => height(i / 200, P.up));
  const held = all.filter((s) => !s.air), mid = pick(held.filter((s) => s.f > duty * 0.3 && s.f < duty * 0.8), (s) => (run ? -s.knee : s.knee)), up = pick(all, (s) => -s.knee), front = pick(all, (s) => -s.thigh), back = pick(all, (s) => s.thigh), clear = pick(lift, (s) => s.low);
  log?.(`шаг: ${cm(stride)} см за цикл, темп ${(120 / period).toFixed(0)} шагов в минуту, опора ${(duty * period * 1000).toFixed(0)} мс${run ? `, полёт ${(flight * 1000).toFixed(0)} мс` : ''}, таз ходит вверх-вниз на ${cm(Math.max(...high) - Math.min(...high))} см (от ${cm(Math.min(...high))})`);
  log?.(`нога: касание — колено ${leg(0).knee.toFixed(0)}°, стопа ${leg(0).a.toFixed(0)}°, впереди таза на ${cm(leg(0).ankle.z)} см; на опоре колено ${mid.knee.toFixed(0)}°; отрыв — колено ${leg(duty).knee.toFixed(0)}°, стопа ${leg(duty).a.toFixed(0)}°, пальцы ${(leg(duty).a + leg(duty).e).toFixed(0)}°; мах — колено до ${up.knee.toFixed(0)}° (${(up.f * 100).toFixed(0)} %), бедро от ${back.thigh.toFixed(0)} до ${front.thigh.toFixed(0)}°, стопа над опорой не ниже ${cm(clear.low)} см (${(clear.f * 100).toFixed(0)} %), подбор ${Math.sqrt(fit.cost).toFixed(1)}`);
  return { leg, duty, stride, roll, table: () => { for (let i = 0; i <= 40; i++) { const s = leg(i / 40); console.log(`${(i * 2.5).toFixed(1).padStart(5)} % ${s.air ? 'мах  ' : 'опора'} колено ${s.knee.toFixed(1)} / ${goal.knee(s.f).toFixed(1)}, бедро ${s.thigh.toFixed(1)} / ${goal.thigh(s.f).toFixed(1)}, голеностоп ${(s.a - s.thigh + s.knee).toFixed(1)} / ${goal.ankle(s.f).toFixed(1)}, стопа ${s.a.toFixed(1)}, пальцы ${s.e.toFixed(1)}, низ стопы ${(s.low * 1000).toFixed(1)} мм, таз ${cm(s.body.at.y)}`); } } };
}

// ---------- всё тело ----------
/** Углы пальцев: у каждого — основание, середина, кончик; у большого основание ещё отведено и повёрнуто. */
const fingers = (index, middle, ring, little, [f, abduction, rotation, mid, end]) => ({
  ...Object.fromEntries(Object.entries({ index, middle, ring, little }).flatMap(([n, a]) => a.map((flexion, i) => [`${n}_0${i + 1}`, { flexion }]))),
  thumb_01: { flexion: f, abduction, rotation }, thumb_02: { flexion: mid }, thumb_03: { flexion: end },
});
/** Расслабленная кисть при ходьбе: пальцы чуть согнуты, большой — рядом с указательным. */
export const SOFT = fingers([12, 20, 10], [17, 25, 12], [21, 28, 14], [23, 30, 15], [6, -4, 0, 12, 15]);
/** Свободный кулак при беге: большой палец лежит на указательном, ничего не сжато. */
export const FIST = fingers([60, 86, 44], [66, 88, 44], [70, 87, 43], [70, 83, 42], [-10, 13.6, 4.6, 5, 11.5]);

/**
 * Ходьба или бег целиком. spec — WALK, RUN или свои числа в том же виде; ground — высота опоры, from — с какой доли цикла начинается показ,
 * cycles — сколько циклов в повторе, fps — кадров в секунду (движение быстрое, поэтому их больше, чем обычно).
 * arms(f, s) — руки: углы для setArm; у левой руки доля цикла своя. Путь опоры — в tracks.belt: [cos, sin] угла, полный оборот — весь повтор.
 */
export function gait(fig, log, { ground = 0, from = 0, cycles = 1, fps = 60, levels, gear, extra, ...spec }) {
  const L = solveLegs(fig, spec, log), b = new Body(fig), n = Math.round(spec.period * fps), total = n * cycles / fps, { trunk, arms, hands = SOFT, pelvis } = spec;
  if (Math.abs(n / fps - spec.period) > 1e-6) throw new Error(`цикл ${spec.period} с не делится на кадры`);
  for (const s of SIDES) b.fingers[s] = hands;
  const pose = (f) => {
    const at = { r: L.leg(f), l: L.leg(f + 0.5) }, { o, at: hips } = at.r.body, turn = trunk.turn[0] * wave(f, trunk.turn[1]) - o.rotation, bend = trunk.bend * o.side_bend - o.side_bend;
    b.pelvis = o;
    b.spine = { flexion: trunk.spine, rotation: turn / 5, side_bend: bend / 5 };
    // голова смотрит прямо: шея отыгрывает поворот и наклон корпуса
    const lean = o.flexion + [trunk.spine].flat().reduce((s, v) => s + v, 0) * (Array.isArray(trunk.spine) ? 1 : 5);
    b.neck = { flexion: (trunk.look - lean) / 3, rotation: -(o.rotation + turn) / 3, side_bend: -(o.side_bend + bend) / 3 };
    for (const s of SIDES) b.setArm(s, arms(frac(f + (s === 'r' ? 0 : 0.5)), s));
    b.hipsAt(V(hips.x, hips.y + ground, hips.z));
    for (const s of SIDES) {
      const g = at[s], yaw = spec.track.yaw, base = spin(Y, L.roll.yaw - yaw), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), axis = Y.clone().cross(dir).normalize(), up = (a) => new THREE.Quaternion().setFromAxisAngle(axis, rad(-a)).multiply(base);
      const p = V(g.ankle.x, g.ankle.y + ground, g.ankle.z), q = up(g.a), toes = up(g.a + g.e), knee = V(-Math.sin(rad(yaw * 0.6)), 0, Math.cos(rad(yaw * 0.6))), left = s === 'l';
      const { miss } = b.legTo(s, { p: left ? flip(p) : p, q: left ? flipQ(q) : q, toes: left ? flipQ(toes) : toes, pole: left ? flip(knee) : knee });
      if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм в ${(g.f * 100).toFixed(0)} %`);
    }
    return at;
  };
  const rhythm = { total, phases: [{ id: 'hold', from: 0, to: round(total) }], u: () => 1 };
  const { frames, tracks } = b.repeat(rhythm, (t, i) => { const a = TAU * i / (n * cycles); pose(from + i / n); return { tracks: { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] } }; }, { fps, log });
  const loopLength = L.stride * cycles;
  check(fig, { frames, fps, ground, speed: spec.speed, n }, log);
  return { frames, tempo: rhythm, body: b, legs: L, pose, extra: { fps, tracks: { belt: tracks.belt, ...extra?.tracks }, levels, gear: gear(round(loopLength), frames, b) } };
}

/** Едет ли опорная стопа вместе с полотном и не уходит ли в него: в кадрах и посередине между ними (так их соединяет приложение). */
function check(fig, { frames, fps, ground, speed, n }, log) {
  const part = fig.select(/^(foot|toes)_r/), rig = fig.rig, count = part.ids.length, move = speed / fps;
  const at = (i) => fig.surface(frames[i % n].world, part).P;
  const between = (i) => { const a = frames[i % n], c = frames[(i + 1) % n]; return fig.surface(rig.world(a.q.map((q, k) => q.clone().slerp(c.q[k], 0.5)), a.shift.clone().lerp(c.shift, 0.5)), part).P; };
  const start = new Map();
  let slip = 0, deep = 0, mid = 0, half = 0;
  for (let i = 0; i < 2 * n; i++) {
    const P = at(i);
    for (let v = 0; v < count; v++) {
      const y = P[v * 3 + 1] - ground, z = P[v * 3 + 2] + move * i, x = P[v * 3];
      deep = Math.min(deep, y);
      if (y > 0.0005) { start.delete(v); continue; } // точка оторвалась
      const s = start.get(v);
      if (!s) start.set(v, [x, z]); else slip = Math.max(slip, Math.hypot(x - s[0], z - s[1]));
    }
    if (i < n) {
      const M = between(i), Q = at(i + 1);
      for (let v = 0; v < count; v++) {
        const y = M[v * 3 + 1] - ground;
        mid = Math.min(mid, y);
        if (P[v * 3 + 1] - ground < 0.0005 && Q[v * 3 + 1] - ground < 0.0005) half = Math.max(half, Math.abs(M[v * 3 + 2] - (P[v * 3 + 2] + Q[v * 3 + 2]) / 2));
      }
    }
  }
  log(`стопа на опоре: скользит до ${(slip * 1000).toFixed(1)} мм за всё касание, утоплена до ${(-deep * 1000).toFixed(1)} мм; между кадрами — сдвиг до ${(half * 1000).toFixed(1)} мм, утоплена до ${(-mid * 1000).toFixed(1)} мм`);
}

// ---------- готовые шаги ----------
/*
 * Числа шага (spec). Правая нога, углы в градусах, доли — от цикла (0 — касание опоры, цикл — два шага).
 *   speed — скорость опоры, м/с; period — секунд на цикл, целое число кадров; duty — сколько цикла стопа стоит на опоре: меньше 0.5 — бег с полётом;
 *   track — след: x — от середины до стопы, м, yaw — носок наружу, wide — насколько мах обходит опорную ногу, м;
 *   foot — land — наклон стопы при касании (плюс — на пятку), flat — когда она легла целиком, rise — когда отрывается пятка, off — наклон в отрыве, power — насколько
 *     поздно и резко он набирается, toes и tip — когда и насколько поднимаются пальцы, curl — разгиб пальцев перед касанием;
 *   pelvis — tilt — наклон вперёд, turn и list — поворот и перекос [размах, доля цикла], sway — перенос над опорной ногой, м, waves — волн в ходе таза вверх-вниз;
 *   start — откуда начинает подбор: height — высота таза, bob или dip — насколько он ходит, gain — насколько в отрыве он выше, чем при касании, ahead — стопа впереди таза;
 *   trunk — spine — сгиб позвоночника, turn — поворот плеч, bend — доля перекоса таза, которую повторяет корпус, look — наклон головы;
 *   weights — что важнее при подборе (land — колено в первое мгновение опоры), curves — обычные углы [доля, °]: к ним подбирается опора, по ним идёт мах.
 * Новый шаг проще всего получить из готового: gait(fig, log, { ...RUN, speed: 4, … }); .legs.table() печатает, что вышло, рядом с обычными углами.
 */
/** Быстрая ходьба. Углы — как у взрослого человека: бедро — к отвесу, колено — сгиб, голеностоп — носок на себя с плюсом. */
export const WALK = {
  speed: 5 / 3.6, period: 31 / 30, duty: 0.6,
  track: { x: 0.062, yaw: 6, wide: 0.026 },
  foot: { land: 23, flat: 0.09, rise: 0.31, off: 68, power: 2.5, toes: 0.5, tip: 40, curl: 12 },
  pelvis: { tilt: 3, turn: [6, 0], list: [4, 0.17], sway: 0.02, waves: 3 },
  start: { height: 0.855, bob: 0.02, ahead: 0.32, drift: 0.008 },
  trunk: { spine: [0, 0, 0, 0, 0], turn: [-5, 0], bend: 0.1, look: 2 },
  hands: SOFT,
  weights: { land: 3 },
  // рука идёт навстречу ноге: впереди она, когда впереди другая нога
  arms: (f) => ({ flexion: -3 + 20 * wave(f, 0.52), abduction: 9, rotation: -8, elbow: 24 + 11 * wave(f, 0.56), supination: -72, hand: 4, deviation: 0, protraction: 3 * wave(f, 0.52), elevation: -2 }),
  curves: {
    knee: [[0, 9], [0.05, 14.5], [0.1, 18.5], [0.15, 18.5], [0.2, 15.5], [0.25, 11.5], [0.3, 8.5], [0.35, 7], [0.4, 7], [0.45, 9], [0.5, 13.5], [0.55, 23], [0.6, 38], [0.65, 53], [0.7, 62.5], [0.73, 64.5], [0.78, 60], [0.83, 47.5], [0.88, 30.5], [0.93, 15], [0.97, 9]],
    thigh: [[0, 25], [0.05, 24], [0.1, 21.5], [0.15, 17.5], [0.2, 12], [0.25, 6.5], [0.3, 1], [0.35, -5], [0.4, -10], [0.45, -15], [0.5, -18.5], [0.55, -18], [0.6, -11.5], [0.65, -2], [0.7, 8.5], [0.75, 18.5], [0.8, 25.5], [0.85, 29], [0.9, 29.7], [0.95, 28.5]],
    ankle: [[0, 0], [0.05, -6], [0.08, -7], [0.12, -3], [0.2, 3], [0.3, 7], [0.4, 10.5], [0.46, 11.5], [0.5, 9], [0.55, -2], [0.6, -16], [0.63, -19], [0.7, -7], [0.76, 2], [0.82, 6], [0.88, 5.5], [0.93, 3]],
  },
};
/** Лёгкий бег: касание под собой на середину стопы, колено на опоре мягко сгибается, пятка маховой ноги поднимается к ягодице. */
export const RUN = {
  speed: 9.5 / 3.6, period: 22 / 30, duty: 0.35,
  track: { x: 0.052, yaw: 4, wide: 0.036 },
  foot: { land: 5, flat: 0.045, rise: 0.12, off: 62, power: 2, toes: 0.28, tip: 35, curl: 8 },
  pelvis: { tilt: 5, turn: [6, -0.12], list: [4, 0.14], sway: 0.01 },
  start: { height: 0.865, dip: 0.043, gain: 0.012, ahead: 0.14, drift: 0.003 },
  trunk: { spine: [0, 0, 0, 0, 0], turn: [-9, -0.18], bend: 0.1, look: 3 },
  hands: FIST,
  arms: (f) => ({ flexion: -17 + 27 * wave(f, 0.3), abduction: 12, rotation: -18, elbow: 90 + 7 * wave(f, 0.3), supination: -86, hand: 0, deviation: 0, protraction: 5 * wave(f, 0.3), elevation: -2 }),
  weights: { ankle: 0.25, land: 2 },
  curves: {
    knee: [[0, 12], [0.05, 28], [0.1, 38], [0.15, 43], [0.2, 41.5], [0.25, 33], [0.3, 21.5], [0.35, 17.5], [0.4, 28], [0.46, 50], [0.52, 73], [0.58, 91], [0.64, 98], [0.7, 95], [0.76, 80], [0.82, 57], [0.88, 33], [0.94, 16.5], [0.97, 12]],
    thigh: [[0, 15], [0.05, 17], [0.1, 14], [0.15, 8], [0.2, 0], [0.25, -9], [0.3, -17], [0.35, -21.5], [0.4, -21.5], [0.46, -16], [0.52, -6], [0.58, 7], [0.64, 19.5], [0.7, 29.5], [0.76, 35.5], [0.82, 36.5], [0.88, 31], [0.94, 21.5]],
    ankle: [[0, 0], [0.05, 10], [0.1, 18], [0.15, 21], [0.2, 18.5], [0.25, 7], [0.3, -9], [0.35, -21], [0.4, -20], [0.46, -14], [0.55, -7], [0.65, -1], [0.75, 4], [0.85, 4], [0.94, 2]],
  },
};
