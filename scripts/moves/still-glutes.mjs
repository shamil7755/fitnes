// Неподвижные картинки: ягодицы и раздел для девушек. Общие заготовки — lib/still-glutes.mjs, вид и описания — src/body/stills/glutes.ts.
import * as THREE from 'three';
import { Body, Ghost, SIDES, T, V, X, Y, Z, akimbo, bags, bisect, bridge, deg, flip, legBy, loop, loose, mat, onOne, rad, round, sign, spin, still, together } from './lib/still-glutes.mjs';
import { elbowOnly, sit, stand } from './lib/base.mjs';
import { along, at, cm, elbowTo, flipQ, toLine } from './lib/body.mjs';
import { shortest } from './lib/cable.mjs';
import { KNURL } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { OVER } from './lib/hang.mjs';
import { tempo } from './lib/kit.mjs';
import { corner, pull } from './lib/hinge-bar.mjs';
import { cuffOn } from './lib/kick-cuff.mjs';
import { footOf, legOf, swing } from './lib/kick-foot.mjs';
import { footAt, halve, hangArms, legLevels, put } from './lib/lunge-kit.mjs';
import { kneeGap, weight } from './lib/lunges3-bar.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { FIST, onForearms, onKnees } from './lib/prone.mjs';
import { barOnBack, onChest, sink, squatting, stance, tell } from './lib/squat-body.mjs';
import { freeze } from './lib/still.mjs';
import { legShell } from './lib/stretch2-skin.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { behindEars } from './lib/supine.mjs';
import { F as YF, allFours, elbowBack, footTurn, palmDown, shape, shinDown, touches } from './lib/yoga-floor.mjs';
import { strap } from './lib/bands-ring.mjs';
import { moves as core } from './core.mjs';

const BACK = [0, 0, -1, -1, -1]; // ровная спина в приседе
const SQUAT = { gluteus_maximus: 1, quadriceps: 0.8, hamstring: 0.4, abductors: 0.35 };
const both = (o, s) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`${k}@${s}`, v]));

/** Присед: [низ, стоя] сразу в нужной глубине. */
function squat(b, log, { feet, knee, lean, neck = -5, load }) {
  b.spine = { flexion: BACK }; b.hipsAt(V(0, 0.8, 0)); b.steps(feet);
  squatting(b, { feet, knee: [knee, knee], lean: [lean, lean], neck: [neck, neck], what: () => b.com(load?.() ?? []).z })(0);
  tell(b, log, 'присед', feet, load?.() ?? []);
}
/** Четвереньки: ладони под плечами, колени под тазом. */
function fours(fig, log, { x = 0.1, knee = 0.1 } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), base = 0.485, palm = palmDown(H, { x: 0.18, z: base / 2, yaw: 4 }), spot = shinDown(fig, { x: knee, z: -base / 2 });
  dress(b, H);
  shape(b, { spine: [0, 1, 1, 0, -1], neck: [-2, -3, -3], protraction: 6, elevation: 0 });
  b.pitch = 90; b.hipsAt(V(0, 0.47, -base / 2)); b.aimAt('r', palm.p, elbowBack(90), -80);
  allFours(b, { palm, spot, bend: 4, times: 5 });
  touches(b, log, 'четвереньки');
  return b;
}
const YMAT = { kind: 'mat', width: 0.72, length: 1.8, thick: YF, z: -0.2 };

/** Боковая сторона упражнений с опорой: обе кисти сверху на поручне вдоль x. */
function onRail(b, P, { pole = V(-0.25, -1, -0.1), log } = {}) {
  b.aimAt('r', P.clone().add(V(0, 0.03, -0.08)), pole, -90);
  let r;
  for (let i = 0; i < 3; i++) r = b.reach('r', (h) => [at(h.hold, P), along(h.dir, OVER), elbowTo(h, pole, 160)], { wrist: 0, iters: 150, lim: { hand: [-40, 40] } });
  b.mirror('r', ['arm']);
  log?.(`поручень: ошибка ${r.error.toFixed(1)}, ${b.text()}`);
}

