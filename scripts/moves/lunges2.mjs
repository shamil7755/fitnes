// Выпады без штанги: со своим весом и с гантелями.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { cm, flip } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { along, course, flow, footing, halve, instep, legLevels, onPath, reachOf, sway } from './lib/lunge-kit.mjs';
import { atChest, onWaist, swinging, withBells } from './lib/lunges2-arms.mjs';
import { chest, deep, floorOf, kneeGap, kneeRow, limit, lunges, pose, put, swing, under } from './lib/lunges2-step.mjs';
import { cossack } from './lib/lunges2-cossack.mjs';
import { splitJump } from './lib/lunges2-jump.mjs';
import { walking } from './lib/lunges2-walk.mjs';

/** Снизу вверх: короткая пауза, подъём, пауза, медленное опускание. */
const RISE = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }];

const STEP = [{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 2.3, next: true }];
const LEGS = { quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.35, calf: 0.3 };
/** Шаг назад на носок: стоящая стопа не двигается. */
const BACK = {
  air: [0.09, 0.63], tilt: [[0, 0], [0.1, 14], [0.34, 34], [0.63, 43], [1, 60]], lift: 0.05, peak: 0.42,
  y: (low) => [[0, 0.872], [0.3, 0.84], [0.56, 0.72], [1, low]],
  push: (c0, c1) => ({ x: [[0.05, 0.09], [0.5, 0.09], [0.74, 0]], z: [[0, c0], [0.08, 0.1], [0.38, 0.1], [0.5, -0.5], [0.6, -0.5], [0.78, c1]] }),
};

