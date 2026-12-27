// Сгибания с гантелями и гирей, часть вторая: стоя, сидя на прямой скамье, лёжа на спине, на наклонной скамье, с гирей и с блином.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, X, Z, cm } from './lib/body.mjs';
import { elbowOnly, inclineGear, onBench, sit, square, stand } from './lib/base.mjs';
import { step } from './lib/delts-press.mjs';
import { dumbbells } from './lib/elbow.mjs';
import { bezier } from './lib/overhead.mjs';
import { loose } from './lib/skulls.mjs';
import { BI, CURL, apart, curling, ease, hang, held, right } from './lib/dbcurls1.mjs';
import { clearance, curlPress, hanging, offCentre, outward, stages, swinging, turnIn, turning, withTrunk } from './lib/dbcurls2.mjs';
import { edgeGrip, plateCurl } from './lib/dbcurls2-plate.mjs';
import { STANCE } from './biceps.mjs';
import { FLAT, LYING } from './bench-press.mjs';

const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
/** Прямая скамья, на краю которой сидят. */
const SEAT = { kind: 'bench', top: 0.43, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true };
const BENCH = { top: 0.41, width: 0.27, thick: 0.07, tilt: 45, back: 0.88, seat: 0.36, rise: 4 };
const HOLD = [{ id: 'top', dur: 1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.6 }]; // наверху — секунда

const standing = (fig, log, slant = 12) => stand(new Body(fig, held(fig, slant, log)), STANCE, log);
const seated = (fig, log, slant = 12) => sit(new Body(fig, held(fig, slant, log)), { top: SEAT.top, z: 0, lean: 0, spine: [1, 1, 0, 0, 0], neck: 0, feet: { x: 0.15, z: 0.42, yaw: 9 }, seat: [-0.2, 0.1] }, log);
/** Обычный повтор с двумя гантелями; more — скамья. */
const pair = (fig, log, { b, kg, arm, phases = CURL, more = () => [], ...set }) => curling(fig, log, {
  b, rhythm: tempo(phases), levels: BI, arm, gear: (body, frames) => [...dumbbells(kg)(body, frames), ...more(body)], near: (_, frames) => log(`${turning(b, frames)}; между гантелями не меньше ${Math.min(...frames.map((f) => Number(apart(b, f.world, kg))))} см; ${clearance(b, frames, kg)}`), ...set,
});

