// Машина Смита: жимы, тяги, шраги, сплит-присед, наклоны, подъёмы носков. Гриф ходит строго отвесно, поэтому тело ставится под него.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, cm, flip, flipQ, spin, toLine } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { BENCH, overhead, seated, step } from './lib/delts-press.mjs';
import { OVER } from './lib/hang.mjs';
import { pull } from './lib/hinge-bar.mjs';
import { footAt, instep, legLevels, reachOf } from './lib/lunge-kit.mjs';
import { barbellPress } from './lib/lying.mjs';
import { axisOf, press, row, trunk } from './lib/row.mjs';
import { root } from './lib/solve.mjs';
import { barOnBack, stance } from './lib/squat-body.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

/** Машина под этот повтор: гриф ходит в z, упоры — чуть ниже его нижней точки (каретка на 7,5 см ниже грифа). */
const smith = (bar, plates, more = {}) => ({ kind: 'smith', z: round(bar[0][1]), half: 0.6, height: 2.1, plates, stop: round(Math.min(...bar.map(([y]) => y)) - 0.095), ...more });
/** Жим лёжа из lib/lying.mjs: стойки и свободная штанга заменяются машиной. */
const lying = (fig, log, plates, set) => {
  const { extra, ...res } = barbellPress(fig, log, { rack: { width: 1.12, z: -0.3, below: 0.09 }, plates, ...set });
  return { ...res, extra: { ...extra, gear: [{ ...extra.gear[0], ...(extra.gear[0].kind === 'bench' ? { alone: true } : {}) }, smith(extra.bar, plates, { kind: 'smithopen' })] } };
};
const PRESS = [{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.5 }];
const FROM_TOP = [{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }];
const span01 = (ys, n = 14) => Array.from({ length: n + 1 }, (_, i) => lerp(ys[0], ys[1], i / n));

