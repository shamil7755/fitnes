// Исходные положения тела (стоя, сидя), рука, у которой работает только локоть, и кисть, лежащая на своём бедре.
import { V, deg, rad, round } from './kit.mjs';
import { SIDES, X, Y, along, at, cm, elbowTo, flip, sign, spin } from './body.mjs';
import { gripFor } from './grip.mjs';

const legsText = (legs) => `колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°${legs.some((l) => l.miss > 0.5) ? `, НОГА НЕ ДОСТАЁТ ${legs.map((l) => l.miss.toFixed(0))} мм` : ''}`;

/**
 * Встать: стопы целиком на полу, тазобедренные суставы на высоте hip, корпус наклонён вперёд на lean.
 * Центр тяжести вместе с грузом load — над серединой стоп (или в z = over).
 */
export function stand(b, { feet, hip = 0.875, lean = 0, spine = 0, neck = 0, load = [], over = null }, log) {
  const f = feet.r ? feet : { r: feet, l: feet }, z = over ?? (b.arch(f.r) + b.arch(f.l)) / 2;
  b.pitch = lean; b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  b.hipsAt(V(0, hip, z - 0.05 - 0.4 * Math.sin(rad(lean))));
  let legs;
  for (let i = 0; i < 6; i++) { legs = b.steps(f); b.shift.z += z - b.com(load).z; }
  legs = b.steps(f);
  log?.(`стоит: ${legsText(legs)}, плечи на ${cm(b.joint('upper_arm_r').y)} см от пола`);
  return b;
}

/**
 * Сесть: top — высота сиденья, z — тазобедренные суставы, lean — наклон таза вперёд, seat — [от, до] по z, где есть опора:
 * за краем сиденья ноги висят свободно. sink — насколько мягкие ткани вдавлены.
 */