export const moves = {
  // ---------- стоя ----------
  // Кисти чуть шире плеч: предплечья идут наискось наружу
  'n1199': (fig, log) => {
    const u = hang(0.24, 0.05), m = square(u, V(-0.62, 0, 0.8));
    return pair(fig, log, { b: standing(fig, log), kg: 12, arm: (k) => ({ u, m, bend: lerp(12, 126, k), twist: lerp(60, 88, ease(k, 0, 0.7)), wrist: 2 }) });
  },

  // Внизу ладони друг к другу, гантели идут наружу и вверх
  'n772': (fig, log) => pair(fig, log, { b: standing(fig, log), kg: 10, phases: HOLD, arm: outward({ side: [0.22, 0.28] }) }),

  // Рывок: таз толкает гантели вверх, опускают их медленно и с прямым корпусом
  'n1330': (fig, log) => {
    const total = 5.2, rhythm = stages([{ id: 'up', dur: 1.2, to: 1 }, { id: 'top', dur: 0.6, to: 1 }, { id: 'down', dur: 3, to: 0 }, { id: 'touch', dur: 0.4, to: 0 }], 0.76), lean = swinging({ dip: 9, back: -7, total });
    const b = new Body(fig, held(fig, 12, log)), bend = (k) => lerp(14, 126, k), u = hang(0.2, 0.03);
    const body = (k, t, say) => { const a = lean(rhythm.clock(t)); stand(b, { ...STANCE, hip: 0.872 - 0.0016 * Math.max(0, a), lean: a + 1, load: [[0.18, V(0, 1, 0.04 + 0.3 * Math.sin(bend(k) * Math.PI / 180))]] }, say); };
    body(rhythm.u(0), 0, log);
    return pair(fig, log, {
      b, kg: 16, rhythm, body, levels: { ...BI, lower_back: 0.3 },
      arm: (k, t) => { const v = withTrunk(u, lean(rhythm.clock(t)), 0.6); return { u: v, m: square(v, V(-0.12, 0, 1)), bend: bend(k), twist: 88, wrist: 2 }; },
    });
  },

  // Три разных сгибания подряд одной рукой: поперёк корпуса ладонью вверх, поперёк корпуса ладонью вниз и наружу. Внизу кисть каждый раз возвращается ладонью к бедру
  'n1331': (fig, log) => {
    const kg = 8, b = standing(fig, log, 10), low = { u: hang(0.2, 0.03), m: Z, twist: 2, bend: 12 };
    const WAYS = {
      in: { u: hang(0.14, 0.46), m: V(0.6, 0, 0.8), twist: 88, bend: 108, wrist: 2 },
      over: { u: hang(0.14, 0.46), m: V(0.58, 0, 0.82), twist: -84, bend: 106, wrist: -8 },
      out: { u: hang(0.3, 0.02), m: V(-1, 0, 0.42), twist: 88, bend: 122, wrist: 2 },
    };
    const rhythm = stages(Object.keys(WAYS).flatMap((id) => [{ id, dur: id === 'out' ? 1.6 : 1.4, to: 1 }, { id, dur: 0.4, to: 1 }, { id, dur: 1.6, to: 0 }, { id, dur: 0.2, to: 0 }]), 1.4);
    const arm = (k, t) => { const w = WAYS[(rhythm.phases.find((p) => t < p.to - 1e-6) ?? rhythm.phases.at(-1)).id], u = low.u.clone().lerp(w.u, k).normalize(); return { u, m: square(u, low.m.clone().lerp(w.m, turnIn(k))), bend: lerp(low.bend, w.bend, k), twist: lerp(low.twist, w.twist, turnIn(k)), wrist: w.wrist * k }; };
    // левая рука с гантелью просто висит
    const rest = { ...low, m: square(low.u, low.m) };
    b.aim('r', rest);
    for (let i = 0; i < 3; i++) elbowOnly(b, 'r', rest);
    b.mirror('r', ['arm']);
    return curling(fig, log, {
      b, rhythm, arm, only: true, grips: 'rl', levels: right({ ...BI, brachioradialis: 0.6 }), near: (_, frames) => log(`${turning(b, frames)}; ${clearance(b, frames, kg)}`),
      gear: (body, frames) => dumbbells(kg, { spinL: body.upright('l', frames[0].world) })(body, frames),
    });
  },

  // Сгибание, потом жим: у плеч ладони к себе, над головой — вперёд
  'n1200': (fig, log) => {
    const kg = 10, b = standing(fig, log, 10), S = b.joint('upper_arm_r').clone(), at = (x, y, z) => V(-x, S.y + y, S.z + z), palm = (v) => step(0, 0.9, v);
    const way = (v, high) => ({
      p: bezier(at(0.17, 0.05, 0.2), at(0.36, 0.08, 0.19), at(0.48, 0.42, 0.04), V(-0.158, high, S.z + 0.015), v),
      turn: (h) => [(h.a.supination - lerp(-10, -101, palm(v))) * 0.6, (h.dir.y - lerp(-0.12, 0, step(0, 0.5, v))) * 57],
      pole: V(-0.1, -1, 0.1).lerp(V(-0.5, -0.8, 0.1), step(0, 0.4, v)).lerp(V(-1, 0, 0.15), step(0.3, 1, v)), wrist: lerp(-2, -10, v),
    });
    const rhythm = stages([{ id: 'up', dur: 1.4, to: 1 }, { id: 'rack', dur: 0.2, to: 1 }, { id: 'press', dur: 1.8, to: 2 }, { id: 'top', dur: 0.4, to: 2 }, { id: 'back', dur: 2, to: 1 }, { id: 'back', dur: 0.2, to: 1 }, { id: 'down', dur: 1.8, to: 0 }, { id: 'touch', dur: 0.2, to: 0 }], 2.4);
    return curlPress(b, log, {
      low: { u: hang(0.2, 0.04), m: square(hang(0.2, 0.04), Z), bend: 12, twist: 4, wrist: 0 }, rhythm, way, begin: { wrist: V(0, -0.07, 0), twist: 60 }, protraction: [6, 12], elevation: [-2, 2],
      levels: { biceps_brachii_long: 1, biceps_brachii_short: 1, deltoid_anterior: 1, deltoid_lateral: 0.8, brachialis: 0.6, triceps: 0.55, brachioradialis: 0.4 },
      gear: (frames) => { log(`между гантелями не меньше ${Math.min(...frames.map((f) => Number(apart(b, f.world, kg))))} см`); return dumbbells(kg)(b, frames); },
    });
  },

  // ---------- сидя на прямой скамье ----------
  // Кисти разворачиваются, когда гантели прошли бёдра. Цикл начинается на полпути вверх: там разворот виден лучше всего
  'n636': (fig, log) => {
    const u = hang(0.27, 0.03), m = square(u, V(-0.2, 0, 1)), rhythm = stages([{ id: 'up', dur: 1.6, to: 1 }, { id: 'top', dur: 1, to: 1 }, { id: 'down', dur: 2.2, to: 0 }, { id: 'touch', dur: 0.2, to: 0 }], 0.87);
    return pair(fig, log, { b: seated(fig, log), kg: 10, rhythm, more: () => [SEAT], arm: (k) => { const bend = lerp(10, 126, k); return { u, m, bend, twist: lerp(2, 88, ease(bend, 26, 124)), wrist: 2 }; } });
  },

  'n637': (fig, log) => pair(fig, log, { b: seated(fig, log), kg: 10, phases: HOLD, more: () => [SEAT], arm: outward({ side: [0.26, 0.3], fore: 0.02 }) }),

  // Плечи упираются во внутреннюю сторону бёдер, хват узкий снизу
  'n635': (fig, log) => {
    const b = new Body(fig, { slant: 20, lim: PALMS_UP }), pose = (lean, say) => sit(b, { top: SEAT.top, z: 0, lean, spine: [7, 8, 9, 9, 8], neck: [-9, -9, -9], feet: { x: 0.38, z: 0.3, yaw: 34 }, seat: [-0.2, 0.1] }, say);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 12 });
    const elbow = () => { const h = b.joint('thigh_r'), k = b.joint('shin_r'), d = k.clone().sub(h).normalize(), inner = V(1, 0.25, 0).addScaledVector(d, -d.x - 0.25 * d.y).normalize(); return h.lerp(k, 0.88).addScaledVector(inner, 0.1); };
    const L = b.joint('upper_arm_r').distanceTo(b.joint('forearm_r'));
    let lo = 0, hi = 60;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; pose(mid); if (b.joint('upper_arm_r').distanceTo(elbow()) > L) lo = mid; else hi = mid; }
    pose(lo, log);
    const E = elbow(), u = E.clone().sub(b.joint('upper_arm_r')).normalize(), m = square(u, Z);
    log(`наклон таза ${lo.toFixed(1)}°, локоть ${E.toArray().map(cm).join(' ')}, плечо смотрит ${u.toArray().map((v) => v.toFixed(2)).join(' ')}`);
    return curling(fig, log, {
      b, rhythm: tempo(HOLD), levels: BI, grips: '', arm: (k) => ({ u, m, bend: lerp(20, 134, k), twist: 90, axis: X, half: 0.1, wrist: 2 }), track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }),
      gear: () => [{ kind: 'barbell', plates: [10] }, SEAT], near: (_, frames) => log(turning(b, frames)),
    });
  },

  // ---------- лёжа на спине ----------
  // Плечи опущены ниже скамьи, кисти на подъёме разворачиваются ладонями вверх. Цикл начинается на полпути вверх
  'n458': (fig, log) => supine(fig, log, { rhythm: stages([{ id: 'up', dur: 1.7, to: 1 }, { id: 'top', dur: 1, to: 1 }, { id: 'down', dur: 2.8, to: 0 }, { id: 'touch', dur: 0.3, to: 0 }], 0.9), twist: (k) => lerp(4, 88, k) }),
  // Ладони всё время вверх, предплечья поднимаются почти до отвеса
  'n1364': (fig, log) => supine(fig, log, { rhythm: tempo(CURL), twist: () => 88 }),

  // ---------- наклонная скамья ----------
  // Хват ближе к наружной голове, кисти отведены назад
  'n275': (fig, log) => {
    const b = onBench(new Body(fig, offCentre(fig, held(fig, 12, log), 0.018)), { bench: BENCH, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], head: 6, feet: { x: 0.24, z: 0.72, yaw: 18 } }, log), u = hang(0.18, 0), m = square(u, V(-0.27, 0, 1));
    return pair(fig, log, { b, kg: 10, phases: HOLD, more: (body) => [{ ...inclineGear(body, BENCH), kind: 'curlincline' }], arm: (k) => ({ u, m, bend: lerp(8, 124, k), twist: 88, wrist: -20 }) });
  },

  // ---------- гиря и блин ----------
  // Гиря в одной руке: шар висит под рукоятью, наверху ложится на предплечье
  'n1099': (fig, log) => {
    const K = { ball: 0.088, drop: 0.156, r: 0.016 }, b = stand(new Body(fig, held(fig, 12, log, K.r)), { ...STANCE, load: [[0.12, V(-0.2, 1, 0.2)]] }, log), u = hang(0.22, 0.04), m = square(u, V(-0.1, 0, 1));
    loose(b, 'l');
    const bell = hanging(b, b.patch('near', /^(forearm|radius|upper_arm|spine|pelvis|thigh)(_|$)/), K, log);
    return belled(curling(fig, log, { b, only: true, rhythm: tempo(CURL), levels: right(BI), grips: '', arm: (k) => ({ u, m, bend: lerp(12, 122, k), twist: 88, wrist: 2 }), track: bell.track, gear: () => [{ kind: 'kettlebell', kg: 12 }], near: (_, frames) => { bell.tell(); log(turning(b, frames)); } }));
  },

  // Обе ладони рядом на широкой дужке, гиря висит перед бёдрами
  'n1098': (fig, log) => {
    const K = { ball: 0.099, drop: 0.172, r: 0.0165 }, b = stand(new Body(fig, { ...held(fig, 22, log, K.r), lim: PALMS_UP }), { ...STANCE, feet: { x: 0.17, z: 0, yaw: 12 }, load: [[0.18, V(0, 1, 0.3)]] }, log), u = hang(0.05, 0.24), m = square(u, Z);
    const bell = hanging(b, b.patch('near', /^(forearm|radius|upper_arm|spine|pelvis|thigh)(_|$)/), K, log);
    return belled(curling(fig, log, {
      b, rhythm: tempo(CURL), levels: BI, grips: '', arm: (k) => ({ u, m, bend: lerp(14, 122, k), twist: 90, axis: X, half: 0.045, wrist: 2 }), track: (h, k) => bell.track({ ...h, hold: h.hold.clone().setX(0), dir: X }, k),
      gear: () => [{ kind: 'swingbell', kg: 16 }], near: (_, frames) => { bell.tell(); log(`${turning(b, frames)}; кулак к дужке до ${Math.max(...frames.map((f) => Math.acos(Math.min(1, b.hand('r', f.world).dir.x)) * 180 / Math.PI)).toFixed(1)}°`); },
    }));
  },

  // Блин держат за верхний край: пальцы спереди, большие сзади. Наверху он встаёт вдоль корпуса
  'n600': (fig, log) => {
    const b = stand(new Body(fig), { ...STANCE, load: [[0.12, V(0, 1, 0.25)]] }, log), u = hang(0.14, 0.24), m = square(u, Z), hold = edgeGrip(fig, {}, log);
    return plateCurl(b, log, {
      hold, arm: (k) => ({ u, m, bend: lerp(12, 138, k), wrist: lerp(-16, -36, k) }), rhythm: tempo(HOLD), gear: () => [{ kind: 'curlplate', kg: 10 }],
      levels: { biceps_brachii_long: 0.9, biceps_brachii_short: 0.9, brachialis: 1, brachioradialis: 1, extensor_carpi_radialis_longus: 0.8, extensor_carpi_radialis_brevis: 0.8, extensor_carpi_ulnaris: 0.8, extensor_digitorum: 0.8 },
      near: ({ frames }) => log(turning(b, frames)),
    });
  },
};

/** Место гири приложение читает из tracks. */
function belled(res) { const { bell, ...extra } = res.extra; return { ...res, extra: { ...extra, tracks: { bell } } }; }

/** Лёжа на спине на прямой скамье: плечи свисают ниже неё, работают только локти. */
function supine(fig, log, { rhythm, twist, side = 0.3 }) {
  const b = onBench(new Body(fig, held(fig, 12, log)), { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), u = V(-side, -0.74, 0.6).normalize(), m = square(u, V(-0.31, 0.6, 0.8));
  return pair(fig, log, { b, kg: 10, rhythm, more: () => [{ kind: 'bench', ...FLAT, alone: true }], arm: (k) => ({ u, m, bend: lerp(8, 128, k), twist: twist(k), wrist: 2 }) });
}