export const moves = {
  // Гриф ходит над серединой груди и не уходит к плечам, как свободная штанга
  'smith-bench-press': (fig, log) => lying(fig, log, [20], {
    bench: FLAT, free: true, rhythm: tempo(PRESS), levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 },
    tech: { ...LYING, touch: 0.12, over: 0.12, lockout: 8, wrist: -20, slant: 12, start: { flexion: -35, abduction: 50, rotation: 20 } },
  }),

  'smith-incline-press': (fig, log) => lying(fig, log, [15], {
    bench: INCLINE, rhythm: tempo(PRESS), levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, triceps: 0.45, deltoid_anterior: 0.55 },
    tech: { ...SITTING, touch: 0.105, over: 0.105, lockout: 8, wrist: -20, slant: 12, rise: 0.45, start: { flexion: -20, abduction: 50, rotation: 10 } },
  }),

  // Кисти на ширине плеч, локти у корпуса
  'smith-close-grip-press': (fig, log) => lying(fig, log, [15], {
    bench: FLAT, free: true, rhythm: tempo(PRESS), levels: { triceps: 1, chest: 0.5, deltoid_anterior: 0.45 },
    tech: { ...LYING, half: 0.255, touch: 0.19, over: 0.19, lockout: 8, wrist: -16, slant: 12, pole: V(-0.6, -1, 0.8), start: { flexion: -45, abduction: 12, rotation: 0, elbow: 100, supination: -165 } },
  }),

  // Гриф проходит перед самым лицом; спинка почти отвесная
  'smith-shoulder-press': (fig, log) => {
    const b = seated(new Body(fig, { slant: 12 }), { neck: -2 }, log), S = b.joint('upper_arm_r').clone(), half = 0.33;
    const face = b.surface(b.patch('head', /^(head|neck)/)), z = Math.max(...span01([S.y + 0.02, S.y + 0.4]).map((y) => press({ surface: () => face }, null, V(0, y, 0.5), V(0, 0, -1), 0.014, 0.2).z)) + 0.022;
    log(`гриф ходит в ${cm(z)} см перед плечами`);
    return overhead(b, log, {
      way: (v, high) => ({ p: V(-half, lerp(S.y + 0.035, high, v), z), axis: OVER, pole: V(-0.6, -1, 0.05).lerp(V(-1, -0.3, 0.1), step(0, 0.6, v)), wrist: lerp(-14, -16, v) }),
      body: () => {}, protraction: [2, 10], elevation: [-4, 2], begin: { wrist: V(0, -0.06, 0), twist: -90 },
      rhythm: tempo(FROM_TOP), track: (_, p) => ({ bar: [round(p.y), round(z)] }),
      gear: (frames) => [{ kind: 'upright', ...BENCH, z: round(b.hinge) }, smith(frames.map((f) => [b.hand('r', f.world).hold.y, z]), [10], { kind: 'smithopen' })],
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 },
    });
  },

  // Корпус стоит на месте, гриф поднимается отвесно к низу рёбер
  'smith-row': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), half = 0.29;
    stand(b, { feet: { x: 0.14, z: 0, yaw: 8 }, hip: 0.8, lean: 64, spine: [0, 0, -1, -1, -1], neck: [-8, -8, -7], load: [[0.5, V(0, 0.45, 0.16)]] }, log);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.46).addScaledVector(T.front, 0.25), T.front.clone().negate(), 0.013), near = V(-half, end.y, end.z);
    log(`гриф ${cm(end.y)} ${cm(end.z)}, плечи ${cm(T.s.y)} ${cm(T.s.z)}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}`);
    return row(b, log, {
      far: V(-half, 0.5, end.z), out: Y.clone().negate(), path: (v, far) => ({ p: far.clone().lerp(near, v), axis: OVER }), twist: -90, wrist: [0, 8],
      pole: [V(-0.8, 0, -0.6), V(-0.6, 1, -0.4)], rhythm: tempo(FROM_TOP),
      levels: { latissimus_dorsi: 1, teres: 0.7, rhomboids: 0.6, trapezius_middle: 0.6, trapezius_lower: 0.5, deltoid_posterior: 0.5, biceps: 0.45, brachialis: 0.45, erector_spinae: 0.4 },
      track: (_, v, p) => ({ bar: [round(p.y), round(end.z)] }), gear: (frames) => [smith(frames.map((f) => [b.hand('r', f.world).hold.y, end.z]), [20])],
      near: ({ frames, extra }) => { const P = b.surface(b.patch('front', /^(thigh|shin)/), frames[0].world); log(`гриф до ног: самое близкое ${cm(Math.min(...extra.bar.map(([y, z]) => toLine(P, V(-0.25, y, z), V(0.25, y, z)).gap - 0.014)))} см`); },
    });
  },

  // Гриф идёт отвесно перед телом, локти ведут вверх и в стороны
  'smith-upright-row': (fig, log) => {
    const b = new Girdle(fig, { slant: 16 }), half = 0.24;
    stand(b, { feet: { x: 0.12, z: 0, yaw: 9 }, hip: 0.873, lean: 1, spine: 0, neck: [-1, -1, -1], load: [[0.3, V(0, 0.95, 0.14)]] }, log);
    const front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/), z = Math.max(...span01([0.76, 1.3]).map((y) => press(b, front, V(0, y, 0.45), Z.clone().negate(), 0.014, 0.2).z)) + 0.01;
    log(`гриф в ${cm(z)} см`);
    return row(b, log, {
      far: V(-half, 0.78, z), out: Y.clone().negate(), path: (v, far) => ({ p: far.clone().lerp(V(-half, 1.24, z), v), axis: OVER }), twist: -90, straight: 8,
      protraction: [0, 0], elevation: [-6, 10], body: (u) => { for (const s of SIDES) b.arm[s].upward = lerp(0, 12, u); },
      pole: [V(-0.8, 0, -0.2), V(-0.9, 1, -0.1)], rhythm: tempo(FROM_TOP),
      levels: { deltoid_lateral: 1, trapezius_upper: 0.9, deltoid_anterior: 0.4, biceps: 0.35, forearm: 0.2 },
      track: (_, v, p) => ({ bar: [round(p.y), round(z)] }), gear: (frames) => [smith(frames.map((f) => [b.hand('r', f.world).hold.y, z]), [10])],
      near: ({ frames, extra }) => {
        const gaps = extra.bar.map(([y], i) => toLine(b.surface(front, frames[i].world), V(-0.2, y, z), V(0.2, y, z)).gap - 0.014), h = b.hand('r', frames[0].world);
        log(`гриф до тела: ${cm(Math.min(...gaps))}…${cm(Math.max(...gaps))} см; наверху плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, гриф ${cm(h.hold.y)} ${cm(z)}, подбородок ${cm(b.joint('head', frames[0].world).y)}`);
      },
    });
  },

  // Гриф позади ягодиц, ладони смотрят назад; работают только плечи
  'smith-shrug-behind': (fig, log) => {
    const LOW = { elevation: -7, upward: 0, protraction: -4 }, HIGH = { elevation: 23, upward: 10, protraction: -14 }, b = new Girdle(fig, { slant: 12 }), half = 0.25;
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.873, lean: 2, spine: 0, neck: [-1, -1, 0], load: [[0.4, V(0, 0.8, -0.1)]] }, log);
    const rear = b.patch('rear', /^(thigh|pelvis|spine)/), y0 = b.joint('upper_arm_r').y - 0.6;
    const z = Math.min(...span01([y0 - 0.02, y0 + 0.1], 6).map((y) => press(b, rear, V(0, y, -0.45), Z, 0.014 + 0.004, 0.3).z));
    log(`гриф в ${cm(z)} см, плечи z ${cm(b.joint('upper_arm_r').z)}`);
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.12, -1, -0.2).normalize(), axis: () => OVER, pole: V(-0.7, 0, -1),
      where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000],
      track: (_, h) => ({ at: { r: V(-half, h.hold.y, z) }, tracks: { bar: [round(h.hold.y), round(z)] } }),
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.0 }]),
      levels: { trapezius_upper: 1, levator_scapulae: 0.6, trapezius_middle: 0.6, rhomboids: 0.35, forearm: 0.3 },
      gear: (frames) => [smith(frames.map((f) => [b.hand('r', f.world).hold.y, z]), [20])],
    });
  },

  // Гриф на верху спины ходит отвесно; передняя стопа впереди него, подъём задней лежит на скамье
  'smith-split-squat': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), F = 'l', B = 'r', half = 0.32, top = 0.4, wide = 0.29, z = 0;
    const foot = { x: 0.09, z: 0.24, yaw: 5 }, rear = { x: 0.1, z: -0.7 };
    const T = { knee: [107, 12], lean: [15, 5], neck: [-4, -2], drop: [26, 41], curl: [6, 10] }, at = (k, u) => lerp(T[k][0], T[k][1], u);
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 }; b.pitch = 5;
    b.hipsAt(V(0, 0.84, 0.02)); b.steps(stance({ x: 0.12, z: 0, yaw: 8 }));
    const bar = barOnBack(b, { half }, log);
    let hz = 0;
    const body = (u) => {
      b.pitch = at('lean', u); b.neck = { flexion: at('neck', u) };
      b.hipsAt(V(0, 0.45, hz)); b.step(F, foot);
      const ankle = b.joint('foot_' + F), hx = b.joint('thigh_' + F).x, d = reachOf(at('knee', u));
      for (let i = 0; i < 8; i++) { b.hipsAt(V(0, ankle.y + Math.sqrt(d * d - (hx - ankle.x) ** 2 - (hz - ankle.z) ** 2), hz)); const e = bar().z - z; if (Math.abs(e) < 1e-6) break; hz -= e; }
      const front = b.step(F, foot), back = instep(b, B, { ...rear, top, drop: at('drop', u), curl: at('curl', u) });
      return { front, back };
    };
    const skin = b.patch('knee', new RegExp(`^(shin|thigh)(_ease\\d)?_${B}`)), gap = () => b.gap(skin, Y, 0);
    body(1);
    rear.z = root((v) => { rear.z = v; body(0); return (gap() - 0.045) * 10; }, rear.z, rear.z - 0.02, 1e-4, 8);
    const edge = b.joint('foot_' + B).z - 0.042;
    for (const u of [1, 0.5, 0]) {
      const r = body(u), k = b.joint('shin_' + F), j = b.joint('shin_' + B), a = b.joint('foot_' + F), h = b.hips();
      log(`u ${u}: таз ${cm(h.y)} ${cm(h.z)}, переднее колено ${r.front.knee.toFixed(0)}° (${cm(k.y)} ${cm(k.z)}), голеностоп ${cm(a.z)}, заднее ${r.back.knee.toFixed(0)}° (${cm(j.y)} ${cm(j.z)}), до пола ${cm(gap())} см, не хватает ${r.back.miss.toFixed(0)} мм, гриф ${bar().toArray().map(cm).join(' ')}, скамья от ${cm(edge)}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }]),
      pose: (u) => { body(u); const p = bar(); return { at: { r: V(-half, p.y, z) }, tracks: { bar: [round(p.y), z] } }; },
      levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.35 }, F),
      gear: (_, { bar: list }) => [smith(list, [15]), { kind: 'bench', top, width: wide, length: 1, thick: 0.075, from: -0.5, alone: true, at: [0, round(edge - wide / 2), 90] }],
    });
  },

  // Колени почти прямые; гриф опускается отвесно, таз уходит назад
  'smith-stiff-deadlift': (fig, log) => {
    const z = 0.09;
    return pull(new Body(fig, { slant: 10 }), log, {
      spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)],
      feet: { x: 0.1, z: 0, yaw: 6 }, half: 0.24, path: (s) => ({ knee: lerp(9, 7, s), lean: lerp(80, 0, s) }),
      share: 0.6, over: [0.015, 0.025], line: [z, z], rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]), levels: { lower_back: 1, hamstring: 1, gluteus_maximus: 1, trapezius: 0.3, forearm: 0.35 },
      gear: (_, { bar }) => [smith(bar, [15])],
    });
  },

  // Пятки на краю платформы, передняя часть стоп на весу: стопа поворачивается, колени и корпус стоят на месте
  'smith-reverse-calf-raise': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), z = 0, high = 0.09, half = 0.32, set = { x: 0.1, z: 0.075, y: high, yaw: 5 }, edge = set.z;
    const foot = (u) => {
      const up = lerp(-20, 18, u), curl = spin(V(1, 0, 0), -lerp(-6, 16, u));
      const f = footAt(fig, set, -Math.max(0, up));
      if (up < 0) { const r = spin(V(1, 0, 0), -up), E = V(-set.x, high, edge); f.p.sub(E).applyQuaternion(r).add(E); f.q = r.clone().multiply(f.q); f.toes = r.multiply(f.toes); }
      return { ...f, toes: curl.multiply(f.toes) };
    };
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -1 }; b.pitch = 3;
    b.hipsAt(V(0, 0.95, 0.05)); b.steps(stance({ x: 0.1, z: 0.05, y: high, yaw: 5 }));
    const bar = barOnBack(b, { half }, log);
    let hz = 0.05;
    const body = (u) => {
      const f = foot(u), hx = b.joint('thigh_r').x, d = reachOf(10);
      for (let i = 0; i < 8; i++) { b.hipsAt(V(0, f.p.y + Math.sqrt(d * d - (hx - f.p.x) ** 2 - (hz - f.p.z) ** 2), hz)); const e = bar().z - z; if (Math.abs(e) < 1e-6) break; hz -= e; }
      const pole = V(-0.09, 0, 1), r = b.legTo('r', { ...f, pole });
      b.legTo('l', { p: flip(f.p), q: flipQ(f.q), pole: flip(pole), toes: flipQ(f.toes) });
      return r;
    };
    const sole = b.patch('sole', /^(foot|toes)_r/);
    for (const u of [1, 0.5, 0]) {
      const r = body(u), P = b.surface(sole); let on = Infinity, all = Infinity;
      for (let i = 0; i < P.length; i += 3) { all = Math.min(all, P[i + 1]); if (P[i + 2] < edge) on = Math.min(on, P[i + 1]); }
      log(`u ${u}: колено ${r.knee.toFixed(0)}°, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, над платформой ${cm(on - high)} см, ниже всего ${cm(all)} см, гриф ${bar().toArray().map(cm).join(' ')}, центр тяжести ${cm(b.com([[0.3, bar()]]).z)}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.1 }]), levels: { tibialis_anterior: 1, extensor_digitorum_longus: 0.6 },
      pose: (u) => { body(u); const p = bar(); return { at: { r: V(-half, p.y, z) }, tracks: { bar: [round(p.y), z] } }; },
      gear: (_, { bar: list }) => [smith(list, [5], { block: [high, round(edge - 0.3), edge, 0.5] })],
    });
  },
};
