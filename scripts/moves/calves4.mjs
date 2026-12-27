// Икры, голень и стопа: растяжка у стены, с ремнём и на коврике, ходьба на пятках, раскатка роликом и мячом.
import { tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { root } from './lib/solve.mjs';
import { ankles, breath, hipHeight, hold, legSpan } from './lib/stretch-pose.mjs';
import { V, armsOnWall, lerp, onWall, shinLean, toeTip, toesUp, told } from './lib/calves4-wall.mjs';
import { F, MAT, airLeg, heelLeg, holder, sitter, strapped } from './lib/calves4-strap.mjs';
import { heelSit, heelWalk, toeReach } from './lib/calves4-floor.mjs';
import { ballShin, calfRoll, sideShin, stickShin } from './lib/calves4-roll.mjs';

/** Список чисел между двумя позами. */
const mix = (a, c, u) => a.map((v, i) => lerp(v, c[i], u));
/** Плавный бугорок 0 → 1 → 0 на отрезке времени a…c. */
const bump = (t, a, c) => (t > a && t < c ? Math.sin((Math.PI * (t - a)) / (c - a)) ** 2 : 0);
/** Мышцы одной стороны. */
const on = (s, m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [`${k}@${s}`, v]));
const CALF = { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.6 };

export const moves = {
  // Лицом к стене, правая стопа целиком на полу в 11 см от неё; колено идёт вперёд над мизинцем, пока не коснётся стены, и возвращается
  'n100233': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), F = { x: 0.09, z: 0, yaw: 2, pole: V(-0.13, 0, 1) };
    dress(b, H);
    b.hipsAt(V(0, 0.75, -0.2)); b.step('r', F);
    const W = { kind: 'wall', z: toeTip(b) + 0.11, width: 1, height: 1.72 }, knee = b.patch('колено r', /^(shin(_ease\d)?|thigh(_ease2)?)_r$/, (p) => p[1] > 0.38 && p[1] < 0.6);
    const at = { z: -0.04 };
    /** reach — куда по z пришёл сустав колена. */
    const body = (u, reach) => {
      b.pitch = lerp(5, 9, u); b.pelvis = { flexion: 0 }; b.spine = { flexion: [1, 1, 0, 0, 0] }; b.neck = { flexion: lerp(1, 0, u) };
      const place = (z) => { b.hipsAt(V(0, lerp(0.765, 0.7, u), z)); return b.step('r', F); };
      at.z = root((z) => { place(z); return (b.joint('shin_r').z - reach) * 100; }, at.z - 0.01, at.z + 0.01, 1e-6, 16);
      return [place(at.z), b.step('l', { x: 0.1, z: -0.57, yaw: 4, heel: lerp(12, 24, u) })];
    };
    let far = W.z - 0.055;
    for (let i = 0; i < 4; i++) { body(1, far); far += b.gap(knee, V(0, 0, -1), -W.z) + 0.001; }
    const near = 0.035, pose = (u) => body(u, lerp(near, far, u));
    pose(0.5);
    const arms = onWall(b, H, { x: 0.2, y: b.joint('upper_arm_r').y - 0.01, z: W.z, pole: V(-0.35, -1, -0.2) });
    for (const u of [1, 0.5, 0]) { const l = pose(u); told(b, log, `колено ${u}, до стены ${(b.gap(knee, V(0, 0, -1), -W.z) * 1000).toFixed(1)} мм, голень ${shinLean(b, 'r').toFixed(0)}°`, l, arms(60)); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]), pose: (u) => { pose(u); arms(30); },
      levels: on('r', { soleus: 1, gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, tibialis_anterior: 0.4 }), gear: () => [W],
    });
  },

  // Предплечья на стене, стопы вместе далеко от неё, обе пятки на полу: таз идёт к стене, пока тело не станет прямым
  'n139': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), feet = { x: 0.1, z: 0, yaw: 2 }, A = ankles(b, { r: feet, l: feet });
    dress(b, H);
    b.hipsAt(V(0, 0.8, 0)); b.step('r', feet);
    const W = { kind: 'wall', z: toeTip(b) + 0.58, width: 1.05, height: 1.78 };
    const body = (u, t = 9) => {
      const air = -0.4 * breath(t);
      b.pitch = lerp(33, 21.5, u); b.pelvis = { flexion: lerp(4, -2, u) }; b.spine = { flexion: [...mix([-1, 0, 1], [1, 0, 0], u), air, air] }; b.neck = { flexion: mix([-6, -6, -5], [-3, -3, -3], u) };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 4, elevation: 2 });
      b.hipsAt(V(0, 0.8, lerp(0.17, 0.302, u)));
      hipHeight(b, 'r', A.r, 2.5);
      return b.steps(feet);
    };
    body(1);
    const arms = armsOnWall(b, H, { x: 0.235, y: b.joint('upper_arm_r').y - 0.13, z: W.z, poses: [() => body(1), () => body(0)] }, log);
    for (const u of [1, 0.5, 0]) { const l = body(u); told(b, log, `наклон ${u}, голень ${shinLean(b, 'r').toFixed(0)}°`, l, arms(60)); }
    return cycle(b, log, { rhythm: hold(1.8), pose: (u, t) => { body(u, t); arms(30); }, levels: CALF, gear: () => [W] });
  },

  // Выпад у стены, задняя пятка на полу: лёгкое натяжение, носок давит в пол, потом расслабление и более глубокий наклон
  'n100187': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), W = { kind: 'wall', z: 0.4, width: 1.05, height: 1.75 };
    dress(b, H);
    const feet = { r: { x: 0.095, z: -0.57, yaw: 1 }, l: { x: 0.095, z: 0.04, yaw: 3 } }, A = ankles(b, feet), PRESS = [4.4, 6.8];
    const body = (u, t = 9) => {
      const air = -0.4 * breath(t), push = bump(t, ...PRESS);
      b.pitch = lerp(17, 25, u) - 0.6 * push; b.pelvis = { flexion: lerp(1, -5, u) }; b.spine = { flexion: [...mix([0, 0, 0], [2, 1, 0], u), air, air] }; b.neck = { flexion: lerp(-4, -7, u) };
      b.hipsAt(V(0, 0.8, lerp(-0.25, -0.152, u) - 0.012 * push));
      hipHeight(b, 'r', A.r, lerp(11, 3, u) - 4 * push);
      return b.steps(feet);
    };
    body(1);
    const arms = onWall(b, H, { x: 0.2, y: 1.3, z: W.z, pole: V(-0.45, -1, -0.2) });
    for (const u of [1, 0.5, 0]) { const l = body(u); told(b, log, `наклон ${u}, задняя голень ${shinLean(b, 'r').toFixed(0)}°`, l, arms(60)); }
    const rhythm = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 2.4 }, { id: 'up', dur: 1.8 }]);
    return cycle(b, log, { rhythm, pose: (u, t) => { body(u, t); arms(30); }, levels: on('r', CALF), gear: () => [W] });
  },

  // Правая пятка на полу у самой стены, пальцы лежат на ней; колено чуть согнуто, тело наклоняется к стене
  'n100219': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), L = { x: 0.1, z: -0.33, yaw: 7 };
    dress(b, H);
    b.hipsAt(V(0, 0.8, -0.1));
    const toe = toesUp(b, { x: 0.09, z: 0, up: 24, toes: 82 }), W = { kind: 'plainwall', z: toe.wall, width: 1, height: 1.72 };
    log(`стена ${cm3(toe.wall)}, пальцы: низ ${cm3(toe.low)}, верх ${cm3(toe.high)}, сустав ${toe.ball.toArray().map(cm3).join(' ')}`);
    const body = (u, t = 9) => {
      const air = -0.4 * breath(t);
      b.pitch = lerp(4, 11, u); b.pelvis = { flexion: lerp(2, -2, u) }; b.spine = { flexion: [1, 1, 0, air, air] }; b.neck = { flexion: lerp(4, 2, u) };
      b.hipsAt(V(0, 0.8, lerp(-0.235, -0.135, u)));
      hipHeight(b, 'r', toe.p, lerp(20, 34, u));
      return [b.legTo('r', { p: toe.p, q: toe.q, toes: toe.toes, pole: V(-0.06, 0, 1) }), b.step('l', L)];
    };
    body(0.7);
    const arms = onWall(b, H, { x: 0.21, y: b.joint('upper_arm_r').y - 0.07, z: W.z, pole: V(-0.5, -1, -0.5) });
    for (const u of [1, 0.5, 0]) { const l = body(u); told(b, log, `наклон ${u}, голень ${shinLean(b, 'r').toFixed(0)}°`, l, arms(60)); }
    return cycle(b, log, { rhythm: hold(1.6), pose: (u, t) => { body(u, t); arms(30); }, levels: on('r', { flexor_digitorum_brevis: 1, abductor_hallucis: 1, flexor_hallucis_brevis: 1, flexor_digitorum_longus: 0.8, flexor_hallucis_longus: 0.8, soleus: 0.6 }), gear: () => [W] });
  },

  // Сидя прямо: левая нога согнута, стопа на коврике, правая прямая; ремень тянет её носок на себя
  'n634': (fig, log) => {
    const b = holder(fig, log), sit = sitter(b), R = heelLeg(b, 'r', { x: 0.1 }), L = { x: 0.25, z: 0.4, y: F, yaw: 16, pole: V(0.75, 1, 0) };
    const body = (u, t = 9) => {
      const air = -0.4 * breath(t);
      b.pitch = lerp(-1, -7, u); b.spine = { flexion: [1, 1, 1, 1 + air, 1 + air] }; b.neck = { flexion: lerp(2, 4, u) };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(10, -6, u), elevation: -2 });
      return sit(() => [R.set(lerp(72, 107, u)), b.step('l', L)]);
    };
    body(1); R.lay(107); body(1); R.lay(107);
    const S = strapped(b, { body, hands: { r: [V(-0.21, 0.31, 0.36), V(-0.22, 0.35, 0.24)], l: [V(0.0, 0.31, 0.36), V(0.01, 0.35, 0.24)] }, pole: { r: V(-0.3, -0.7, -1), l: V(0.3, -0.7, -1) } }, log);
    S.show(['кисть l/бедро l', 'предплечье l/бедро l', 'предплечье l/голень l', 'кисть r/бедро r', 'предплечье r/корпус']);
    return cycle(b, log, { rhythm: hold(1.5), grips: 'rl', pose: (u, t) => S.pose(u, t), levels: on('r', CALF), gear: (_, tracks) => [MAT, S.gear(tracks)] });
  },

  // Обе ноги прямые, ремень на правой стопе: корпус чуть наклоняется вперёд, руки тянут носок на себя
  'n647': (fig, log) => {
    const b = holder(fig, log), sit = sitter(b), R = heelLeg(b, 'r', { x: 0.085 }), L = heelLeg(b, 'l', { x: 0.13, yaw: 10, pole: V(0.1, 1, 0) });
    const body = (u, t = 9) => {
      const air = 0.5 * breath(t);
      b.pitch = lerp(3, 15, u); b.spine = { flexion: mix([2, 2, 2, 1, 1], [4, 5, 5 + air, 4 + air, 2], u) }; b.neck = { flexion: lerp(1, -1, u) };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(12, 2, u), elevation: 0 });
      return sit(() => [R.set(lerp(76, 104, u)), L.set(76)]);
    };
    for (let i = 0; i < 2; i++) { body(1); R.lay(104); L.lay(76); }
    const S = strapped(b, { body, hands: { r: [V(-0.2, 0.4, 0.45), V(-0.21, 0.33, 0.37)], l: [V(0.03, 0.4, 0.45), V(0.04, 0.33, 0.37)] }, pole: { r: V(-0.5, -0.9, -1), l: V(0.5, -0.9, -1) }, tilt: 0.65 }, log);
    S.show(['кисть l/бедро l', 'кисть r/бедро r', 'предплечье r/бедро r', 'предплечье l/бедро l', 'предплечье r/корпус']);
    return cycle(b, log, { rhythm: hold(1.8), grips: 'rl', pose: (u, t) => S.pose(u, t), levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.6, 'gastrocnemius_lateral@r': 0.6 }, gear: (_, tracks) => [MAT, S.gear(tracks)] });
  },

  // Стоя: правая прямая нога впереди на пятке, левая согнута; корпус наклоняется, ремень тянет носок на себя
  'n769': (fig, log) => {
    const b = holder(fig, log), L = { x: 0.11, z: -0.13, yaw: 10 };
    const body = (u, t = 9) => {
      const air = 0.4 * breath(t), heel = b.heelOn('r', { x: 0.09, z: 0.35, up: lerp(18, 36, u) }), n = legSpan(fig, 4);
      b.pitch = lerp(36, 51, u); b.spine = { flexion: mix([1, 2, 2, 1, 1], [2, 3, 3 + air, 3 + air, 2], u) }; b.neck = { flexion: mix([-3, -3, -2], [-3, -3, -3], u) };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(10, 4, u), elevation: 0 });
      b.hipsAt(V(lerp(0.02, 0.025, u), 0.76, lerp(-0.1, -0.12, u)));
      for (let i = 0; i < 4; i++) { const h = b.joint('thigh_r'); b.shift.y += heel.p.y + Math.sqrt(n ** 2 - (h.x - heel.p.x) ** 2 - (h.z - heel.p.z) ** 2) - h.y; }
      return [b.legTo('r', { ...heel, pole: V(0, 1, 0.8) }), b.step('l', L)];
    };
    const S = strapped(b, { body, hands: { r: [V(-0.2, 0.72, 0.38), V(-0.2, 0.7, 0.35)], l: [V(0.03, 0.72, 0.38), V(0.03, 0.7, 0.35)] }, pole: { r: V(-0.7, 0.1, -1), l: V(0.7, 0.1, -1) }, axis: V(-0.15, -0.62, -0.8) }, log);
    S.show(['кисть l/бедро l', 'кисть r/бедро r', 'предплечье r/корпус']);
    log(`цт ${b.com().toArray().map((v) => (v * 100).toFixed(1)).join(' ')}`);
    return cycle(b, log, { rhythm: hold(1.8), grips: 'rl', pose: (u, t) => S.pose(u, t), levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.8, 'gastrocnemius_lateral@r': 0.8, 'soleus@r': 0.5 }, gear: (_, tracks) => [S.gear(tracks)] });
  },

  // Сидя, правая прямая нога на весу: ремень тянет к себе наружный край стопы, подошва поворачивается наружу
  'n551': (fig, log) => turning(fig, log, { turn: -20, swing: -9, point: [12, -4], hands: { r: [V(-0.24, 0.36, 0.3), V(-0.27, 0.37, 0.2)], l: [V(0.0, 0.36, 0.36), V(-0.01, 0.37, 0.33)] }, levels: { tibialis_posterior: 1, flexor_digitorum_longus: 0.8, flexor_hallucis_longus: 0.6, soleus: 0.6 } }),
  // То же, но к себе идёт внутренний край, подошва поворачивается внутрь
  'n540': (fig, log) => turning(fig, log, { turn: 32, swing: 12, point: [8, 6], hands: { r: [V(-0.2, 0.36, 0.36), V(-0.19, 0.37, 0.36)], l: [V(0.02, 0.36, 0.33), V(0.05, 0.37, 0.2)] }, levels: { fibularis_longus: 1, fibularis_brevis: 1, extensor_digitorum_longus: 0.5 } }),

  // Стопы почти вместе: наклон от таза, ладони идут вниз перед ногами, пальцы рук касаются носков; потом спокойный подъём
  'n1266': (fig, log) => toeReach(fig, log, { rhythm: tempo([{ id: 'touch', dur: 1.4 }, { id: 'up', dur: 2.2 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.2 }]), levels: { hamstring: 1, calves: 0.5, gluteus_maximus: 0.45, lower_back: 0.4 } }),

  // На коленях, подъёмы стоп лежат на коврике: таз опускается на пятки, корпус чуть отклоняется назад
  'n100218': (fig, log) => heelSit(fig, log, { rhythm: hold(1.8), lean: [15, -6], up: 42, levels: { tibialis_anterior: 1, extensor_digitorum_longus: 0.9, extensor_hallucis_longus: 0.8 } }),
  // То же, но пальцы стоп подвёрнуты и упираются в коврик, пятки смотрят вверх
  'n100172': (fig, log) => heelSit(fig, log, { tuck: { lift: 94, x: 0.078 }, x: 0.095, press: 0.004, slide: [0.2, 0.46], rhythm: hold(1.8), lean: [17, 3], up: 38, levels: { flexor_digitorum_brevis: 1, abductor_hallucis: 1, flexor_hallucis_brevis: 1, flexor_digitorum_longus: 0.8, flexor_hallucis_longus: 0.8, soleus: 0.6 } }),

  // Короткие шаги на пятках: носки всё время подняты, корпус прямой
  'n100631': (fig, log) => heelWalk(fig, log, { levels: { tibialis_anterior: 1, extensor_digitorum_longus: 0.8, extensor_hallucis_longus: 0.7 } }),

  // Сидя с опорой на руки сзади, таз на весу: валик катится под правой икрой, левая лодыжка лежит на правой голени
  'n141': (fig, log) => calfRoll(fig, log, { levels: on('r', { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.8 }) }),

  // Сидя, колени согнуты: обе руки катят ручной ролик по наружной стороне правой голени
  'n22': (fig, log) => stickShin(fig, log, { levels: on('r', { tibialis_anterior: 1, extensor_digitorum_longus: 0.8 }) }),

  // На боку, на правом предплечье, таз на весу: валик катится под наружной стороной правой голени, левая стопа стоит впереди
  'n539': (fig, log) => sideShin(fig, log, { levels: on('r', { fibularis_longus: 1, fibularis_brevis: 1, extensor_digitorum_longus: 0.5 }) }),

  // На четвереньках: правая голень лежит на мяче сбоку от кости и ездит по нему, левое колено стоит на коврике
  'n100588': (fig, log) => ballShin(fig, log, { levels: on('r', { tibialis_anterior: 1, extensor_digitorum_longus: 0.8 }) }),
};

