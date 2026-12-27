// Икры и голеностоп: подъёмы на носки в разных стойках, баланс на одной ноге и на доске, прыжки, растяжка и упражнения раздела.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, at, cm, elbowTo, facing } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL } from './lib/elbow.mjs';
import { dress } from './lib/hands.mjs';
import { hook } from './lib/squats2.mjs';
import { RAISE, STANDING, onBall } from './lib/calves-raise.mjs';
import { settle, topOf } from './lib/calves2-stand.mjs';
import { F, MAT } from './lib/yoga-floor.mjs';
import { FLAT, LOOSE, TOES, crouch, heelsMeet, innerOf, onRod, railGrip, railHands, report, toRod } from './lib/calves3-raise.mjs';

/** Подъём с задержкой на носках. */
const STAY = tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]);
const soften = (k) => Math.min(1, k * 1.6);

export const moves = {
  // Обе стопы стоят на рукояти разборной гантели, руки — на поручне: вверх — гантель чуть катится назад, вниз — вперёд
  'n137': (fig, log) => {
    const BELL = { kind: 'rollbell', plates: [5], inner: 0.135, r: 0.016 }, R = 0.115, RAIL = { kind: 'handrail', z: 0.31, height: 1.18, half: 0.42, r: 0.02 }, WAY = [0.024, -0.024];
    const b = new Body(fig, railGrip(fig, RAIL.r, log)), place = { x: 0.063, yaw: 3 }, hold = V(-0.22, RAIL.height, RAIL.z);
    b.pitch = 1; b.neck = { flexion: 1 };
    const rod = (k) => ({ y: R, z: lerp(...WAY, k), r: BELL.r });
    let top = 40, low = -28;
    const stand = (k, tilt = lerp(low, top, k)) => {
      const { foot, fit } = onRod(b, place, rod(k), tilt, { toes: 14 * Math.max(0, tilt / 40) }), over = rod(k).z * 0.6 + 0.004;
      let r;
      for (let i = 0; i < 3; i++) { r = settle(b, foot, { knee: 4, over }); fit(); }
      return { ...settle(b, foot, { knee: 4, over }), tilt };
    };
    top = topOf(b, -42, (t) => stand(1, t)); low = topOf(b, 30, (t) => stand(0, t));
    stand(0.5);
    const hands = railHands(b, { hold }, log);
    report(b, log, (k) => { const r = stand(k); hands(120); return r; });
    for (const k of [0, 0.5, 1]) { stand(k); const h = hands(80); log(`${k}: до рукояти ${(toRod(b.surface(b.patch('sole r', /^(foot|toes)_r/)), rod(k)) * 1000).toFixed(1)} мм, руки: ошибка ${h.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: STAY, levels: STANDING, gear: () => [BELL, RAIL], pose: (k) => { stand(k); hands(); const { y, z } = rod(k); return { at: { r: hold }, tracks: { bar: [y, round(z), round(z / R)] } }; } });
  },

  // Пятки вместе, носки врозь: пятки прижаты друг к другу и наверху, поэтому стопы чуть доворачиваются на носках
  'n100273': (fig, log) => {
    const b = new Body(fig), X0 = 0.077;
    for (const s of ['r', 'l']) b.fingers[s] = LOOSE;
    b.pitch = 1; b.spine = { flexion: [-1, 0, 0, 0, 0] }; b.neck = { flexion: 1 };
    b.setArms({ flexion: 1, abduction: 10, elbow: 7, supination: -78 });
    let top = 40;
    const stand = (k, tilt = top * k) => { const foot = heelsMeet(b, { x: X0, y: F, gap: 0.001 }, tilt); return { ...settle(b, foot, { knee: 2, over: lerp(FLAT * 0.86, TOES, soften(k)) }), tilt, foot }; };
    top = topOf(b, -43, (t) => stand(1, t));
    for (const k of [0, 0.5, 1]) { const r = stand(k); log(`${k}: носки наружу на ${r.foot.yaw.toFixed(1)}°, пятка до середины ${(innerOf(b, r.foot) * 1000).toFixed(1)} мм`); }
    report(b, log, stand);
    return cycle(b, log, { rhythm: RAISE, levels: { ...STANDING, abductors: 0.3, gluteus_maximus: 0.25 }, pose: (k) => { stand(k); for (const s of ['r', 'l']) b.arm[s].elevation = lerp(0, -3, k); }, gear: () => [{ kind: 'mat', ...MAT, z: 0 }] });
  },

  // Стопы шире плеч, носки наружу, колени чуть согнуты; гантель висит в опущенных руках
  'n100530': (fig, log) => {
    const b = new Body(fig), H = hook(fig, { kg: 16 }, log), place = { x: 0.395, z: 0, y: 0, yaw: 38 }, pole = V(-0.6, 0, -1), out = V(-Math.sin(47 * Math.PI / 180), 0, Math.cos(47 * Math.PI / 180));
    dress(b, H);
    b.pitch = 3; b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 };
    b.hipsAt(V(0, 0.8, 0));
    const spot = () => { const S = b.joint('upper_arm_r'); return V(0, S.y - 0.672, S.z + 0.132); }, load = () => [[0.22, spot()]];
    let top = 40;
    const stand = (k, tilt = top * k) => ({ ...settle(b, { ...onBall(fig, place, tilt), pole: out }, { knee: 24, over: lerp(FLAT * 0.8, TOES, soften(k)), load }), tilt });
    const hands = (iters = 40) => { const p = H.place(spot()), r = b.reach('r', (h) => [at(h.wrist, p, 2000), facing(h.m, H.q, 14), elbowTo(h, pole, 40)], { iters, stiff: 0.2, lim: { hand: [-40, 40] } }); const tilt = b.plant('r', H.q); b.mirror('r', ['arm']); return { ...r, tilt }; };
    stand(0); b.aimAt('r', H.place(spot()), pole, 0); hands(200);
    top = topOf(b, -42, (t) => stand(1, t));
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const r = hands(80); log(`${k}: гантель ${spot().toArray().map(cm).join(' ')}, руки: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: RAISE, levels: { ...STANDING, soleus: 0.9 }, gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }], pose: (k) => { stand(k); hands(); return { tracks: { bell: H.track(spot()) } }; } });
  },

  // Носки на краю степ-платформы, пятки свисают; руки на поручне за платформой
  'n100521': (fig, log) => {
    const STEP = { kind: 'aerostep', top: 0.15, width: 1.06, depth: 0.4, z: 0.184 }, RAIL = { kind: 'handrail', z: 0.33, height: 1.21, half: 0.62, r: 0.02 };
    const b = new Body(fig, railGrip(fig, RAIL.r, log)), place = { x: 0.1, z: 0.004, y: STEP.top, yaw: 5 }, hold = V(-0.23, RAIL.height, RAIL.z);
    b.pitch = 1; b.neck = { flexion: 1 };
    const at0 = (tilt, k = 1) => ({ ...settle(b, onBall(fig, place, tilt), { knee: 4, over: place.z + 0.006 }), tilt });
    const top = topOf(b, -43, at0), low = topOf(b, 31, at0), stand = (k) => at0(lerp(low, top, k));
    stand(0.5);
    const hands = railHands(b, { hold }, log);
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const h = hands(80); log(`${k}: руки: ошибка ${h.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: STAY, levels: STANDING, gear: () => [STEP, RAIL], pose: (k) => { stand(k); hands(); return { at: { r: hold } }; } });
  },

  // Широкое плие у станка: таз остаётся внизу, вверх и вниз ходят только пятки
  'n90084': (fig, log) => {
    const BAR = { kind: 'barre', x: 0, z: 0.45, turn: 0, high: 1, low: 0.76, r: 0.021, half: 0.86 }, b = new Body(fig, railGrip(fig, BAR.r, log)), place = { x: 0.47, z: 0, y: 0, yaw: 46 }, hold = V(-0.2, BAR.high, BAR.z), out = V(-Math.sin(1), 0, Math.cos(1));
    b.pitch = 3; b.spine = { flexion: [-1, 0, 0, 0, 0] }; b.neck = { flexion: 0 };
    b.hipsAt(V(0, 0.6, 0));
    let top = 34;
    const stand = (k, tilt = top * k) => ({ ...crouch(b, { ...onBall(fig, place, tilt), pole: out }, { y: lerp(0.585, 0.602, k), over: lerp(FLAT * 0.72, TOES, soften(k)) }), tilt });
    stand(0.5);
    const hands = railHands(b, { hold }, log);
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const h = hands(80); log(`${k}: руки: ошибка ${h.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 0.85 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 0.8 }]), levels: { soleus: 1, gastrocnemius_medial: 0.9, gastrocnemius_lateral: 0.9, abductors: 0.5 }, gear: () => [BAR], pose: (k) => { stand(k); hands(); return { at: { r: hold } }; } });
  },
};
