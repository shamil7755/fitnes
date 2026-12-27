// Сани на двух верёвках, человек стоит к ним лицом: подтягивает их разведением рук или идёт спиной вперёд и тащит за собой.
// Человек остаётся в кадре на месте: когда он отступает, назад от него уезжают и дорога, и сани.
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, Y, along, cm, elbowTo, sign } from './body.mjs';
import { root } from './solve.mjs';
import { stroll } from './traps-walk.mjs';
import { step } from './rearcable.mjs';
import { cycle } from './cycle.mjs';

const TAU = Math.PI * 2, STRAP = 0.17; // от рукояти до втулки, как в src/body/gear/rearcable.ts
/** Сани: проушина от середины и над полосой, радиус рукояти, толщина полосы под ногами. */
export const SLED = { x: 0.155, high: 0.1, r: 0.0165, top: 0.014 };
const EYE = (s, z) => V(sign(s) * SLED.x, SLED.top + SLED.high, z - 0.018);

/** Верёвка руки h, когда передний край саней стоит в z: длина от втулки до проушины и перегиб у втулки, °. */
export function ropeOf(h, z) {
  const eye = EYE(h.s, z), y = eye.clone().sub(h.hold);
  y.addScaledVector(h.dir, -y.dot(h.dir)).normalize();
  const end = h.hold.clone().addScaledVector(y, STRAP), d = eye.clone().sub(end);
  return { end, eye, long: d.length(), kink: deg(d.angleTo(y)) };
}
/** Где стоят сани, если обе верёвки натянуты и не меняют длину. */
const sledAt = (b, long, from) => { const w = b.world(), h = SIDES.map((s) => b.hand(s, w)); return root((z) => h.reduce((sum, k) => sum + ropeOf(k, z).long, 0) / 2 - long, from, from + 0.1); };
const gearOf = (kg, loop, marks, last) => ({ kind: 'pullsled', ...SLED, top: undefined, kg, road: { loop: round(loop), marks, top: SLED.top, from: -0.62, to: round(last + 0.93 + 0.12) } });

/** Насколько близко верёвка проходит к телу, м. */
function clear(b, z) {
  const w = b.world(), P = b.surface(b.patch('вся фигура', /^(head|neck|spine|pelvis|thigh|shin|foot|toes|scapula|clavicle|upper_arm|forearm)/), w), p = V(0, 0, 0);
  let gap = Infinity;
  for (const s of SIDES) { const { end, eye } = ropeOf(b.hand(s, w), z), d = eye.clone().sub(end), l2 = d.lengthSq(); for (let i = 0; i < P.length; i += 3) { p.set(P[i], P[i + 1], P[i + 2]).sub(end); gap = Math.min(gap, p.addScaledVector(d, -Math.min(1, Math.max(0, p.dot(d) / l2))).length()); } }
  return gap;
}

/**
 * Разведение рук с санями. Ритм — с верхней точки: top, down, touch, up. Пока руки разводятся, сани подъезжают; пока возвращаются — человек отступает тремя короткими шагами, и верёвки остаются натянутыми.
 * arm(u) → { d, bend, axis, pole } правой руки (см. raise в delts-raise.mjs), girdle — лопатки внизу и наверху { protraction, elevation, upward }, long — верёвка от втулки до проушины, м.
 * feet — как стоят стопы, walk — [нога, начало, конец, с какой доли пути, до какой]: начало и конец — доли возвращения; lift — на сколько поднимается стопа, sway — на сколько таз уходит к опорной ноге, м.
 */
