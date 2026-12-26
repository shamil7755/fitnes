// Рывки, толчки и гири одной позой: подсед и выталкивание, прямые руки со снарядом, гриф на груди, гиря на предплечье.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, flip, sign, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { drape } from './squat-rack.mjs';
import { onChest, sink, stance } from './squat-body.mjs';
import { root } from './solve.mjs';
import { ONE } from './still.mjs';
import { loose } from './skulls.mjs';

export { ONE, SIDES, V, cm, loose, stance };
export const OVER = X.clone().negate(), SHAFT = 0.014;
/** Гиря: размеры — как в src/body/gear/stills/lifts.ts. */
export const BELL = { 12: { ball: 0.09, drop: 0.162, r: 0.0165 }, 16: { ball: 0.099, drop: 0.172, r: 0.0165 } };
/** Спина ровная, грудь чуть раскрыта. */
export const FLAT = [0, 0, -1, -1, -1];
export const mid = (b) => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);

/** Одна поза: шаги повторяются, пока ноги, корпус, руки и груз не сойдутся. steps(i) ставит тело; возвращает числа для снарядов. */
export function hold(b, log, { steps, rounds = 5, levels, gear, grips = '' }) {
  let tracks;
  for (let i = 0; i < rounds; i++) tracks = steps(i);
  return cycle(b, log, { rhythm: ONE, warm: false, pose: () => ({ tracks }), levels, grips, gear: (frames) => (typeof gear === 'function' ? gear(frames) : gear) });
}

/** Стопы стоят, колени согнуты на knee °, корпус наклонён на lean, центр тяжести с грузом load — над серединой стоп (+ over). heel — пятки подняты. */
export function crouch(b, { feet, knee, lean = 0, spine = FLAT, neck = 0, load = [], over = 0 }) {
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  const m = b.arch(feet) + over, z0 = b.crouchZ ?? m - 0.05;
  const set = (z) => sink(b, { feet, knee, z, lean });
  if (b.crouchZ === undefined) b.hipsAt(V(0, 0.8, z0));
  b.crouchZ = root((z) => { set(z); return b.com(load).z - m; }, z0, z0 + 0.004, 1e-6);
  return set(b.crouchZ);
}
/** Ноги врозь (ножницы): таз в p, каждая стопа по-своему. */
export function split(b, { feet, hips, lean, spine = FLAT, neck = 0 }, log) {
  b.pitch = lean; b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  b.hipsAt(hips);
  const r = b.steps(feet);
  log?.(`ножницы: колени ${r.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${r.map((l) => l.miss.toFixed(0)).join(' ')} мм, тяжесть z ${cm(b.com().z)}, колено впереди голеностопа на ${cm(b.joint('shin_l').z - b.joint('foot_l').z)}`);
  return r;
}

/** Начало подбора: рука ставится к точке from с разными разворотами предплечья, остаётся лучший — иначе кисть может взяться не той стороной. */
function begin(b, s, from, pole, errors, opts) {
  let best = null;
  for (const t of [-90, -45, 0, 45, 90, 140]) {
    b.arm[s].hand = 0; b.arm[s].deviation = 0;
    b.aimAt(s, from, pole, t);
    const r = b.reach(s, errors, { ...opts, iters: 250 });
    if (!best || r.error < best.r.error) best = { r, a: { ...b.arm[s], quat: b.arm[s].quat.clone() } };
  }
  b.arm[s] = best.a;
  return best.r;
}

const report = (b, s, name, r, log) => { const h = b.hand(s); log?.(`${name} ${s}: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text(s)}`); };
const side = (s, v) => (s === 'r' ? v.clone() : flip(v));

/**
 * Прямая рука: рукоять в x (от середины наружу) и z, высота получается сама. up — рука вверх (или вниз). axis, pole — для правой руки.
 * Всё считается для стороны s; с обеими руками левая отражается (mirror).
 */