export function sit(b, { top, z = 0, lean = 0, spine = 0, neck = 0, feet, seat = [-0.2, 0.2], half = 0.17, sink = 0.018 }, log) {
  const part = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  b.pitch = lean; b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  b.hipsAt(V(0, top + 0.09, z));
  let legs;
  for (let i = 0; i < 6; i++) {
    legs = b.steps(feet);
    const P = b.surface(part);
    let low = Infinity;
    for (let k = 0; k < P.length; k += 3) if (P[k + 2] > seat[0] && P[k + 2] < seat[1] && Math.abs(P[k]) < half) low = Math.min(low, P[k + 1]);
    b.shift.y += top - sink - low;
  }
  legs = b.steps(feet);
  log?.(`сидит: ${legsText(legs)}, таз ${cm(b.hips().y)} см, колени ${cm(b.joint('shin_r').y)} см, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  return b;
}

/** Лечь на скамью и поставить стопы: на наклонной посадка и ноги влияют друг на друга, поэтому в несколько проходов. */
export function onBench(b, { bench, sink, feet, head = null, spine = 0 }, log) {
  b.spine = { ...b.spine, flexion: spine };
  let legs;
  for (let i = 0; i < 4; i++) { b.lie({ top: bench.top, width: bench.width, sink, tilt: bench.tilt, seat: bench.rise ?? null, head }); legs = b.steps(feet); }
  log?.(`на скамье: ${legsText(legs)}, шея ${Number(b.neck.flexion).toFixed(1)}° на сустав, плечи ${cm(b.joint('upper_arm_r').y)} см от пола, сгиб скамьи z ${b.hinge.toFixed(3)}`);
  return b;
}
/** Наклонная скамья для приложения: встаёт под человека местом сгиба. */
export const inclineGear = (b, s, more = {}) => ({ kind: 'incline', top: s.top, z: round(b.hinge), width: s.width, thick: s.thick, tilt: s.tilt, back: s.back, seat: s.seat, rise: s.rise, ...more });

/**
 * Куда смотрит рукоять (от большого пальца к мизинцу), если предплечье f, плечо u, сгиб в сторону m.
 * twist: 90 — ладонью вперёд-вверх (хват снизу), 0 — ладони друг к другу, −90 — хват сверху.
 */
export function handle(s, { u, m, bend, twist }) {
  const c = Math.cos(rad(bend)), n = Math.sin(rad(bend)), a0 = m.clone().multiplyScalar(-c).addScaledVector(u, n); // ладони друг к другу
  return a0.multiplyScalar(Math.cos(rad(twist))).addScaledVector(m.clone().cross(u), -sign(s) * Math.sin(rad(twist)));
}

/**
 * Рука, у которой работает только локоть: плечо стоит вдоль u, предплечье сгибается в сторону m.
 * half — рука держит гриф на таком расстоянии от середины (обе руки на одном грифе); без него кисть идёт свободно. axis — направление рукояти, если оно задано.
 */
export function elbowOnly(b, s, { u, m, bend, twist, half = null, axis = null, wrist = 0, stiff = 4, tight = 1, iters }) {
  const c = Math.cos(rad(bend)), n = Math.sin(rad(bend)), f = u.clone().multiplyScalar(c).addScaledVector(m, n), dir = axis ?? handle(s, { u, m, bend, twist });
  return b.reach(s, (h) => {
    const up = h.elbow.clone().sub(h.shoulder).normalize(), fore = h.wrist.clone().sub(h.elbow).normalize();
    const e = [along(up, u, 40), along(h.dir, dir, 57 * tight)];
    // на грифе ширину хвата держит сам гриф, поэтому у предплечья задан только сгиб
    if (half === null) e.push(along(fore, f, 40)); else e.push((h.hold.x - sign(s) * half) * 1000, deg(Math.atan2(fore.dot(m), fore.dot(u))) - bend);
    return e;
  }, { wrist, stiff, iters, lim: { hand: [-32, 32] } });
}

/** Направление сгиба m, но строго поперёк плеча u. */
export const square = (u, m) => m.clone().addScaledVector(u, -m.dot(u)).normalize();

/**
 * EZ-гриф в руках: x — середина хвата от середины грифа, y — высота волны в этом месте, slope — её наклон (dy/dx от середины наружу).
 * out — куда смотрит «верх» волны в плоскости yz (единичный вектор). Возвращает направление рукояти для правой руки и гриф для приложения.
 */
export const ezAxis = (out, slope, s = 'r') => X.clone().multiplyScalar(-sign(s)).addScaledVector(out, -slope).normalize();
/** Гриф [высота, z, поворот] по точке, где его держит рука. */
export const ezBar = (hold, out, y) => { const c = hold.clone().addScaledVector(out, -y); return [c.y, c.z, Math.atan2(out.z, out.y)]; };

/**
 * Положить кисть на своё бедро: k — место от таза (0) до колена (1), up — с какой стороны бедра лежит ладонь, pole — куда смотрит локоть.
 * Пальцы обхватывают бедро как толстую рукоять. dir: 1 — мизинец к колену, −1 — к тазу.
 */
export function onThigh(b, s, { k = 0.7, up = Y, pole, dir = 1, slant = 0, leg = s, press = 0.006 }, log) {
  const hip = b.joint('thigh_' + leg), knee = b.joint('shin_' + leg), d = knee.clone().sub(hip), p = hip.clone().addScaledVector(d, k);
  d.normalize();
  const n = up.clone().addScaledVector(d, -up.dot(d)).normalize();
  // радиус бедра там, где ляжет ладонь
  const P = b.surface(b.patch('leg_' + leg, new RegExp(`^(thigh|shin)(_ease\\d)?_${leg}`)));
  let sum = 0, cnt = 0;
  for (let i = 0; i < P.length; i += 3) {
    const v = V(P[i], P[i + 1], P[i + 2]).sub(p), z = v.dot(d);
    if (Math.abs(z) > 0.03) continue;
    v.addScaledVector(d, -z);
    const r = v.length();
    if (v.dot(n) > r * 0.8) { sum += r; cnt++; }
  }
  const r = sum / cnt - press, { grip, offset } = gripFor(b.fig, r, slant);
  b.grasp({ grip, offset, slant }, [s]);
  const axis = d.clone().multiplyScalar(dir), palm = n.clone().negate();
  const w = p.clone().addScaledVector(n, r + 0.03);
  b.aimAt(s, w, pole, -60);
  let e;
  for (let i = 0; i < 3; i++) e = b.reach(s, (h) => [at(h.hold, p, 600), along(h.dir, axis, 30), along(h.palm, palm, 40), elbowTo(h, pole, 120)], { wrist: 25, lim: { hand: [-60, 70] } });
  log?.(`кисть на бедре: радиус ${cm(r)} см, ошибка ${e.error.toFixed(1)}, ${b.text(s)}`);
  return e;
}
/** Поворот правой стопы, когда голень лежит на опоре (для legTo): носок смотрит назад и на drop ° вниз, подошва — вверх. Для левой — flipQ. */
export const kneeling = (fig, drop) => { const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'); return spin(X, 180 - drop).multiply(spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)))); };
export { SIDES, flip };