export const moves = {
  // Левая стопа на платформе, правое колено поднято высоко; руки — как в беге
  's794': (fig, log) => {
    const b = new Body(fig), top = 0.42, foot = { x: 0.055, z: 0, y: top, yaw: 5 };
    b.pitch = 4; b.spine = { flexion: [0, 0, 1, 1, 0] }; b.neck = { flexion: -1 };
    b.leg.r = { thigh: { flexion: 104, abduction: 3 }, shin: { flexion: 100 }, foot: { dorsiflexion: 4 }, toes: {} };
    loose(b, 'r', { flexion: -34, abduction: 12, elbow: 82, supination: -88 });
    loose(b, 'l', { flexion: 36, abduction: 8, rotation: -8, elbow: 92, supination: -88 });
    onOne(b, 'l', { foot, knee: 7 });
    return still(b, log, { levels: { ...both({ gluteus_maximus: 1, quadriceps: 0.7, hamstring: 0.5, gluteus_medius: 0.5 }, 'l'), 'psoas_major@r': 0.4, 'rectus_femoris@r': 0.4 }, gear: [{ kind: 'stepbox', top, width: 0.56, depth: 0.42, at: [0, 0.05] }] });
  },

  // Опора на ладони и левое колено, правая нога вытянута назад в линию с корпусом и чуть выше
  's1110': (fig, log) => {
    const b = fours(fig, log);
    b.leg.r = { thigh: { flexion: b.pitch - 90 - 9, abduction: 1 }, shin: { flexion: 3 }, foot: { dorsiflexion: -22 }, toes: {} };
    return still(b, log, { levels: both({ gluteus_maximus: 1, hamstring: 0.6 }, 'r'), gear: [{ ...YMAT, z: -0.32 }] });
  },

  // Планка на предплечьях, правая прямая нога поднята
  's1280': (fig, log) => {
    const res = freeze(core.plank(fig, log)), g = new Ghost(fig, res.frames[0]);
    g.leg.r = { thigh: { flexion: -17, abduction: 2 }, shin: { flexion: 3 }, foot: { dorsiflexion: -18 }, toes: {} };
    return g.save({ ...res, extra: { ...res.extra, levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.5, rectus_abdominis: 0.7, obliques: 0.4, 'deltoid_anterior': 0.3 } } });
  },

  // Колени и голени на коврике, таз уходит к пяткам, штанга на верху спины
  's405': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), plates = [15], half = 0.34;
    b.spine = { flexion: BACK }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 8;
    const bar = barOnBack(b, { half }, log), K = onKnees(b, { floor: T, half: 0.13, z: 0 });
    b.pitch = 34; b.neck = { flexion: -5 };
    const leg = K.set(-52), c = b.com([[weight(plates) / 72, bar()]]), p = bar();
    log(`колено ${leg.knee.toFixed(0)}°, центр тяжести z ${cm(c.z)} (колени 0, голеностопы −40), гриф ${cm(p.y)} ${cm(p.z)}`);
    return still(b, log, { levels: { gluteus_maximus: 1, hamstring: 0.4, quadriceps: 0.5, lower_back: 0.4 }, tracks: { bar: [round(p.y), round(p.z)] }, gear: [{ kind: 'barbell', plates }, mat(-0.2, 1.1, 0.8)] });
  },

  // Широкий присед после шага в сторону: гантель в правой руке между ног, левая кисть на поясе
  's1415': (fig, log) => {
    const kg = 12, b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), feet = stance({ x: 0.36, yaw: 24, knee: 34 }), load = () => [[kg / 72, b.hand('r').hold]];
    b.spine = { flexion: BACK }; b.pitch = 30; b.hipsAt(V(0, 0.6, 0)); b.steps(feet);
    Object.assign(b.arm.r, { protraction: 10, elevation: -4 });
    const pole = V(-1, 0, -0.35), hold = () => { const s = b.joint('upper_arm_r'), p = V(-0.015, s.y - 0.565, s.z + 0.05); return b.reach('r', (h) => [at(h.hold, p), along(h.dir, V(-1, 0, -0.12).normalize()), elbowTo(h, pole, 100)], { iters: 80 }); };
    const s = b.joint('upper_arm_r'); b.aimAt('r', V(-0.03, s.y - 0.5, s.z + 0.04), pole, -90);
    for (let i = 0; i < 3; i++) { hold(); squat(b, log, { feet, knee: 96, lean: 28, load }); }
    const grip = { ...b.arm.r }, fingers = b.fingers.r, holds = b.holds.r;
    akimbo(b, log); b.arm.r = grip; b.fingers.r = fingers; b.holds.r = holds; hold();
    return still(b, log, { levels: SQUAT, grips: 'r', gear: (frames) => [{ kind: 'dumbbells', kg, r: KNURL, only: 'r', spin: b.upright('r', frames[0].world) }] });
  },

  // Стопы на двух тумбах, вес висит на поясе между ними, плечи свободны
  's1581': (fig, log) => {
    const top = 0.3, b = new Body(fig), feet = stance({ x: 0.255, y: top, yaw: 20, knee: 30 }), plates = [20, 15], kg = 40;
    b.shift.y = top;
    const pinZ = () => b.hips().z + 0.1, load = () => [[kg / 72, V(0, 0.4, pinZ())]];
    b.spine = { flexion: BACK }; b.hipsAt(V(0, 0.8 + top, 0)); b.steps(feet);
    squat(b, log, { feet, knee: 92, lean: 20, load });
    together(b, log);
    // пояс: сечение таза плоскостью, спереди ниже, чем сзади
    const w = b.world(), m = w[b.id('pelvis')], inv = m.clone().invert(), P = b.surface(b.patch('waist', /^(pelvis|spine_01|thigh(_ease\d)?_[rl])/, (p) => p[1] > 0.86), w), v = V(), o = b.hips().applyMatrix4(inv), pts = [], tilt = 0.42, up = 0.075;
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); if (Math.abs(v.y - o.y - up + (v.z - o.z) * tilt) < 0.014) pts.push([v.x - o.x, v.z - o.z]); }
    const N = 60, from = 158, belt = Array.from({ length: N + 1 }, (_, i) => {
      const a = rad(180 + from - (2 * from * i) / N), nx = Math.sin(a), nz = Math.cos(a);
      let d = -1; for (const [x, z] of pts) d = Math.max(d, x * nx + z * nz);
      return { a, nx, nz, d };
    }).map(({ nx, nz, a }) => { // точка пояса — на оболочке в направлении a
      let best = Infinity; for (let k = 0; k < 180; k++) { const t = rad(k * 2), c = Math.sin(t) * nx + Math.cos(t) * nz; if (c < 0.05) continue; let d = -1; for (const [x, z] of pts) d = Math.max(d, x * Math.sin(t) + z * Math.cos(t)); best = Math.min(best, d / c); }
      const p = V(o.x + nx * best, 0, o.z + nz * best); p.y = o.y + up - (p.z - o.z) * tilt;
      const back = Math.cos(a) < 0 ? 1 : 0, wide = 0.026 + 0.026 * Math.max(0, -Math.cos(a)) ** 0.6 * back, n = V(nx, 0, nz).transformDirection(m);
      p.applyMatrix4(m);
      return [...p.toArray(), n.x, n.z, wide].map((q) => round(q));
    });
    log(`пояс: ${pts.length} точек, концы ${belt[0].slice(0, 3)} и ${belt[N].slice(0, 3)}, таз ${b.hips().toArray().map(cm)}`);
    return still(b, log, { levels: { ...SQUAT, quadriceps: 1 }, gear: [{ kind: 'gluterig', belt, pin: [0, round(b.hips().y - 0.17), round(pinZ() + 0.02)], plates, deck: [top, 0.165, 0.27, 0.5, 0.05] }] });
  },

  // Корпус прямой, манжета на правом голеностопе, прямая нога отведена назад
  's1170': (fig, log) => {
    const lean = 9, bar = { y: 1.06, out: 0.18, half: 0.29, r: 0.0155 }, C = { kind: 'column', z: 0.66, pulley: 0.2, hold: 'cuff', r: 0.0032 };
    const b = new Body(fig, { ...gripFor(fig, bar.r, 10, log), slant: 10 }), H = V(0, 0.874, 0);
    b.pitch = lean; b.neck = { flexion: [-1, -2, -2] }; b.spine = { flexion: [-1, -1, 0, 0, 0] };
    b.hipsAt(H); b.step('l', { x: 0.04, z: 0.02, yaw: 6 });
    onRail(b, V(-0.19, bar.y, C.z - bar.out), { log });
    swing(b, 'r', { H, p: legOf(fig, { thigh: 32, knee: 3 }).add(H).setX(-0.1), pitch: 32 + 3 + 2, yaw: 6 });
    const cuff = cuffOn(fig, [b.world()]), track = cuff.track(b.world());
    return still(b, log, { levels: both({ gluteus_maximus: 1, hamstring: 0.45 }, 'r'), tracks: { cuff: track }, gear: [{ ...C, rope: shortest(C, [cuff.end(C, track)]) - 0.3, cuff: cuff.gear }, { kind: 'grabbar', z: C.z, ...bar }] });
  },

  // На предплечьях и широко разведённых коленях, таз уходит к пяткам
  's1519': (fig, log) => {
    const b = new Body(fig), kx = 0.43, kz = -0.42, knee = V(-kx, T + 0.05, kz), hip = V(0, 0.3, kz - 0.06);
    b.pitch = 84; b.spine = { flexion: [-1, -1, 0, 0, 0] }; b.neck = { flexion: [-5, -6, -6] };
    dress(b, { fingers: FIST });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: -2 });
    const inner = b.patch('foot in', /^(foot|toes)_r/), low = b.patch('knee in', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.3 && p[1] < 0.5), q = footTurn(fig, V(-1, 0, 0.12), V(0, 0, 1)), a = V(-kx - 0.02, T + 0.045, kz - 0.399);
    let l;
    for (let i = 0; i < 12; i++) { // бедро дотягивается до колена, колено и стопа лежат на коврике
      b.hipsAt(hip);
      const h = b.joint('thigh_r'); hip.y = knee.y + Math.sqrt(Math.max(0.001, 0.4223 ** 2 - (knee.x - h.x) ** 2 - (knee.z - h.z) ** 2)) + (hip.y - h.y);
      b.hipsAt(hip);
      l = b.legTo('r', { p: a, q, pole: knee.clone().sub(b.joint('thigh_r')) });
      a.y -= b.gap(inner, Y, T) + 0.003; knee.y -= (b.gap(low, Y, T) + 0.006) * 0.8;
    }
    b.mirror('r', ['leg']);
    // предплечья на коврике, локти под плечами
    const S = b.joint('upper_arm_r'), E = V(-0.19, T + 0.043, S.z + 0.03), W = V(-0.13, T + 0.036, E.z + 0.239);
    log(`лягушка: таз ${b.hips().toArray().map(cm)}, колено ${b.joint('shin_r').toArray().map(cm)} (${l.knee.toFixed(0)}°, не достаёт ${l.miss.toFixed(0)}), плечо ${S.toArray().map(cm)}`);
    const reachS = 0.2708; // высота плеч — по длине плеча
    b.pitch = bisect((p) => { b.pitch = p; b.hipsAt(hip); const s = b.joint('upper_arm_r'); return -(s.y - E.y - Math.sqrt(reachS ** 2 - (s.x - E.x) ** 2 - 0.03 ** 2)); }, 60, 110);
    b.hipsAt(hip); l = b.legTo('r', { p: a, q, pole: knee.clone().sub(b.joint('thigh_r')) }); b.mirror('r', ['leg']);
    const S2 = b.joint('upper_arm_r'); E.z = S2.z + 0.03; W.z = E.z + 0.239;
    b.aimAt('r', W, V(-0.2, -1, -0.6), -10);
    const r = b.reach('r', (h) => [at(h.wrist, W), at(h.elbow, E, 700), (h.a.supination + 100) * 0.5, h.a.hand, h.a.deviation], { iters: 150, stiff: 0 });
    b.mirror('r', ['arm']);
    log(`наклон ${b.pitch.toFixed(0)}°, рука: ошибка ${r.error.toFixed(1)}`); touches(b, log, 'лягушка');
    return still(b, log, { levels: { abductors: 1, gluteus_maximus: 0.6, gluteus_medius: 0.5 }, gear: [mat(-0.25, 1.75, 1.25)] });
  },

  // Сидя на скамье, левая лодыжка лежит на правом бедре у колена
  's1428': (fig, log) => {
    const b = new Body(fig), top = 0.44, foot = { x: 0.1, z: 0.4, yaw: 6 };
    sit(b, { top, z: 0, lean: 12, spine: [1, 1, 1, 0, 0], neck: [-1, -1, -1], feet: foot, seat: [-0.15, 0.14] }, log);
    const w = b.world(), hip = b.joint('thigh_r', w), knee = b.joint('shin_r', w), th = knee.clone().sub(hip), L = th.length(); th.normalize();
    const face = Y.clone().addScaledVector(th, -th.y).normalize(), shell = legShell(b, 'r', { face, world: w }), lower = b.patch('low shin l', /^(shin_l|foot_l)$/, (p) => p[1] < 0.12), v = V();
    const cross = (h) => { const r = b.legTo('l', { p: hip.clone().addScaledVector(th, 0.86 * L).addScaledVector(face, h).add(V(-0.02, 0, 0)), q: new THREE.Quaternion(), pole: V(1, 0.25, 0.1) }); b.leg.l.foot = { dorsiflexion: 8 }; b.leg.l.toes = {}; return r; };
    const h = bisect((k) => { cross(k); const P = b.surface(lower); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return m + 0.003; }, 0.04, 0.17);
    const l = cross(h), K = b.joint('shin_l'), A = b.joint('foot_l');
    log(`лодыжка на бедре: ${cm(h)} см, колено ${l.knee.toFixed(0)}°, левое колено ${K.toArray().map(cm)}, голеностоп ${A.toArray().map(cm)}`);
    // левая ладонь мягко нажимает на левое колено, правая лежит на голени у лодыжки
    const hands = [['l', K.clone().add(V(-0.05, 0.05, -0.02)), V(0.1, 1, 0.1), V(0.45, 0, 1), V(1, -0.2, -0.6), 'shin_l'], ['r', A.clone().lerp(K, 0.2).add(V(0, 0.04, 0)), V(-0.1, 1, 0.15), V(0.6, 0, 0.8), V(-1, -0.3, -0.4), 'shin_l']];
    for (const [s, to, n, dir, pole, hold] of hands) {
      b.setArm(s, { flexion: 35, abduction: 12, elbow: 40, supination: -110 });
      const held = lay(b, s, { host: /^(thigh|shin|foot)(_ease\d)?_l/, hold, to, n, dir, pole, wrist: -25, thumb: [0, 28, 8], flex: [18, 24] }, log), r = touch(b, s, held, { pole, iters: 100, wrist: -25 });
      log(`кисть ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
    }
    return still(b, log, { levels: both({ gluteus_maximus: 1, piriformis: 1, gluteus_medius: 0.5 }, 'l'), gear: [{ kind: 'bench', top, width: 0.29, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0, 0, 90] }] });
  },

  // Блины стоят на тумбах, гриф чуть ниже колен
  's999': (fig, log) => {
    const plates = [25], res = pull(new Body(fig, { slant: 10 }), log, {
      feet: { x: 0.11, z: 0, yaw: 8 }, half: 0.245, path: (s) => ({ knee: corner(44, 16, 4, 1.4)(s), lean: corner(64, 46, 0, 1.4)(s) }),
      spine: BACK, neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[8, 0], [-4, -3]], pole: [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)],
      share: 1, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo([{ id: 'touch', dur: 0.2 }]), levels: { gluteus_maximus: 1, lower_back: 0.8, hamstring: 0.7, trapezius: 0.4, forearm: 0.3 }, gear: () => [{ kind: 'barbell', plates }],
    });
    const f = freeze(res, 0), [y, z] = f.extra.bar[0];
    log(`гриф ${cm(y)} ${cm(z)} см, тумба ${cm(y - 0.225)}`);
    return { ...f, extra: { ...f.extra, gear: [{ kind: 'barbell', plates }, { kind: 'gluteplinths', x: 0.705, top: round(y - 0.225), z: round(z), width: 0.2, depth: 0.5 }] } };
  },

  // Лопатки на скамье, опора на правую стопу, левая нога поднята, гантель лежит в сгибе правого бедра
  's1203': (fig, log) => {
    const kg = 10, b = new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), top = 0.42, wide = 0.29, mid = 0.0;
    b.spine = { flexion: [0, 0, 0, 1, 2] }; b.neck = { flexion: [9, 10, 10] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4, elevation: -2 });
    b.setArm('l', { flexion: 0, abduction: 78, elbow: 14, supination: -20 }); loose(b, 'r', { abduction: 30, elbow: 60 });
    const back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05), foot = { x: 0.1, z: 0.9, yaw: 5 };
    let l;
    const lie = (tilt) => {
      b.pitch = -90 - tilt; b.shift.set(0, 0, 0); b.shift.z -= b.joint('upper_arm_r').z + 0.02;
      const P = b.surface(back); let m = Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - mid) < wide / 2 - 0.01) m = Math.min(m, P[i + 1]);
      b.shift.y += top - 0.016 - m;
      l = b.step('r', foot);
      foot.z += b.joint('shin_r').z + 0.01 - b.joint('foot_r').z; l = b.step('r', foot);
      const [s, h, k] = ['upper_arm_r', 'thigh_r', 'shin_r'].map((n) => b.joint(n));
      return h.y - (s.y + (k.y - s.y) * 0.54);
    };
    const tilt = bisect(lie, -20, 25);
    b.leg.l = { thigh: { flexion: 72, abduction: 2 }, shin: { flexion: 82 }, foot: { dorsiflexion: 0 }, toes: {} };
    // гантель поперёк бедра
    const h = b.joint('thigh_r'), lap = b.surface(b.patch('lap', /^(pelvis|thigh(_ease\d)?_r)/, (p, n) => n[2] > 0)), c = V(-0.125, 0, h.z + 0.005);
    for (let i = 0; i < lap.length; i += 3) if (Math.abs(lap[i + 2] - c.z) < 0.05 && lap[i] < 0 && lap[i] > -0.2) c.y = Math.max(c.y, lap[i + 1]);
    c.y += 0.054 - 0.004;
    const pole = V(-1, 0.1, -0.2); b.aimAt('r', c.clone().add(V(-0.02, 0.03, -0.08)), pole, -60);
    let r; for (let i = 0; i < 3; i++) r = b.reach('r', (k) => [at(k.hold, c), along(k.dir, OVER), elbowTo(k, pole, 60)], { iters: 120, lim: { hand: [-45, 45] } });
    log(`корпус ${tilt.toFixed(1)}°, колено ${l.knee.toFixed(0)}°, таз ${b.hips().toArray().map(cm)}, гантель ${c.toArray().map(cm)}, рука ошибка ${r.error.toFixed(1)}, ${b.text()}`);
    return still(b, log, { levels: both({ gluteus_maximus: 1, hamstring: 0.55, quadriceps: 0.4, gluteus_medius: 0.4 }, 'r'), grips: 'r', gear: (frames) => [{ kind: 'dumbbells', kg, r: KNURL, only: 'r', spin: b.upright('r', frames[0].world) }, { kind: 'bench', top, width: wide, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, mid, 90] }] });
  },

  // Лопатки на мяче, таз поднят до линии плеч и колен
  's541': (fig, log) => {
    const b = new Body(fig), r = 0.25, C = V(0, 0.238, 0.03), back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.0), foot = { x: 0.14, z: 0.9, yaw: 8 };
    b.spine = { flexion: [0, 0, 0, 1, 2] }; b.neck = { flexion: [5, 6, 6] };
    crossArms(fig, b, { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } }, log);
    let l;
    const lie = (tilt) => {
      b.pitch = -90 - tilt; b.shift.set(0, 0.6, 0); b.shift.z -= b.joint('upper_arm_r').z + 0.07;
      for (let i = 0; i < 12; i++) { const P = b.surface(back); let m = Infinity; for (let k = 0; k < P.length; k += 3) m = Math.min(m, Math.hypot(P[k] - C.x, P[k + 1] - C.y, P[k + 2] - C.z)); b.shift.y += r - 0.018 - m; }
      l = b.steps(foot); foot.z += b.joint('shin_r').z + 0.01 - b.joint('foot_r').z; l = b.steps(foot);
      const [s, h, k] = ['upper_arm_r', 'thigh_r', 'shin_r'].map((n) => b.joint(n));
      return h.y - (s.y + (k.y - s.y) * 0.54);
    };
    const tilt = bisect(lie, -25, 25);
    log(`корпус ${tilt.toFixed(1)}°, колено ${l[0].knee.toFixed(0)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm)}, таз ${b.hips().toArray().map(cm)}`);
    return still(b, log, { levels: { gluteus_maximus: 1, hamstring: 0.6, lower_back: 0.3 }, gear: [{ kind: 'gluteball', at: C.toArray(), r, ribs: true, flat: [[0, -1, 0, 0]] }] });
  },

  // Таз наверху, левая нога выпрямлена в линию с корпусом
  's1558': (fig, log) => {
    const b = bridge(fig, log, { feet: { x: 0.09, z: 0.87, yaw: 5 } });
    b.leg.l = { thigh: b.leg.r.thigh.quat ? { quat: flipQ(b.leg.r.thigh.quat) } : b.leg.r.thigh, shin: { flexion: 3 }, foot: { dorsiflexion: 2 }, toes: {} };
    return still(b, log, { levels: { 'gluteus_maximus@r': 1, 'gluteus_maximus@l': 0.4, 'hamstring@r': 0.6, rectus_abdominis: 0.5, 'quadriceps@l': 0.4 }, gear: [mat(0.39)] });
  },
  's954': (fig, log) => {
    const b = bridge(fig, log, { feet: { x: 0.12, z: 0.86, yaw: 6 }, drop: -4 });
    return still(b, log, { levels: { gluteus_maximus: 1, hamstring: 0.6, lower_back: 0.3 }, gear: [mat(0.39)] });
  },

  // Кисти у затылка, локти в стороны
  's1188': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.17, yaw: 14, knee: 20 });
    const hands = behindEars(b, {}, log);
    squat(b, log, { feet, knee: 104, lean: 30, neck: -4 });
    const [r] = hands.put(['r']); b.mirror('r', ['arm']);
    log(`кисть мимо ${r.off.toFixed(1)} мм, довёрнута ${r.tilt.toFixed(0)}°`);
    return still(b, log, { levels: SQUAT });
  },

  // Выпад назад, петля над коленями растянута между бёдрами
  's100496': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.1, z: 0, yaw: 6 };
    b.pitch = 9; b.spine = { flexion: [0, 0, 1, 1, 0] }; b.neck = { flexion: -2 };
    const low = halve((y) => { b.hipsAt(V(0, y, 0.45)); put(b, 'r', footAt(fig, foot, 58)); return kneeGap(b, 'r') - 0.04; }, 0.44, 0.7);
    const long = halve((z) => { put(b, 'l', footAt(fig, { ...foot, z })); return 0.06 - (b.joint('shin_l').z - z); }, 0.6, 1.05);
    log(`таз ${cm(low)}, шаг ${cm(long)}, колени ${b.leg.r.shin.flexion.toFixed(0)} и ${b.leg.l.shin.flexion.toFixed(0)}°`);
    together(b, log);
    const band = loop(b, 'thigh', log);
    return still(b, log, { levels: legLevels({ quads: 0.8, glute: 1, medius: 0.6, hams: 0.4 }, 'l'), tracks: band.tracks, gear: (_, t) => [band.gear(t)] });
  },

  // Петля на щиколотках, правая прямая нога в стороне, кисти на поясе
  's100491': (fig, log) => {
    const b = new Body(fig);
    b.spine = { flexion: 0 };
    akimbo(b, log);
    b.leg.r = { thigh: { flexion: -2, abduction: 29, rotation: 2 }, shin: { flexion: 3 }, foot: { dorsiflexion: 4 }, toes: {} };
    onOne(b, 'l', { foot: { x: 0.07, z: 0, yaw: 6 }, knee: 10, lead: [0.004, 0] });
    const band = loop(b, 'shin', log);
    return still(b, log, { levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.5, 'tensor_fasciae_latae@r': 0.5, 'gluteus_medius@l': 0.5 }, tracks: band.tracks, gear: (_, t) => [band.gear(t)] });
  },

  // Петля на щиколотках, кисти на поручне, правая прямая нога отведена назад
  's100492': (fig, log) => {
    const rail = { y: 1.02, z: 0.44, r: 0.021 }, b = new Body(fig, { ...gripFor(fig, rail.r, 10, log), slant: 10 }), H = V(0, 0.872, 0);
    b.pitch = 8; b.neck = { flexion: [-1, -2, -2] }; b.spine = { flexion: [-1, -1, 0, 0, 0] };
    b.hipsAt(H); b.step('l', { x: 0.05, z: 0.015, yaw: 6 });
    onRail(b, V(-0.2, rail.y, rail.z), { log });
    swing(b, 'r', { H, p: legOf(fig, { thigh: 30, knee: 3 }).add(H).setX(-0.1), pitch: 30 + 3 + 4, yaw: 6 });
    const band = loop(b, 'shin', log);
    return still(b, log, { levels: both({ gluteus_maximus: 1, hamstring: 0.45 }, 'r'), tracks: band.tracks, gear: (_, t) => [band.gear(t), { kind: 'glutebarre', along: 'x', at: [0, rail.z], y: rail.y, long: 1.15, r: rail.r }] });
  },

  // Лёжа на левом боку лицом к зрителю, правая прямая нога поднята, на голени утяжелитель
  's100480': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 2 }, log), soft = openHand(fig, { spread: 0, curl: [12, 16, 12] });
    b.yaw = -90; b.spine = { flexion: [2, 2, 2, 1, 0] };
    b.fingers.l = soft.fingers; b.fingers.r = H.fingers;
    b.leg.l = { thigh: { flexion: 4, abduction: 1 }, shin: { flexion: 6 }, foot: { dorsiflexion: -8 }, toes: {} };
    b.leg.r = { thigh: { flexion: -2, abduction: 36, rotation: -8 }, shin: { flexion: 2 }, foot: { dorsiflexion: 2 }, toes: {} };
    Object.assign(b.arm.l, { protraction: 4, elevation: 10 }); b.setArm('l', { flexion: 168, abduction: 4, elbow: 22, supination: -60 });
    Object.assign(b.arm.r, { protraction: 6, elevation: -4 }); loose(b, 'r', { flexion: 40, elbow: 60 }); b.fingers.r = H.fingers;
    const hip = b.patch('hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.7), rib = b.patch('rib', /^(spine_0[345]|scapula_l|clavicle_l|upper_arm(_ease\d)?_l)/, (p) => p[0] > 0.03 && p[1] > 1.1), leg = b.patch('leg', /^(shin|foot|toes)(_ease\d)?_l/), head = b.patch('face', /^head/), arm = b.patch('arm l', /^(upper_arm|forearm|radius)(_ease\d)?_l/), low = b.patch('fore l', /^(forearm|radius|hand)(_ease\d)?_l/);
    const settle = () => { bisect((r) => { b.roll = r; return b.gap(rib, Y, 0) - b.gap(hip, Y, 0); }, 110, 60); b.shift.y -= b.gap(hip, Y, T) + 0.006; };
    for (let i = 0; i < 4; i++) {
      settle();
      b.leg.l.thigh.abduction = bisect((a) => { b.leg.l.thigh.abduction = a; return -(b.gap(leg, Y, T) + 0.004); }, -12, 25);
      // рука лежит на коврике, голова — на ней
      const s = b.joint('upper_arm_l'), dir = V(-0.1, 0, 1).normalize();
      let y = b.gap(arm, Y, T) + 0.004;
      b.aim('l', { u: dir.clone().setY((T + 0.045 - s.y) / 0.27), m: V(-1, 0.1, 0), bend: 28, twist: -60 });
      log(`бок: крен ${b.roll.toFixed(1)}°, рука до коврика ${cm(y)}, предплечье ${cm(b.gap(low, Y, T))}`);
    }
    // шея: голова опускается, пока не ляжет на плечо
    b.neck = { flexion: 1, side_bend: 0 }; b.shift.x += 0.17;
    // ладонь нижней руки — на коврике
    const w = b.joint('hand_l'), pl = V(w.x + 0.02, T + H.lift, w.z - 0.03), polel = V(1, 0.05, 0.1); b.fingers.l = H.fingers;
    const q = planted(b, 'l', { p: pl, q: flipQ(H.turn(Y, flip(V(-0.25, 0, 1).normalize()))), pole: polel });
    log(`левая кисть: ошибка ${q.error.toFixed(1)}, доворот ${q.tilt.toFixed(0)}°, ${b.text('l')}, рука до коврика ${cm(b.gap(arm, Y, T))}, кисть ${cm(b.gap(low, Y, T))}`);
    const near = () => { const A = b.surface(head), P = b.surface(arm); let m = Infinity; for (let i = 0; i < A.length; i += 6) for (let j = 0; j < P.length; j += 9) m = Math.min(m, Math.hypot(A[i] - P[j], A[i + 1] - P[j + 1], A[i + 2] - P[j + 2])); return m; };
    let k = 0; for (; k < 16; k++) { b.neck.side_bend = k; if (near() < 0.008) break; }
    log(`голова наклонена на ${k}° на сустав, до руки ${cm(near())} см`);
    const c = b.joint('spine_04'), p = V(c.x - 0.3, T + H.lift, c.z + 0.04), pole = V(-0.2, 0.7, -1);
    b.aimAt('r', p, pole, -80);
    const r = planted(b, 'r', { p, q: H.turn(Y, V(0.25, 0, 1)), pole });
    log(`правая кисть: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`);
    const B = bags(b, ['r']);
    return still(b, log, { levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.5, 'tensor_fasciae_latae@r': 0.5 }, tracks: B.tracks, gear: [...B.gear, mat(b.hips().z + 0.12, 2.2, 0.8)] });
  },

  // Согнутая правая нога поднята в сторону, петля над коленями
  's100479': (fig, log) => {
    const b = fours(fig, log), a = rad(68);
    legBy(b, 'r', V(-Math.sin(a), -Math.cos(a), 0.06), V(-0.06, -0.05, -1), null, { dorsiflexion: 4 });
    const band = loop(b, 'thigh', log, { above: 0.09 });
    return still(b, log, { levels: { ...both({ gluteus_medius: 1, gluteus_minimus: 1, gluteus_maximus: 0.7, tensor_fasciae_latae: 0.4 }, 'r'), 'gluteus_medius@l': 0.4 }, tracks: band.tracks, gear: (_, t) => [band.gear(t), YMAT] });
  },

  's100490': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.21, yaw: 16, knee: 30 });
    squat(b, log, { feet, knee: 98, lean: 27 });
    together(b, log);
    const band = loop(b, 'thigh', log);
    return still(b, log, { levels: { ...SQUAT, gluteus_medius: 0.8 }, tracks: band.tracks, gear: (_, t) => [band.gear(t)] });
  },

  // Мяч между поясницей и стеной, бёдра параллельны полу
  's100498': (fig, log) => {
    const b = new Body(fig), r = 0.275, feet = stance({ x: 0.15, z: 0.44, yaw: 8, knee: 12 });
    b.spine = { flexion: [1, 0, 0, 0, 0] }; b.neck = { flexion: 0 };
    b.hipsAt(V(0, 0.8, 0.2)); b.steps(feet);
    crossArms(fig, b, { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } }, log);
    const legs = sink(b, { feet, knee: 90, z: 0.045, lean: 2 }), C = V(0, b.hips().y + 0.17, -0.45), back = b.surface(b.patch('all back', /^(pelvis|spine)/, (p, n) => n[2] < 0.3));
    for (let i = 0; i < 12; i++) { let m = Infinity; for (let k = 0; k < back.length; k += 3) m = Math.min(m, Math.hypot(back[k] - C.x, back[k + 1] - C.y, back[k + 2] - C.z)); C.z += m - r + 0.018; }
    const zw = C.z - r + 0.045;
    log(`колено ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[0].miss.toFixed(0)}, мяч ${C.toArray().map(cm)}, стена ${cm(zw)}`);
    return still(b, log, { levels: { ...SQUAT, quadriceps: 1, gluteus_maximus: 0.8 }, gear: [{ kind: 'gluteball', at: C.toArray().map((v) => round(v)), r, ribs: true, flat: [[0, 0, -1, -zw]] }, { kind: 'wall', z: round(zw), turn: 180, width: 1.05, height: 1.75 }] });
  },

  // Стойка на правой, левая нога продолжает корпус; лёгкая гантель в левой руке
  's100497': (fig, log) => {
    const kg = 8, b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 });
    b.pitch = 72; b.spine = { flexion: BACK }; b.neck = { flexion: -5 };
    b.leg.l = { thigh: { flexion: 2, abduction: 1 }, shin: { flexion: 6 }, foot: { dorsiflexion: -8 }, toes: {} };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 0 });
    b.hipsAt(V(0, 0.9, 0));
    b.fingers.r = openHand(fig, { spread: -8, curl: [18, 24, 14] }).fingers;
    const arms = () => {
      b.aim('r', { u: V(-0.06, -1, -0.09), m: V(0.25, 0, 1), bend: 11, twist: -14 });
      const u = V(-0.02, -1, -0.02).normalize(), set = { u, m: V(0, 0, 1), bend: 14, twist: -80, axis: V(1, 0, -0.12).normalize() };
      b.aim('l', set); elbowOnly(b, 'l', set);
    };
    arms();
    const l = onOne(b, 'r', { foot: { x: 0.02, z: 0, yaw: 6 }, knee: 16, free: arms, load: () => [[kg / 72, b.hand('l').hold]] });
    log(`опорное колено ${l.knee.toFixed(0)}°, таз ${b.hips().toArray().map(cm)}, гантель ${b.hand('l').hold.toArray().map(cm)}, ${b.text('l')}`);
    return still(b, log, { levels: { ...both({ hamstring: 1, gluteus_maximus: 0.9, gluteus_medius: 0.4 }, 'r'), lower_back: 0.4 }, grips: 'l', gear: (frames) => [{ kind: 'dumbbells', kg, r: KNURL, only: 'l', spin: 0, spinL: b.upright('l', frames[0].world) }] });
  },

  // Стоит на середине ленты, концы в кулаках, руки согнуты
  's100509': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.0125, 8, log), slant: 8 }), feet = { x: 0.12, y: 0.004, z: 0, yaw: 8 };
    stand(b, { feet, hip: 0.872, lean: 0, spine: 0, neck: [0, 0, 0] }, log);
    const set = { u: V(-0.1, -1, 0.06).normalize(), m: V(-0.05, 0.05, 1).normalize(), bend: 104, twist: 80 };
    b.aim('r', set); const r = elbowOnly(b, 'r', { ...set, iters: 150 }); b.mirror('r', ['arm']);
    log(`рука: ошибка ${r.error.toFixed(1)}, ${b.text()}, кулак ${b.hand('r').hold.toArray().map(cm)}`);
    const z = b.arch(feet), k = strap('b', [{ fist: 'r' }, { at: [-0.13, 0.004, round(z)], half: 0.045 }, { at: [0.13, 0.004, round(z)], half: 0.045 }, { fist: 'l' }], { width: 0.05, loop: false, tight: 1.5 });
    return still(b, log, { levels: { biceps: 1, brachialis: 0.7, forearm: 0.4 }, grips: 'rl', gear: (_, t) => [k.gear(t, log)] });
  },

  // Предплечья на большом мяче, тело прямое, носки на полу
  's100504': (fig, log) => {
    const b = new Body(fig), r = 0.36, top = 0.62, dent = 0.045;
    b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: [-1, -1, -1] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: -4 });
    const { elbow, wrist } = onForearms(b, { floor: top, half: [0.15, 0.055], sole: 74, foot: { floor: 0 }, sink: [0.012, 0.006] }, log);
    const C = [0, round(top + dent - r), round((elbow.z + wrist.z) / 2 + 0.02)];
    return still(b, log, { levels: { rectus_abdominis: 1, obliques: 0.7, front_deltoids: 0.5, serratus_anterior: 0.5 }, gear: [{ kind: 'gluteball', at: C, r, ribs: true, flat: [[0, 1, 0, top], [0, -1, 0, 0]] }] });
  },

  's100488': (fig, log) => {
    const b = bridge(fig, log, { feet: { x: 0.15, z: 0.86, yaw: 10 }, out: 0.4 });
    const band = loop(b, 'thigh', log);
    return still(b, log, { levels: { gluteus_maximus: 1, gluteus_medius: 0.8, hamstring: 0.45 }, tracks: band.tracks, gear: (_, t) => [band.gear(t), mat(0.39)] });
  },
  's100489': (fig, log) => {
    const top = 0.14, b = bridge(fig, log, { feet: { x: 0.12, z: 0.88, y: top, yaw: 6 }, drop: -5, spine: [0, 0, 3, 7, 9] });
    return still(b, log, { levels: { gluteus_maximus: 1, hamstring: 0.7, lower_back: 0.3 }, gear: [mat(0.05, 1.2), { kind: 'aerostep', top, long: 0.8, depth: 0.32, z: 0.92 }] });
  },
  's100487': (fig, log) => {
    const b = bridge(fig, log, { feet: { x: 0.165, z: 0.86, yaw: 2 } });
    // мяч между бёдрами у самых колен: бока придавлены
    const k = b.joint('shin_r'), h = b.joint('thigh_r'), c = k.clone().lerp(h, 0.1).setX(0), P = b.surface(b.patch('leg r', /^(thigh|shin)(_ease\d)?_r/));
    let x = -1; for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i + 1] - c.y, P[i + 2] - c.z) < 0.05) x = Math.max(x, P[i]);
    const r = -x + 0.012;
    log(`до внутренней стороны бедра ${cm(-x)} см, мяч ${cm(r)}`);
    return still(b, log, { levels: { gluteus_maximus: 1, abductors: 0.9, hamstring: 0.5 }, gear: [mat(0.39), { kind: 'gluteball', at: c.toArray().map((v) => round(v)), r: round(r), flat: [[1, 0, 0, round(r - 0.009)], [-1, 0, 0, round(r - 0.009)]] }] });
  },

  // Лёжа на животе, лоб на кистях, правая прямая нога поднята
  's100526': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1 }, log), front = (a, c) => (p, n) => n[2] > 0.3 && p[1] > a && p[1] < c;
    dress(b, H);
    const chest = b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.32)), lap = b.patch('lap', /^(pelvis|thigh)/, front(0.7, 0.9)), knee = b.patch('knee l', /^(thigh|shin)(_ease\d)?_l/, front(0.3, 0.6)), foot = b.patch('foot l', /^(foot|toes)_l/), brow = b.patch('brow', /^head/, (p, n) => n[2] > 0.3 && p[1] > 1.6);
    b.spine = { flexion: [-1, -2, -2, -1, 0] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 8 });
    b.setArms({ flexion: 120, abduction: 40, elbow: 90 });
    b.pitch = bisect((p) => { b.pitch = p; b.shift.set(0, 0, 0); return b.gap(lap, Y, 0) - b.gap(chest, Y, 0) + 0.01; }, 75, 115);
    b.shift.y -= b.gap(lap, Y, T) + 0.006;
    b.leg.l = { thigh: { flexion: 0, abduction: 3 }, shin: { flexion: 3 }, foot: { dorsiflexion: -52 }, toes: { extension: -5 } };
    b.leg.l.thigh.flexion = bisect((a) => { b.leg.l.thigh.flexion = a; return b.gap(knee, Y, T) + 0.004 < 0 ? 1 : -1; }, -20, 20);
    b.leg.l.shin.flexion = bisect((a) => { b.leg.l.shin.flexion = a; return b.gap(foot, Y, T) + 0.003; }, -4, 25);
    b.leg.r = { thigh: { flexion: b.leg.l.thigh.flexion - 19, abduction: 4 }, shin: { flexion: 3 }, foot: { dorsiflexion: -30 }, toes: {} };
    const high = T + 0.05; // лоб лежит на кистях, одна поверх другой
    bisect((k) => { b.neck.flexion = k; return -(b.gap(brow, Y, high) + 0.002); }, -14, 22);
    const F = b.surface(brow); let z = -9, y = 9; for (let i = 0; i < F.length; i += 3) if (F[i + 1] < y) { y = F[i + 1]; z = F[i + 2]; }
    for (const [s, up, dz] of [['l', 0, 0.012], ['r', 0.021, -0.006]]) {
      const k = sign(s), dir = V(-k, 0, 0.16).normalize(), p = V(k * 0.085, T + H.lift + up, z + dz - 0.01), pole = V(k, -0.2, 0.1), q = s === 'r' ? H.turn(Y, dir) : flipQ(H.turn(Y, flip(dir)));
      b.aimAt(s, p, pole, -80);
      const r = planted(b, s, { p, q, pole, wrist: 0, lim: { hand: [-60, 40], deviation: [-30, 35] } });
      log(`кисть ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, локоть ${b.joint('forearm_' + s).toArray().map(cm)}, ${b.text(s)}`);
    }
    log(`наклон ${b.pitch.toFixed(1)}°, левое бедро ${b.leg.l.thigh.flexion.toFixed(1)}, голень ${b.leg.l.shin.flexion.toFixed(1)}, шея ${b.neck.flexion.toFixed(1)}, лоб z ${cm(z)}`);
    const B = bags(b);
    return still(b, log, { levels: both({ gluteus_maximus: 1, hamstring: 0.6 }, 'r'), tracks: B.tracks, gear: [...B.gear, mat(b.hips().z - 0.05, 2.0)] });
  },

  // Пятки вместе, носки врозь, колени над носками; левая кисть на станке, правая рука округлена в сторону
  's90083': (fig, log) => {
    const rail = { x: 0.43, y: 0.98, r: 0.021 }, b = new Body(fig), G = gripFor(fig, rail.r, 10, log), feet = stance({ x: 0.055, yaw: 56, knee: 60 });
    b.spine = { flexion: [0, 0, 0, 0, 0] }; b.hipsAt(V(0, 0.75, 0)); b.steps(feet);
    squat(b, log, { feet, knee: 78, lean: 0, neck: 0 }); b.spine = { flexion: 0 };
    b.grasp({ ...G, slant: 10 }, ['l']);
    const S = b.joint('upper_arm_l'), P = V(rail.x, rail.y, S.z + 0.2), pole = V(0.5, -1, -0.5);
    b.aimAt('l', P.clone().add(V(-0.06, 0.05, -0.03)), pole, -80);
    let r; for (let i = 0; i < 3; i++) r = b.reach('l', (h) => [at(h.hold, P), along(h.dir, V(0.35, 0, -1).normalize(), 20), elbowTo(h, pole, 80)], { iters: 120, lim: { hand: [-45, 45] } });
    b.fingers.r = openHand(fig, { spread: 2, curl: [10, 14, 10] }).fingers;
    b.aim('r', { u: V(-1, -0.28, 0.42), m: V(0.1, 0.12, 1), bend: 34, twist: -15 });
    log(`станок: ошибка ${r.error.toFixed(1)}, ${b.text('l')}`);
    return still(b, log, { levels: { abductors: 1, quadriceps: 0.8, gluteus_maximus: 0.7, calves: 0.3 }, gear: [{ kind: 'glutebarre', along: 'z', at: [rail.x, round(P.z - 0.05)], y: rail.y, long: 1.15, r: rail.r }] });
  },

  // Корпус наклонён, ладони на бёдрах, живот втянут
  's90094': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.13, yaw: 8, knee: 12 });
    b.hipsAt(V(0, 0.8, 0)); b.steps(feet);
    squatting(b, { feet, knee: [26, 26], lean: [36, 36], neck: [-3, -3] })(0);
    b.spine = { flexion: [4, 4, 3, 2, 0] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 6 });
    const h = b.joint('thigh_r'), k = b.joint('shin_r'), th = k.clone().sub(h).normalize(), n = V(-0.15, 0.1, 1), pole = V(-1, 0.1, -0.5);
    n.addScaledVector(th, -n.dot(th)).normalize();
    b.setArm('r', { flexion: 45, abduction: 12, elbow: 20, supination: -130 });
    const held = lay(b, 'r', { host: /^(thigh|shin)(_ease\d)?_r/, hold: 'thigh_r', to: h.clone().lerp(k, 0.62).addScaledVector(n, 0.07), n, dir: V(0.3, 0, 0).add(th), pole, wrist: -30, thumb: [0, 34, 8], flex: [14, 20] }, log), r = touch(b, 'r', held, { pole, iters: 100, wrist: -30 });
    log(`кисть на бедре: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`);
    b.mirror('r', ['arm']); b.fingers.l = b.fingers.r;
    return still(b, log, { levels: { transversus_abdominis: 1, rectus_abdominis: 0.6, internal_oblique: 0.8, external_oblique: 0.5 } });
  },
};
