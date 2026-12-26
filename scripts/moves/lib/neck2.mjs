// Борцовские мосты: голова перекатывается по ковру без проскальзывания, ладони и стопы (или колени) стоят на месте.
import { V, lerp, tempo } from './kit.mjs';
import { Body, Y, cm } from './body.mjs';
import { cycle } from './cycle.mjs';
import { openHand, dress, planted } from './hands.mjs';
import { minimize } from './solve.mjs';
import { F, MAT, THIGH, blend, breath, kneel, palmDown, shape, shinDown, spot3, touches } from './yoga-floor.mjs';
import { wristOf } from './neck-hands.mjs';

const CARPET = { kind: 'mat', ...MAT, width: 0.9, length: 1.7 };
const crown = (b) => b.patch('голова', /^head/), zOf = (P, i) => P[i * 3 + 2];
const lowest = (P) => { let k = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < P[k * 3 + 1]) k = i / 3; return k; };

/**
 * Таблица положений корпуса { pitch, y, z } для u от 0 до 1. solve(u, z) ставит корпус так, что точка касания головы (номер вершины) остаётся на месте:
 * put(u) — углы и высота, после него сдвиг по z считает таблица. Возвращает функцию u → корпус стоит.
 */
function rolling(b, put, { N = 48, start }) {
  const rows = [];
  let last = null;
  for (let i = 0; i <= N; i++) {
    const u = 1 - i / N;
    for (let k = 0; k < 4; k++) {
      put(u);
      const P = b.surface(crown(b));
      if (last) b.shift.z += last.z - zOf(P, last.i); else { start?.(); break; }
    }
    const P = b.surface(crown(b)), k = lowest(P);
    last = { i: k, z: zOf(P, k) };
    rows[N - i] = [b.pitch, b.shift.y, b.shift.z];
  }
  return (u) => { const x = Math.min(N - 1e-9, Math.max(0, u * N)), i = Math.floor(x), k = x - i; [b.pitch, b.shift.y, b.shift.z] = rows[i].map((v, j) => lerp(v, rows[i + 1][j], k)); };
}

/**
 * Лёжа на спине: таз и грудь поднимаются, голова встаёт на ковёр верхом лба. Ладони стоят у ушей и держат часть веса: пока шея сгибается,
 * они чуть приподнимают голову над ковром (ease), поэтому она не трётся о него.
 */
export function headBridge(fig, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), LIE = { pitch: -91, spine: [0, 0, 0, 0, 0], neck: [-1, -1.5, -1.5], z: 0.02 }, TOP = { pitch: -94, spine: [-9, -10, -10, -11, -11], neck: [-20, -22, -22], z: 0 };
  dress(b, H);
  const back = b.patch('спина и голова', /^(head|neck|spine|scapula|clavicle|pelvis|thigh)/, (p) => p[1] > 0.7);
  let air = 0;
  const angles = (u) => { b.spine = { flexion: blend(LIE.spine, TOP.spine, u).map((v, i) => v + (i > 2 ? air : 0)) }; b.neck = { flexion: blend(LIE.neck, TOP.neck, u) }; for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(0, 2, u), elevation: lerp(8, 10, u) }); };
  const body = (u) => { b.pitch = lerp(LIE.pitch, TOP.pitch, u); angles(u); b.shift.y -= b.gap(back, Y, F) + 0.004 - 0.05 * (u * (1 - u)) ** 2 * 16 * 0.3; b.shift.z += lerp(LIE.z, TOP.z, u) - b.joint('upper_arm_r').z; };
  const palm = { p: V(-0.24, F + H.lift, -0.24), q: H.turn(Y, V(-0.22, 0, 1)) }, foot = { x: 0.15, z: 0.9, y: F, yaw: 12 }, pole = (u) => V(-0.25, 1, lerp(-0.3, -0.6, u));
  // скрутка предплечья меняется ровно: иначе у предела запястья оно срывается рывком
  const pose = (u, t, iters) => {
    air = -0.4 * breath(t);
    body(u);
    const leg = b.step('r', foot); b.mirror('r', ['leg']);
    const arm = planted(b, 'r', { ...palm, pole: pole(u), wrist: -70, k: 80, rest: (h) => (h.a.supination + lerp(99, 106, u)) * 0.6 }, { iters });
    b.mirror('r', ['arm']);
    return { leg, arm };
  };
  body(0); angles(0);
  b.setArm('r', { flexion: 150, abduction: 20, elbow: 110, supination: -120 });
  b.aimAt('r', palm.p, pole(0), -80);
  for (const u of [0, 0, 0.25, 0.5, 0.75, 1]) {
    const { leg, arm } = pose(u, 9, 120);
    log(`u ${u}: таз ${spot3(b.hips())}, плечи ${spot3(b.joint('upper_arm_r'))}, голова ${spot3(b.joint('head'))}, колено ${leg.knee.toFixed(0)}° ${spot3(b.joint('shin_r'))} (не достаёт ${leg.miss.toFixed(1)}), локоть ${spot3(b.joint('forearm_r'))}, рука: ошибка ${arm.error.toFixed(1)}, доворот ${arm.tilt.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`);
    touches(b, log, `u ${u}`);
  }
  return cycle(b, log, {
    rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.4 }]), pose: (u, t) => { pose(u, t); },
    levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.6, lower_back: 0.8, gluteal: 0.7, hamstring: 0.3 }, gear: () => [{ ...CARPET, z: 0.38 }],
  });
}