export function sledFly(b, log, { feet, arm, girdle, begin = 0, long, rhythm, walk: plan, lift = 0.05, heel = 17, sway = 0.024, kg = [10], marks = 2, levels }) {
  const home = b.hips(), lean = b.pitch, spine = b.spine, down = rhythm.phases.find((p) => p.id === 'down'), last = down.to - down.from;
  const walk = plan.map(([s, a, c, ...way]) => [s, a * last, c * last, ...way]); // дальше — в секундах
  const limits = { hand: [-32, 32] }, seen = { miss: 0, knee: [], long: [], kink: 0, gap: Infinity };
  /** Опора: плюс — таз над левой ногой, пока правая в воздухе. */
  const over = (x) => walk.reduce((sum, [s, a, c]) => sum + (s === 'r' ? 1 : -1) * step(a - 0.22, a + 0.12, x) * (1 - step(c - 0.12, c + 0.22, x)), 0);
  const trunk = (x) => {
    const k = over(x);
    b.pitch = lean;
    b.pelvis = { side_bend: -1.6 * k };
    b.spine = { ...spine, side_bend: 1.6 * k / 5 };
    b.hipsAt(home.clone().add(V(sway * k, -0.006 * Math.abs(k), 0)));
  };
  const hands = (u, iters) => {
    const { d, bend, axis, pole } = arm(u);
    for (const k of ['protraction', 'elevation', 'upward']) b.arm.r[k] = lerp(girdle[0][k] ?? 0, girdle[1][k] ?? 0, u);
    const r = b.reach('r', (h) => [along(h.wrist.clone().sub(h.shoulder).normalize(), d, 60), h.a.elbow - bend, along(h.dir, axis), elbowTo(h, pole, 200)], { stiff: 2, iters, lim: limits });
    b.mirror('r', ['arm']);
    return r.error;
  };
  const a0 = arm(0);
  b.aim('r', { u: a0.d.clone(), m: a0.pole.clone().negate(), bend: a0.bend, twist: begin });
  for (let i = 0; i < 3; i++) hands(0, 150);
  // где сани при каждом положении рук: человек отступает ровно, и руки возвращаются так, чтобы верёвки не провисли
  const N = 40, table = [];
  for (let i = 0; i <= N; i++) { hands(i / N, 60); table.push(sledAt(b, long, table.at(-1) ?? 2.2)); }
  const far = table[0], near = table[N], D = far - near, armsAt = (z) => { let i = N; while (i > 1 && table[i - 1] < z) i--; const a = table[i - 1], c = table[i]; return (i - 1 + Math.min(1, Math.max(0, (a - z) / (a - c)))) / N; };
  log(`сани: руки впереди ${cm(far)}, руки в стороны ${cm(near)}, подъезжают на ${cm(D)} см`);
  /** Стопа относительно человека: сколько она прошла назад по земле, на сколько поднята, насколько поднята пятка. */
  const foot = (s, x) => {
    let back = 0, y = 0, up = 0;
    for (const [side, a, c, from, to] of walk) if (side === s) {
      const k = Math.min(1, Math.max(0, (x - a) / (c - a)));
      back += (to - from) * step(0, 1, k);
      y += lift * 16 * (k * (1 - k)) ** 2 * (1 - 0.25 * k);
      up += heel * step(0.1, 0.75, k) * (1 - step(0.92, 1 + 0.28 / (c - a), Math.max(0, (x - a) / (c - a)))); // встаёт на носок, потом опускается пятка
    }
    return { back, y, up };
  };
  const pose = (raise, t) => {
    const x = t - down.from, moving = x > 0 && x < last; // секунды от начала возвращения
    trunk(x);
    const u = moving ? armsAt(near + D * s5(x / last)) : raise, e = hands(u, 40), z = sledAt(b, long, lerp(far, near, u)), g = moving ? z - near : x >= last ? D : 0;
    for (const s of SIDES) {
      const f = foot(s, x), base = feet[s] ?? feet, { knee, miss } = b.step(s, { ...base, z: base.z + g - D * f.back, y: SLED.top + f.y, heel: f.up });
      seen.miss = Math.max(seen.miss, miss); seen.knee.push(knee);
    }
    const w = b.world();
    for (const s of SIDES) { const r = ropeOf(b.hand(s, w), z); seen.long.push(r.long); seen.kink = Math.max(seen.kink, r.kink); }
    seen.err = Math.max(seen.err ?? 0, e);
    const A = -TAU * g / D;
    return { tracks: { sled: [round(z, 1e4)], belt: [round(Math.cos(A), 1e5), round(Math.sin(A), 1e5)] } };
  };
  const res = cycle(b, log, { rhythm, levels, grips: 'rl', pose, gear: () => [gearOf(kg, D, marks, far)] });
  for (const [u, t, name] of [[1, 0, 'руки в стороны'], [0, down.to + 0.01, 'руки впереди']]) {
    for (let i = 0; i < 4; i++) pose(u, t);
    const h = b.hand('r'), z = u ? near : far, r = ropeOf(h, z);
    log(`${name}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, перегиб у втулки ${r.kink.toFixed(0)}°, верёвка до тела ${cm(clear(b, z))} см, ${b.text()}`);
  }
  log(`верёвки ${cm(Math.min(...seen.long))}…${cm(Math.max(...seen.long))} см, перегиб до ${seen.kink.toFixed(0)}°, колени ${Math.min(...seen.knee).toFixed(0)}…${Math.max(...seen.knee).toFixed(0)}°, ошибка рук до ${seen.err.toFixed(1)}${seen.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${seen.miss.toFixed(0)} мм` : ''}`);
  return res;
}

/**
 * Ходьба спиной вперёд с санями. Такой шаг — обычный короткий, показанный назад: сначала на пол встаёт носок, потом пятка, а отрывается стопа с пятки. Поэтому считается шаг вперёд, и кадры идут в обратном порядке.
 * hold — { d, bend, axis, pole, girdle } руки: она держит рукоять неподвижно относительно корпуса. Остальное — как в stroll.
 */
export function sledWalk(b, log, { walk, period, strides, first = 0, hold, long, kg = [10], levels, begin = 0, ...more }) {
  const { d, bend, axis, pole, girdle } = hold, way = walk.step * 2, marks = 2;
  b.pitch = more.lean ?? 0;
  b.spine = { flexion: more.spine ?? 0 };
  b.hipsAt(V(0, more.hip, 0));
  Object.assign(b.arm.r, girdle);
  b.aim('r', { u: d.clone(), m: pole.clone().negate(), bend, twist: begin });
  let e;
  for (let i = 0; i < 4; i++) e = b.reach('r', (h) => [along(h.wrist.clone().sub(h.shoulder).normalize(), d, 60), h.a.elbow - bend, along(h.dir, axis), elbowTo(h, pole, 120)], { stiff: 2, iters: 200, lim: { hand: [-32, 32] } });
  b.mirror('r', ['arm']);
  log(`руки: ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  const seen = [];
  const res = stroll(b, log, {
    walk: { floor: SLED.top, ...walk }, period, strides, first, mark: walk.step, levels, grips: 'rl', ...more,
    arms: (body, f, t) => { const z = sledAt(body, long, 1.9), A = TAU * t / period; seen.push(z); return { tracks: { sled: [round(z, 1e4)], belt: [round(Math.cos(A), 1e5), round(Math.sin(A), 1e5)] } }; },
    gear: () => [gearOf(kg, way, marks, Math.max(...seen))],
  });
  const z = seen.at(-1), h = b.hand('r'), r = ropeOf(h, z);
  log(`сани ${cm(Math.min(...seen))}…${cm(Math.max(...seen))}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, перегиб у втулки ${r.kink.toFixed(0)}°, верёвка до тела ${cm(clear(b, z))} см, центр тяжести ${cm(b.com().z)}, таз ${b.hips().toArray().map(cm).join(' ')}`);
  // первый кадр — тот же, порядок обратный
  const n = res.frames.length, fps = 15, back = (list) => list.map((_, i) => list[(n - i) % n]);
  const frames = res.frames.map((_, i) => ({ ...res.frames[(n - i) % n], t: i / fps })), { way: _, ...tracks } = res.extra.tracks;
  return { ...res, frames, extra: { ...res.extra, grip: back(res.extra.grip), gripL: back(res.extra.gripL), tracks: Object.fromEntries(Object.entries(tracks).map(([k, v]) => [k, back(v)])) } };
}
