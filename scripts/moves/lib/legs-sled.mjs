// Каретка на наклонных направляющих: жим ногами, подъём на носки и гакк-приседания. Каретка ходит по прямой, ноги идут за ней.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo } from './body.mjs';
import { gripFor } from './grip.mjs';

/** Направление в плоскости yz под углом a ° к полу: 0 — вперёд, 90 — вверх. */
export const ray = (a) => V(0, Math.sin(rad(a)), Math.cos(rad(a)));
/** Под каким углом к полу идёт отрезок p → q, °. */
export const angle = (p, q) => deg(Math.atan2(q.y - p.y, q.z - p.z));

/** Рука держит неподвижную рукоять: p — её середина, axis — направление от большого пальца к мизинцу, pole — куда смотрит локоть. */
export function hold(b, { p, axis, pole, twist = 0, wrist = 0 }, log) {
  const w = p.clone().addScaledVector(b.joint('upper_arm_r').sub(p).normalize(), 0.07);
  b.aimAt('r', w, pole, twist);
  let r;
  for (let i = 0; i < 4; i++) r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist, iters: 120, lim: { hand: [-32, 32] } });
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log?.(`рука: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${p.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  return r;
}

/**
 * Путь, по которому ровно идут и каретка, и колени: у почти прямой ноги сантиметр пути — это много градусов колена.
 * put(r) ставит ноги для места каретки r и возвращает сгиб колена. Возвращает долю пути w → r.
 */
export function evenly(put, r0, r1, { path = 0.26, bend = 85, n = 40 } = {}) {
  const table = [[r0, 0]];
  for (let i = 1, was = put(r0); i <= n; i++) { const r = lerp(r0, r1, i / n), k = put(r); table.push([r, table.at(-1)[1] + Math.hypot((r1 - r0) / n / path, (k - was) / bend)]); was = k; }
  return (w) => { const want = w * table[n][1], i = Math.max(1, table.findIndex(([, c]) => c >= want - 1e-9)), [a, c0] = table[i - 1], [b, c1] = table[i]; return lerp(a, b, Math.min(1, Math.max(0, (want - c0) / (c1 - c0)))); };
}
/** Где колено согнуто ровно на bend °: чем дальше каретка (r), тем прямее нога. */
export function atBend(put, bend, lo, hi) { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (put(m) > bend) lo = m; else hi = m; } return (lo + hi) / 2; }

/** Точка участка P, самая близкая к плоскости через o с нормалью n: gap — сколько до неё, at — где эта точка вдоль направления d. */
export function nearest(P, o, n, d) {
  const v = V(0, 0, 0), best = { gap: Infinity, at: 0 };
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(o); const g = v.dot(n); if (g < best.gap) { best.gap = g; best.at = v.dot(d); } }
  return best;
}

// ---------- жим ногами ----------
/** Тренажёр: slope — наклон направляющих, turn — на сколько платформа стоит круче, чем поперёк них: так стопе внизу легче. Общий для жима и подъёма на носки. */
export const PRESS = {
  slope: 45, turn: 12, r: 0.0165, plates: [20, 20], high: 0.5, // high — высота платформы
  seat: { top: 0.26, width: 0.34, thick: 0.07, tilt: 30, back: 0.84, seat: 0.26, rise: 36 },
  sink: { hips: 0.014, back: 0.012, seat: 0.018 }, spine: [5, 4, 3, 2, 1], neck: 3,
  across: 0.1, up: 0.06, // в жиме голеностоп стоит на платформе выше линии таза на across, середина платформы — выше него на up
};
const RAIL = 0.25, HORN = 0.15; // направляющие ниже таза; ось блинов над ними (как в src/body/gear/legs-press.ts)
const DEEP = 0.2, REAR = 0.361, STOP = 0.03; // ось блинов за платформой; от неё до нижнего края каретки; запас до упора

/** Человек в тренажёре: спина и таз на подушках, руки на рукоятях. Возвращает тело, снаряд и ход: foot(r, up) — точка платформы, bar(r) — ось блинов; r — путь каретки от таза. */
export function reclined(fig, log) {
  const M = PRESS, S = M.seat, b = new Body(fig, { ...gripFor(fig, M.r, 8, log), slant: 8 });
  b.spine = { flexion: M.spine };
  for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 112, abduction: 8 }, shin: { flexion: 90 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: 0, elevation: -2 }); }
  b.lie({ top: S.top, width: S.width, sink: M.sink, tilt: S.tilt, seat: S.rise, head: M.neck });
  const H = b.hips(), u = ray(M.slope), n = ray(M.slope + 90), on = (r, p) => H.clone().addScaledVector(u, r).addScaledVector(n, p);
  // платформа: up — вдоль неё к верхнему краю
  const tip = 90 + M.slope - M.turn, up = ray(tip), foot = (r, d = 0) => on(r, M.across).addScaledVector(up, d);
  const mid = foot(0, M.up).sub(H), bar = (r) => on(r + DEEP, HORN - RAIL);
  const P = V(-0.265, H.y - 0.02, H.z + 0.04), lean = 58;
  hold(b, { p: P, axis: ray(lean).negate(), pole: V(-0.45, -1, -0.5) }, log);
  const sh = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  // подушка под голову: её верх — под затылком
  const back = ray(180 - S.tilt), hinge = V(0, S.top, b.hinge), skull = nearest(b.surface(b.patch('skull', /^head/, (p, k) => k[2] < -0.3)), hinge, ray(90 - S.tilt), back);
  log(`в тренажёре: таз ${H.toArray().map(cm).join(' ')}, корпус под ${(180 - angle(H, sh)).toFixed(0)}° к полу, сгиб сиденья z ${b.hinge.toFixed(3)}, затылок над спинкой на ${cm(skull.gap)} см, в ${cm(skull.at)} см от сгиба`);
  const low = (0.075 - H.y + RAIL * Math.cos(rad(M.slope))) / Math.sin(rad(M.slope)); // нижний конец направляющих
  /** first и last — самое низкое и самое высокое место каретки. */
  const gear = (first, last) => {
    const y = on(low, -RAIL), end = back.clone().multiplyScalar(S.back * 0.74).add(hinge).z;
    return [{
      kind: 'legpress', seat: { top: S.top, z: round(b.hinge), width: S.width, thick: S.thick, tilt: S.tilt, back: S.back, seat: S.seat, rise: S.rise }, head: [round(skull.at - 0.09), round(skull.at + 0.1), round(skull.gap + 0.008)],
      slope: M.slope, rail: [round(y.y), round(y.z), round(last + DEEP + 0.2 - low)], stop: round(first + DEEP - REAR - STOP - low), end: round(end),
      foot: [round(mid.dot(u) - DEEP), round(mid.dot(n) - HORN + RAIL)], turn: M.turn, grip: [-P.x, round(P.y), round(P.z), lean], r: M.r, plates: M.plates,
    }];
  };
  return { b, H, foot, bar, tip, P, gear };
}

// ---------- гакк-приседания ----------
/** Спина лежит на каретке, стопы — на неподвижной платформе. tip — насколько носки выше пяток, high — длина платформы, bend и over — колено и наклон голени к носку внизу. */
export const HACK = {
  slope: 45, r: 0.0165, plates: [20, 20], width: 0.3, tip: 35, high: 0.44, bend: 95, over: 20,
  sink: { hips: 0.014, back: 0.012, roll: 0.012 }, spine: [5, 4, 2, 1, 0], neck: 2,
  roll: { x: 0.175, wide: 0.13, half: 0.042, from: 0.02, to: 0.2 }, // валики на плечах: от середины, ширина, половина толщины, откуда и докуда от подушки спины
  grip: [0.03, 0.086, 25], horn: 0.42, // рукоять: за сколько от валика труба гнётся, от сгиба до середины хвата, на сколько ° она опущена; ось блинов выше таза
};
const FACE = 0.012; // лицевая сторона подушки над осью блинов

/** Человек на каретке: возвращает тело и ход: put(r) поднимает каретку на r от нижнего места и ставит ноги (сгиб колена), bar(r) — ось блинов, P(r) — рукоять. */
export function propped(fig, log) {
  const M = HACK, R = M.roll, b = new Body(fig, { ...gripFor(fig, M.r, 8, log), slant: 8 }), e = ray(180 - M.slope), n = ray(90 - M.slope);
  b.spine = { flexion: M.spine };
  for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 45, abduction: 8 }, shin: { flexion: 60 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: 2, elevation: -2 }); }
  b.lie({ top: 1, width: M.width, sink: M.sink, tilt: M.slope, head: M.neck });
  const deep = b.hips().sub(V(0, 1, b.hinge)).dot(n); // таз от подушки
  // стопа — на платформе чуть ниже её середины, таз — где он внизу
  const up = ray(M.tip), mid = V(0, 0.076 + M.high / 2 * up.y, 0), Q = mid.clone().addScaledVector(up, -0.06), A = Q.clone().addScaledVector(ray(M.tip + 90), 0.064);
  const shin = M.tip + 90 - M.over, H = A.clone().addScaledVector(ray(shin), 0.3995).addScaledVector(ray(shin + M.bend), 0.4223);
  b.hipsAt(H);
  const base = b.shift.clone(), put = (r) => { b.shift.copy(base).addScaledVector(e, r); const l = b.step('r', { x: 0.155, z: Q.z, y: Q.y, yaw: 12, tip: M.tip }); b.mirror('r', ['leg']); return l.knee; };
  // валики лежат на плечах, рукояти продолжают их: высота валика зависит от рук, поэтому в несколько заходов
  const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), face = S.clone().addScaledVector(n, -S.clone().sub(H).dot(n) - deep), part = b.patch('shoulder', /^(clavicle|scapula|upper_arm|spine_0[45]|neck)/, (p) => p[0] < 0);
  const droop = ray(90 - M.slope - M.grip[2]); // куда смотрит конец рукояти
  let along = 0.095, P;
  for (let i = 0; i < 4; i++) {
    P = face.clone().addScaledVector(e, along).addScaledVector(n, R.to + M.grip[0]).addScaledVector(droop, M.grip[1]).setX(-R.x);
    hold(b, { p: P, axis: droop, pole: V(-0.15, 0, 0).addScaledVector(e, -1).addScaledVector(n, 0.35) }, i === 3 ? log : null);
    const T = b.surface(part), v = V(0, 0, 0);
    let top = -Infinity;
    for (let k = 0; k < T.length; k += 3) { v.set(T[k], T[k + 1], T[k + 2]).sub(face); if (Math.abs(v.x + R.x) < R.wide / 2 - 0.01 && v.dot(n) > R.from && v.dot(n) < R.to - 0.02) top = Math.max(top, v.dot(e)); }
    along = top + R.half - M.sink.roll;
  }
  const skull = nearest(b.surface(b.patch('skull', /^head/, (p, k) => k[2] < -0.3)), face, n, e), s = S.clone().sub(H).dot(e);
  log(`на каретке: таз ${H.toArray().map(cm).join(' ')}, от подушки ${cm(deep)}, плечи выше таза на ${cm(s)}, валик выше плеч на ${cm(along)}, затылок над подушкой на ${cm(skull.gap)} в ${cm(skull.at)} от плеч`);
  const hub = face.clone().addScaledVector(e, M.horn - s).addScaledVector(n, -FACE).setX(0), bar = (r) => hub.clone().addScaledVector(e, r);
  /** first и last — нижнее и верхнее место каретки. */
  const gear = (first, last) => {
    const rail = hub.clone().addScaledVector(n, -HORN), low = (0.075 - rail.y) / e.y, end = rail.clone().addScaledVector(e, low), k = s - M.horn, top = mid.clone().addScaledVector(up, M.high / 2);
    const foot = -M.horn - 0.1; // нижний край подушки и каретки
    return [{
      kind: 'hacksquat', slope: M.slope, rail: [round(end.y), round(end.z), round(last + k + 0.42 - low)], stop: round(first + foot - 0.02 - STOP - low), end: round(top.z + 0.06),
      pad: [round(foot), round(k + skull.at + 0.12), FACE], width: M.width, head: [round(k + skull.at - 0.09), round(k + skull.at + 0.1), round(skull.gap + 0.008)],
      roll: [R.x, round(k + along), round(FACE + R.from), round(FACE + R.to), R.wide, R.half], grip: M.grip, r: M.r, foot: [round(mid.y), round(mid.z)], tilt: M.tip, high: M.high, plates: M.plates,
    }];
  };
  return { b, put, bar, P: (r) => P.clone().addScaledVector(e, r), gear };
}
