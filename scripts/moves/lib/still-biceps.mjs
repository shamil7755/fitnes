// Помощники неподвижных картинок на бицепс: одна поза, руки по-разному, лёжа грудью на наклонной скамье, гиря.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { SIDES, cm } from './body.mjs';
import { kneeling } from './base.mjs';
import { elbows } from './elbow.mjs';
import { root } from './solve.mjs';
import { ONE, mix } from './still.mjs';

export const BI = { biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.7, brachioradialis: 0.4 };
export const HAMMER = { biceps_brachii_long: 1, biceps_brachii_short: 0.8, brachialis: 1, brachioradialis: 0.85 };
export const right = (l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k + '@r', v]));
/** Плечо: насколько отведено в сторону и подано вперёд. */
export const hang = (side, fore) => V(-side, -1, fore).normalize();
/** Одна поза, в которой работает только локоть: arm — положение правой руки (как в elbow.mjs). */
export function curl(fig, log, { arm, ...set }) {
  const res = elbows(fig, log, { rhythm: ONE, levels: BI, grips: 'r', arm: () => arm, ...set }), { bell, ...extra } = res.extra;
  return { ...res, extra: bell ? { ...extra, tracks: { bell } } : extra }; // место гири приложение читает из tracks
}

/** Надпись на гантели стоит прямо: поворот по записи рукояти. */
const spinOf = (g) => { const up = V(0, 1, 0).applyQuaternion(new THREE.Quaternion(...g.slice(3)).invert()); return round(Math.atan2(up.z, up.y)); };
/** Правая рука из позы a, левая — из позы b: корпус в них один. Снаряды — из a. */
export function twoArms(fig, a, b) {
  const one = mix(fig, a.frames[0], b.frames[0]), gripL = b.extra.grip;
  return { ...a, frames: [one, one, one], extra: { ...a.extra, gripL, gear: a.extra.gear.map((g) => (g.kind === 'dumbbells' ? { ...g, spin: spinOf(a.extra.grip[0]), spinL: spinOf(gripL[0]) } : g)) } };
}

/** Скамья, на которую ложатся грудью. */
export const PRONE = { top: 0.41, width: 0.27, thick: 0.07, tilt: 45, back: 0.88, seat: 0.36, rise: 4 };
export const proneGear = (bench = PRONE) => ({ ...bench, kind: 'curlincline', z: 0, turned: true });
/** Лечь грудью на спинку (как в 'prone-incline-curl', freecurls.mjs): over — плечи выше края спинки. Колени на сиденье. */
export function prone(b, { bench = PRONE, over = 0, sink = 0.014, spine = [0, -1, -1, -1, 0], neck = -5 }, log) {
  const a = rad(bench.tilt), hinge = V(0, bench.top, 0), edge = hinge.clone().add(V(0, Math.sin(a), Math.cos(a)).multiplyScalar(bench.back)), n = V(0, Math.cos(a), -Math.sin(a)), d = V(0, Math.sin(a), Math.cos(a));
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 2 });
  b.setArms({ flexion: 45, abduction: 6, elbow: 10, supination: -10 });
  const part = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < bench.width / 2);
  const above = (from, to) => {
    const P = b.surface(part), s = b.joint('upper_arm_r');
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const down = (s.y - P[i + 1]) * d.y + (s.z - P[i + 2]) * d.z;
      if (down > Math.max(from, over) && down < Math.min(to, over + bench.back)) low = Math.min(low, (P[i + 1] - edge.y) * n.y + (P[i + 2] - edge.z) * n.z);
    }
    return low;
  };
  const lay = (lean) => { b.pitch = 90 - bench.tilt + lean; for (let i = 0; i < 3; i++) { b.shift.addScaledVector(d, over - b.joint('upper_arm_r').sub(edge).dot(d)); b.shift.addScaledVector(n, -sink - above(0, 1)); } };
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  lay(root((v) => { lay(v); return (above(0, 0.27) - above(0.33, 0.5)) * 100; }, 0, 3, 1e-3, 12));
  const rise = rad(bench.rise), up = V(0, Math.cos(rise), Math.sin(rise)), back = V(0, Math.sin(rise), -Math.cos(rise)), H = b.joint('thigh_r'), K = V(-0.082, 0, 0), thigh = H.distanceTo(b.joint('shin_r')), high = H.clone().sub(hinge).dot(up) - 0.038;
  K.add(hinge).addScaledVector(up, 0.038).addScaledVector(back, H.clone().sub(hinge).dot(back) + Math.sqrt(thigh ** 2 - high ** 2 - (H.x - K.x) ** 2));
  const leg = b.legTo('r', { p: K.clone().addScaledVector(back, 0.399).addScaledVector(up, -0.012), q: kneeling(b.fig, 34), pole: V(0, -1, 0.5) });
  b.mirror('r', ['leg']);
  log(`лёжа грудью: таз ${b.hips().toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, сгиб ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(0)} мм`);
  return b;
}

/** Гиря: p — середина дужки, x — вдоль дужки, up — от шара к дужке. */
export function bellAt(p, x, up) {
  const y = up.clone().addScaledVector(x, -up.dot(x)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}
