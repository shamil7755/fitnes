// Выпады и приседания со штангой.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, cm, sign } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { minimize } from './lib/solve.mjs';
import { apart, barOnBack, squatting, stance, tell } from './lib/squat-body.mjs';
import { along, course, flow, footAt, footing, halve, instep, legLevels, onPath, put, reachOf, stride, sway } from './lib/lunge-kit.mjs';
import { back, kneeGap, steps, weight, yoke } from './lib/lunges3-bar.mjs';
import { inElbows } from './lib/lunges3-zercher.mjs';

/** Снизу вверх: короткая пауза, подъём, пауза, медленное опускание. */
const RISE = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }];
const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 };
const SQUAT = { ...QUADS, gluteus_maximus: 0.8, adductor_magnus: 0.4, erector_spinae: 0.35, hamstring: 0.3 };

/** Присед со штангой, которая ходит отвесно: bar(b) кладёт гриф и возвращает его место; pose — то же, что у squatting; gear(b, bar) — ещё снаряды. */
function squat(fig, log, { feet, plates, bar: hold, pose, hands, rhythm = RISE, levels = SQUAT, gear = () => [] }) {
  const b = new Body(fig, { slant: 18 });
  b.spine = { flexion: back(-1) };
  b.hipsAt(V(0, 0.87, 0.05)); b.pitch = pose.start ?? 10; b.steps(feet);
  const bar = hold(b), body = squatting(b, { feet, ...pose, what: () => bar().z });
  for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, [[weight(plates) / 72, bar()]]); }
  const more = gear(b, bar), limb = apart(b, b.patch('arm', /^(upper_arm|forearm|radius).*_r$/), b.patch('lap', /^(thigh|shin).*_r$/));
  log(`внизу от руки до бедра ${limb.gap.toFixed(0)} мм`);
  return cycle(b, log, {
    rhythm: tempo(rhythm), levels, gear: () => [{ kind: 'barbell', plates }, ...more],
    pose: (u) => { body(u); const p = bar(); return { ...(hands ? { at: { r: V(-hands, p.y, p.z) } } : {}), tracks: { bar: [round(p.y), round(p.z)] } }; },
  });
}