/** На четвереньках: голова на ковре перекатывается со лба на темя; локти согнуты, вес держат ладони и колени. */
export function allFoursOnHead(fig, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), BROW = { spine: [4, 5, 6, 6, 3], neck: [0, -2, -3], protraction: 6, elevation: 0 }, TOP = { spine: [4, 6, 7, 8, 7], neck: [12, 12, 10], protraction: 8, elevation: 0 };
  dress(b, H);
  const palm = palmDown(H, { x: 0.23, z: 0.07, yaw: -14 }), spot = shinDown(fig, { x: 0.12, z: -0.3 }), pole = V(-0.12, 0.5, -1);
  const angles = (u) => shape(b, { ...TOP, ...Object.fromEntries(['spine', 'neck'].map((k) => [k, blend(BROW[k], TOP[k], u)])) });
  b.pitch = 100; b.hipsAt(V(0, 0.46, -0.24));
  const body = rolling(b, (u) => {
    angles(u);
    const r = minimize([b.pitch, b.shift.y * 100], ([p, y]) => { b.pitch = p; b.shift.y = y / 100; const w = b.world(); return [(b.joint('thigh_r', w).distanceTo(spot.K) - THIGH) * 1000, (b.gap(crown(b), Y, F, w) + 0.004) * 1000]; }, [], { iters: 20, h: 1e-3 });
    b.pitch = r.x[0]; b.shift.y = r.x[1] / 100;
  }, {});
  const pose = (u, iters) => {
    body(u); angles(u);
    const leg = kneel(b, 'r', spot); b.mirror('r', ['leg']);
    const arm = planted(b, 'r', { ...palm, pole, wrist: -60, k: 80 }, { iters }); b.mirror('r', ['arm']);
    return { leg, arm };
  };
  b.setArm('r', { flexion: 70, abduction: 20, elbow: 80, supination: -120 });
  body(0); angles(0); b.aimAt('r', palm.p, pole, -80);
  for (const u of [0, 0, 0.5, 1]) {
    const { leg, arm } = pose(u, 120);
    log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${spot3(b.hips())}, плечи ${spot3(b.joint('upper_arm_r'))}, голова ${spot3(b.joint('head'))}, колено мимо ${leg.off.toFixed(1)}, локоть ${spot3(b.joint('forearm_r'))}, рука: ошибка ${arm.error.toFixed(1)}, доворот ${arm.tilt.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`);
    touches(b, log, `u ${u}`);
  }
  return cycle(b, log, {
    rhythm: tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 1.8 }]), pose: (u) => { pose(u); },
    levels: { splenius: 1, semispinalis_capitis: 1, sternocleidomastoid: 1, trapezius_upper: 0.6, triceps: 0.25, front_deltoids: 0.25 }, gear: () => [{ ...CARPET, z: -0.16 }],
  });
}
export { cm };