/** Сидя, левая нога согнута, правая прямая на весу, ремень поворачивает её стопу: turn и swing — подошва и носок внутрь (минус — наружу), point — носок от себя [в начале, в растяжении]. */
function turning(fig, log, { turn, swing, point, hands, levels }) {
  const b = holder(fig, log), sit = sitter(b), L = { x: 0.26, z: 0.4, y: F, yaw: 16, pole: V(0.8, 1, 0) };
  const body = (u, t = 9) => {
    const air = -0.4 * breath(t);
    b.pitch = lerp(-6, -9, u); b.spine = { flexion: [2, 2, 2, 2 + air, 1 + air] }; b.neck = { flexion: 3 };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(8, 0, u), elevation: -2 });
    return sit(() => [airLeg(b, { x: 0.1, lift: 9, point: lerp(point[0], point[1], u), turn: turn * u, swing: swing * u }), b.step('l', L)]);
  };
  const S = strapped(b, { body, hands, pole: { r: V(-0.4, -0.7, -1), l: V(0.4, -0.7, -1) } }, log);
  S.show(['кисть l/бедро l', 'предплечье l/бедро l', 'предплечье l/голень l', 'кисть r/бедро r', 'предплечье r/корпус', 'предплечье l/корпус']);
  return cycle(b, log, { rhythm: hold(1.7), grips: 'rl', pose: (u, t) => S.pose(u, t), levels: on('r', levels), gear: (_, tracks) => [MAT, S.gear(tracks)] });
}
const cm3 = (v) => (v * 100).toFixed(2);