export const moves = {
  // Шаг вперёд, колени под прямым углом, толчок обратно; ноги меняются
  'barbell-lunge': (fig, log) => steps(fig, log, {
    dir: 1, plates: [10], T: { hip: 0.48, heel: 60, shin: 0.105, lean: [4, 9] },
    rhythm: [{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 2.3, next: true }],
    levels: { quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.35, calf: 0.3 },
    go: {
      air: [0.13, 0.6], tilt: [[0, 0], [0.16, 26], [0.37, 6], [0.55, -12], [0.74, 0]], knee: [[0.19, 63], [0.5, 59], [0.82, 31]], heel: [[0.16, 0], [0.58, 36], [1, 60]],
      y: (low) => [[0, 0.866], [0.3, 0.838], [0.555, 0.762], [1, low]],
      push: (c0, c1) => ({ x: [[0.07, 0.09], [0.505, 0.09], [0.74, 0]], z: [[0.02, c0], [0.3, 0.17], [0.495, 0.18], [0.575, 0.78], [0.68, 0.78], [0.78, c1]] }),
    },
  }),

  // Шаг назад на носок: передняя стопа всё время стоит на месте
  'barbell-reverse-lunge': (fig, log) => steps(fig, log, {
    dir: -1, plates: [10], T: { hip: 0.5, heel: 60, shin: 0.095, lean: [4, 14] },
    rhythm: [{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 2.3, next: true }],
    levels: { quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.35, calf: 0.3 },
    go: {
      air: [0.12, 0.58], tilt: [[0, 0], [0.12, 14], [0.34, 32], [0.58, 41], [1, 60]], lift: 0.05,
      y: (low) => [[0, 0.872], [0.3, 0.84], [0.56, 0.7], [1, low]],
      push: (c0, c1) => ({ x: [[0.07, 0.09], [0.48, 0.09], [0.72, 0]], z: [[0, c0], [0.08, 0.11], [0.36, 0.11], [0.49, -0.6], [0.58, -0.6], [0.76, c1]] }),
    },
  }),

  // Подъём задней стопы лежит на скамье, почти весь вес — на передней ноге
  'barbell-bulgarian-squat': (fig, log) => {
    const { b, load, out, gear } = yoke(fig, log, { plates: [10] }), F = 'l', B = 'r', top = 0.4, wide = 0.29;
    const foot = { x: 0.085, z: 0, yaw: 6 }, rear = { x: 0.115, z: -0.78 };
    // колено передней ноги, наклон корпуса, задняя стопа: [внизу, наверху]; share — какая часть веса на передней ноге
    const T = { knee: [104, 12], lean: [24, 8], neck: [-6, -2.5], drop: [26, 41], curl: [6, 10], side: 0.045, share: [0.74, 0.85] };
    const at = (k, u) => lerp(T[k][0], T[k][1], u);
    b.step(F, foot);
    const ankle = b.joint('foot_' + F), low = V(0, 0.43, -0.3), high = V(0, 0.872, -0.1), arch = b.arch(foot);
    const body = (u) => {
      b.pitch = at('lean', u); b.spine = { flexion: back(-1) }; b.neck = { flexion: at('neck', u) };
      const h = onPath((t) => low.clone().lerp(high, t * 1.1 - 0.05), V(0, ankle.y, 0), reachOf(at('knee', u)));
      b.hipsAt(h.setX(sign(F) * T.side));
      return { front: b.step(F, foot), rear: instep(b, B, { ...rear, top, drop: at('drop', u), curl: at('curl', u) }) };
    };
    const share = () => { const c = b.com(load()), a = b.joint('foot_' + B); return { c, a, k: (c.z - a.z) / (arch - a.z) }; };
    body(1);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 5; j++) for (const [u, p] of [[0, low], [1, high]]) { body(u); const { a, k } = share(); p.z += (T.share[u] - k) * (arch - a.z); }
      T.knee[0] = halve((k) => { T.knee[0] = k; body(0); return kneeGap(b, B) - 0.035; }, 95, 125); // внизу заднее колено чуть выше пола
    }
    for (const u of [1, 0.5, 0]) {
      const r = body(u), h = b.hips(), k = b.joint('shin_' + F), { c, k: s } = share();
      log(`u ${u}: таз ${cm(h.y)} ${cm(h.z)}, переднее колено ${r.front.knee.toFixed(0)}° (${cm(k.y)} ${cm(k.z)}), заднее ${r.rear.knee.toFixed(0)}°, до пола ${cm(kneeGap(b, B))} см, не хватает ${r.rear.miss.toFixed(0)} мм; центр тяжести ${cm(c.x)} ${cm(c.z)}, на передней ноге ${(s * 100).toFixed(0)}%`);
    }
    const edge = b.joint('foot_' + B).z - 0.042;
    return cycle(b, log, {
      rhythm: tempo(RISE), pose: (u) => { body(u); return out(); },
      levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.35 }, F),
      gear: () => [gear, { kind: 'bench', top, width: wide, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0.14, round(edge - wide / 2), 90] }],
    });
  },

  // Одна стопа всё время на платформе, другая шагает к ней с пола и обратно
  'barbell-step-up': (fig, log) => {
    const { b, load, out, gear, mass } = yoke(fig, log, { plates: [10] }), F = 'l', B = 'r', top = 0.4;
    const foot = { x: 0.1, z: 0, y: top, yaw: 6 }, floor = { x: 0.1, z: -0.42, y: 0, yaw: 6 };
    const rhythm = course([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.9 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }]);
    // q — доля пути вверх: 0 — одна стопа на полу, 1 — обе на платформе
    const lean = flow([[0, 14], [0.34, 24], [1, 4]]), y = flow([[0, 0.846], [0.36, 0.918], [0.68, 1.14], [1, top + 0.872]]), turn = flow([[0, 3], [1, 0]]);
    const air = [0.31, 0.92], tilt = flow([[0.08, 0], [0.4, 56], [0.68, 14], [0.97, 0]]);
    const go = stride(fig, { from: floor, to: foot, tilt, air, lift: 0, via: { y: [[0.61, 0.525]], z: [[0.55, -0.255]] } }), front = footAt(fig, foot);
    const push = { x: [[0, 0], [0.26, 0], [0.36, 0.09], [0.86, 0.085], [1, 0]], z: [[0, -0.14], [0.03, -0.24], [0.24, -0.24], [0.36, 0], [0.8, 0.05], [1, 0.05]] };
    const cx = sway(along(rhythm, push.x.map(([q, v]) => [1 - q, v * sign(F)])), rhythm.total, 2.6), cz = sway(along(rhythm, push.z.map(([q, v]) => [1 - q, v])), rhythm.total, 2.6), h = V(0, 0.846, -0.25);
    let miss = 0;
    const body = (t, n = 4) => {
      const q = rhythm.u(t), step = go(q);
      b.pitch = lean(q); b.spine = { flexion: back(-1), rotation: turn(q) / 5 }; b.pelvis = { rotation: -turn(q) }; b.neck = { flexion: lerp(-5, -2, q) };
      for (let i = 0; i < n; i++) { b.hipsAt(h.setY(y(q))); miss = Math.max(put(b, F, front).miss, put(b, B, step).miss); const m = mass(); h.x += cx(t) - m.x; h.z += cz(t) - m.z; }
      if (miss > 0.5) log(`${t.toFixed(2)} с: НОГА НЕ ДОСТАЁТ ${miss.toFixed(0)} мм`);
      return out();
    };
    body(0, 10);
    const res = cycle(b, log, {
      rhythm, pose: (_, t) => body(t), levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.3, calf: 0.3 }, F),
      gear: () => [gear, { kind: 'stepbox', top, width: 0.56, depth: 0.42, at: [0, 0.125] }],
    });
    footing(b, res.frames, 0, log, { floors: [0, top], load });
    return res;
  },

  // Стопы всё время стоят широко: таз уходит к развёрнутой стопе, вторая нога остаётся почти прямой
  'barbell-side-lunge': (fig, log) => {
    const { b, load, out, gear, mass } = yoke(fig, log, { plates: [10] }), W = 'l', S = 'r', half = 0.5;
    const F = { [W]: { x: half, z: 0, yaw: 38 }, [S]: { x: half, z: 0, yaw: 12 } }, A = { [W]: footAt(fig, F[W]), [S]: footAt(fig, F[S]) };
    const T = { knee: [100, 9], straight: [7, 9], lean: [30, 5], neck: [-6, -2] }, arch = { [W]: b.arch(F[W]), [S]: b.arch(F[S]) }; // [внизу, стоя]
    const h = V(0, 0.76, 0), mix = (k, u) => lerp(T[k][0], T[k][1], u);
    let legs, c;
    const body = (u) => {
      b.pitch = mix('lean', u); b.spine = { flexion: back(-1) }; b.neck = { flexion: mix('neck', u) };
      const far = (s, k) => { const p = A[s].p, a = b.joint('thigh_' + s); return (a.distanceTo(V(s === 'r' ? p.x : -p.x, p.y, p.z)) - reachOf(k)) * 1000; };
      for (let i = 0; i < 4; i++) {
        const r = minimize([h.x, h.y], ([x, y]) => { b.hipsAt(V(x, y, h.z)); return [far(W, mix('knee', u)), far(S, mix('straight', u))]; }, [[-0.2, 0.7], [0.3, 1]], { iters: 20 });
        h.x = r.x[0]; h.y = r.x[1];
        b.hipsAt(h);
        legs = { w: put(b, W, A[W], V(0.72, 0, 1).normalize()), s: put(b, S, A[S], V(-0.2, 0, 1)) };
        c = mass();
        const k = (c.x + half) / (2 * half);
        h.z += lerp(arch[S], arch[W], k) - c.z;
      }
      return out();
    };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const k = b.joint('shin_' + W), t = b.joint('toes_' + W), a = b.joint('foot_' + W); log(`u ${u}: таз ${h.toArray().map(cm).join(' ')}, колени ${legs.w.knee.toFixed(0)}° и ${legs.s.knee.toFixed(0)}°, на рабочей ноге ${((c.x + half) / (2 * half) * 100).toFixed(0)}%, колено ${k.toArray().map(cm).join(' ')}, голеностоп ${a.toArray().map(cm).join(' ')}, носок ${t.toArray().map(cm).join(' ')}`); }
    const res = cycle(b, log, {
      rhythm: tempo(RISE), pose: (u) => body(u), levels: { ...legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.8 }, W), [`abductors@${S}`]: 0.6 }, gear: () => [gear],
    });
    footing(b, res.frames, 0, log, { load });
    return res;
  },

  // Стопы намного шире плеч, носки и колени наружу
  'wide-stance-squat': (fig, log) => squat(fig, log, {
    feet: stance({ x: 0.33, yaw: 34, knee: 46 }), plates: [20], hands: 0.32, bar: (b) => barOnBack(b, { half: 0.32 }, log),
    pose: { lean: [34, 9], knee: [109, 8], neck: [-6, -2], over: [0.004, -0.01] },
    levels: { ...QUADS, gluteus_maximus: 0.9, abductors: 0.8, erector_spinae: 0.35, hamstring: 0.4 },
  }),

  // Таз уходит далеко назад и мягко садится на ящик, голени почти отвесные
  'box-squat': (fig, log) => squat(fig, log, {
    feet: stance({ x: 0.26, yaw: 26, knee: 33 }), plates: [20], hands: 0.32, bar: (b) => barOnBack(b, { half: 0.32 }, log),
    pose: { lean: [44, 10], knee: [101, 8], neck: [-9, -2], over: [-0.02, -0.012] },
    rhythm: [{ id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }],
    levels: { ...QUADS, gluteus_maximus: 1, abductors: 0.5, erector_spinae: 0.4, hamstring: 0.6 },
    gear: (b) => { // тело сейчас внизу: ящик встаёт под таз
      const P = b.surface(b.patch('seat', /^(pelvis|thigh)/)), hip = b.hips();
      let low = Infinity, where = 0;
      for (let i = 0; i < P.length; i += 3) if (P[i + 2] < hip.z + 0.06 && P[i + 1] < low) { low = P[i + 1]; where = P[i + 2]; }
      const calf = b.surface(b.patch('calves', /^(shin|foot)/)), front = Math.min(...Array.from({ length: calf.length / 3 }, (_, i) => calf[i * 3 + 2]));
      const top = round(low + 0.012, 1e3), z = round(Math.min(front - 0.03, hip.z + 0.16), 1e3);
      log(`ящик: верх ${cm(top)}, ниже всего тело у z ${cm(where)}, таз z ${cm(hip.z)}, передний край ${cm(z)}, икры до ${cm(front)}`);
      return [{ kind: 'squatbox', top, width: 0.46, depth: 0.44, z }];
    },
  }),

  // Гриф лежит в сгибах локтей, кисти в замке перед грудью, корпус почти прямой
  'zercher-squat': (fig, log) => squat(fig, log, {
    feet: stance({ x: 0.215, yaw: 25, knee: 31 }), plates: [15], bar: (b) => inElbows(fig, b, { hands: [-0.08, 0.35], tip: -18 }, log),
    pose: { start: 0, lean: [24, 0], knee: [124, 8], neck: [-6, -2], over: [0.05, 0.06] },
    levels: { ...SQUAT, biceps: 0.3, rhomboids: 0.35 },
  }),
};
