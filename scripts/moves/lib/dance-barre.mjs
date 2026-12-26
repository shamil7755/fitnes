// У балетного станка: деми-плие боком к опоре и пружинки в полуприседе лицом к ней.
import { V, lerp, round, tempo } from './kit.mjs';
import { Body, SIDES, X, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { SOFT } from './gait.mjs';

const R = 0.021, HIGH = 1.0;

/** Поставить обе стопы и держать центр тяжести над серединой стоп; hip — высота таза. */
function settle(b, foot, hip, z = b.arch(foot)) {
  let legs;
  for (let i = 0; i < 6; i++) {
    const h = b.hips();
    b.shift.y += hip - h.y;
    legs = b.steps(foot);
    const c = b.com();
    if (i < 5) { b.shift.x -= c.x; b.shift.z += z - c.z; }
  }
  return legs[0];
}
const show = (b, log, name, leg) => { const k = b.joint('shin_r'), t = b.joint('toes_r'), h = b.joint('thigh_r'); log(`${name}: таз ${cm(b.hips().y)}, колено ${leg.knee.toFixed(0)}° (${k.toArray().map(cm).join(' ')}), носок ${t.toArray().map(cm).join(' ')}, бедро ${h.toArray().map(cm).join(' ')}${leg.miss > 0.5 ? ', НОГА НЕ ДОСТАЁТ' : ''}`); };

/** Первая позиция: пятки вместе, носки наружу; левая рука на станке, правая — в стороне. */
export function plie(fig, log) {
  const b = new Body(fig, { grip: SOFT }), foot = { x: 0.04, z: -0.03, yaw: 48 }, hold = V(0.55, HIGH, 0.11);
  b.grasp({ ...gripFor(fig, R, -8, log), slant: -8 }, ['l']);
  const rhythm = tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.7 }]);
  const free = (u) => b.setArm('r', { flexion: 24, abduction: lerp(44, 60, u), rotation: 12, elbow: lerp(30, 26, u), supination: -58, hand: 4, deviation: 0, protraction: 2, elevation: -3 });
  let first = true, leg;
  const pose = (u) => {
    b.pitch = 0.5; b.neck = { flexion: 0.5 };
    free(u);
    for (let i = 0; i < 2; i++) {
      leg = settle(b, foot, lerp(0.742, 0.866, u));
      if (first) { b.aimAt('l', hold.clone().add(V(-0.06, 0.05, 0)), V(0.4, -1, -0.5), 0); first = false; }
      b.reach('l', (h) => [at(h.hold, hold), along(h.dir, V(0, 0, -1), 40), elbowTo(h, V(0.2, -1, -0.7), 60)], { wrist: -8 });
    }
    return { at: { l: hold } };
  };
  pose(1); show(b, log, 'наверху', leg); pose(0); show(b, log, 'внизу', leg);
  log(`рука на станке: ${b.text('l')}`);
  const res = cycle(b, log, { rhythm, pose, grips: '', levels: { quadriceps: 1, gluteal: 0.9, abductors: 0.9, calves: 0.4, soleus: 0.5, abs: 0.25 },
    gear: () => [{ kind: 'barre', x: hold.x, z: 0.1, turn: 90, high: HIGH, low: 0.76, r: R, half: 0.72 }] });
  return res;
}

/** Полуприсед лицом к станку: таз отведён назад, кисти на перекладине, мелкие пружинки 4 см. */
export function chair(fig, log) {
  const b = new Body(fig, { ...gripFor(fig, R, 6, log), slant: 6 }), foot = { x: 0.1, z: 0, yaw: 4 }, hold = V(-0.19, HIGH, 0.57);
  const rhythm = tempo([{ id: 'down', dur: 0.55 }, { id: 'touch', dur: 0.05 }, { id: 'up', dur: 0.55 }, { id: 'top', dur: 0.05 }]);
  let first = true, leg;
  const pose = (u) => {
    b.pitch = lerp(31, 29, u); b.spine = { flexion: [-1, 0, 0, 0, 0] }; b.neck = { flexion: -5 };
    for (let i = 0; i < 2; i++) {
      leg = settle(b, foot, lerp(0.59, 0.632, u));
      if (first) { b.aimAt('r', hold.clone().add(V(0, 0.05, -0.06)), V(-0.4, -1, 0), 0); first = false; }
      b.reach('r', (h) => [at(h.hold, hold), along(h.dir, X.clone().negate(), 40), elbowTo(h, V(-0.45, -1, 0), 60)], { wrist: -8 });
      b.mirror('r', ['arm', 'leg']);
    }
    return { at: { r: hold } };
  };
  pose(1); show(b, log, 'наверху', leg); pose(0); show(b, log, 'внизу', leg);
  log(`руки: ${b.text('r')}`);
  return cycle(b, log, { rhythm, pose, levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.5, calves: 0.3, soleus: 0.4, lower_back: 0.35, abs: 0.3 },
    gear: () => [{ kind: 'barre', x: 0, z: round(hold.z), turn: 0, high: HIGH, low: 0.76, r: R, half: 0.72 }] });
}
export { SIDES };