export function straight(b, s, { x, z, up = true, axis = OVER, pole = V(-1, 0, 0.1), bend = 7, wrist = -14, first = false, mirror = true, lim, clear = null }, log) {
  const S = b.joint('upper_arm_' + s), A = side(s, axis), P = side(s, pole), k = sign(s);
  const d = V(k * x - S.x, 0, z - S.z), y = Math.sqrt(Math.max(0.05, 0.56 ** 2 - d.x ** 2 - d.z ** 2)), near = S.clone().add(V(d.x * 0.85, (up ? 1 : -1) * y * 0.86, d.z * 0.85)); // примерное место кисти
  const errors = (h) => [(h.hold.x - k * x) * 1000, (h.hold.z - z) * 1000, along(h.dir, A), elbowTo(h, P, 60), (h.a.elbow - bend) * 4], opts = { wrist, iters: 80, lim: { hand: [-45, 40], ...lim } };
  const r = first ? begin(b, s, near, P, errors, opts) : b.reach(s, errors, opts);
  if (mirror) b.mirror(s, ['arm']);
  report(b, s, 'прямая рука', r, log);
  return b.hand(s).hold;
}
/** Рука с рукоятью в точке p. */
export function toPoint(b, s, { p, axis = OVER, pole, wrist = -10, first = false, mirror = true, lim, k = 100, from = V(0, -0.075, 0) }, log) {
  const P = side(s, pole), A = axis && side(s, axis), q = side(s, p);
  const errors = (h) => [at(h.hold, q), A ? along(h.dir, A) : 0, elbowTo(h, P, k)], opts = { wrist, iters: 80, lim: { hand: [-45, 40], ...lim } };
  const r = first ? begin(b, s, q.clone().add(side(s, from)), P, errors, opts) : b.reach(s, errors, opts);
  if (mirror) b.mirror(s, ['arm']);
  report(b, s, 'рука', r, log);
  return b.hand(s).hold;
}

/**
 * Гриф на груди в хвате для взятия: лежит на передних дельтах, под ним — пальцы раскрытой кисти, локти смотрят вперёд и вверх.
 * Считается один раз для прямого корпуса; дальше гриф и руки едут вместе с грудью. Возвращает место грифа (функция кадра).
 */
export const RACK = { slant: 20, curl: [38, 62, 34], low: 0.082 };
export function rack(b, { half = 0.265, pole = V(-0.15, 0.15, 1), wrist = -62, protraction = 16, elevation = 6, fore = 0.045, k = 40, ...hand } = {}, log) {
  b.grasp(drape(b.fig, { ...RACK, ...hand }));
  const was = b.pitch, sp = b.spine;
  b.pitch = 0; b.spine = { flexion: FLAT };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction, elevation });
  b.setArms({ flexion: 85, abduction: 8, rotation: 0, elbow: 140, supination: -120 });
  let g, r;
  for (let i = 0; i < 5; i++) {
    g = ledge(b, fore);
    const p = V(-half, g.bar.y, g.bar.z), errors = (h) => [at(h.hold, p, 2500), along(h.dir, OVER, 60), elbowTo(h, pole, k)], opts = { wrist, stiff: 0.4, lim: { hand: [-88, 40], elbow: [2, 155], deviation: [-28, 34] } };
    r = i ? b.reach('r', errors, { ...opts, iters: 200 }) : begin(b, 'r', p.clone().add(V(0, -0.02, 0.085)), pole, errors, opts);
    b.mirror('r', ['arm']);
  }
  report(b, 'r', 'гриф на груди', r, log);
  log?.(`гриф ${cm(g.bar.y)} ${cm(g.bar.z)}, от плеч вверх ${cm(g.up)}, вперёд ${cm(g.fore)}`);
  const f = onChest(b, g.bar);
  b.pitch = was; b.spine = sp;
  return f;
}

