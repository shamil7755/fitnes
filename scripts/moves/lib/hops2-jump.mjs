// Прыжки вверх на месте на двух ногах: с махом рук, со штангой на спине, подскок с быстрым подседом.
// Отсчёт времени — от отрыва: t = 0 — стопы оторвались, air — полёт, потом приземление, стойка, новый подсед и в конце круга снова отрыв.
import { V, deg, rad, tempo } from './kit.mjs';
import { cm, flip, flipQ } from './body.mjs';
import { G, balance, curve, foot, leap, loop, onBall } from './jumps-air.mjs';
import { hullOf, tracks, trunk, under } from './plyo-body.mjs';
import { clamped } from './walks-drill.mjs';

export const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1 };
export const CALVES = { gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, soleus: 0.7 };
const E = 1 / 1000;

/** Груз, который едет вместе с телом: где он, спрашивается заново при каждом расчёте центра тяжести. share — доля от массы тела. */
export const riding = (share, at) => ({ *[Symbol.iterator]() { yield [share, at()]; } });

/** Пятка на опоре: приземление на носок (land), потом вся стопа, перед отрывом — снова на носок (off). from и to — касание и отрыв, down и up — за сколько секунд. */
export const heels = ({ land, off, down = 0.14, up = 0.14, from, to }) => {
  const a = curve([[from, land, -land * 14], [from + down * 0.5, land * 0.14, -land * 2], [from + down, 0, 0]]), b = curve([[to - up, 0, 0], [to, off, off * 15]]);
  return (t) => (t < from + down ? a(t) : t > to - up ? b(t) : 0);
};

