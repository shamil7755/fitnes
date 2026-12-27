// Перекат по коврику: из положения «ноги за головой» на круглой спине в сед с поднятыми прямыми ногами и обратно, без скольжения.
import * as THREE from 'three';
import { V, lerp, rad, s5 } from './kit.mjs';
import { SIDES, Y, cm, flip, flipQ } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { cushion, glide, rolling } from './pilates2-mat.mjs';
import { CLOSED, leg, legDir } from './pilates-supine.mjs';
import { root } from './solve.mjs';
import { armSpan } from './yoga-floor.mjs';

const clamp = (x) => Math.min(1, Math.max(0, x));
const bisect = (f, lo, hi, n = 18) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };

/**
 * w — доля пути: 0 — верх спины на коврике, ноги за головой; 1 — равновесие в седе, корпус и прямые ноги подняты.
 * over, round, high — сгибы позвоночника снизу вверх в начале, посередине и в седе, °; pelvis — наклон таза [в начале, в седе (подбирается по равновесию)]; hip — угол между тазом и ногами [в начале, посередине, в седе];
 * neck — сгиб шеи посередине и в седе (лёжа она подбирается: затылок лежит); top — верх коврика; z — где таз в седе.
 * arms — где лежат ладони (x — от середины, z — от плеча к тазу), на какой доле пути руки отрываются (from) и вытягиваются вперёд (to), up — их наклон вверх в седе, °.
 * Возвращает { pose(w), report(w) }.
 */
export function overToV(b, H, { over, round, high, pelvis, hip, neck, top, z: seat = 0, arms: { x, z: reach, from, to, up } }, log) {
  const bed = cushion(b, { part: b.patch('torso', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45), top, volume: 2.2e-5 }), head = b.patch('nape', /^head/, (p, n) => n[2] < -0.05);
  const spine = over.map((v, i) => glide([[0, v], [0.42, round[i]], [1, high[i]]])), fold = glide([[0, hip[0]], [0.45, hip[1]], [1, hip[2]]]);
  let sit = pelvis[1];
  const lean = (w) => lerp(pelvis[0], sit, w), legs = (w) => fold(w) - 90 - lean(w); // угол ног к полу
  const set = (w) => {
    b.pitch = lean(w); b.spine = { flexion: spine.map((f) => f(w)) }; b.shift.set(0, 0, 0);
    const a = rad(legs(w));
    for (const s of SIDES) leg(b, s, { dir: legDir(s, legs(w), CLOSED.inward), bend: 3, pole: V((s === 'r' ? -1 : 1) * 0.08, Math.cos(a), -Math.sin(a)) });
  };
  sit = root((p) => { sit = p; set(1); return (b.com().z - bed.press().z) * 100; }, sit, sit + 1, 0.01);
  // шея: пока плечи на коврике, затылок лежит; дальше подбородок остаётся чуть прижатым
  const N = 24, need = Array.from({ length: N + 1 }, (_, i) => { b.neck = { flexion: 0 }; set(i / N); bed.settle(); return bisect((k) => { b.neck = { flexion: k }; return b.gap(head, Y, top) + 0.003; }, -12, 32); });
  const want = glide([[0, need[0] - 3], [0.4, neck[0]], [1, neck[1]]]), nod = (w) => { const x = clamp(w) * N, i = Math.min(N - 1, Math.floor(x)), low = lerp(need[i], need[i + 1], x - i), k = want(w); return k > low + 2 ? k : low > k + 2 ? low : low + (k - low + 2) ** 2 / 8; };
  const roll = rolling(b, bed, (k) => set(1 - k), 200), body = (w) => { set(w); b.neck = { flexion: nod(w) }; b.shift.z = roll(1 - w) + seat; return bed.settle(); };
  // ладони лежат по бокам, пока спина катится по ним; потом руки отрываются и тянутся вдоль ног
  body(0);
  const sh = b.joint('upper_arm_r'), palm = { p: V(-x, top + H.lift, sh.z + reach), q: H.turn(Y, V(-0.07, 0, 1)) }, span = armSpan(b.fig, 5);
  const put = (w) => {
    const k = s5(clamp((w - from) / (to - from))), a = rad(lerp(0, up, k)), dir = V(-0.02, Math.sin(a), Math.cos(a)).normalize(), out = [];
    const free = H.turn(V(-0.35, Math.cos(a), -Math.sin(a)).normalize(), dir), q = palm.q.clone().slerp(free, k);
    for (const s of SIDES) {
      const v = (p) => (s === 'r' ? p : flip(p)), qs = s === 'r' ? q : flipQ(q);
      out.push(armTo(b, s, { p: (S) => v(palm.p.clone()).lerp(S.clone().addScaledVector(v(dir.clone()), span), k), q: qs, pole: v(V(-1, lerp(-0.2, -0.6, k), lerp(0, -0.3, k))) }, { straight: 2 }));
    }
    return out[0];
  };
  for (const w of [0, 1]) { body(w); put(w); }
  const pose = (w) => { const r = body(w); return { bed: r, arm: put(w) }; };
  const report = (w) => { const r = pose(w), W = b.world(); log(`${w}: таз ${lean(w).toFixed(0)}°, грудь ${(lean(w) + b.spine.flexion.reduce((s, v) => s + v, 0)).toFixed(0)}°, ноги ${legs(w).toFixed(0)}° к полу, шея ${b.neck.flexion.toFixed(1)}°, вдавлено ${(r.bed.deep * 1000).toFixed(0)} мм; таз ${b.hips(W).toArray().map(cm).join(':')}, плечо ${b.joint('upper_arm_r', W).toArray().map(cm).join(':')}, кисть ${b.joint('hand_r', W).toArray().map(cm).join(':')}, стопа ${b.joint('foot_r', W).toArray().map(cm).join(':')}, голова над ковриком ${(b.gap(head, Y, top, W) * 1000).toFixed(0)} мм; центр тяжести ${cm(b.com([], W).z)}, опора ${cm(r.bed.z)}; локоть ${r.arm.bend.toFixed(0)}°, не достаёт ${r.arm.miss.toFixed(0)} мм, предплечье ${r.arm.supination.toFixed(0)}°`); };
  return { pose, report };
}
