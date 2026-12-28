// Пилатес стоя: перекат вниз со стены и приседание в стойке «пятки вместе, носки врозь». Лицом к +z, правая сторона — x < 0.
import { V, lerp } from './kit.mjs';
import { Body, SIDES, Z, cm, sign, xyz } from './body.mjs';
import { LOOSE } from './calves3-raise.mjs';
import { root } from './solve.mjs';
import { squatting, stance } from './squat-body.mjs';
import { legSpan } from './yoga-floor.mjs';
import { stretch } from './pilates2-mat.mjs';
import { bisect } from './pilmat2-side.mjs';

const soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** Доля пути участка, который двигается, пока u идёт от from до to. */
const share = (u, [from, to]) => soft((u - from) / (to - from));

/**
 * Спина у стены (плоскость z = 0): pose(u) — 0 — стоит, таз и лопатки на стене, 1 — свисает вниз, на стене остались ягодицы.
 * Позвонки отрываются по одному сверху вниз: wave — когда двигается каждый участок (сегменты спины снизу вверх, шея, таз), curl и nod — сгиб спины и шеи внизу, lean — наклон таза внизу, °.
 */
export function wallRoll(fig, { feet = { x: 0.095, z: 0.3, yaw: 5 }, knee = 9, lean = 22, curl = [15, 19, 21, 21, 19], nod = [11, 11, 10], tall = { spine: [2, 1, 0, 0, 0], neck: [-1, -1, -1] }, wave = { spine: [[0.54, 0.97], [0.42, 0.86], [0.3, 0.74], [0.18, 0.62], [0.08, 0.5]], neck: [0, 0.4], pelvis: [0.6, 1] }, press = 0.006, out = 0.13 } = {}, log) {
  const b = new Body(fig), seat = b.patch('ягодицы', /^(pelvis|thigh)/, (p) => p[1] > 0.7 && p[1] < 1), back = b.patch('верх спины', /^(spine_0[345]|scapula)/, (p, n) => n[2] < -0.3), nape = b.patch('затылок', /^head/), loin = b.patch('поясница', /^spine_0[12]/, (p, n) => n[2] < -0.3 && Math.abs(p[0]) < 0.06), d = legSpan(fig, knee);
  for (const s of SIDES) b.fingers[s] = LOOSE;
  let upright = 0;
  const shape = (u) => {
    b.pitch = lerp(upright, lean, share(u, wave.pelvis));
    b.spine = { flexion: tall.spine.map((v, i) => lerp(v, curl[i], share(u, wave.spine[i]))) };
    b.neck = { flexion: tall.neck.map((v, i) => lerp(v, nod[i], share(u, wave.neck))) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-4, 8, share(u, [0.05, 0.7])), elevation: lerp(-3, 0, u) });
  };
  const legs = (times = 4) => { // ягодицы остаются на стене, колени мягкие, стопы стоят
    let l;
    for (let i = 0; i < times; i++) {
      b.shift.z -= b.gap(seat, Z, 0) + press;
      const h = b.joint('thigh_r'), a = b.joint('foot_r');
      b.shift.y += a.y + Math.sqrt(d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - h.y;
      l = b.steps(feet);
    }
    return l;
  };
  const arms = (u) => { const k = share(u, [0.1, 0.62]); for (const s of SIDES) stretch(b, s, { line: V(sign(s) * lerp(out, 0.02, k), -1, 0.02), m: V(-sign(s) * 0.5, 0, 0.87), twist: lerp(6, -20, k) }); };
  shape(0); b.setArms({ flexion: 0, abduction: 10, elbow: 6 }); b.hipsAt(V(0, 0.835, 0.12)); b.steps(feet);
  // стоя стены касаются и ягодицы, и верх спины
  upright = root((a) => { upright = a; shape(0); legs(3); return (b.gap(back, Z, 0) + press * 0.5) * 100; }, 0, 1, 1e-3);
  const pose = (u, times) => { shape(u); const l = legs(times); arms(u); return l; };
  const text = (u) => { const l = pose(u, 6); return `таз ${b.pitch.toFixed(1)}°, колени ${l.map((x) => `${x.knee.toFixed(0)}° мимо ${x.miss.toFixed(1)}`).join(', ')}; до стены: ягодицы ${cm(b.gap(seat, Z, 0))}, поясница ${cm(b.gap(loin, Z, 0))}, верх спины ${cm(b.gap(back, Z, 0))}, затылок ${cm(b.gap(nape, Z, 0))} см; плечо ${xyz(b.joint('upper_arm_r'))}, кисть ${xyz(b.joint('hand_r'))}, голова ${xyz(b.joint('head'))}, центр тяжести z ${cm(b.com().z)}`; };
  return { b, pose, text, wall: { kind: 'wall', z: 0, x: 0, turn: 180, width: 1.1, height: 1.9 } };
}

/**
 * Приседание в стойке «пятки вместе»: pose(u) — 0 — внизу, 1 — стоя. yaw — носки наружу, °; пятки касаются друг друга, место голеностопов находится само; 
 * out, knee, lean, over — пары [внизу, стоя]: куда смотрят колени, ° наружу (стопы уже таза, поэтому внизу меньше, чем носки), сгиб колена и наклон корпуса, °, центр тяжести впереди середины стопы, м; reach — сгиб плеча [внизу, стоя], °.
 */
export function heelsSquat(fig, { yaw = 32, out = [yaw - 11, yaw + 5], y = 0.012, knee = [74, 9], lean = [24, 1], over = [-0.012, 0], neck = [-8, 0], spine = [[-2, -1, 0, 0, 0], [-1, 0, 0, 0, 0]], reach = [98, 3], gap = 0.001 } = {}, log) {
  const b = new Body(fig), sole = b.patch('стопа r', /^(foot|toes)_r/);
  for (const s of SIDES) b.fingers[s] = LOOSE;
  b.setArms({ flexion: 3, abduction: 9, elbow: 7, supination: -78 }); b.hipsAt(V(0, 0.87, 0));
  const inner = (x) => { b.steps({ x, z: 0, y, yaw }); const P = b.surface(sole); let m = -Infinity; for (let i = 0; i < P.length; i += 3) m = Math.max(m, P[i]); return m; };
  const x = bisect((v) => -gap - inner(v), 0.01, 0.13), feet = (u) => stance({ x, z: 0, y, yaw, knee: lerp(...out, u) });
  const pose = squatting(b, { feet, knee, lean, over, neck, extra: (u) => {
    b.spine = { flexion: spine[0].map((v, i) => lerp(v, spine[1][i], u)) };
    b.setArms({ flexion: lerp(reach[0], reach[1], u), abduction: lerp(5, 9, u), elbow: lerp(5, 7, u), supination: lerp(-88, -78, u), protraction: lerp(5, 0, u), elevation: lerp(2, 0, u) });
  } });
  log?.(`голеностопы в ${cm(x)} см от середины`);
  return { b, pose, feet };
}
