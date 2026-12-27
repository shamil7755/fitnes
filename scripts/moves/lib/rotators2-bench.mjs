// Лёжа грудью на ровной скамье с головой на согнутой левой руке и боком на наклонной скамье: рабочая рука — правая.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, at, cm, elbowTo, facing, flip, flipQ, spin, xyz } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { minimize } from './solve.mjs';
import { bisect } from './bridges-floor.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { footTurn } from './yoga-floor.mjs';

const UPPER = 0.2708, FORE = 0.2476;

/**
 * Лечь грудью и тазом на скамью высотой top; прямые ноги — за её краем, носки на полу. Лоб лежит на левом предплечье: оно поперёк скамьи, локоть слева.
 * reach — насколько стопы дальше таза, м. Возвращает, где край таза по z: до него доходит скамья. Плечевые суставы — в z = 0, голова — к +z.
 */
export function proneOnArm(b, { top, reach = 0.83, x = 0.12, heel = 52, spine = [-1, -2, -2, -1, 0], sink = 0.008 }, log) {
  const front = (y0, y1) => (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1 && Math.abs(p[0]) < 0.15, chest = b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.32)), lap = b.patch('lap', /^(pelvis|spine_01)/, front(0.86, 1.02)), brow = b.patch('brow', /^head/, (p, n) => n[2] > 0.3 && p[1] > 1.6);
  b.spine = { flexion: spine }; b.pitch = 90;
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 4 });
  b.setArms({ flexion: 120, abduction: 40, elbow: 90 });
  b.shift.set(0, top + 0.1, 0); b.shift.y -= b.gap(chest, Y, top);
  let legs;
  for (let i = 0; i < 6; i++) {
    legs = b.steps({ x, z: b.hips().z - reach, yaw: 4, heel, pole: V(0, -1, 0.2) });
    const r = minimize([b.pitch, b.shift.y * 100], ([p, y]) => { b.pitch = p; b.shift.y = y / 100; const w = b.world(); return [(b.gap(chest, Y, top, w) + sink) * 1000, (b.gap(lap, Y, top, w) + sink * 0.7) * 1000]; }, [[70, 110], [-100, 200]], { h: 1e-2, iters: 25 }).x;
    b.pitch = r[0]; b.shift.y = r[1] / 100;
    b.shift.z -= b.joint('upper_arm_r').z;
  }
  legs = b.steps({ x, z: b.hips().z - reach, yaw: 4, heel, pole: V(0, -1, 0.2) });
  // левая рука: предплечье поперёк скамьи, лоб лежит на нём
  const H = openHand(b.fig, { spread: 0, curl: [10, 14, 10] }), fore = b.patch('fore under', /^(forearm|radius)(_ease\d)?_l$/), palm = b.patch('palm under', /^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)_l$/), S = b.patch('верх предплечья', /^(forearm|radius)(_ease\d)?_l$/);
  dress(b, H, ['l']);
  Object.assign(b.arm.l, { protraction: 8, elevation: 12 });
  let ey = top + 0.045, wy = top + 0.035, z = 0.27, r, bend;
  for (let i = 0; i < 8; i++) {
    const sh = b.joint('upper_arm_l'), dy = ey - sh.y, ex = 0.235, ez = Math.sqrt(Math.max(0.01, UPPER ** 2 - dy * dy - (ex - sh.x) ** 2)), E = V(ex, ey, sh.z + ez), W = V(ex - Math.sqrt(FORE ** 2 - (z - E.z) ** 2 - (wy - ey) ** 2), wy, z), q = flipQ(H.turn(Y, flip(W.clone().sub(E).setY(0).normalize())));
    if (!i) b.aimAt('l', W, V(1, 0, 0.4), -100);
    r = b.reach('l', (h) => [at(h.elbow, E, 500), at(h.wrist, W, 700), facing(h.m, q, 6)], { iters: 90, wrist: 0, lim: { hand: [-40, 40] } });
    const w = b.world();
    ey -= b.gap(fore, Y, top, w) + 0.004; wy -= b.gap(palm, Y, top, w) + 0.002;
    // лоб: на высоте верха предплечья, предплечье — под ним
    const P = b.surface(S, w); let high = -Infinity;
    for (let j = 0; j < P.length; j += 3) if (Math.abs(P[j]) < 0.05) high = Math.max(high, P[j + 1]);
    bend = bisect((k) => { b.neck = { flexion: k }; return -(b.gap(brow, Y, high) + 0.004); }, -16, 18);
    const F = b.surface(brow); let low = 9, at0 = z;
    for (let j = 0; j < F.length; j += 3) if (F[j + 1] < low) { low = F[j + 1]; at0 = F[j + 2]; }
    z = lerp(z, at0, 0.7);
  }
  const edge = b.hips().z;
  log?.(`на животе: наклон ${b.pitch.toFixed(1)}°, шея ${bend.toFixed(1)}° на сустав, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°${legs.some((l) => l.miss > 0.5) ? `, НОГА НЕ ДОСТАЁТ ${legs[0].miss.toFixed(0)} мм` : ''}, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))}, предплечье под лбом: ошибка ${r.error.toFixed(1)}, локоть ${xyz(b.joint('forearm_l'))}, ${b.text('l')}`);
  return edge;
}

/** Стопа s целиком на полу: x, z — голеностоп, toe — куда смотрит носок (горизонтально). Колено — туда же, куда носок. */
export function sole(b, s, { x, z, toe, y = 0, sink = 0.002, pole = null }) {
  const own = s === 'r' ? toe : flip(toe), q = footTurn(b.fig, own, Y), part = b.patch('подошва ' + s, new RegExp(`^(foot|toes)_${s}$`)), rest = b.fig.pose({}).world, high = b.fig.joint(rest, 'foot_' + s).y - b.fig.surface(rest, part).P.reduce((m, v, i) => (i % 3 === 1 ? Math.min(m, v) : m), Infinity);
  return b.legTo(s, { p: V(x, y + high - sink, z), q: s === 'r' ? q : flipQ(q), pole: pole ?? toe });
}

