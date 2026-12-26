// Тяги: руки ведут рукоять от вытянутых рук к корпусу. Корпус стоит на месте или двигается сам (body).
import { V, lerp } from './kit.mjs';
import { along, at, cm, elbowTo, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { span } from './hang.mjs';

/** Подвести гриф к телу: середина p идёт вдоль dir, пока от оси грифа до кожи не останется r. half — какая часть грифа считается. */
export function press(b, part, p, dir, r, half = 0.12) {
  const q = p.clone(), P = b.surface(part);
  for (let i = 0; i < 30; i++) { const { gap } = toLine(P, V(-half, q.y, q.z), V(half, q.y, q.z)); q.addScaledVector(dir, (gap - r) * 0.9); if (Math.abs(gap - r) < 1e-4) break; }
  return q;
}
/** Туловище: к нему подводится рукоять. */
export const trunk = (b) => b.patch('trunk', /^(pelvis|spine|scapula|clavicle)/);
/** Точка на оси корпуса: k — от плеч (0) к тазу (1); down — направление от плеч к тазу, front — куда смотрит грудь. */
export function axisOf(b) {
  const s = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), h = b.hips(), down = h.clone().sub(s).setX(0), long = down.length();
  down.normalize();
  return { s, h, long, down, front: V(0, down.z, -down.y), point: (k) => s.clone().addScaledVector(down, long * k) };
}
/** Точка на кривой от a до c, выгнутой к b (квадратичная кривая). */
export const curve = (a, b, c, t) => a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);

/**
 * Тяга. path(v, far) → { p, axis } правой руки: место рукояти и её направление (v = 0 — руки вытянуты, 1 — рукоять у корпуса); pole — [вытянуты, у корпуса]: куда смотрит локоть.
 * far — примерное место рукояти на вытянутых руках: сдвигается вдоль out, пока локоть не согнут ровно на straight °. Вместо far можно дать further(d): отодвинуть начало пути вдоль out на d, м.
 * twist — начальный разворот предплечья (см. handle в base.mjs), straight — сгиб локтя у вытянутых рук, °. body(u) — поза тела, если оно двигается.
 * one — работает только правая рука. track(b, v, p, path(v)) — числа для снаряда.
 */
export function row(b, log, { far = null, out = null, further = far ? (d) => far.addScaledVector(out, d) : null, path, pole, twist = 0, wrist = [0, 0], stiff = 1, protraction = [8, -14], elevation = [2, -4], straight = 7, body, one = false, track, rhythm, levels, gear, grips = '', near, lim }) {
  const sides = one ? ['r'] : ['r', 'l'];
  const place = (v, u, iters) => {
    for (const s of sides) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) });
    body?.(u);
    const way = path(v, far), { p, axis } = way, q = pole[0].clone().lerp(pole[1], u);
    const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, q, 160)], { wrist: lerp(wrist[0], wrist[1], u), stiff, iters, lim: { hand: [-40, 40], ...lim } });
    if (!one) b.mirror('r', ['arm']);
    return { ...r, p, way };
  };
  for (const s of sides) Object.assign(b.arm[s], { protraction: protraction[0], elevation: elevation[0] });
  body?.(0);
  // начало: рука чуть согнута, потом рукоять отодвигается, пока локоть не разогнётся до straight, а кисть остаётся ровной
  const { p: p0 } = path(0, far), sh = b.joint('upper_arm_r');
  b.aimAt('r', sh.clone().addScaledVector(p0.clone().sub(sh).normalize(), span(24)), pole[0], twist);
  let r;
  for (let i = 0; i < 4; i++) {
    const { p, axis } = path(0, far), q = p.clone();
    r = b.reach('r', (h, [d]) => [at(h.hold, q.copy(p).addScaledVector(out, d)), along(h.dir, axis), elbowTo(h, pole[0], 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], wrist: wrist[0], stiff, iters: 150, lim: { hand: [-40, 40], ...lim } });
    further(r.extra[0]);
  }
  r = place(0, 0, 60);
  const start = b.hand('r'), bend0 = b.arm.r.elbow, first = b.arm.r;
  log(`руки вытянуты: рукоять ${start.hold.toArray().map(cm).join(' ')}, плечо ${start.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  // и рукоять, и локоть должны идти ровно: доля пути считается по тому, сколько прошла рукоять и насколько согнулся локоть
  const table = [[0, 0]], N = 32;
  for (let i = 1, was = [path(0, far).p, bend0]; i <= N; i++) {
    r = place(i / N, i / N, i < N ? 60 : 200);
    const now = [r.p, b.arm.r.elbow];
    table.push([i / N, table.at(-1)[1] + Math.hypot(now[0].distanceTo(was[0]) / 0.3, (now[1] - was[1]) / 60)]);
    was = now;
  }
  const h = b.hand('r'), last = b.arm.r;
  log(`у корпуса: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  const share = (w) => { const want = w * table[N][1], i = Math.max(1, table.findIndex(([, c]) => c >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return v0 + (v1 - v0) * Math.min(1, Math.max(0, (want - c0) / (c1 - c0))); };
  if (rhythm.u(0, 'r') < 0.5) { b.arm.r = first; if (!one) b.mirror('r', ['arm']); } else b.arm.r = last;
  const res = cycle(b, log, {
    rhythm, levels, gear, grips,
    pose: (w) => { const v = share(w), { p, way } = place(v, v, 40); return { at: { r: p }, tracks: track?.(b, v, p, way) }; },
  });
  near?.(res);
  return res;
}
