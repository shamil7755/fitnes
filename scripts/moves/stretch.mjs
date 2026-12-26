// Растяжка стоя, у стены и на колене: удержание, спокойный выход и вход. t = 0 — самое сильное растяжение.
import { V, lerp, rad } from './lib/kit.mjs';
import { Body, Y, Z, cm, xyz } from './lib/body.mjs';
import { kneeling, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { ankles, breath, hipHeight, hold, lowest } from './lib/stretch-pose.mjs';
import { Skin, lay, slide, touch } from './lib/stretch-touch.mjs';

/** Смесь двух поз: [начало, растяжение] → число или список для u. */
const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));

export const moves = {
  // Ладони на стене, правая нога сзади прямая, пятка на полу; таз идёт вперёд, пока тело не вытянется от пятки до макушки
  'wall-calf-stretch': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), W = { kind: 'wall', z: 0.52, width: 1.05, height: 1.78 };
    dress(b, H);
    const feet = { r: { x: 0.095, z: -0.55, yaw: 2 }, l: { x: 0.095, z: 0.08, yaw: 3 } }, A = ankles(b, feet);
    const q = H.turn(Z.clone().negate(), V(0.05, 1, 0)), p = V(-0.18, 1.35, W.z - H.lift), pole = V(-0.4, -1, -0.2);
    const body = (u, t) => {
      const air = -0.4 * breath(t);
      b.pitch = mix([27, 21], u); b.pelvis = { flexion: mix([3, -4], u) };
      b.spine = { flexion: [...mix([[-1, -1, 0], [2, 1, 0]], u), air, air] }; b.neck = { flexion: mix([-7, -5], u) };
      b.hipsAt(V(0, 0.8, mix([-0.235, -0.145], u)));
      hipHeight(b, 'r', A.r, mix([20, 3], u));
      return b.steps(feet);
    };
    const arms = (iters) => { const r = planted(b, 'r', { p, q, pole }, { iters }); b.mirror('r', ['arm']); return r; };
    body(1, 0);
    b.aimAt('r', p, pole, -80);
    arms(150);
    const res = cycle(b, log, {
      rhythm: hold(), pose: (u, t) => { body(u, t); arms(30); },
      levels: { 'gastrocnemius_medial@r': 1, 'gastrocnemius_lateral@r': 1, 'soleus@r': 0.6 }, gear: () => [W],
    });
    for (const u of [1, 0]) { const legs = body(u, 0), r = arms(60), h = b.hand('r'); log(`${u ? 'растяжение' : 'начало'}: таз ${cm(b.hips().y)} см, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Подъём правой стопы на скамье позади; таз подкручен, корпус прямой, левое колено чуть согнуто
  'quad-stretch-bench': (fig, log) => {
    const b = new Body(fig), top = 0.45, drop = 28, foot = kneeling(fig, drop), F = { r: null, l: { x: 0.105, z: 0, yaw: 6 } }, A = ankles(b, F);
    const back = V(-0.1, top - 0.012 - lowest(fig, foot), -0.36);
    const body = (u, t) => {
      const air = -0.4 * breath(t);
      b.pitch = mix([7, -1], u); b.pelvis = { flexion: mix([5, -9], u) };
      b.spine = { flexion: [...mix([[-2, -1, 0], [4, 3, 1]], u), air, air] }; b.neck = { flexion: mix([-2, 0], u) };
      let r, l;
      for (let i = 0; i < 4; i++) {
        hipHeight(b, 'l', A.l, mix([8, 24], u));
        l = b.step('l', F.l); r = b.legTo('r', { p: back, q: foot, pole: V(0, -1, 1) });
        const c = b.com(); b.shift.x += 0.055 - c.x; b.shift.z += mix([0.02, 0.035], u) - c.z;
      }
      hipHeight(b, 'l', A.l, mix([8, 24], u));
      return [b.legTo('r', { p: back, q: foot, pole: V(0, -1, 1) }), b.step('l', F.l)];
    };
    b.hipsAt(V(0.03, 0.85, 0));
    b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
    body(1, 0);
    // кисти на поясе: ладонь на боку таза, пальцы вперёд и чуть вниз
    const h = b.joint('thigh_r'), pole = V(-1, 0, -0.25);
    const held = lay(b, 'r', { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: V(h.x - 0.065, h.y + 0.165, h.z), n: V(-1, 0.36, 0), dir: V(0.2, -0.35, 1), thumb: [-10, 50, 5], flex: [12, 22], pole, wrist: -45 }, log);
    b.fingers.l = held.fingers;
    const arms = (iters) => { const r = touch(b, 'r', held, { pole, iters, wrist: -45 }); b.mirror('r', ['arm']); return r; };
    const res = cycle(b, log, {
      rhythm: hold(), pose: (u, t) => { body(u, t); arms(30); },
      levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'iliacus@r': 0.5, 'psoas_major@r': 0.5 },
      gear: () => [{ kind: 'bench', top, width: 0.29, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [-0.1, back.z - 0.1, 90] }],
    });
    for (const u of [1, 0]) { const legs = body(u, 0); log(`${u ? 'растяжение' : 'начало'}: таз ${cm(b.hips().y)} см, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, правое колено ${xyz(b.joint('shin_r'))}, бедро ${xyz(b.joint('thigh_r'))}, голеностоп ${xyz(b.joint('foot_r'))}`); }
    return res;
  },

  // Правое колено на коврике, таз подкручен и подан вперёд, правая рука тянется вверх и через голову влево
  'hip-flexor-stretch': (fig, log) => {
    const b = new Body(fig), M = { kind: 'mat', width: 0.66, length: 1.75, thick: 0.012, z: 0.02 }, drop = 27, foot = kneeling(fig, drop), F = { x: 0.12, z: 0.33, y: M.thick, yaw: 4 };
    const knee = V(-0.09, M.thick + 0.05, -0.22), ankle = V(-0.095, M.thick - 0.002 - lowest(fig, foot), knee.z - 0.3985), THIGH = 0.4223;
    const body = (u, t) => {
      const air = -0.4 * breath(t), a = rad(mix([-1, 21], u)), side = u;
      b.pitch = mix([2, -2], u); b.pelvis = { flexion: mix([4, -10], u), side_bend: 2 * side };
      b.spine = { flexion: [...mix([[-1, -1, 0], [4, 3, 1]], u), air, air], side_bend: [4 * side, 6 * side, 6.5 * side, 6 * side, 4 * side] };
      b.neck = { flexion: mix([-1, -1], u), side_bend: 2 * side };
      for (let i = 0; i < 3; i++) { const h = b.joint('thigh_r'); b.shift.add(V(knee.x + 0.004, knee.y + THIGH * Math.cos(a), knee.z + THIGH * Math.sin(a)).sub(h)); }
      return [b.legTo('r', { p: ankle, q: foot, pole: V(0, -1, 0.3) }), b.step('l', F)];
    };
    body(1, 0);
    b.setArm('l', { flexion: 30, abduction: 10, elbow: 40, supination: -80 });
    const k = b.joint('shin_l'), h = b.joint('thigh_l'), to = h.clone().lerp(k, 0.5).add(V(0, 0.07, 0)), pole = V(0.8, 0.1, -0.7);
    const held = lay(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to, n: V(0.1, 1, 0), dir: V(-0.35, 0, 1), thumb: [0, 30, 8], flex: [14, 20], pole, wrist: -30 }, log);
    b.fingers.r = openHand(fig, { spread: 1, curl: [12, 16, 12] }).fingers;
    const arms = (u, iters) => {
      const r = touch(b, 'l', held, { pole, iters, wrist: -30 });
      // рука идёт через сторону вверх и дальше над головой: a — угол от опущенной руки, g — куда сгибается локоть (вперёд → к голове)
      const a = rad(mix([9, 211], u)), g = rad(mix([8, 82], u)), d = V(-Math.sin(a), -Math.cos(a), 0.14 * Math.sin(Math.PI * u) + 0.03), up = V(-Math.cos(a), Math.sin(a), 0);
      Object.assign(b.arm.r, { elevation: mix([0, 6], u) });
      b.aim('r', { u: d, m: up.multiplyScalar(Math.sin(g)).addScaledVector(Z, Math.cos(g)), bend: mix([14, 22], u), twist: mix([-10, 50], u) });
      Object.assign(b.arm.r, { hand: 5, deviation: 0 });
      return r;
    };
    const res = cycle(b, log, {
      rhythm: hold(2.2), pose: (u, t) => { body(u, t); arms(u, 30); },
      levels: { 'iliacus@r': 1, 'psoas_major@r': 1, 'rectus_femoris@r': 1, 'external_oblique@r': 0.4, 'internal_oblique@r': 0.4, 'latissimus_dorsi@r': 0.25, 'tensor_fasciae_latae@r': 0.5, 'sartorius@r': 0.5 },
      gear: () => [M],
    });
    for (const u of [1, 0]) { const legs = body(u, 0), r = arms(u, 60); log(`${u ? 'растяжение' : 'начало'}: таз ${cm(b.hips().y)} см, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, правое колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, левая рука: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}`); }
    return res;
  },

  // Предплечья и ладони стоят на стенах отвесно, локти на высоте плеч; грудь идёт в угол, а руки остаются на месте
  'corner-chest-stretch': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), W = { kind: 'corner', z: 0.5, width: 1.0, height: 1.9 };
    dress(b, H);
    const n = V(1, 0, -1).normalize(), side = V(-1, 0, -1).normalize(); // нормаль правой стены и направление вдоль неё от угла
    const F = { l: { x: 0.095, z: 0.12, yaw: 3 }, r: { x: 0.1, z: -0.29, yaw: 5, heel: 30 } };
    const body = (u, t) => {
      const air = -0.4 * breath(t);
      b.pitch = mix([1, 6], u); b.pelvis = { flexion: mix([1, -5], u) };
      b.spine = { flexion: [...mix([[0, 0, 0], [1, 0, -1]], u), mix([0, -2], u) + air, mix([0, -2], u) + air] }; b.neck = { flexion: mix([0, 0], u) };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: mix([5, -13], u), elevation: mix([-1, -3], u) });
      b.hipsAt(V(0, mix([0.85, 0.843], u), mix([-0.07, 0.1], u)));
      return b.steps(F);
    };
    body(1, 0);
    const sh = b.joint('upper_arm_r'), wall = (k, d, y) => V(0, y, W.z).addScaledVector(side, k).addScaledVector(n, d); // точка: k — вдоль стены от угла, d — от стены
    const E = wall(0.66, 0.045, sh.y + 0.015), p = wall(0.66, H.lift, E.y + 0.247), q = H.turn(n, Y), pole = V(-0.6, -1, -0.5);
    const arms = (iters) => {
      const r = planted(b, 'r', { p, q, pole: null, wrist: 0, rest: (h) => [h.elbow.clone().sub(E).dot(n) * 1000, (h.elbow.y - E.y) * 200, h.elbow.clone().sub(E).dot(side) * 100] }, { iters });
      b.mirror('r', ['arm']);
      return r;
    };
    b.aimAt('r', p, pole, -60);
    arms(150);
    // локоть отходит от стены ровно настолько, чтобы мышцы предплечья легли на неё, а не вошли
    const flesh = fig.select(/^(forearm|radius|ulna)(_ease\d)?_r/), deep = () => { const { P } = fig.surface(b.world(), flesh); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, P[i] * n.x + (P[i + 2] - W.z) * n.z); return m; };
    for (let i = 0; i < 4; i++) { let m = Infinity; for (const u of [1, 0]) { body(u, 0); arms(60); m = Math.min(m, deep()); } E.addScaledVector(n, -0.003 - m); log(`предплечье до стены ${(m * 1000).toFixed(1)} мм`); }
    body(1, 0);
    arms(60);
    log(`плечо ${xyz(b.joint('upper_arm_r'))}, локоть на стене ${xyz(E)}: до него ${cm(sh.distanceTo(E))} см (плечо 27.1)`);
    const res = cycle(b, log, {
      rhythm: hold(1.8), pose: (u, t) => { body(u, t); arms(30); },
      levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 1, pectoralis_major_abdominal: 0.8, deltoid_anterior: 0.5, biceps_brachii_short: 0.4 }, gear: () => [W],
    });
    for (const u of [1, 0]) { const legs = body(u, 0), r = arms(60), h = b.hand('r'); log(`${u ? 'растяжение' : 'начало'}: колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Правая рука почти прямая и лежит поперёк груди, левая ладонь держит её за локоть и прижимает к себе
  'cross-body-shoulder-stretch': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.11, z: 0, yaw: 9 };
    stand(b, { feet, hip: 0.872 }, log);
    b.fingers.r = openHand(fig, { spread: 1, curl: [12, 16, 12] }).fingers;
    const right = (u) => {
      const a = rad(mix([62, 43], u)), d = V(Math.cos(a), mix([-0.17, -0.2], u), Math.sin(a)).normalize(), back = V(Math.sin(a), 0, -Math.cos(a));
      const m = V(0, Math.SQRT1_2, 0).addScaledVector(back, Math.SQRT1_2);
      Object.assign(b.arm.r, { protraction: mix([8, 18], u), elevation: -6 });
      for (let i = 0; i < 2; i++) b.aim('r', { u: d, m, bend: 9, twist: 0 });
    };
    const body = (u, t) => { const air = -0.4 * breath(t); b.spine = { flexion: [0, 0, 0, air, air] }; right(u); };
    body(1, 0);
    const h = b.hand('r'), ax = h.elbow.clone().sub(h.shoulder).normalize(), pole = V(0.5, -1, 0.3), lim = { supination: [-70, 8], deviation: [-12, 25] };
    const n = V(-ax.z, 0, ax.x).multiplyScalar(0.75).addScaledVector(Y, -0.65), to = h.elbow.clone().lerp(h.wrist, 0.15);
    n.addScaledVector(ax, -n.dot(ax)).normalize();
    to.addScaledVector(n, 0.043);
    b.setArm('l', { flexion: 45, abduction: 10, elbow: 100, supination: -20 });
    Object.assign(b.arm.l, { protraction: 8, elevation: -4 });
    const held = lay(b, 'l', { host: /^(upper_arm|forearm|radius)(_ease\d)?_r/, hold: 'upper_arm_r', to, n, dir: V(-0.8, 0.5, 0.3), pole, wrist: 5, stiff: 3, flex: [30, 35], thumb: [0, 25, 10], near: [0.2, 0.2, 0.2], lim }, log);
    const arms = (iters) => touch(b, 'l', held, { pole, iters, lim });
    const res = cycle(b, log, {
      rhythm: hold(), pose: (u, t) => { body(u, t); arms(30); },
      levels: { 'deltoid_posterior@r': 1, 'infraspinatus@r': 0.5, 'teres_minor@r': 0.5, 'rhomboids@r': 0.5, 'trapezius_middle@r': 0.4 }, gear: () => [],
    });
    for (const u of [1, 0]) { body(u, 0); const r = arms(60); log(`${u ? 'растяжение' : 'начало'}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}`); }
    return res;
  },

  // Правый локоть смотрит вверх, ладонь лежит между лопатками; левая рука сверху мягко отводит локоть назад и к голове
  'triceps-stretch': (fig, log) => {
    const b = new Body(fig);
    stand(b, { feet: { x: 0.11, z: 0, yaw: 9 }, hip: 0.872 }, log);
    const body = (u, t) => { const air = -0.4 * breath(t); b.spine = { flexion: [0, 0, 0, air, air] }; b.neck = { flexion: mix([2, 3], u) }; };
    body(1, 0);
    // правая ладонь скользит по верху спины: локоть сбоку — она ближе к лопатке, локоть вверху и сзади — между лопатками
    const host = /^(spine_0[345]|scapula(_ease\d)?_|neck)/, poleR = (u) => V(...mix([[-0.9, 1, 0.6], [-0.1, 1, -0.1]], u));
    const palm = (u, spot) => {
      body(u, 0);
      b.setArm('r', { flexion: mix([140, 170], u), abduction: mix([20, 10], u), elbow: mix([135, 120], u), supination: -20, elevation: mix([0, 6], u) });
      return lay(b, 'r', { host, hold: 'spine_05', ...spot, pole: poleR(u), twist: 60, flex: [8, 12], thumb: [0, 20, 8], near: [0.2, 0.25, 0.15] }, log);
    };
    const spots = [palm(0, { to: V(-0.09, 1.38, -0.065), n: V(-0.1, 0.2, -1), dir: V(0.3, -1, -0.2) }), palm(1, { to: V(-0.03, 1.36, -0.07), n: V(0, 0.15, -1), dir: V(0.25, -1, 0) })];
    // левая ладонь — на локте сверху и сзади, пальцы обхватывают его снаружи
    const h = b.hand('r'), n = V(0, 0.85, -0.5).normalize(), poleL = V(1, 0.6, -0.1);
    b.setArm('l', { flexion: 165, abduction: 20, elbow: 90, supination: -20 });
    b.arm.l.elevation = 4;
    const elbow = lay(b, 'l', { host: /^(upper_arm|forearm|radius)(_ease\d)?_r/, hold: 'upper_arm_r', to: h.elbow.clone().addScaledVector(n, 0.035), n, dir: V(-1, -0.2, 0.1), pole: poleL, twist: 60, flex: [30, 35], thumb: [0, 25, 10], near: [0.4, 0.3, 0.25] }, log);
    const arms = (go, iters) => {
      const u = mix([0.36, 1], go); // дальше в сторону левое предплечье задело бы голову
      b.arm.r.elevation = mix([0, 6], u);
      const r = touch(b, 'r', slide(b, spots, u, { host }), { pole: poleR(u), iters });
      return [r, touch(b, 'l', elbow, { pole: poleL, iters })];
    };
    const res = cycle(b, log, {
      rhythm: hold(), pose: (u, t) => { body(u, t); arms(u, 30); },
      levels: { 'triceps_long@r': 1, 'triceps_lateral@r': 0.6, 'triceps_medial@r': 0.6, 'latissimus_dorsi@r': 0.5, 'teres_major@r': 0.4 }, gear: () => [],
    });
    const head = fig.select(/^(neck|head)/), arm = fig.select(/^(upper_arm|forearm|radius)(_ease\d)?_[rl]/, (p) => p[1] < 1.24);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u, 0); const r = arms(u, 60), w = b.world(), skin = new Skin(fig.surface(w, head)); log(`u ${u}: до головы ${skin.low(fig.surface(w, arm).P).toFixed(0)} мм, локоть ${xyz(b.joint('forearm_r'))}; правая ошибка ${r[0].error.toFixed(1)}, доворот ${r[0].tilt.toFixed(0)}°, ${b.text('r')}; левая ошибка ${r[1].error.toFixed(1)}, доворот ${r[1].tilt.toFixed(0)}°, ${b.text('l')}`); }
    return res;
  },
};