/**
 * Боком на наклонной скамье: таз сидит поперёк сиденья (лицом к +x), стопы на полу, корпус лежит левым боком на спинке. bench — размеры incline, z — где таз от сгиба, roll — наклон таза влево, °.
 * Левое плечо прижато к скамье, рука перед корпусом, ладонь у пупка (belly — см. palmOnBelly). Место сгиба — z = 0.
 */
export function sideOnIncline(b, bench, { z = 0.13, roll = 34, side = 5, feet, x = 0, neck = [0, 0], belly = {}, press = 0.012 } = {}, log) {
  const a = rad(bench.tilt), n = V(0, Math.cos(a), Math.sin(a)), d = bench.top * Math.cos(a), sr = rad(bench.rise), ns = V(0, Math.cos(sr), -Math.sin(sr)), ds = bench.top * Math.cos(sr);
  const ribs = b.patch('бок на спинке', /^(spine_0\d|scapula_l|clavicle_l)$/, (p) => p[0] > 0.06 && p[1] > 1.1), arm = b.patch('рука на спинке', /^(upper_arm|forearm|radius)(_ease\d)?_l$/), seat = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  Object.assign(b, { yaw: 90, pitch: 0, roll });
  Object.assign(b.arm.l, { protraction: 14, elevation: 2 }); Object.assign(b.arm.r, { protraction: 2, elevation: 0 });
  b.setArm('l', { flexion: 55, abduction: 4, rotation: 0, elbow: 100, supination: -60 }); b.setArm('r', { flexion: 80, abduction: 0, rotation: 0, elbow: 10, supination: -80 });
  // только то, что лежит над подушкой: рука впереди её края висит свободно
  const over = (part, w, m, k, keep) => { const P = b.surface(part, w); let g = Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < bench.width / 2 && keep(P[i + 2])) g = Math.min(g, P[i + 1] * m.y + P[i + 2] * m.z - k); return g; };
  const legs = () => [sole(b, 'r', feet.r), sole(b, 'l', feet.l)], sat = (w) => over(seat, w, ns, ds, (v) => v > 0 && v < bench.seat), lain = (part, w) => over(part, w, n, d, (v) => v < 0.05);
  b.hipsAt(V(x, bench.top + 0.1, z));
  let L, bend = side, held;
  const set = ([y, k, c]) => { b.roll = c; b.spine = { flexion: [1, 2, 2, 1, 0], side_bend: [k, k, k * 0.9, k * 0.7, k * 0.5] }; b.hipsAt(V(x, y / 100, z)); };
  const settle = (times) => {
    for (let i = 0; i < times; i++) {
      L = legs();
      const v = minimize([b.hips().y * 100, bend, b.roll], (v) => { set(v); const w = b.world(); return [(sat(w) + 0.016) * 1000, (Math.min(lain(ribs, w) + 0.012, lain(arm, w) + press)) * 1000, (v[2] - roll) * 2, (v[1] - side) * 2]; }, [[30, 80], [-4, 14], [10, 70]], { h: 1e-2, iters: 25 }).x;
      set(v); bend = v[1];
    }
    L = legs();
  };
  settle(5);
  for (let i = 0; i < 2; i++) { held = palmOnBelly(b, belly, i ? log : null); settle(3); }
  b.neck = { flexion: neck[0], side_bend: neck[1] };
  const w = b.world();
  log?.(`боком на скамье: таз ${xyz(b.hips())}, наклон таза ${b.roll.toFixed(0)}°, бок ${bend.toFixed(1)}° на сустав, до опоры мм: сиденье ${(sat(w) * 1000).toFixed(0)}, рёбра ${(lain(ribs, w) * 1000).toFixed(0)}, нижняя рука ${(lain(arm, w) * 1000).toFixed(0)}; колени ${L.map((l) => l.knee.toFixed(0)).join(' и ')}°${L.some((l) => l.miss > 0.5) ? ', НОГА НЕ ДОСТАЁТ' : ''}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, локоть ${xyz(b.joint('forearm_l'))}, голова ${xyz(b.joint('head'))}`);
  return { n, d, held };
}

/** Левая ладонь лежит на животе у пупка (или выше: up), пальцы — к правому боку. */
export function palmOnBelly(b, { up = 0.05, x = 0.03, pole = V(0.5, -0.25, 1), aim = V(-1, -0.15, 0), wrist = -25 } = {}, log) {
  const rest = b.fig.pose({}).world, i = b.id('spine_01'), inv = rest[i].clone().invert(), m = b.world()[i], P = b.fig.surface(rest, b.patch('живот', /^(spine|pelvis)/, (p, n) => n[2] > 0.5)).P, y = b.fig.joint(rest, 'spine_01').y + 0.03 + up;
  let z = -1;
  for (let k = 0; k < P.length; k += 3) if (Math.abs(P[k] - x) < 0.02 && Math.abs(P[k + 1] - y) < 0.02) z = Math.max(z, P[k + 2]);
  const dir = (v) => v.clone().transformDirection(inv).transformDirection(m);
  return lay(b, 'l', { host: /^(spine|pelvis)/, hold: 'spine_01', to: V(x, y, z).applyMatrix4(inv).applyMatrix4(m), n: dir(V(0.1, 0, 1)), dir: dir(aim), pole: dir(pole), wrist, twist: -60, near: [0.2, 0.12, 0.12] }, log);
}
export { THREE, V, bisect, cm, deg, elbowTo, lay, lerp, planted, rad, round, spin, touch };
