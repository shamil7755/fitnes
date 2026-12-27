// Жим ногами, лёжа на одном боку: тренажёр — из legs-sled.mjs, корпус повёрнут вокруг своей длинной оси, выжимает верхняя нога.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, flip, spin } from './body.mjs';
import { PRESS, atBend, evenly, ray, reclined } from './legs-sled.mjs';
import { root } from './solve.mjs';

/** Самая глубокая точка участка относительно плоскости через o с нормалью n, м (минус — внутри подушки); wide — подушка шире этого не простирается. */
function low(b, part, o, n, wide) {
  const P = b.surface(part), d = o.dot(n);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < wide) m = Math.min(m, P[i + 1] * n.y + P[i + 2] * n.z - d);
  return m;
}

/**
 * Человек лежит в тренажёре, повернувшись на левое бедро: turn — таз повёрнут влево, °, chest — насколько грудь повёрнута меньше таза, x — сдвиг таза вбок.
 * Возвращает то же, что reclined(), и ещё press(r, step) — правая стопа на платформе, free(…) — левая нога свисает с края сиденья.
 */
export function onSide(fig, log, { turn = 45, chest = 24, x = -0.015, neck = 0.8, under = 14 } = {}) {
  const t = reclined(fig, log), { b } = t, M = PRESS, S = M.seat, o = V(0, S.top, b.hinge), n = ray(90 - S.tilt), e = ray(180 - S.tilt), m = ray(90 + S.rise), f = ray(S.rise), wide = S.width / 2 - 0.008;
  b.turn = () => spin(X, b.pitch).multiply(spin(Y, turn)).multiply(spin(Z, -b.roll));
  b.spine = { flexion: M.spine, rotation: -chest / 5 };
  b.neck = { flexion: M.neck, rotation: (-(turn - chest) * neck) / 3 };
  b.arm.l.protraction = under; // нижнее плечо уходит вперёд, иначе оно отталкивает спину от подушки
  const hips = b.patch('поясница на боку', /^(pelvis|spine_01|thigh)(_ease\d)?(_[rl])?$/, (p) => p[1] > 0.8 && p[1] < 1.04), upper = b.patch('лопатки на боку', /^(spine_0[2345]|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.1), seat = b.patch('сиденье на боку', /^(pelvis|thigh)(_ease\d)?(_[rl])?$/, (p, k) => k[2] < 0.5 && p[1] > 0.72 && p[1] < 0.98);
  b.shift.x += x - b.hips().x;
  const p0 = b.pitch, lean = (p) => { b.pitch = p0 + p; };
  lean(root((p) => { lean(p); return low(b, hips, o, n, wide) + M.sink.hips - low(b, upper, o, n, wide) - M.sink.back; }, 0, 4));
  b.shift.addScaledVector(n, -low(b, upper, o, n, wide) - M.sink.back);
  b.shift.addScaledVector(e, (-0.008 - low(b, seat, o, m, wide + 0.02)) / m.dot(e));
  b.shift.x += x - b.hips().x;
  const w = b.world(), a = b.joint('upper_arm_r', w).sub(b.joint('upper_arm_l', w)), h = b.joint('thigh_r', w).sub(b.joint('thigh_l', w));
  log(`на боку: таз ${b.hips().toArray().map(cm).join(' ')}, наклон ${b.pitch.toFixed(1)}°, таз повёрнут на ${deg(Math.atan2(h.dot(n), -h.x)).toFixed(0)}°, плечи — на ${deg(Math.atan2(a.dot(n), -a.x)).toFixed(0)}°, до подушек: таз ${(low(b, hips, o, n, wide) * 1000).toFixed(0)}, лопатки ${(low(b, upper, o, n, wide) * 1000).toFixed(0)}, сиденье ${(low(b, seat, o, m, wide + 0.02) * 1000).toFixed(0)} мм`);
  // голова лежит на своей подушке: она выше спинки
  const skull = b.patch('затылок на боку', /^head/), [h0, h1, up] = t.gear(0.6, 0.9)[0].head;
  const head = () => { const P = b.surface(skull); let g = Infinity, s = 0; for (let i = 0; i < P.length; i += 3) { const v = V(0, P[i + 1], P[i + 2]).sub(o), d = v.dot(n); if (d < g) { g = d; s = v.dot(e); } } return { g, s }; };
  b.neck.flexion = root((k) => { b.neck.flexion = k; return head().g - up + 0.008; }, M.neck, M.neck + 4);
  log(`шея ${b.neck.flexion.toFixed(1)}° на позвонок, голова на подушке в ${cm(head().s)} см от сгиба (подушка ${cm(h0)}–${cm(h1)})`);
  // руки держат рукояти у сиденья; правое плечо выше, поэтому оно тянется вниз
  Object.assign(b.arm.r, { elevation: -12, protraction: 0 });
  const hands = Object.fromEntries(SIDES.map((s) => {
    const p = s === 'r' ? t.P.clone().addScaledVector(ray(58), 0.02) : flip(t.P), axis = ray(58).negate(), pole = V(s === 'r' ? -0.6 : 0.6, -1, -0.4);
    b.aimAt(s, p.clone().addScaledVector(b.joint('upper_arm_' + s).sub(p).normalize(), 0.07), pole, 0);
    let r;
    for (let i = 0; i < 4; i++) r = b.reach(s, (q) => [at(q.hold, p), along(q.dir, axis), elbowTo(q, pole, 120)], { iters: 120, lim: { hand: [-32, 32] } });
    const h = b.hand(s);
    log(`рука ${s}: ошибка ${r.error.toFixed(1)}, ${b.text(s)}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, хват ${h.hold.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}`);
    return [s, p];
  }));
  /** Правая стопа на платформе: r — место каретки, up — насколько выше обычного, x, yaw — см. Body.step. */
  const press = (r, { x: fx, up: d, yaw }) => { const q = t.foot(r, d); return b.step('r', { x: fx, z: q.z, y: q.y, yaw, tip: t.tip }); };
  /** Левая нога: бедро лежит на сиденье, голень свисает; out — бедро влево от середины, °, shin — голень от отвеса назад, °, toe — носок вниз, °. */
  const free = ({ out, shin, toe, sink = 0.012 }) => {
    b.arch({ z: 0 }); // подошва измеряется при первом обращении
    const H = b.joint('thigh_l'), part = b.patch('бедро на сиденье', /^thigh(_ease\d)?_l$/), T = 0.4223, C = 0.3995;
    let lo = 0, hi = 70, r;
    const set = (up) => {
      const u = V(Math.sin(rad(out)) * Math.cos(rad(up)), Math.sin(rad(up)), Math.cos(rad(out)) * Math.cos(rad(up))), w = V(0.02, -Math.cos(rad(shin)), -Math.sin(rad(shin))).normalize(), p = H.clone().addScaledVector(u, T).addScaledVector(w, C);
      r = b.legTo('l', { p, q: spin(X, shin + toe).multiply(spin(Y, -b.fig._sole.yaw + out)), pole: u });
      const P = b.surface(part), v = V(0, 0, 0);
      let g = Infinity;
      for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(o); const l = v.dot(f); if (v.x < S.width / 2 && l > 0.15 && l < S.seat - 0.005) g = Math.min(g, v.dot(m)); }
      return g;
    };
    for (let i = 0; i < 24; i++) { const k = (lo + hi) / 2; if (set(k) > -sink) hi = k; else lo = k; }
    set(hi);
    log(`левая нога: бедро поднято на ${hi.toFixed(0)}°, колено ${r.knee.toFixed(0)}° ${b.joint('shin_l').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_l').toArray().map(cm).join(' ')}`);
    return r;
  };
  return { ...t, hands, press, free };
}
export { PRESS, atBend, evenly, lerp, round };
