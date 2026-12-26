// Езда на городском велосипеде: посадка считается так же, как на велотренажёре (cardio.mjs), но корпус наклонён сильнее, а под колёсами едет дорога.
import { V, deg, rad, round } from './kit.mjs';
import { Body, along, at, cm, elbowTo } from './body.mjs';
import { gripFor } from './grip.mjs';
import { ankle, halves, onPedal, pushing } from './cardio-cycle.mjs';

const TAU = Math.PI * 2;

export function cycling(fig, log) {
  const slant = 5, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), ground = 0.014, wheel = 0.335, turns = 4, laps = 2;
  const G = { kind: 'citybike', ground, wheel, axles: [-0.43, 0.63], axle: [ground + 0.275, 0], crank: 0.17, pedal: [0.13, 0.012], saddle: [0, 0], grip: [-0.265, 1.02, 0.4], turn: 12, r, turns }, yaw = 5, [q, top] = G.pedal;
  const axle = (a) => V(-q, G.axle[0] + G.crank * Math.cos(a), G.axle[1] + G.crank * Math.sin(a)), tip = (a) => 17 + 13 * Math.cos(a - rad(285));
  const hips = V(0, 1.0, -0.2);
  const trunk = (a) => {
    const k = Math.sin(a);
    b.pitch = 27; b.roll = -1.3 * k; b.yaw = 1.2 * k;
    b.spine = { flexion: [2.5, 3, 3, 2.5, 1], side_bend: 0.28 * k, rotation: -0.24 * k };
    b.neck = { flexion: -9.5 };
    b.hipsAt(hips);
  };
  const leg = (a, s = 'r') => onPedal(b, s, { axle: axle(a), x: q, tip: tip(a), yaw, top });
  const circle = Array.from({ length: 24 }, (_, i) => (i / 24) * TAU), low = () => Math.min(...circle.map((a) => { trunk(a); return leg(a).knee; }));
  for (let i = 0; i < 12; i++) { // педаль внизу — колено согнуто на 32°, педаль впереди — колено над её осью
    trunk(Math.PI / 2); leg(Math.PI / 2);
    hips.z += (axle(Math.PI / 2).z - 0.01 - b.joint('shin_r').z) * 0.9;
    hips.y -= (32 - low()) * 0.0028;
  }
  const knees = [], ankles = [];
  for (const a of circle) { trunk(a); knees.push(leg(a).knee); ankles.push(ankle(b, 'r')); }
  const part = b.patch('seat', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  let rest = Infinity;
  for (const a of circle) { trunk(a); leg(a); leg(a + Math.PI, 'l'); const P = b.surface(part); for (let i = 0; i < P.length; i += 3) if (P[i + 2] < hips.z - 0.05 && P[i + 2] > hips.z - 0.13 && Math.abs(P[i]) < 0.075) rest = Math.min(rest, P[i + 1]); }
  G.saddle = [round(rest + 0.017), round(hips.z)];
  log(`посадка: таз ${cm(hips.y)} и ${cm(hips.z)} см, верх седла ${cm(G.saddle[0])} см, колени ${Math.min(...knees).toFixed(0)}…${Math.max(...knees).toFixed(0)}°, голеностоп ${Math.min(...ankles).toFixed(0)}…${Math.max(...ankles).toFixed(0)}°, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  const P = V(...G.grip), back = rad(G.turn), axis = V(-Math.cos(back), 0, -Math.sin(back)), pole = V(-0.75, -1, -0.3);
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 9, elevation: -2 });
  trunk(0);
  b.aimAt('r', P.clone().add(V(0, 0.03, -0.07)), pole, -60);
  let e;
  const arm = (iters) => (e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, pole, 160)], { iters }));
  arm(200);
  const rhythm = pushing(0.8, laps), loop = round(TAU * wheel * turns), res = halves(b, log, {
    rhythm, first: rad(-15) + rhythm.start * TAU, trunk, side: (a) => { leg(a); arm(40); return P; },
    tracks: (a) => ({ crank: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], tip: [round(rad(tip(a)), 1e5), round(rad(tip(a + Math.PI)), 1e5)] }),
    levels: { quadriceps: 1, gluteal: 0.7, hamstring: 0.6, calves: 0.5, lower_back: 0.25, latissimus_dorsi: 0.2 },
    gear: () => [{ kind: 'road', length: 2.1, width: 0.7, top: ground, loop, marks: 8 }, { ...G }],
  });
  const n = res.frames.length;
  res.extra.tracks.belt = Array.from({ length: n }, (_, i) => [round(Math.cos((TAU * i) / n), 1e5), round(Math.sin((TAU * i) / n), 1e5)]);
  log(`руки: ошибка ${e.error.toFixed(1)}, ${b.text()}; скорость ${((loop / rhythm.total) * 3.6).toFixed(0)} км/ч`);
  return res;
}
export { deg };
