// Приседания без штанги: свой вес, гантели, гиря, резинка, мяч между коленями, у стены, на одной ноге, с выпрыгиванием.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, at, cm, elbowTo, facing, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { halve, hangArms, loads } from './lib/lunge-kit.mjs';
import { FPS, balance, curve, foot as standing, hopper, leap, legText, loop, rise } from './lib/jumps-air.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { root } from './lib/solve.mjs';
import { breath, hold, legSpan } from './lib/stretch-pose.mjs';
import { apart, squatting, stance, tell } from './lib/squat-body.mjs';
import { dress } from './lib/hands.mjs';
import { ARMS, BACK, BELL, LEVELS, LOOSE, QUADS, SQUAT, armsAhead, byHorns, hook, mix, onShoulders, quads } from './lib/squats2.mjs';

export const moves = {
  // Без веса: таз назад и вниз, руки поднимаются вперёд и уравновешивают его
  'air-squat': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), feet = stance({ x: 0.185, yaw: 16, knee: 22 }), lean = [35, 2];
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const arms = (u) => { b.pitch = mix(lean, u); armsAhead(b, { up: mix([88, 4], u), side: mix([3, 8], u), bend: mix([10, 14], u), twist: mix([-45, -8], u), protraction: mix([10, 0], u) }); };
    const body = squatting(b, { feet, lean, knee: [124, 6], neck: [-7, -1], extra: arms });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    return cycle(b, log, { rhythm: tempo(SQUAT), levels: LEVELS, gear: () => [], pose: (u) => { body(u); } });
  },

  // Гантели висят по бокам, стопы поставлены уже: колени не упираются в гантели
  'dumbbell-squat': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), feet = stance({ x: 0.13, yaw: 10, knee: 11 }), kg = 12, lean = [33, 3];
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    let first = true;
    const arms = (u) => { b.pitch = mix(lean, u); hangArms(b, { side: mix([0.3, 0.22], u), fore: mix([-0.02, -0.1], u), bend: 17 }, first); first = false; };
    const body = squatting(b, { feet, lean, knee: [121, 7], neck: [-7, -1], extra: arms, what: () => b.com(loads(b, kg)).z });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, loads(b, kg)); log(`  гантель ${xyz(b.hand('r').hold)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: tempo(SQUAT), levels: { ...LEVELS, forearm: 0.25, trapezius_upper: 0.2 }, grips: 'r', gear: (frames) => dumbbells(kg)(b, frames), pose: (u) => { body(u); } });
  },

  // Стопы шире плеч, резиновая петля выше колен тянет их внутрь, руки сложены перед грудью
  'band-sumo-squat': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.31, yaw: 36, knee: 58 });
    b.spine = BACK; b.hipsAt(V(0, 0.84, 0)); b.steps(feet);
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.13, 0.27)) }, log);
    const body = squatting(b, { feet, lean: [20, 2], knee: [113, 9], neck: [-6, -2] });
    body(0.5);
    const loop = strap('knee', SIDES.map((s) => ring(b, s, 'thigh', { above: 0.095 })), { width: 0.055 });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    const res = cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...quads(0.6), gluteus_maximus: 1, gluteus_medius: 0.9, gluteus_minimus: 0.8, abductors: 0.5 },
      pose: (u) => { body(u); return { tracks: loop.tracks(b.world()) }; }, gear: (frames, tracks) => [loop.gear(tracks, log)],
    });
    loop.drift(res.frames, log);
    return res;
  },

  // Небольшой мяч зажат между коленями: расстояние между ними одинаковое весь повтор
  'ball-squeeze-squat': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.178, z: 0, yaw: 8 }, lean = [31, 3], press = 0.006;
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0)); b.steps(foot);
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.13, 0.27)) }, log);
    const leg = b.patch('inner', /^(thigh|shin)(_ease\d)?_r$/);
    /** Середина мяча — между коленями, чуть выше суставов; near — от неё до кожи. */
    const spot = () => { const k = b.joint('shin_r'), h = b.joint('thigh_r'); return k.addScaledVector(h.sub(k).normalize(), 0.035).setX(0); };
    const near = (c = spot()) => { const P = b.surface(leg); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m; };
    const turn = {}, feet = (u) => stance({ ...foot, knee: turn[u] ?? foot.yaw }), body = squatting(b, { feet, lean, knee: [122, 14], neck: [-6, -2] });
    body(1);
    const r = round(near() + press);
    // куда развернуть колени на этой глубине, чтобы между ними помещался ровно этот мяч
    const pose = (u) => { if (turn[u] === undefined) halve((a) => { turn[u] = a; body(u); return near() + press - r; }, -12, 30, 14); body(u); return spot(); };
    turn[1] = foot.yaw;
    for (const u of [1, 0.5, 0]) { const c = pose(u); tell(b, log, `u ${u}`, foot); log(`  мяч ${xyz(c)}, до кожи ${cm(near(c))} см, колени наружу ${turn[u].toFixed(1)}°`); }
    log(`мяч ${cm(r * 2)} см`);
    return cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...quads(0.9), abductors: 1, gluteus_maximus: 0.7, erector_spinae: 0.3 },
      pose: (u) => ({ tracks: { ball: pose(u).toArray().map((v) => round(v)) } }), gear: () => [{ kind: 'smallball', r }],
    });
  },

  // Гиря у груди: ладони сжимают дужку с боков, шар внизу; присед глубокий, локти проходят между коленями
  'kettlebell-goblet-squat': (fig, log) => {
    const slant = 12, b = new Body(fig, { ...gripFor(fig, BELL.r, slant, log), slant }), feet = stance({ x: 0.235, yaw: 30, knee: 38 });
    b.spine = BACK; b.neck = { flexion: -3 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -4 });
    b.hipsAt(V(0, 0.87, 0)); b.pitch = 0; b.steps(feet);
    const K = byHorns(b, { at: [0, 0.195], tilt: 28, pole: V(-0.1, -1, 0.15) }, log), mass = () => V(...K.mass());
    const body = squatting(b, { feet, lean: [25, 2], knee: [131, 7], neck: [-7, -3], what: () => b.com([[0.22, mass()]]).z });
    const arm = b.patch('fore', /^(forearm|radius|upper_arm)(_ease\d)?_r$/);
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, [[0.22, mass()]]); const g = apart(b, arm, b.patch('leg', /^(thigh|shin)(_ease\d)?_r$/)), t = apart(b, arm, b.patch('ribs', /^(spine|pelvis)/)); log(`  рука до ноги ${g.gap.toFixed(0)} мм (${xyz(g.where)}), до туловища ${t.gap.toFixed(0)} мм`); }
    return cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...LEVELS, gluteus_maximus: 0.9 }, gear: () => [{ kind: 'kettlebell', kg: 16 }],
      pose: (u) => { body(u); return { at: { r: V(...K.hold().slice(0, 3)) }, tracks: { bell: K.track() } }; },
    });
  },

  // Гантели задними головами лежат на плечах, локти впереди, корпус почти прямой
  'dumbbell-front-squat': (fig, log) => {
    const slant = 8, kg = 12, b = new Body(fig, { ...gripFor(fig, KNURL, slant, log), slant }), feet = stance({ x: 0.19, yaw: 20, knee: 26 });
    b.spine = BACK; b.neck = { flexion: -3 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 2 });
    b.hipsAt(V(0, 0.87, 0)); b.pitch = 0; b.steps(feet);
    onShoulders(b, { x: 0.172, fore: 0.13, rise: 4, head: [0.058, 0.074], pole: V(-0.1, -0.4, 1) }, log);
    const body = squatting(b, { feet, lean: [22, 2], knee: [124, 7], neck: [-6, -3], what: () => b.com(loads(b, kg)).z });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, loads(b, kg)); }
    return cycle(b, log, { rhythm: tempo(SQUAT), levels: { ...LEVELS, gluteus_maximus: 0.7, front_deltoids: 0.4, abs: 0.3 }, grips: 'r', gear: (frames) => dumbbells(kg)(b, frames), pose: (u) => { body(u); } });
  },

  // Стопы широко, носки наружу; гантель висит между ног, её держат двумя руками за верхнюю голову
  'plie-dumbbell-squat': (fig, log) => {
    const b = new Body(fig), H = hook(fig, { kg: 16 }, log), feet = stance({ x: 0.36, yaw: 46, knee: 62 }), lean = [16, 2], pole = V(-0.6, 0, -1);
    dress(b, H);
    b.spine = BACK; b.hipsAt(V(0, 0.83, 0)); b.steps(feet);
    let first = true;
    let share = 1;
    /** Где висит гантель: под плечами и чуть впереди, чтобы не задевать бёдра. */
    const spot = () => { const S = b.joint('upper_arm_r'); return V(0, S.y - 0.672, S.z + mix([0.12, 0.132], share)); };
    const hands = () => {
      const p = H.place(spot());
      if (first) b.aimAt('r', p, pole, 0);
      const r = b.reach('r', (h) => [at(h.wrist, p, 2000), facing(h.m, H.q, 14), elbowTo(h, pole, 40)], { iters: first ? 200 : 40, stiff: 0.2, lim: { hand: [-40, 40] } });
      first = false;
      const tilt = b.plant('r', H.q);
      b.mirror('r', ['arm']);
      return { r, tilt };
    };
    const body = squatting(b, { feet, lean, knee: [112, 9], neck: [-5, -2], extra: (u) => { share = u; b.pitch = mix(lean, u); hands(); }, what: () => b.com([[0.22, spot()]]).z });
    const pose = (u) => { body(u); return hands(); };
    for (const u of [1, 0.5, 0]) { const { r, tilt } = pose(u), h = b.hand('r'); tell(b, log, `u ${u}`, feet, [[0.22, spot()]]); log(`  гантель ${xyz(spot())}, низ ${cm(spot().y - 0.146)} см от пола; промах кисти ${(h.wrist.distanceTo(H.place(spot())) * 1000).toFixed(2)} мм, доворот ${tilt.toFixed(1)}°, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...quads(0.8), gluteus_maximus: 1, abductors: 0.8, forearm: 0.2 }, gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }],
      pose: (u) => { pose(u); return { tracks: { bell: H.track(spot()) } }; },
    });
  },

  // Руки скрещены на груди: из приседа — прыжок вверх, мягкое приземление и сразу следующий присед
  'jump-squat': (fig, log) => {
    const AIR = 12 / FPS, on = AIR / 2, low = 1.0, stay = 0.1, off = 1.55, T = (off + AIR / 2), b = new Body(fig), foot = { x: 0.165, z: 0, yaw: 14, pole: V(-Math.sin(rad(19)), 0, Math.cos(rad(19))) };
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0));
    crossArms(fig, b, ARMS, log);
    const total = Math.round(T * FPS) / FPS, lift = total - AIR / 2, mid = b.arch(foot); // t = 0 — верх прыжка
    const lean = curve([[0, 3], [on, 12], [on + 0.24, 24], [low, 36], [low + stay, 36], [lift, 5]], total), neck = curve([[0, -1.5], [low, -7], [low + stay, -7], [lift, -2]], total), z = curve([[0, 0.085], [on, 0.085], [low - 0.3, mid], [low + stay, mid], [lift, 0.09]], total);
    const posture = (t) => { b.pitch = lean(t); b.neck = { flexion: neck(t) }; };
    /** Высота центра тяжести, при которой колени согнуты на knee °. */
    const height = (t, heel, knee) => { posture(t); let lo = 0.45, hi = 1.2; for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, z(t)), () => { const f = standing(b, 'r', { ...foot, heel }); b.mirror('r', ['leg']); return f; }); if (r.knee > knee) lo = y; else hi = y; } return lo; };
    const heels = [32, 48, 30], [y0, y1, deep] = [height(lift, heels[0], 30), height(on, heels[2], 34), height(low, 0, 116)];
    const y = curve([[low, deep, 0, 1], [low + stay, deep, 0, 4], [low + stay + 0.24, deep + 0.13, 1.08, 5], ...leap(lift, AIR, y0, y1).map(([t, ...v]) => [t > total ? t - total : t, ...v]), [on + 0.22, y1 - 0.2, -0.5, 1.2]], total);
    log(`отрыв ${cm(y0)}, касание ${cm(y1)}, низ ${cm(deep)} см; полёт ${AIR.toFixed(2)} с, прыжок на ${cm(rise(AIR))} см, повтор ${total.toFixed(2)} с`);
    const jump = hopper(b, { period: total, flights: [{ off: lift - total, on, heel: heels, low: 0, knee: 20, late: 2.6, settle: { heel: 0.12, knee: 0.15 } }], com: (t) => V(0, y(t), z(t)), place: () => foot, posture });
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'down', dur: low }, { id: 'touch', dur: stay }, { id: 'up', dur: total - low - stay }]), levels: { ...QUADS, gluteus_maximus: 0.9, gastrocnemius_medial: 0.7, gastrocnemius_lateral: 0.7, soleus: 0.6, hamstring: 0.3 }, gear: () => [],
      pose: (t) => { const r = jump(t); rows.push(`${t.toFixed(3)} ${legText(b, r)}, низ стопы ${cm(b.gap(b.patch('sole', /^(foot|toes)_r/), Y, 0))}, корпус ${b.pitch.toFixed(0)}°`); return {}; },
    });
    rows.slice(-Math.round(total * FPS)).filter((_, i) => i % 2 === 0).forEach((r) => log(r));
    return res;
  },

  // Спина прижата к стене, колени и таз согнуты под прямым углом; выход — съехать спиной вверх по стене
  'wall-sit': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.12, z: 0, yaw: 5 }, Z1 = V(0, 0, 1), soft = 0.004;
    b.spine = { flexion: 0 }; b.neck = { flexion: 0 }; b.hipsAt(V(0, 0.87, 0));
    crossArms(fig, b, ARMS, log);
    b.hipsAt(V(0, 0.48, -0.42)); b.pitch = 0; b.steps(foot);
    const seat = b.patch('seat', /^(pelvis|thigh|spine_0[12])/, (p, n) => n[2] < -0.3 && p[1] > 0.84), back = b.patch('back', /^(spine_0[345]|scapula)/, (p, n) => n[2] < -0.3);
    // наклон, при котором стены касаются и таз, и лопатки
    b.pitch = root((a) => { b.pitch = a; b.steps(foot); return (b.gap(seat, Z1, 0) - b.gap(back, Z1, 0)) * 100; }, 0, 2);
    b.steps(foot);
    const ankle = b.joint('foot_r'), wall = round(b.gap(seat, Z1, 0) + soft - (b.hips().z - (ankle.z - 0.4223))), D = legSpan(fig, 90);
    log(`корпус ${b.pitch.toFixed(1)}°, стена z ${wall}, голеностоп до таза ${cm(D)} см`);
    const pose = (u, t) => {
      const k = lerp(28, 90, u), d = legSpan(fig, k), air = breath(t);
      b.spine = { flexion: [0, 0, -0.15 * air, -0.2 * air, -0.2 * air] };
      let legs;
      for (let i = 0; i < 4; i++) {
        b.shift.z += wall - soft - Math.min(b.gap(seat, Z1, 0), b.gap(back, Z1, 0) + 0.003);
        const h = b.joint('thigh_r');
        b.shift.y += ankle.y + Math.sqrt(d * d - (h.x - ankle.x) ** 2 - (h.z - ankle.z) ** 2) - h.y;
        legs = b.steps(foot);
      }
      return legs;
    };
    for (const u of [1, 0.5, 0]) { const l = pose(u, 9); tell(b, log, `u ${u}`, foot); log(`  не достаёт ${l[0].miss.toFixed(1)} мм, до стены: таз ${cm(b.gap(seat, Z1, wall))}, лопатки ${cm(b.gap(back, Z1, wall))}, затылок ${cm(b.gap(b.patch('nape', /^head/), Z1, wall))} см`); }
    return cycle(b, log, { rhythm: hold(1.8), levels: { ...QUADS, gluteus_maximus: 0.4, hamstring: 0.4, abductors: 0.25 }, gear: () => [{ kind: 'wall', z: wall, turn: 180, width: 1.3, height: 1.75 }], pose: (u, t) => { pose(u, t); } });
  },

  // Присед на правой ноге до конца; левая прямая нога и руки всё время вытянуты вперёд и держат равновесие
  'pistol-squat': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), foot = { x: 0.05, z: 0, yaw: 6, pole: V(-0.1, 0, 1) }, over = V(-foot.x - 0.008, 0, b.arch(foot));
    const T = { knee: [131, 7], lean: [38, 3], curl: [5, 0], neck: [-11, -1], leg: [86, 34], roll: [0, -1.5] };
    b.hipsAt(V(-0.05, 0.87, 0));
    const pose = (u) => {
      const at = (k) => mix(T[k], u), d = legSpan(fig, at('knee')), c = at('curl');
      b.pitch = at('lean'); b.roll = at('roll'); b.spine = { flexion: [c, c, c, c * 0.8, c * 0.6] }; b.neck = { flexion: at('neck') };
      b.leg.l = { thigh: { flexion: at('leg') + b.pitch, abduction: 1, rotation: 2 }, shin: { flexion: 5 }, foot: { dorsiflexion: 6 }, toes: {} };
      armsAhead(b, { up: mix([90, 82], u), side: 3, bend: 9, twist: -45, protraction: 10 });
      let r = b.step('r', foot);
      for (let i = 0; i < 9; i++) {
        const m = b.com(), a = b.joint('foot_r'), h = b.joint('thigh_r');
        b.shift.x += over.x - m.x; b.shift.z += over.z - m.z;
        h.x += over.x - m.x; h.z += over.z - m.z;
        b.shift.y += a.y + Math.sqrt(Math.max(0.01, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
        r = b.step('r', foot);
      }
      return r;
    };
    for (let i = 0; i < 6; i++) pose(1);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u), c = b.com(); tell(b, log, `u ${u}`, foot); log(`  не достаёт ${r.miss.toFixed(1)} мм, центр тяжести вбок от стопы ${cm(c.x - over.x)}, левая стопа над полом ${cm(b.gap(b.patch('sole', /^(foot|toes)_l/), Y, 0))}, между ног ${apart(b, b.patch('free', /^(thigh|shin|foot)(_ease\d)?_l$/), b.patch('own', /^(shin|foot|toes)(_ease\d)?_r$/)).gap.toFixed(0)} мм`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }]), gear: () => [], pose: (u) => { pose(u); },
      levels: { ...Object.fromEntries(Object.entries(QUADS).map(([n, v]) => [`${n}@r`, v])), 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.6, 'hamstring@r': 0.4, 'adductor_magnus@r': 0.4, 'rectus_femoris@l': 0.4, 'iliacus@l': 0.4, 'psoas_major@l': 0.4, abs: 0.35 },
    });
  },
};