/** Нога углами: где голеностоп от тазобедренного сустава, если бедро наклонено вперёд на thigh ° от отвеса, колено согнуто на knee °, стопа в x от сустава наружу. */
export const lengths = (b) => ['shin_r', 'foot_r'].map((n) => b.rig.joints[b.rig.index.get(n)].offset.length());
export function anglesOf(b, s) {
  const [l1, l2] = lengths(b), w = b.world(), v = b.joint('foot_' + s, w).sub(b.joint('thigh_' + s, w)), L = Math.min(Math.hypot(v.y, v.z), l1 + l2 - 1e-5);
  return { x: s === 'r' ? -v.x : v.x, thigh: deg(Math.atan2(v.z, -v.y) + Math.acos((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), knee: deg(Math.acos((L * L - l1 * l1 - l2 * l2) / (2 * l1 * l2))) };
}
/** Поставить ногу s по углам: a — наклон стопы (носок вниз — плюс), e — насколько пальцы разогнуты относительно неё. */
export function byAngles(b, s, { x, thigh, knee, a, e = 4, yaw = 6 }) {
  const [l1, l2] = lengths(b), k = s === 'r' ? -1 : 1, H = b.joint('thigh_' + s), th = rad(thigh), sh = rad(thigh - knee), base = onBall(b, { x: 0, z: 0, yaw, heel: 0 }), side = (q) => (s === 'r' ? q : flipQ(q));
  const u = -l1 * Math.cos(th) - l2 * Math.cos(sh), f = l1 * Math.sin(th) + l2 * Math.sin(sh), n = Math.hypot(u, f), most = l1 + l2 - 0.0015, v = V(k * x, u, f);
  if (v.length() > most) v.multiplyScalar(most / v.length());
  return { ...b.legTo(s, { p: H.add(v), q: side(base.tip(a)), toes: side(base.tip(a - e)), pole: V(k * Math.sin(rad(yaw)), f / n, -u / n) }), heel: a };
}

/**
 * Прыжок целиком. T — круг, air — полёт, from — с какой секунды полёта начинается показ; stance — стопы { x, yaw }, z — центр тяжести вдоль: число или узлы;
 * at — когда: { low, stand, rest, dip } — низ приземления, встал, начал подсед, низ подседа (можно добавить свои моменты под любыми именами); knee — сгиб колен в эти моменты и { off, land };
 * hard — ускорение тела вверх в самом низу приземления и подседа, м/с²; body — узлы корпуса для trunk; arms(t) — руки; heel(t) — пятка;
 * fly — ноги в полёте: [[доля полёта, бедро вперёд, колено, носок вниз], …], или lift — стопы только отрываются от пола на столько метров и встают туда же; keep и meet — какая доля скорости суставов остаётся сразу после отрыва и есть перед касанием: стопа в прыжке останавливается о пол, а не в воздухе;
 * load — груз, едущий с телом (riding); extra(t) — пути снарядов { tracks, at }; phases — отрезки для подписей.
 */
export function vertical(fig, log, { b, T, air, from, stance, z = 0.07, at, knee, hard = [9, 9], body, arms = () => {}, heel, fly = [], lift = 0, keep = 0.5, meet = 0.2, load, extra = () => ({}), phases, levels, gear = () => [], grips = '' }) {
  const pose = tracks(body, T), zs = Array.isArray(z) ? curve(z, T) : () => z, posture = (t) => { trunk(b, pose(t)); arms(t); }, both = (put) => { const r = put(); b.mirror('r', ['leg']); return r; };
  let y = () => 1;
  const com = (t) => V(0, y(t), zs(t));
  const stand = (t) => { posture(t); return balance(b, com(t), () => both(() => ({ ...foot(b, 'r', { z: 0, ...stance, heel: heel(t) }), heel: heel(t) })), { load }); };
  /** Высота центра тяжести (вместе с грузом), при которой колени согнуты на k °. */
  const level = (t, k) => {
    const was = y;
    let lo = 0.4, hi = 1.5;
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; y = () => m; if (stand(t).knee > k) lo = m; else hi = m; }
    y = was;
    return (lo + hi) / 2;
  };
  b.hipsAt(V(0, 0.8, 0));
  const h = Object.fromEntries(Object.entries({ off: T, land: air, ...at }).filter(([k]) => knee[k] !== undefined).map(([k, t]) => [k, level(t, knee[k])]));
  const up = (h.land - h.off) / air + (G * air) / 2;
  log(`центр тяжести: ${Object.entries(h).map(([k, v]) => `${k} ${cm(v)}`).join(', ')}; отрыв ${up.toFixed(2)} м/с, вверх на ${cm(Math.max(0, up) ** 2 / (2 * G))} см, касание ${(up - G * air).toFixed(2)} м/с`);
  const flat = { low: [0, hard[0]], settle: [0], stay: [0], stand: [0], rest: [0], top: [0], dip: [0, hard[1]] };
  y = curve([...leap(0, air, h.off, h.land), ...Object.entries(at).map(([k, t]) => [t, h[k] ?? h.stand, ...(flat[k] ?? [])])], T);
  // полёт: углы продолжают те, с какими стопа оторвалась, и приходят к тем, с какими она встанет
  const now = (t) => { const r = stand(t); return { ...anglesOf(b, 'r'), a: heel(t), miss: r.miss }; }, A = now(T - 1e-6), A0 = now(T - E), B = now(air), B1 = now(air + E), way = {};
  ['x', 'thigh', 'knee', 'a'].forEach((k, i) => { way[k] = clamped([[0, A[k]], ...(i ? fly.map((f) => [f[0] * air, f[i]]) : []), [air, B[k]]], ((A[k] - A0[k]) / E) * keep, ((B1[k] - B[k]) / E) * meet); });
  way.e = curve([[0, A.a, 0], [0.4 * air, 6], [0.8 * air, 4], [air, B.a, 0]]);
  const hop = (t) => { const k = t / air; return { ...foot(b, 'r', { z: 0, ...stance, heel: way.a(t), up: lift * 4 * k * (1 - k) }), heel: way.a(t) }; };
  const aloft = (t) => { posture(t); return balance(b, com(t), () => both(() => lift ? hop(t) : byAngles(b, 'r', { ...Object.fromEntries(Object.entries(way).map(([k, f]) => [k, f(t)])), knee: Math.max(3, way.knee(t)), yaw: stance.yaw })), { load }); };
  const solve = (t) => { t = ((t % T) + T) % T; return t > 1e-9 && t < air - 1e-9 ? aloft(t) : t <= 1e-9 ? stand(T) : stand(t); };
  const rows = [], res = loop(b, log, {
    rhythm: tempo(phases), levels, gear, grips,
    pose: (time) => { const t = (time + from) % T, r = solve(t), c = b.com(load); rows.push(`${time.toFixed(2)} (${t.toFixed(2)}) ц.т. ${cm(c.y)} ${cm(c.z)}, таз ${cm(b.hips().y)}, колено ${r.knee.toFixed(0)}, подошва ${r.heel.toFixed(0)}, стопы над полом ${under(b).toFixed(0)} мм, корпус ${b.pitch.toFixed(0)}°${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`); return extra(t); },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 3 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
export { flip };
