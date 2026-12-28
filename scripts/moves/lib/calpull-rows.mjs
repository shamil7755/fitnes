// Австралийские подтягивания одной рукой: колени согнуты, стопы стоят целиком, от коленей до головы — прямая линия, свободная кисть лежит на поясе.
import * as THREE from 'three';
import { Body, X, along, at, cm, elbowTo, toLine, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { byElbow } from './hang.mjs';
import { V, deg, lerp, rad } from './kit.mjs';
import { minimize } from './solve.mjs';
import { lay, touch } from './stretch-touch.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/**
 * bar — высота перекладины (она в z = 0), r — радиус, x — правая кисть от середины; level — на сколько ниже плеч её касается грудь, м; feet — { x, yaw };
 * shin — наклон голени к голове наверху, °; hang — где плечи вдоль z, когда рука прямая; turn — [внизу, наверху] поворот груди правым плечом к перекладине, °; hips — [внизу, наверху] сгиб в тазобедренных суставах, °;
 * pole — [внизу, наверху], куда смотрит локоть, в осях груди.
 */
export function oneArmRow(fig, log, { hold, bar, r, x, level = 0.13, skin = 0.003, feet, shin = 6, hang = -0.03, turn = [8, 0], pole, open = 7, protraction = [10, -14], elevation = [2, -6], neck = [3, 3, 3], rhythm, levels, gear }) {
  const b = new Body(fig, hold), P = V(-x, bar, 0), over = X.clone().negate(), long = (n) => b.rig.joints[b.id(n)].offset.length(), thigh = long('shin_r'), calf = long('foot_r');
  const chest = b.patch('chest', /^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.2);
  // k — доля пути вверх, a — наклон тела (−90 — вдоль пола), g — наклон голени к голове, z — где стоят голеностопы
  const S = { low: { a: -93, g: -18 }, high: { a: -66, g: shin }, z: 0.74 };
  const body = (k, { a, g }) => {
    b.pitch = a; b.spine = { flexion: [0, 0, -1, -1, -1], rotation: lerp(...turn, k) / 5 }; b.neck = { flexion: neck, rotation: -lerp(...turn, k) / 3 };
    Object.assign(b.arm.r, { protraction: lerp(...protraction, k), elevation: lerp(...elevation, k) }); Object.assign(b.arm.l, { protraction: -2, elevation: 0 });
    const up = V(0, Math.cos(rad(a)), Math.sin(rad(a))), K = V(0, 0.083 + calf * Math.cos(rad(g)), S.z - calf * Math.sin(rad(g)));
    b.hipsAt(K.addScaledVector(up, thigh));
    b.steps({ ...feet, z: S.z });
    return up;
  };
  const poleAt = (k) => pole[0].clone().lerp(pole[1], k).applyQuaternion(turnOf(b.world()[b.id('spine_05')]));
  const arm = (k, iters, free) => { const p = poleAt(k), q = P.clone(); return b.reach('r', (h, [d = 0]) => [at(h.hold, q.setY(bar + d)), along(h.dir, over), elbowTo(h, p, 160), free ? (h.a.elbow - open) * 3 : 0], { extra: free ? [[0, -0.4, 0.4]] : [], iters, lim: { hand: [-40, 40] } }); };
  const touchBar = () => toLine(b.surface(chest), V(-0.3, bar, 0), V(0.3, bar, 0)).gap - r - skin;

  // ---------- верх: грудь касается перекладины на нужном уровне ----------
  const levelAt = (up) => -P.clone().setX(0).sub(b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).setX(0)).dot(up);
  const top = minimize([S.high.a, S.z], ([a, z]) => { S.z = z; S.high.a = a; const up = body(1, S.high); return [touchBar() * 1000, (levelAt(up) - level) * 600]; }, [[-85, -40], [0.4, 1.1]], { iters: 40, h: 1e-3 });
  [S.high.a, S.z] = top.x;
  const up = body(1, S.high);
  log(`верх: тело ${(90 + S.high.a).toFixed(1)}° к полу, голеностопы в ${cm(S.z)} см от перекладины, она на ${cm(levelAt(up))} см ниже плеч, до кожи ${((touchBar() + skin) * 1000).toFixed(1)} мм, колено ${b.leg.r.shin.flexion.toFixed(0)}°`);
  // ---------- низ: рука прямая ----------
  body(0, S.low);
  b.aimAt('r', P.clone().add(V(0, -0.07, -0.02)), poleAt(0), 0);
  let last;
  const low = minimize([S.low.a, S.low.g], ([a, g]) => { S.low.a = a; S.low.g = g; body(0, S.low); last = arm(0, 60, true); return [last.extra[0] * 1000, (b.joint('upper_arm_r').z - hang) * 300]; }, [[-108, -75], [-40, 20]], { iters: 25, h: 0.05 });
  [S.low.a, S.low.g] = low.x;
  body(0, S.low); arm(0, 100);
  const back = b.gap(b.patch('back', /^(spine|scapula|pelvis|thigh|head)/), V(0, 1, 0), 0);
  log(`низ: тело ${(90 + S.low.a).toFixed(1)}° к полу, голень ${(-S.low.g).toFixed(0)}° к носкам, колено ${b.leg.r.shin.flexion.toFixed(0)}°, ниже всего ${cm(back)} см от пола, плечо ${xyz(b.joint('upper_arm_r'))}, ошибка ${last.error.toFixed(1)}, ${b.text()}`);

  // ---------- свободная кисть лежит на поясе ----------
  const rest = fig.pose({}).world, hip = fig.joint(rest, 'thigh_l'), own = b.world()[b.id('pelvis')].clone(), put = (v) => v.applyMatrix4(rest[b.id('pelvis')].clone().invert()).applyMatrix4(own), way = (v, m = b.world()[b.id('pelvis')]) => v.clone().transformDirection(m), out = V(1, 0, -0.2);
  // подбор капризен, поэтому несколько мест рядом: берётся то, где ладонь и кончики пальцев лежат на коже, а не висят над ней и не уходят в неё (как в calves3-hold.mjs)
  const score = (g) => Object.entries(g).reduce((t, [part, d]) => t + (/heel|palm|Base/.test(part) ? Math.abs(d + 0.5) : 4 * Math.max(0, -2 - d) + (/3$/.test(part) ? Math.max(0, d) : 0)), 0);
  let held = null, arm1 = null, best = Infinity, said = [];
  for (const [du, df] of [[0, 0], [0.006, 0], [-0.006, 0], [0, 4], [0, -4], [0.006, 4], [-0.006, 4], [0.012, 0], [0.02, 0], [0.03, 0]]) {
    const lines = [];
    b.setArm('l', { flexion: 0, abduction: 12, rotation: 0, elbow: 20, supination: -80 });
    const h1 = lay(b, 'l', { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: put(V(hip.x + 0.065, hip.y + 0.165 + du, hip.z)), n: way(V(1, 0.36, 0)), dir: way(V(-0.2, -0.35, 1)), thumb: [-10, 50, 5], flex: [12 + df, 22 + df], pole: way(out), wrist: -30 }, (t) => lines.push(t)), e = score(h1.gaps);
    if (e < best) { best = e; held = h1; arm1 = b.arm.l; said = lines; }
  }
  b.arm.l = arm1;
  log(`кисть на поясе, оценка ${best.toFixed(0)}`); said.forEach((t) => log(t));
  const rest1 = (iters) => { b.fingers.l = held.fingers; return touch(b, 'l', held, { pole: way(out), iters, wrist: -30 }); };

  const mix = (k) => ({ a: lerp(S.low.a, S.high.a, k), g: lerp(S.low.g, S.high.g, k) });
  const place = (k, iters) => { body(k, mix(k)); const e = arm(k, iters); return { ...e, waist: rest1(iters) }; };
  let e;
  for (let i = 0; i <= 14; i++) { e = place(i / 14, 80); if (i % 7 === 0) { const h = b.hand('r'), t = b.joint('shin_r').sub(b.joint('thigh_r')).normalize(), u = V(0, Math.cos(rad(b.pitch)), Math.sin(rad(b.pitch))); log(`${(i / 14).toFixed(1)}: ошибка ${e.error.toFixed(1)}, на поясе ${e.waist.error.toFixed(1)}, довёрнута на ${e.waist.tilt.toFixed(0)}°, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, левый локоть ${xyz(b.joint('forearm_l'))}, бедро и корпус расходятся на ${deg(Math.acos(Math.min(1, -t.dot(u)))).toFixed(0)}°, колено ${b.leg.r.shin.flexion.toFixed(0)}°, грудь до перекладины ${((touchBar() + skin) * 1000).toFixed(0)} мм, ${b.text()}`); } }
  const bent = b.arm.r.elbow;
  if (rhythm.u(0, 'r') < 0.5) for (let i = 13; i >= 0; i--) place(i / 14, 60);
  return cycle(b, log, { rhythm, levels, gear: () => gear, pose: (u) => { place(byElbow(u, open, bent), 30); return { at: { r: P } }; } });
}
