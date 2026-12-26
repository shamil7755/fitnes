// Жим штанги лёжа: техника задаётся числами, углы суставов подбирает расчёт.
// Мир: y вверх, пол y = 0; человек лежит головой к −z, ступнями к +z; правая рука — x < 0.
import * as THREE from 'three';
import { minimize, root } from './lib/solve.mjs';

export const BENCH = { top: 0.43, width: 0.29, length: 1.2, thick: 0.075 };
export const BAR_R = 0.014;
/** Хват закрытый: пальцы вокруг грифа 28 мм (углы из human-muscle-rig, поза bar_grip). */
export const GRIP = {
  // spread: пальцы поперёк грифа (он лежит в ладони наискось, TECH.slant) и прижаты друг к другу
  index_01: { flexion: 65, spread: -7 }, index_02: { flexion: 75 }, index_03: { flexion: 20 },
  middle_01: { flexion: 75, spread: -12 }, middle_02: { flexion: 95 }, middle_03: { flexion: 15 },
  ring_01: { flexion: 80, spread: -16 }, ring_02: { flexion: 80 }, ring_03: { flexion: 20 },
  little_01: { flexion: 72, spread: -20 }, little_02: { flexion: 65 }, little_03: { flexion: 40 },
  thumb_01: { flexion: -13, abduction: 15, rotation: 11 }, thumb_02: { flexion: 9 }, thumb_03: { flexion: 53 },
};

const TECH = {
  touch: 0.135,     // гриф касается груди на столько ниже линии плеч (низ груди), м
  over: 0.015,      // наверху гриф почти над плечевыми суставами
  lockout: 8,       // наверху локти выпрямлены, но не «в замок», °
  wrist: -20,       // кисть чуть отогнута: гриф над костями предплечья, °
  slant: 12,        // гриф лежит в ладони чуть наискось: так запястье меньше заломлено, °
  retract: [-14, -10], // лопатки сведены: внизу и наверху, °
  depress: -6,      // и опущены
  arch: [-3, -5, -6, -5, -2], // естественный прогиб
  sink: { hips: 0.012, back: 0.012, head: 0.004, foot: 0.002 }, // насколько мягкие ткани вдавлены в лавку, м
};
// Доли цикла, с: опускание, касание, жим, пауза наверху.
export const PHASES = [
  { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.6 },
];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lowest = (P) => { let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };

export function solveMove(fig, log = console.log) {
  const part = {
    hips: fig.select(/^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0),
    back: fig.select(/^(spine_0[2345]|scapula|clavicle|upper_arm)/, (p, n) => n[2] < -0.2 && p[1] > 1.08 && Math.abs(p[0]) < BENCH.width / 2),
    head: fig.select(/^(head|neck)/, (p, n) => n[2] < -0.1),
    chest: fig.select(/^(spine|scapula|clavicle|upper_arm)/, (p, n) => n[2] > 0 && p[1] > 0.98 && p[1] < 1.36 && Math.abs(p[0]) < 0.24),
  };
  const common = { ...GRIP, scapula: { protraction: TECH.retract[1], elevation: TECH.depress }, spine: { flexion: TECH.arch } };
  let arm = { flexion: 78, abduction: 16, rotation: -30, elbow: 12, supination: -140, hand: TECH.wrist, deviation: 0, protraction: TECH.retract[1] };
  const armAngles = (a) => ({
    upper_arm: { flexion: a.flexion, abduction: a.abduction, rotation: a.rotation }, forearm: { flexion: a.elbow },
    radius: { supination: a.supination }, hand: { flexion: a.hand, deviation: a.deviation },
    scapula: { protraction: a.protraction, elevation: TECH.depress },
  });

  // ---------- туловище: таз, верх спины и затылок лежат на лавке ----------
  let pitch = 0, neck = 0, y = 0, leg = {};
  const body = (a = arm) => ({ ...common, ...armAngles(a), root: { flexion: -90 + pitch }, neck: { flexion: neck }, ...leg });
  const shift = V(0, 0, 0);
  const settle = () => {
    const at = (name) => lowest(fig.surface(fig.pose(body(), V(0, 0, 0)).world, part[name]).P);
    pitch = root((p) => { pitch = p; return at('hips') + TECH.sink.hips - at('back') - TECH.sink.back; }, 0, 4);
    y = BENCH.top - TECH.sink.back - at('back');
    neck = root((n) => { neck = n; return at('head') + y - (BENCH.top - TECH.sink.head); }, 0, 4);
    const w = fig.pose(body(), V(0, 0, 0)).world, sh = fig.joint(w, 'upper_arm_r');
    shift.set(0, y, -sh.z);
  };
  settle();
  log(`туловище: наклон ${pitch.toFixed(1)}°, шея ${neck.toFixed(1)}° на сустав, корень y ${y.toFixed(3)}`);

  // ---------- ноги: стопы целиком на полу, голени почти отвесно ----------
  const legNames = ['tf', 'ta', 'tr', 'sf', 'sr', 'fd', 'fi'];
  const legAngles = (x) => ({ thigh: { flexion: x[0], abduction: x[1], rotation: x[2] }, shin: { flexion: x[3], rotation: x[4] }, foot: { dorsiflexion: x[5], inversion: x[6] } });
  {
    const lim = [[-30, 60], [0, 50], [-40, 40], [20, 130], [-20, 25], [-30, 30], [-18, 22]];
    const FOOT = { x: 0.31, z: 0.80, yaw: 27 };
    const f = (x) => {
      leg = legAngles(x);
      const { world } = fig.pose(body(), shift);
      const heel = fig.anchor(world, 'heel_r'), ball = fig.anchor(world, 'ball_r'), an = fig.joint(world, 'foot_r');
      const up = fig.dir(world, 'foot_r', V(0, 1, 0)), d = ball.clone().sub(heel), yaw = Math.atan2(-d.x, d.z) * 180 / Math.PI;
      return [(heel.y + TECH.sink.foot) * 1000, (ball.y + TECH.sink.foot) * 1000, (an.x + FOOT.x) * 200, (an.z - FOOT.z) * 200, (yaw - FOOT.yaw) * 0.5, up.x * 60, x[4] * 0.1, x[6] * 0.1, x[2] * 0.01];
    };
    const s = minimize([0, 25, 10, 85, 0, 0, 0], f, lim);
    leg = legAngles(s.x);
    log('ноги:', legNames.map((n, i) => `${n} ${s.x[i].toFixed(1)}`).join(', '), '| ошибка', Math.sqrt(s.cost).toFixed(3));
  }
  settle();

  // ---------- руки ----------
  const KEYS = ['flexion', 'abduction', 'rotation', 'elbow', 'supination', 'hand', 'deviation'];
  const LIM = [[-45, 130], [-20, 120], [-90, 60], [2, 140], [-175, 0], [-45, 10], [-25, 30]];
  const palm = fig.meta.anchors.palm_r, along = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), TECH.slant * Math.PI / 180);
  const pack = (a) => KEYS.map((k) => a[k]), unpack = (x, a) => ({ ...a, ...Object.fromEntries(KEYS.map((k, i) => [k, x[i]])) });
  /** Ошибки правой руки: ладонь на грифе в точке target, гриф лёг вдоль ладони, локоть под грифом. */
  const armErrors = (a, target, prev, soft = 1) => {
    const { world } = fig.pose(body(a), shift);
    const hold = fig.anchor(world, 'palm_r'), axis = fig.dir(world, 'hand_r', along);
    const elbow = fig.joint(world, 'forearm_r'), wrist = fig.joint(world, 'hand_r');
    const e = [(hold.x - target.x) * 1000, (hold.y - target.y) * 1000, (hold.z - target.z) * 1000, axis.y * 57, axis.z * 57,
      (elbow.z - wrist.z) * 60 * soft, (a.hand - TECH.wrist) * 0.06, a.deviation * 0.03];
    if (prev) KEYS.forEach((k) => e.push((a[k] - prev[k]) * 0.01));
    return { e, elbow, wrist, world };
  };
  /** На какой высоте центр грифа, если он лежит на груди в этом месте. */
  const chestY = (a, z) => {
    const { P } = fig.surface(fig.pose(body(a), shift).world, part.chest);
    let m = -Infinity, at = null;
    for (let i = 0; i < P.length; i += 3) { const dz = P[i + 2] - z; if (Math.abs(dz) < BAR_R) { const h = P[i + 1] + Math.sqrt(BAR_R ** 2 - dz * dz); if (h > m) { m = h; at = [P[i], P[i + 1], P[i + 2]]; } } }
    return { y: m, at };
  };

  // низ: гриф на груди; ширина хвата такая, чтобы предплечья стояли отвесно
  let low = { ...arm, flexion: 5, abduction: 60, rotation: -10, elbow: 90, protraction: TECH.retract[0] }, half = 0.38, barLow = BENCH.top + 0.3;
  for (let it = 0; it < 4; it++) {
    const s = minimize([...pack(low), half], (x) => { const a = unpack(x, low), r = armErrors(a, V(-x[7], barLow, TECH.touch)); return [...r.e, (r.elbow.x - r.wrist.x) * 300]; }, [...LIM, [0.25, 0.5]]);
    low = unpack(s.x, low); half = s.x[7];
    const c = chestY(low, TECH.touch);
    if (it === 3) {
      const r = armErrors(low, V(-half, barLow, TECH.touch)), sh = fig.joint(r.world, 'upper_arm_r'), u = r.elbow.clone().sub(sh);
      const tuck = Math.atan2(Math.abs(u.x), u.z) * 180 / Math.PI;
      log(`низ: хват ${(half * 200).toFixed(0)} см, центр грифа ${(barLow * 100).toFixed(1)} см от пола (грудь ${(c.y * 100).toFixed(1)}), локти ${tuck.toFixed(0)}° к корпусу, плечо ниже горизонтали на ${(Math.asin(-u.y / u.length()) * 180 / Math.PI).toFixed(0)}°, ошибка ${Math.sqrt(s.cost).toFixed(2)}`);
      log('   ', KEYS.map((k) => `${k} ${low[k].toFixed(1)}`).join(', '), '| касание', c.at.map((v) => v.toFixed(3)).join(' '));
    } else barLow = c.y - 0.003;
  }
  // верх: локти почти прямые, гриф над плечами
  let top = { ...arm }, barTop;
  {
    const s = minimize([...pack(top), barLow + 0.35], (x) => { const a = unpack(x, top), r = armErrors(a, V(-half, x[7], TECH.over), null, 0.3); return [...r.e, (a.elbow - TECH.lockout) * 0.5]; }, [...LIM, [0.6, 1.3]]);
    top = unpack(s.x, top); barTop = s.x[7];
    log(`верх: гриф ${(barTop * 100).toFixed(1)} см от пола, ход ${((barTop - barLow) * 100).toFixed(0)} см, ошибка ${Math.sqrt(s.cost).toFixed(2)}`);
    log('   ', KEYS.map((k) => `${k} ${top[k].toFixed(1)}`).join(', '));
  }

  // ---------- весь повтор ----------
  const FPS = 15, total = PHASES.reduce((s, p) => s + p.dur, 0), n = Math.round(total * FPS);
  // Плавный ход: ускорение и торможение без рывков; жим быстрее в начале и замедляется к концу.
  const s5 = (t) => t * t * t * (t * (6 * t - 15) + 10);
  const height = (t) => { // 1 — наверху, 0 — на груди
    let x = t % total;
    if (x < PHASES[0].dur) return 1 - s5(x / PHASES[0].dur) * 1;
    x -= PHASES[0].dur;
    if (x < PHASES[1].dur) return 0;
    x -= PHASES[1].dur;
    if (x < PHASES[2].dur) return s5(x / PHASES[2].dur);
    return 1;
  };
  const rising = (t) => { const x = t % total; return x > PHASES[0].dur + PHASES[1].dur; };
  const frames = [];
  let prev = top, worst = 0;
  for (let i = 0; i < n; i++) {
    const t = i / FPS, u = height(t), back = rising(t) ? 1 - (1 - u) ** 1.35 : u; // вверх гриф сначала уходит к плечам
    const bar = V(-half, barLow + (barTop - barLow) * u, TECH.touch + (TECH.over - TECH.touch) * back);
    const start = { ...prev, protraction: TECH.retract[0] + (TECH.retract[1] - TECH.retract[0]) * u };
    const s = minimize(pack(start), (x) => armErrors(unpack(x, start), bar, prev, 0.3 + 0.7 * (1 - u)).e, LIM, { iters: 40 });
    prev = unpack(s.x, start);
    const r = armErrors(prev, bar);
    worst = Math.max(worst, Math.hypot(...r.e.slice(0, 3)));
    frames.push({ t, u, bar: [bar.y, bar.z], arm: prev });
  }
  log(`кадров ${n}, самое большое расхождение ладони с грифом ${worst.toFixed(2)} мм`);
  let from = 0;
  const round = (v) => Math.round(v * 1e4) / 1e4;
  const extra = {
    bar: frames.map((f) => f.bar.map(round)),
    phases: PHASES.map((p) => ({ id: p.id, from: round(from), to: round(from += p.dur) })),
    levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 },
    gear: [
      { kind: 'bench', ...BENCH, from: round(-0.42) },
      { kind: 'rack', width: 1.12, z: -0.3, hook: round(barTop - 0.09) },
      { kind: 'barbell', plates: [20, 10] },
    ],
  };
  return { frames, fps: FPS, total, shift, body, extra };
}