/** Место грифа на передних дельтах у ключиц: корпус прямой, z — впереди плечевых суставов, м; дальше 7,5 см гриф скатился бы на грудь. */
function ledge(b, z) {
  const S = mid(b), P = b.surface(b.patch('front', /^(spine|scapula|clavicle|upper_arm|neck)/, (p) => p[1] > 1.1));
  let y = 0.14;
  for (let i = 0; i < 60; i++) { const g = toLine(P, V(-0.24, S.y + y, S.z + z), V(0.24, S.y + y, S.z + z)).gap - SHAFT + 0.004; if (g < 0.0003) break; y -= g * 0.9; }
  return { bar: V(0, S.y + y, S.z + z), up: y, fore: z };
}

/** Гриф впритык к телу спереди на высоте y: возвращает z его оси. */
export function against(b, y, gap = 0.004, wide = 0.2) {
  const P = b.surface(b.patch('fronts', /^(pelvis|spine|thigh|shin)/));
  let z = 0.6;
  for (let i = 0; i < 60; i++) { const g = toLine(P, V(-wide, y, z), V(wide, y, z)).gap - SHAFT - gap; z -= g; if (g < 1e-5) break; }
  return z;
}

/** Хват гири: рукоять лежит в ладони наискось. */
export const bellGrip = (fig, slant, log) => ({ ...gripFor(fig, 0.0165, slant, log), slant });

/**
 * Гиря в кисти s: шар поворачивается вокруг рукояти, пока не ляжет на предплечье (press — насколько вдавлен).
 * from — с какой стороны искать: угол от направления «к тыльной стороне кисти», °; turn: 1 — от пальцев к запястью. Если hang задан — шар просто висит в этом направлении.
 */
export function bellOn(b, s, kg, { hang = null, press = 0.0005, start = 60 } = {}, log) {
  const { ball, drop } = BELL[kg], h = b.hand(s), x = h.dir.clone().normalize(), out = h.palm.clone().negate(), c = V(0, 0, 0);
  let d;
  if (hang) d = hang.clone().addScaledVector(x, -hang.dot(x)).normalize();
  else {
    const back = out.addScaledVector(x, -out.dot(x)).normalize(), up = h.hold.clone().sub(h.wrist); up.addScaledVector(x, -up.dot(x)).addScaledVector(back, -up.dot(back)).normalize();
    const P = b.surface(b.patch('fore_bell_' + s, new RegExp(`^(forearm|radius|hand|upper_arm|scapula|clavicle|spine).*(_${s}|\\d)$`))), dir = (a) => up.clone().multiplyScalar(Math.sin(rad(a))).addScaledVector(back, Math.cos(rad(a)));
    const gap = (a) => { c.copy(h.hold).addScaledVector(dir(a), drop); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - ball; };
    let a = start; // гиря падает с верха кисти на тыльную сторону предплечья
    while (a > -85 && gap(a) > -press) a -= 0.5;
    d = dir(a);
    log?.(`гиря ${s}: шар лёг на предплечье под углом ${a.toFixed(0)}°, просвет ${(gap(a) * 1000).toFixed(1)} мм, середина ${h.hold.clone().addScaledVector(d, drop).toArray().map(cm).join(' ')}`);
  }
  const y = d.clone().negate(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return { track: [...h.hold.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))], centre: h.hold.clone().addScaledVector(d, drop) };
}
/** Две гири: левая — отражение правой. */
export const flipTrack = ([x, y, z, a, b, c, d]) => [-x, y, z, a, -b, -c, d];
export { Body, Y, sign };

/** Ладонь прижата к шару (середина c, радиус r) в направлении n от середины; fingers — куда смотрят пальцы. Возвращает поворот и место сустава правой кисти. */
export function onBall(H, c, r, n, fingers, sinkIn = 0.003) {
  const m = n.clone().normalize(), f = fingers.clone().addScaledVector(m, -fingers.dot(m)).normalize();
  return { q: H.turn(m, f), p: c.clone().addScaledVector(m, r + H.lift - sinkIn).addScaledVector(f, -0.062) };
}