export const moves = {
  // Шаг вперёд, руки на поясе; ноги меняются
  'lunge': (fig, log) => lunges(fig, log, {
    ...onWaist(fig, log), dir: 1, rhythm: STEP, levels: LEGS, T: { hip: 0.5, heel: 60, shin: 0.1, lean: [2, 7] },
    go: {
      air: [0.1, 0.63], tilt: [[0, 0], [0.11, 19], [0.36, 8], [0.61, -13], [0.76, 0]], heel: [[0.2, 0], [0.6, 36], [1, 60]], lift: 0.075, peak: 0.36,
      y: (low) => [[0, 0.872], [0.3, 0.842], [0.575, 0.76], [1, low]],
      push: (c0, c1) => ({ x: [[0.07, 0.09], [0.505, 0.09], [0.74, 0]], z: [[0.02, c0], [0.3, 0.16], [0.495, 0.17], [0.575, 0.78], [0.68, 0.78], [0.78, c1]] }),
    },
  }),
  // Шаг назад, руки на поясе
  'reverse-lunge': (fig, log) => lunges(fig, log, { ...onWaist(fig, log), dir: -1, rhythm: STEP, levels: LEGS, T: { hip: 0.5, heel: 60, shin: 0.095, lean: [2, 9] }, go: BACK }),
  // То же с гантелями в опущенных руках
  'dumbbell-reverse-lunge': (fig, log) => lunges(fig, log, { ...withBells(fig, log), dir: -1, rhythm: STEP, levels: { ...LEGS }, T: { hip: 0.5, heel: 60, shin: 0.095, lean: [2, 10] }, go: BACK }),

  // Выпады в движении: задняя нога сразу шагает вперёд в следующий выпад; под ногами едет дорожка
  'walking-dumbbell-lunge': (fig, log) => walking(fig, log, {
    ...withBells(fig, log), floor: 0.012, levels: LEGS, T: { hip: 0.5, heel: 60, shin: 0.09, lean: [3, 7], gap: 0.03 },
    go: {
      off: 0.62, on: 2.15, heel: 1.4, lift: 0.085, peak: 0.4, wait: [0.02, 0], turn: 3,
      y: (low) => [[0.1, low], [0.62, 0.59], [1.3, 0.85], [2.1, 0.675], [3, low]],
      com: (c, L) => [[0.05, c], [0.62, -0.2], [1.35, 0.13], [2.1, 0.485], [2.95, L + c]],
    },
  }),
  // Стопы не двигаются: одна впереди, вторая позади на носке; тело ходит вверх-вниз
  'dumbbell-split-squat': (fig, log) => {
    const { b, hands } = withBells(fig, log), stay = { x: 0.1, z: 0, yaw: 6 }, T = { hip: 0.5, heel: 60, shin: 0.085, lean: [5, 9], gap: 0.03 }, HEEL = 48;
    const torso = (u) => { b.pitch = lerp(T.lean[1], T.lean[0], u); b.spine = { flexion: chest(lerp(0, -0.3, u)) }; b.neck = { flexion: lerp(-2, -0.8, u) }; };
    torso(0); b.hipsAt(V(0, 0.6, 0)); hands.set(true);
    const { place, low, long } = deep(b, { stay, over: stay, T });
    place(); hands.set();
    const front = pose(fig, stay), rear = (u) => pose(fig, { ...stay, z: -long }, lerp(T.heel, HEEL, u)), z0 = T.hip - long, c0 = b.com(hands.load()).z, h = V(0, low, z0), rows = [];
    let miss = 0;
    // u — доля пути по сгибу передней ноги: таз поднимается, пока она почти не выпрямится; центр тяжести остаётся между стопами
    const knee = [b.leg.l.shin.flexion, 24], c1 = c0 - 0.045;
    const body = (u) => {
      torso(u);
      let l, r;
      for (let i = 0; i < 5; i++) {
        b.hipsAt(h); h.y = under([limit(b, 'l', flip(front.p), lerp(...knee, u), h), limit(b, 'r', rear(u).p, 9, h)]); b.hipsAt(h);
        l = put(b, 'l', front); r = put(b, 'r', rear(u)); hands.set();
        const m = b.com(hands.load()); if (i < 4) { h.z += lerp(c0, c1, u) - m.z; h.x -= m.x; }
      }
      rows.push([r.knee, l.knee]);
      miss = Math.max(miss, r.miss);
    };
    for (const u of [0, 0.5, 1]) { body(u); log(`u ${u}: таз ${cm(h.y)} ${cm(h.z)}, колени ${rows.at(-1).map((v) => v.toFixed(0))}, заднее до пола ${cm(kneeGap(b, 'r'))}, на передней ноге ${((b.com(hands.load()).z + long - 0.1) / (long + b.arch(stay) - 0.1) * 100).toFixed(0)}%`); }
    const res = cycle(b, log, { rhythm: tempo(RISE), grips: 'rl', pose: (u) => { body(u); return {}; }, levels: legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.35 }, 'l'), gear: hands.gear });
    if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
    footing(b, res.frames, 0, log, { load: hands.load }); floorOf(b, res.frames, log);
    return res;
  },
  // Подъём задней стопы лежит на скамье, руки на поясе
  'bodyweight-split-squat': (fig, log) => {
    const { b, hands } = onWaist(fig, log), F = 'l', B = 'r', top = 0.4, wide = 0.29, foot = { x: 0.085, z: 0, yaw: 6 }, rear = { x: 0.115, z: -0.78 };
    const T = { knee: [104, 12], lean: [20, 6], neck: [-5, -1.5], drop: [26, 41], curl: [6, 10], side: 0.045, share: [0.74, 0.85] }, at = (k, u) => lerp(T[k][0], T[k][1], u);
    b.hipsAt(V(0, 0.87, 0)); b.step(F, foot);
    const ankle = b.joint('foot_' + F), low = V(0, 0.43, -0.3), high = V(0, 0.872, -0.1), arch = b.arch(foot);
    const body = (u) => {
      b.pitch = at('lean', u); b.spine = { flexion: chest(-0.3) }; b.neck = { flexion: at('neck', u) };
      const h = onPath((t) => low.clone().lerp(high, t * 1.1 - 0.05), V(0, ankle.y, 0), reachOf(at('knee', u)));
      b.hipsAt(h.setX(T.side));
      const r = { front: b.step(F, foot), rear: instep(b, B, { ...rear, top, drop: at('drop', u), curl: at('curl', u) }) };
      hands.set();
      return r;
    };
    const share = () => { const c = b.com(), a = b.joint('foot_' + B); return { a, k: (c.z - a.z) / (arch - a.z) }; };
    body(1);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 5; j++) for (const [u, p] of [[0, low], [1, high]]) { body(u); const { a, k } = share(); p.z += (T.share[u] - k) * (arch - a.z); }
      T.knee[0] = halve((k) => { T.knee[0] = k; body(0); return kneeGap(b, B) - 0.035; }, 95, 125);
    }
    for (const u of [1, 0.5, 0]) { const r = body(u); log(`u ${u}: таз ${b.hips().toArray().map(cm).join(' ')}, колени ${r.front.knee.toFixed(0)} и ${r.rear.knee.toFixed(0)}°, до пола ${cm(kneeGap(b, B))}, не хватает ${r.rear.miss.toFixed(0)} мм, на передней ${(share().k * 100).toFixed(0)}%`); }
    const edge = b.joint('foot_' + B).z - 0.042;
    return cycle(b, log, {
      rhythm: tempo(RISE), pose: (u) => { body(u); return {}; }, levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.35 }, F),
      gear: () => [{ kind: 'bench', top, width: wide, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0.14, round(edge - wide / 2), 90] }],
    });
  },
  // Шаг назад по диагонали за опорную ногу, руки сложены перед грудью
  'curtsy-lunge': (fig, log) => lunges(fig, log, {
    ...atChest(fig, log), dir: -1, rhythm: STEP, levels: { ...LEGS, glute: 1, quads: 0.8, medius: 0.9, inner: 0.6 }, check: true,
    T: { hip: 0.4, heel: 58, shin: 0.1, lean: [3, 18], neck: [-0.5, -4], over: -0.17, back: 2, out: [10, -2], long: [0.4, 1], gap: 0.095 },
    go: { ...BACK, turn: 0, y: (low) => [[0, 0.872], [0.3, 0.83], [0.6, 0.67], [1, low]], when: { x: [0.22, 0.97], z: [0.02, 0.9] }, push: (c0, c1, x) => ({ x: [[0.05, 0.09], [0.55, 0.09], [0.76, x]], z: [[0, c0], [0.08, 0.1], [0.42, 0.1], [0.52, -0.42], [0.6, -0.42], [0.76, c1]] }) },
  }),
  // Одна стопа всё время на платформе, другая шагает к ней с пола и обратно; руки качаются, как при ходьбе
  'step-up-bodyweight': (fig, log) => {
    const { b, set } = swinging(fig), F = 'l', B = 'r', top = 0.4, foot = { x: 0.1, z: 0, y: top, yaw: 6 }, floor = { x: 0.1, z: -0.42, y: 0, yaw: 6 };
    const rhythm = course([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.9 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }]);
    // q — доля пути вверх: 0 — одна стопа на полу, 1 — обе на платформе
    const lean = flow([[0, 14], [0.34, 25], [1, 3]]), y = flow([[0, 0.846], [0.36, 0.918], [0.68, 1.14], [1, top + 0.872]]), turn = flow([[0, 3], [1, 0]]);
    const air = [0.31, 0.95], tilt = flow([[0.08, 0], [0.4, 56], [0.68, 16], [0.97, 0]]), arm = flow([[0.1, 0], [0.95, 1]]);
    const go = swing(fig, { from: floor, to: foot, tilt, air, lift: 0.1, peak: 0.55, when: { y: [0, 0.68], z: [0.16, 0.97] } }), front = pose(fig, foot);
    const push = { x: [[0, 0], [0.26, 0], [0.36, 0.09], [0.86, 0.085], [1, 0]], z: [[0, -0.14], [0.03, -0.24], [0.24, -0.24], [0.36, 0], [0.8, 0.05], [1, 0.05]] };
    const cx = sway(along(rhythm, push.x.map(([q, v]) => [1 - q, v])), rhythm.total, 2.6), cz = sway(along(rhythm, push.z.map(([q, v]) => [1 - q, v])), rhythm.total, 2.6), h = V(0, 0.846, -0.25), rows = [];
    let miss = 0;
    const body = (t) => {
      const q = rhythm.u(t), step = go(q), a = arm(q);
      b.pitch = lean(q); b.spine = { flexion: chest(lerp(0.3, -0.3, q)), rotation: turn(q) / 5 }; b.pelvis = { rotation: -turn(q) }; b.neck = { flexion: lerp(-5, -1, q) };
      set({ r: [lerp(34, 2, a), lerp(68, 20, a)], l: [lerp(-30, 2, a), lerp(58, 20, a)] });
      let l, r;
      for (let i = 0; i < 6; i++) {
        b.hipsAt(h); h.y = under([y(q), limit(b, F, flip(front.p), 5, h), limit(b, B, step.p, 6, h)]); b.hipsAt(h);
        l = put(b, F, front); r = put(b, B, step);
        const m = b.com(); if (i < 5) { h.x += cx(t) - m.x; h.z += cz(t) - m.z; }
      }
      miss = Math.max(miss, l.miss, r.miss); rows.push([r.knee, l.knee]);
      return {};
    };
    const box = { kind: 'stepbox', top, width: 0.56, depth: 0.42, at: [0, 0.125] };
    const res = cycle(b, log, { rhythm, pose: (_, t) => body(t), levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.3, calf: 0.3 }, F), gear: () => [box] });
    kneeRow(rows.slice(-res.frames.length), log, 2);
    if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
    footing(b, res.frames, 0, log, { floors: [0, top], load: () => [] });
    // стопа проносится над краем платформы, не задевая его
    let near = Infinity, when = 0;
    for (const f of res.frames) { const P = b.surface(b.patch('foot_r', /^(foot|toes|shin)_r/), f.world); for (let i = 0; i < P.length; i += 3) if (P[i + 2] > -0.085) { const d = P[i + 1] - top; if (d < near) { near = d; when = f.t; } } }
    log(`над платформой стопа не ниже ${(near * 1000).toFixed(1)} мм (в ${when.toFixed(2)} с)`);
    return res;
  },
  // Стопы стоят широко, таз глубоко уходит к одной ноге, вторая прямая, носок вверх; стороны меняются
  'cossack-squat': (fig, log) => cossack(fig, log, {
    ...atChest(fig, log), half: 0.5, yaw: 32, T: { knee: [10, 121], straight: [10, 5], lean: [5, 41], neck: [-1, -8], up: 58, out: 36 },
    rhythm: [{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.15 }, { id: 'down', dur: 2.1, next: true }],
    levels: { quads: 1, glute: 0.9, inner: 0.9, medius: 0.4, hams: 0.4 },
  }),
  // Выпад, прыжок вверх, смена ног в воздухе
  'split-jump': (fig, log) => splitJump(fig, log, {
    ...swinging(fig), frames: 38, air: 12, start: 9, lift: 0.18, knee: 29, T: { hip: 0.47, heel: 62, shin: 0.09, lean: [6, 11], gap: 0.075 },
    levels: { quads: 1, glute: 0.9, calf: 0.8, hams: 0.5, medius: 0.4 },
  }),
};
