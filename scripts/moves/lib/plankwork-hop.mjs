// Прыжки из планки: ладони всё время стоят, обе стопы разом перелетают к рукам и обратно. Плечи держатся над ладонями, таз и ноги считаются от плеч.
// Тело и кривые — как в бёрпи (jumps-burpee.mjs), но без отжимания и вставания: повтор замкнут сам на себя.
import { V, lerp, rad, s5 } from './kit.mjs';
import { Body, Y, cm, xyz } from './body.mjs';
import { openHand } from './hands.mjs';
import { armTo } from './flow-limbs.mjs';
import { FPS, curve, foot, legLength, loop, onBall } from './jumps-air.mjs';
import { straight } from './prone.mjs';
import { root } from './solve.mjs';
import { F, armSpan, elbowBack, palmDown } from './yoga-floor.mjs';

const T = 2; // весь повтор, с
// моменты: стопы у рук (глубже всего — в нуле), отрыв назад, касание в планке, тело выпрямилось, начало подседа, отрыв вперёд, касание у рук
const AT = { off: 8 / FPS, back: 19 / FPS, settle: 27 / FPS, ready: 36 / FPS, go: 45 / FPS, near: 56 / FPS };
const HAND = { x: 0.19, yaw: 5 }, NEAR = { x: 0.11, yaw: 8 }, BACK = { x: 0.085, yaw: 5 }, SHARE = [0.22, 0.24, 0.22, 0.18, 0.14];
const share = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** near — на сколько стопы у рук позади ладоней (как стоящий целиком голеностоп), м; low — плечи над запястьями у рук, м. */
export function plankHop(fig, log, { near = 0.63, low = 0.482, levels, gear }) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), palm = palmDown(H, { ...HAND, z: 0 }), PLANK = { knee: 5, over: 0.02, heel: 66, spine: -1, neck: -9, sag: 1.5 };
  b.fingers.r = b.fingers.l = H.fingers;
  const chestId = b.id('spine_05'), rest = fig.pose({}).world, mid = fig.joint(rest, 'upper_arm_r').setX(0).applyMatrix4(rest[chestId].clone().invert()), chest = () => mid.clone().applyMatrix4(b.world()[chestId]);
  const trunk = (pitch, spine, neck) => { b.pitch = pitch; b.spine = { flexion: SHARE.map((k) => k * spine) }; b.neck = { flexion: neck / 3 }; for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 8, elevation: -3 }); };
  const chestAt = (y, z) => { const c = chest(); b.shift.y += y - c.y; b.shift.z += z - c.z; b.shift.x -= c.x; };
  /** Колено смотрит вперёд от ноги и чуть наружу — и у рук, и в планке. */
  const front = (f, out) => { const h = b.hips(), d = V(0, onBall(b, f).p.y + (f.up ?? 0) - h.y, f.z - h.z).normalize(); return V(-Math.sin(rad(out)), d.z * Math.cos(rad(out)), -d.y * Math.cos(rad(out))); };
  const leg = (f) => { const r = foot(b, 'r', { floor: F, ...f, pole: front(f, f.yaw + 1) }); b.mirror('r', ['leg']); return { ...r, heel: f.heel }; };
  const arms = () => { const S = b.joint('upper_arm_r'), a = Math.atan2(palm.p.z - S.z, S.y - palm.p.y), r = armTo(b, 'r', { ...palm, pole: elbowBack(90 - (a * 180) / Math.PI, 28) }, { straight: -4 }); b.mirror('r', ['arm']); return r; };

  // ---------- планка: тело — прямая линия, плечи над ладонями ----------
  const line = (pitch, heel, z) => {
    trunk(pitch, PLANK.spine, PLANK.neck);
    const a = onBall(b, { ...BACK, z, floor: F, heel }).p, slope = rad(90 - pitch + PLANK.sag), l = legLength(b, PLANK.knee);
    b.hipsAt(V(0, a.y + l * Math.sin(slope), a.z + l * Math.cos(slope)));
  };
  b.setArms({ flexion: 82, abduction: 6, elbow: 6, supination: -130 });
  const far = armSpan(fig, 3), sr = () => b.joint('upper_arm_r');
  let pitch0 = 74, zBack = 0;
  for (let i = 0; i < 4; i++) {
    pitch0 = root((p) => { line(p, PLANK.heel, zBack); const s = sr(); return (s.y - palm.p.y - Math.sqrt(far ** 2 - PLANK.over ** 2 - (s.x - palm.p.x) ** 2)) * 100; }, pitch0, pitch0 + 1, 1e-6);
    line(pitch0, PLANK.heel, zBack); zBack += PLANK.over - sr().z; line(pitch0, PLANK.heel, zBack); arms();
  }
  const C0 = chest(), Wy = palm.p.y;
  log(`планка: корпус ${pitch0.toFixed(1)}°, носки на ${cm(zBack)}, грудь ${cm(C0.y - Wy)} ${cm(C0.z)} над запястьями, от прямой, мм ${JSON.stringify(straight(b))}`);

  // ---------- корпус на весь повтор ----------
  const zNear = -near, pitch = curve([[0, 80], [AT.off, 84], [0.44, 86], [AT.back, 79], [AT.settle, pitch0, 0], [AT.ready, pitch0, 0], [1.38, pitch0 + 1.5], [AT.go, pitch0 + 4], [1.7, 90], [AT.near, 84]], T);
  const spine = curve([[0, 29], [AT.off, 26], [0.44, 13], [AT.back, 2], [AT.settle, PLANK.spine, 0], [AT.ready, PLANK.spine, 0], [AT.go, 4], [1.7, 19], [AT.near, 28]], T);
  const neck = curve([[0, -26], [AT.off, -25], [AT.back, -12], [AT.settle, PLANK.neck, 0], [AT.ready, PLANK.neck, 0], [AT.go, -12], [AT.near, -26]], T);
  const y0 = C0.y - Wy, sy = curve([[0, low], [AT.off, low + 0.008], [0.44, low + 0.022], [AT.back, y0 - 0.012], [AT.settle, y0, 0], [AT.ready, y0, 0], [1.38, y0 - 0.012], [AT.go, y0 - 0.006], [1.7, low + 0.026], [AT.near, low + 0.006]], T);
  const sz = curve([[0, -0.012], [AT.off, 0.012], [0.44, 0.035], [AT.back, C0.z + 0.004], [AT.settle, C0.z, 0], [AT.ready, C0.z, 0], [1.38, C0.z - 0.012], [AT.go, C0.z + 0.008], [1.7, 0.03], [AT.near, 0.006]], T);
  const place = (t) => { trunk(pitch(t), spine(t), neck(t)); chestAt(Wy + sy(t), sz(t)); };

  // ---------- стопы ----------
  const heelNear = curve([[AT.near - T, 60, -150], [0, 48, 0], [AT.off, 58, 200]]);
  const bent = curve([[AT.back, 16, -40], [AT.settle, PLANK.knee, 0], [AT.ready, PLANK.knee, 0], [1.4, 24, 0], [AT.go, 14, -110]]); // в планке: колени чуть подседают перед прыжком
  const stretch = (t) => { place(t); const h = b.joint('thigh_r'), l = legLength(b, bent(t)); return root((a) => (onBall(b, { ...BACK, z: zBack, floor: F, heel: a }).p.distanceTo(h) - l) * 100, 62, 66, 1e-5); };
  const e = 1 / 480, slope = (g, t, d) => (g(t + d) - g(t)) / d, h3 = stretch(AT.back), h4 = stretch(AT.go);
  const fly = { out: curve([[AT.off, heelNear(AT.off), 200], [0.43, 78], [AT.back, h3, slope(stretch, AT.back, e)]]), in: curve([[AT.go, h4, slope(stretch, AT.go, -e)], [1.67, 74], [AT.near, 60, -150]]) };
  const held = (t) => {
    place(t);
    let f;
    if (t < AT.off) f = { ...NEAR, z: zNear, heel: heelNear(t) };
    else if (t > AT.near) f = { ...NEAR, z: zNear, heel: heelNear(t - T) };
    else if (t < AT.back || t > AT.go) { // обе стопы в воздухе, невысоко над полом
      const go = t < AT.back, k = go ? share(t, AT.off, AT.back) : share(t, AT.go, AT.near), w = go ? s5(k) : 1 - s5(k);
      f = { x: lerp(NEAR.x, BACK.x, w), z: lerp(zNear, zBack, w), yaw: lerp(NEAR.yaw, BACK.yaw, w), heel: fly[go ? 'out' : 'in'](t), up: 0.07 * 16 * (k * (1 - k)) ** 2 };
    } else f = { ...BACK, z: zBack, heel: stretch(t) };
    return { ...leg(f), arm: arms(), air: !!f.up };
  };
  const flex = () => { const w = b.world(), up = V(0, 1, 0).transformDirection(w[b.id('pelvis')]), d = b.joint('shin_r', w).sub(b.joint('thigh_r', w)).normalize(); return ((Math.acos(-up.dot(d)) * 180) / Math.PI).toFixed(0); };
  const phases = [['touch', 0, AT.off], ['up', AT.off, AT.back], ['top', AT.back, AT.go], ['down', AT.go, AT.near], ['touch', AT.near, T]].map(([id, from, to]) => ({ id, from, to }));
  const u = (t) => { const x = ((t % T) + T) % T; return x < AT.off || x >= AT.near ? 0 : x < AT.back ? s5(share(x, AT.off, AT.back)) : x < AT.go ? 1 : 1 - s5(share(x, AT.go, AT.near)); };
  for (const t of [0, 0.1, AT.off, 0.36, 0.44, 0.54, AT.back, AT.settle, 1.35, AT.go, 1.6, 1.7, 1.8, AT.near]) { const r = held(t); log(`${t.toFixed(2)}: таз ${xyz(b.hips())}, бедро согнуто на ${flex()}°, колено ${r.knee.toFixed(0)}°${r.miss > 0.1 ? ` НЕ ДОСТАЁТ ${r.miss.toFixed(1)}` : ''} на ${xyz(b.joint('shin_r'))}, пятка ${r.heel.toFixed(0)}°, стопа над полом ${cm(r.up)}, плечо ${xyz(sr())}, локоть ${r.arm.bend.toFixed(0)}°${r.arm.miss > 0.05 ? ` не достаёт ${r.arm.miss.toFixed(1)}` : ''}, предплечье ${r.arm.supination.toFixed(0)}°`); }
  return loop(b, log, { rhythm: { total: T, phases, u }, levels, gear: () => gear, pose: (t) => { held(t); return {}; } });
}
