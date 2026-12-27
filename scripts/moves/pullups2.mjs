// Варианты подтягиваний: за голову, «уголок», V-рукоять, негативные, «лучник», «Рокки», к грудине, полотенца, разнохват, в стороны, с прыжком, «печатная машинка», гравитрон снизу, с подъёмом коленей.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { cm, flip, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { NEUTRAL, OVER, UNDER, legs, pullUp } from './lib/hang.mjs';
import { curve, foot, legLength, onBall } from './lib/jumps-air.mjs';
import { Climber, course, mix, reps, rolling, soft, timed } from './lib/pullups2.mjs';

/** Перекладина на стойке: высота оси, радиус. */
const BAR = { height: 2.32, r: 0.0155 };
/** Начинается наверху: это кадр для картинки. Вниз — дольше, чем вверх. */
const FROM_TOP = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.35 }];
/** То же для Climber: k — доля пути вверх. */
const UPDOWN = () => course({ k: 1 }, [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.1, to: { k: 0 } }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.35, to: { k: 1 } }]);
/** Сначала к правой руке, потом к левой: x — в какую сторону и насколько высоко. */
const TWOSIDES = ({ top = 0.45, down = 2, touch: rest = 0.4, up = 1.4 } = {}) => course({ x: 1 }, [1, -1].flatMap((s) => [{ id: 'top', dur: top }, { id: 'down', dur: down, to: { x: 0 } }, { id: 'touch', dur: rest }, { id: 'up', dur: up, to: { x: -s } }]));
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
const BICEPS = { biceps_brachii_long: 0.85, biceps_brachii_short: 0.85, brachialis: 0.7 };
const held = (fig, slant, log, r = BAR.r) => ({ ...gripFor(fig, r, slant, log), slant });
/** Общее у подтягиваний: чуть отклониться назад, лопатки вниз и вместе. */
const PULL = { lean: [2, -16], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -3], [-1, -3], [-1, -3]], protraction: [4, -14], elevation: [6, -6], pole: [V(-1, 0, 0.25), V(-0.55, -1, 0.1)], top: 0.09 };
/** Плечи: лопатки идут вниз и вместе. */
const girdle = (b, k, { protraction = PULL.protraction, elevation = PULL.elevation } = {}) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(...protraction, k), elevation: lerp(...elevation, k) }); };
/** Перекладина и самое близкое к ней место участка тела на её высоте: куда сдвинуть тело вдоль z, чтобы оно только коснулось её; front — касается передом (1) или задом (−1). */
const touch = (b, part, front, H = BAR.height, gap = 0.001) => {
  const P = b.surface(part), R = BAR.r + gap;
  let z = -Infinity, id = -1;
  for (let i = 0; i < P.length; i += 3) { const d = P[i + 1] - H; if (Math.abs(d) >= R) continue; const e = front * P[i + 2] + Math.sqrt(R * R - d * d); if (e > z) { z = e; id = part.ids[i / 3]; } }
  return { z: z * front, spot: id < 0 ? null : [...b.fig.rest.P.subarray(id * 3, id * 3 + 3)] };
};

/** Рука хватом снизу на перекладине: half — от середины, to — куда смотрит локоть наверху. Ладонь повёрнута к себе до предела, поэтому перекладина может лежать в ней чуть наискось. */
const under = (half, to) => ({ p: V(-half, BAR.height, 0), axis: UNDER, tight: 14, pole: ({ k }) => V(-0.1, 0, 1).lerp(to, k) });
const trail = (b, k) => legs(b, { thigh: lerp(2, -9, k), knee: lerp(8, 24, k) });

// ---------- широкий хват: за голову, «Рокки», в стороны ----------
const WIDE = 0.44, WIDE_POLE = [V(-1, 0, 0.25)];
/** Квадратичная кривая через [в висе, посередине, наверху]. */
const arc3 = ([a, m, z], k) => a + k * (4 * m - 3 * a - z) + k * k * (2 * a - 4 * m + 2 * z);
/** Корпус и голова впереди перекладины: наклон таза — [в висе, посередине, наверху], шея — сгиб каждого позвонка. */
const BEHIND = { pitch: [3, 8, 8], spine: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 1]], neck: [3, 8, 8], protraction: [4, -14], elevation: [6, -2], thigh: [-3, -8], knee: [14, 26] };
/** Корпус отклонён назад примерно на 30°, грудь вперёд. */
const LEANED = { pitch: [-19, -21, -21], lean: [-19, -21], spine: [[0, -1], [-1, -2], [-2, -3], [-2, -3], [-2, -3]], neck: [-2, -4], protraction: [2, -17], elevation: [6, -7], thigh: [2, 6], knee: [10, 22] };
/** Осанка на пути k между двумя повадками: m = 0 — первая, 1 — вторая. */
const bent = (b, A, B, k, m) => {
  const neck = (S) => (S.neck.length === 3 ? arc3(S.neck, k) : lerp(...S.neck, k)), of = (f) => lerp(f(A), f(B), m), pair = (n) => of((S) => lerp(...S[n], k));
  b.pitch = of((S) => arc3(S.pitch, k)); b.spine = { flexion: [0, 1, 2, 3, 4].map((i) => of((S) => lerp(...S.spine[i], k))) }; b.neck = { flexion: of(neck) };
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: pair('protraction'), elevation: pair('elevation') });
  legs(b, { thigh: pair('thigh'), spread: 1.5, knee: pair('knee') });
};
/** От перекладины до затылка и шеи, мм. */
const nape = (b) => (toLine(b.surface(b.patch('nape', /^(head|neck|spine_05)/, (p, n) => n[2] < 0.3 && Math.abs(p[0]) < 0.1)), V(-0.12, BAR.height, 0), V(0.12, BAR.height, 0)).gap - BAR.r) * 1000;
/** Наклон корпуса наверху такой, чтобы перекладина только коснулась шеи; заодно — как близко голова проходит мимо неё. */
function toNape(C, S, B, log) {
  for (let i = 0; i < 10; i++) { C.put(S({ k: 1 }), 4, 30); B.pitch[2] = Math.min(24, Math.max(-6, B.pitch[2] - (nape(C.b) - 1) / 7)); }
  const P = C.b.surface(C.b.patch('nape')), near = [];
  let spot = 0, best = Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i + 1] - BAR.height, P[i + 2]); if (d < best) { best = d; spot = C.b.part.nape.ids[i / 3]; } }
  log(`перекладина у шеи: наклон ${B.pitch[2].toFixed(1)}°, зазор ${nape(C.b).toFixed(1)} мм, место на фигуре ${[...C.fig.rest.P.subarray(spot * 3, spot * 3 + 3)].map((v) => v.toFixed(3)).join(' ')}, центр тяжести z ${cm(C.b.com().z)}`);
  for (let k = 0.95; k > 0; k -= 0.05) { C.put(S({ k }), 2, 30); near.push(`${k.toFixed(2)}: ${nape(C.b).toFixed(0)}`); }
  log(`от перекладины до затылка, мм: ${near.join(', ')}`);
  for (let k = 0; k <= 1.001; k += 0.1) C.put(S({ k: Math.min(1, k) }), 2, 30);
}
/** Центр тяжести под перекладиной, а если верх груди упёрся в неё — тело чуть дальше. */
const toChest = (b, k) => {
  const c = b.com().z, { z } = touch(b, b.patch('front', /^(spine|clavicle)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.14), 1), room = 0.012, d = Math.max(-1, Math.min(1, (z - c) / room));
  return z === -Infinity ? c : z > c + room ? z : c + room * (d + 1) ** 2 / 4;
};

// ---------- «лучник» и «печатная машинка»: одна рука согнута, другая прямая ----------
/** Состояние: k — доля пути вверх, w — насколько тело ушло к правой руке. */
function archer(fig, log, half) {
  const R = rolling(fig, { r: BAR.r, open: [12, 58] }, log), pole = { r: [V(-1, 0, 0.25), V(-0.45, -1, 0.05)], l: [V(1, 0, 0.25), V(0.55, -1, 0.1), V(0.3, -0.7, -0.8)] };
  const C = new Climber(fig, {
    hold: R.hold, hands: { r: { p: V(-half, BAR.height, 0), axis: OVER, tight: 30, pole: ({ k }) => pole.r[0].clone().lerp(pole.r[1], k) }, l: { p: V(half, BAR.height, 0), axis: flip(OVER), tight: 30, stiff: 0.3, firm: ({ w }) => lerp(160, 15, soft(w, 0, 0.4)), pole: ({ k, w }) => pole.l[0].clone().lerp(pole.l[1], k).lerp(pole.l[2], w) } },
    posture: (b, { k, w }) => {
      b.pitch = lerp(...PULL.lean, k); b.roll = 6 * w; b.spine = { flexion: PULL.spine.map((v) => mix(v, k)) }; b.neck = { flexion: lerp(-1, -3, k), rotation: -5 * w };
      girdle(b, k); Object.assign(b.arm.l, { protraction: lerp(b.arm.l.protraction, -4, w), elevation: lerp(b.arm.l.elevation, 4, w) }); trail(b, k);
    },
    // чем ближе предплечье к перекладине, тем сильнее кисть раскрыта
    loose: (b, sd) => { const h = b.hand(sd), f = h.wrist.clone().sub(h.elbow).normalize(); b.grasp(R.give(83 - deg(Math.acos(sd === 'r' ? -f.x : f.x))), [sd]); }, // запястье берёт на себя ещё около 20°
  });
  return C;
}

// ---------- с опорой для ног ----------
/** Больше a и меньше b, у границ — плавно, на протяжении c. */
const within = (x, a, b, c = 7) => { const up = (v) => (Math.abs(v) < c ? (v + c) ** 2 / (4 * c) : Math.max(0, v)); return b - up(b - (a + up(x - a))); };
/**
 * Хват сверху чуть шире плеч; стопы то на опоре высотой floor, то в воздухе. y(low) → высота плеч по времени (low — вис на прямых руках), dip(t) — добавочный наклон корпуса.
 * step: knee(t) — сгиб колена висящей ноги и самый малый у стоящей, heel(t) — подъём пятки в воздухе, rise(t) — самый малый подъём пятки на опоре, z(t) — голеностоп вперёд-назад.
 * Пока нога достаёт до опоры, она стоит; когда тело выше — стопа отрывается и висит на ноге.
 */
function onFeet(fig, log, { bar, top, floor, x, y, step, dip = () => 0, straight = 5, rhythm, gear, walk, levels = LATS }) {
  const C = new Climber(fig, {
    hold: held(fig, 15, log), hands: { r: { p: V(-0.29, bar, 0), axis: OVER, pole: ({ k }) => PULL.pole[0].clone().lerp(PULL.pole[1], k) } },
    posture: (b, { k, t }) => { b.pitch = lerp(1, -14, k) + dip(t); b.spine = { flexion: PULL.spine.map((v) => mix(v, k)) }; b.neck = { flexion: lerp(-1, -3, k) - dip(t) / 3 }; girdle(b, k); },
    feet: (b, { t }) => {
      const at = { x, z: step.z(t), floor, yaw: 6 }, knee = step.knee(t), most = step.heel(t), long = legLength(b, knee), hip = b.joint('thigh_r');
      let lo = -40, hi = 110; // наименьший подъём пятки, при котором нога с таким коленом достаёт
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (onBall(b, { ...at, heel: m }).p.distanceTo(hip) > long) lo = m; else hi = m; }
      b.last = { heel: within(hi, step.rise?.(t) ?? 0, most) };
      Object.assign(b.last, foot(b, 'r', { ...at, heel: b.last.heel, knee, pole: V(-0.06, 0, 1) }));
      b.mirror('r', ['leg']);
    },
  }), { b } = C, free = { k: 0, t: walk[0] };
  legs(b, { thigh: 0, knee: 60 });
  C.begin(free, bar);
  const low = C.hang(free, straight), high = bar - top, path = y(low, high), state = (t) => { const v = path(t); return { t, y: v, k: Math.min(1, Math.max(0, (v - low) / (high - low))) }; };
  for (let i = 1; i <= 12; i++) { const v = lerp(low, path(walk[0]), i / 12); C.put({ t: walk[0], y: v, k: Math.min(1, Math.max(0, (v - low) / (high - low))) }, 3, 40); }
  log(`вис: плечи на ${cm(low)} см, наверху на ${cm(high)}`);
  const note = () => `| колено ${b.last.knee.toFixed(0)}°, пятка ${b.last.heel.toFixed(0)}°, стопа над опорой ${(b.last.up * 100).toFixed(1)} см${b.last.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${b.last.miss.toFixed(0)} мм` : ''}, основание пальцев ${b.joint('toes_r').toArray().map((v) => v.toFixed(2)).join(' ')}`;
  return timed(C, log, { rhythm, state, levels, gear, fps: 30, walk, note });
}

export const moves = {
  // Прямые ноги всё время впереди на высоте таза, корпус поэтому за перекладиной
  'n1474': (fig, log) => pullUp(fig, log, {
    ...PULL, hold: held(fig, 15, log), bar: BAR.height, half: 0.29, axis: OVER, lean: [-5, -17], spine: [[2, 1], [2, 0], [1, -2], [0, -3], [0, -2]], neck: [[1, -1], [1, -1], [1, -1]], top: 0.095,
    leg: (b) => legs(b, { thigh: 90 + b.pitch, spread: 0.5, knee: 3, foot: -36 }),
    rhythm: tempo(FROM_TOP), levels: { ...LATS, abs: 0.9, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.45 }, gear: () => [{ kind: 'pullup', ...BAR }],
  }),

  // V-рукоять надета на перекладину, та идёт вдоль человека над головой: корпус отклонён назад, голова проходит то справа, то слева от перекладины
  'n849': (fig, log) => {
    const G = { kind: 'puvhandle', height: BAR.height, bar: BAR.r, half: 0.085, drop: 0.17, r: 0.0165, long: 0.13 }, P = V(-G.half, G.height - G.drop, 0), pole = [V(-1, 0, 0.6), V(-0.55, -1, 0.3)];
    const C = new Climber(fig, {
      hold: held(fig, 10, log, G.r), hands: { r: { p: P, axis: NEUTRAL, pole: ({ k }) => pole[0].clone().lerp(pole[1], k) }, l: { p: flip(P), axis: NEUTRAL, pole: ({ k }) => flip(pole[0].clone().lerp(pole[1], k)) } },
      posture: (b, { k }) => {
        const w = soft(k, 0, 0.8);
        b.pitch = lerp(0, -22, k); b.roll = -4 * w;
        b.spine = { flexion: PULL.spine.map((v) => mix(v, k)), side_bend: -1.2 * w }; b.neck = { flexion: lerp(-1, -5, k), side_bend: -6 * w };
        girdle(b, k); legs(b, { thigh: lerp(2, -4, k), spread: 1, knee: lerp(8, 22, k) });
      },
    });
    return reps(C, log, { state: ({ x }) => ({ k: x, over: 0 }), top: 0.13, rhythm: TWOSIDES(), levels: { ...LATS, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.6 }, gear: () => [G] });
  },

  // Гравитрон: ладони к себе, колени на подушке — она поднимается вместе с человеком
  'n1471': (fig, log) => {
    const G = { kind: 'gravitron', height: 2.2, half: 0.215, r: 0.0165, slope: 6 }, t = rad(G.slope);
    return pullUp(fig, log, {
      hold: held(fig, 14, log, G.r), bar: G.height, half: G.half, axis: V(Math.cos(t), Math.sin(t), 0),
      lean: [0, -13], spine: PULL.spine, neck: [[-1, -4], [-1, -4], [-1, -4]], protraction: [6, -10], elevation: [6, -6], pole: [V(-0.1, 0, 1), V(-0.12, -1, 0.35)], top: 0.13,
      leg: (b, k) => legs(b, { thigh: lerp(0, -9, k), spread: 1, knee: lerp(92, 82, k), foot: -30 }), keep: (b) => b.joint('shin_r').z - 0.03,
      rhythm: tempo(FROM_TOP), levels: { ...LATS, ...BICEPS }, after: (b) => ({ tracks: { pad: [round(b.joint('shin_r').y - 0.057)] } }), gear: () => [G],
    });
  },

  // Колени идут к груди вместе с подтягиванием: корпус скручивается, наверху нос на уровне перекладины
  'n306': (fig, log) => {
    const bow = [[0, 11], [0, 10], [0, 8], [0, 5], [0, 3]], chest = [-2, -16], thigh = [0, 138], pelvis = chest.map((c, i) => c - bow.reduce((q, v) => q + v[i], 0));
    const C = new Climber(fig, {
      hold: held(fig, 16, log), hands: { r: under(0.225, V(0.1, -1, 0.35)) },
      posture: (b, { k }) => {
        b.pitch = lerp(...pelvis, k); b.spine = { flexion: bow.map((v) => mix(v, k)) }; b.neck = { flexion: lerp(0, 3, k) }; girdle(b, k, { protraction: [6, -4], elevation: [6, -5] });
        legs(b, { thigh: lerp(...thigh, k) + b.pitch, spread: lerp(1.5, -2, k), knee: lerp(90, 114, k), foot: lerp(-28, -14, k) });
      },
    });
    return reps(C, log, {
      state: ({ k }) => ({ k }), top: 0.2, rhythm: course({ k: 1 }, [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.6, to: { k: 0 } }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.9, to: { k: 1 } }]),
      levels: { ...LATS, ...BICEPS, rectus_abdominis: 0.9, external_oblique: 0.5, internal_oblique: 0.5 }, gear: () => [{ kind: 'pullup', ...BAR }],
    });
  },

  // Корпус отклонён назад всё сильнее, голова запрокинута; перекладина касается низа груди
  'n300': (fig, log) => {
    let told = 0;
    const spine = [[-1, -3], [-1, -4], [-2, -5], [-2, -5], [-1, -3]], C = new Climber(fig, {
      hold: held(fig, 16, log), hands: { r: under(0.215, V(0.08, -1, -0.25)) },
      posture: (b, { k }) => {
        b.pitch = lerp(-14, -30, k); b.spine = { flexion: spine.map((v) => mix(v, k)) }; b.neck = { flexion: lerp(-3, -9, k) }; girdle(b, k, { protraction: [2, -18], elevation: [5, -8] });
        legs(b, { thigh: lerp(6, 32, k) + b.pitch, spread: 1.5, knee: lerp(14, 52, k), foot: -30 });
      },
      keep: (b, { k }) => {
        const part = b.patch('front', /^(spine|clavicle)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.14), c = b.com().z, { z, spot } = touch(b, part, 1), room = 0.012, d = Math.max(-1, Math.min(1, (z - c) / room));
        if (!spot) return c;
        if (k === 1 && told++ < 3) log(`центр тяжести z ${cm(c - z)}, касается места ${spot.map((v) => v.toFixed(3)).join(' ')}`);
        return z > c + room ? z : c + room * (d + 1) ** 2 / 4;
      },
    });
    return reps(C, log, { state: ({ k }) => ({ k }), top: 0.07, rhythm: UPDOWN(), levels: { ...LATS, ...BICEPS, rhomboids: 0.6, trapezius_middle: 0.6 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Два полотенца перекинуты через перекладину, в каждом кулаке — оба конца своего
  'n1717': (fig, log) => {
    const H = 2.45, G = { kind: 'putowels', x: 0.19, height: H, bar: BAR.r, r: 0.018, wide: 0.08, tail: 0.15 }, pole = [V(-1, 0, 0.2), V(-0.6, -1, -0.05)];
    const C = new Climber(fig, {
      hold: held(fig, -32, log, G.r), hands: { r: { p: V(-0.2, H - 0.36, 0), axis: V(0, -1, 0), tight: 5, look: 4, face: ({ k }) => V(1, 0, lerp(0, -0.4, k)), pole: ({ k }) => pole[0].clone().lerp(pole[1], k) } },
      posture: (b, { k }) => {
        b.pitch = lerp(...PULL.lean, k); b.spine = { flexion: PULL.spine.map((v) => mix(v, k)) }; b.neck = { flexion: lerp(-1, -3, k) };
        girdle(b, k);
        legs(b, { thigh: lerp(2, -8, k), knee: lerp(8, 24, k) });
      },
    });
    return reps(C, log, { state: ({ k }) => ({ k }), top: 0.13, rhythm: UPDOWN(), levels: { ...LATS, forearm: 1, brachialis: 0.6 }, grips: 'r', gear: () => [{ kind: 'pullup', height: H, r: BAR.r }, G] });
  },

  // Правая ладонь к себе, левая от себя: правый локоть идёт рядом с корпусом, левый — в сторону
  'n471': (fig, log) => {
    const pl = [V(1, 0, 0.25), V(0.7, -1, 0.02)];
    const C = new Climber(fig, {
      hold: { r: held(fig, 16, log), l: held(fig, 5, log) }, hands: { r: under(0.215, V(0.08, -1, 0.35)), l: { tight: 30, p: V(0.265, BAR.height, 0), axis: flip(OVER), pole: ({ k }) => pl[0].clone().lerp(pl[1], k) } },
      posture: (b, { k }) => { b.pitch = lerp(...PULL.lean, k); b.spine = { flexion: PULL.spine.map((v) => mix(v, k)) }; b.neck = { flexion: lerp(-1, -3, k) }; girdle(b, k); trail(b, k); },
    });
    return reps(C, log, { state: ({ k }) => ({ k, over: lerp(0.026, 0.01, k) }), top: 0.12, rhythm: UPDOWN(), levels: { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6, brachialis: 0.55 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Перекладина проходит за головой и касается шеи у линии волос: корпус и голова чуть впереди неё
  'n866': (fig, log) => {
    const B = { ...BEHIND, pitch: [...BEHIND.pitch] }, C = new Climber(fig, { hold: held(fig, 22, log), hands: { r: { p: V(-WIDE, BAR.height, 0), axis: OVER, pole: ({ k }) => WIDE_POLE[0].clone().lerp(V(-0.8, -1, -0.1), k) } }, posture: (b, { k }) => bent(b, B, B, k, 0) });
    const res = reps(C, log, {
      state: ({ k }) => ({ k }), top: 0.19, rhythm: UPDOWN(), levels: { ...LATS, trapezius_middle: 0.6, rhomboids: 0.6, biceps_brachii_long: 0.4, biceps_brachii_short: 0.4 }, gear: () => [{ kind: 'widebar', ...BAR, ahead: true, wide: 1.2 }],
      ready: (b, S) => toNape(C, S, B, log),
    });
    return res;
  },

  // Повтор к верху груди с отклонённым корпусом, потом повтор за голову с прямым
  'n608': (fig, log) => {
    const B = { ...BEHIND, pitch: [...BEHIND.pitch] }, F = LEANED, tops = [0.06, 0.19], lows = [];
    const C = new Climber(fig, {
      hold: held(fig, 22, log), hands: { r: { p: V(-WIDE, BAR.height, 0), axis: OVER, pole: ({ k, m }) => WIDE_POLE[0].clone().lerp(V(-0.9, -1, 0.05).lerp(V(-0.8, -1, -0.1), m), k) } },
      posture: (b, { k, m }) => bent(b, F, B, k, m), keep: (b, { k, m }) => lerp(toChest(b, k), b.com().z, m),
    });
    const state = ({ k, m }) => ({ k, m, ...(lows.length ? { y: lerp(arc3(lows, m), BAR.height - lerp(...tops, m), k) } : {}) });
    return reps(C, log, {
      state, top: tops[0], levels: { ...LATS, trapezius_middle: 0.6, rhomboids: 0.6, biceps_brachii_long: 0.4, biceps_brachii_short: 0.4 }, gear: () => [{ kind: 'widebar', ...BAR, ahead: true, wide: 1.2 }],
      rhythm: course({ k: 1, m: 0 }, [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2, to: { k: 0 } }, { id: 'touch', dur: 0.8, to: { m: 1 } }, { id: 'up2', dur: 1.4, to: { k: 1 } }, { id: 'top2', dur: 0.6 }, { id: 'down2', dur: 2, to: { k: 0 } }, { id: 'touch2', dur: 0.8, to: { m: 0 } }, { id: 'up', dur: 1.4, to: { k: 1 } }]),
      ready: (b, S) => {
        const walk = (from, to, n = 10) => { for (let i = 1; i <= n; i++) C.put(S({ k: lerp(from.k, to.k, i / n), m: lerp(from.m, to.m, i / n) }), 3, 40); };
        walk({ k: 1, m: 0 }, { k: 0, m: 0 });
        const seen = [0, 0.5, 1].map((m) => C.hang({ k: 0, m }));
        lows.push(...seen);
        log(`вис: плечи на ${seen.map(cm).join(', ')} см — отклонён назад, посередине, прямо`);
        walk({ k: 0, m: 1 }, { k: 1, m: 1 });
        toNape(C, (v) => S({ ...v, m: 1 }), B, log);
        walk({ k: 1, m: 1 }, { k: 0, m: 1 }); walk({ k: 0, m: 1 }, { k: 0, m: 0 }); walk({ k: 0, m: 0 }, { k: 1, m: 0 });
      },
    });
  },

  // Корпус отклонён назад; тело идёт вверх и к одной руке, та согнута сильнее
  'n677': (fig, log) => {
    const R = rolling(fig, { r: BAR.r, slant: 28, most: 42, open: [70, 80], steps: 6, roll: 0 }, log); // у прямой руки перекладина ложится в кулаке наискось
    const C = new Climber(fig, {
      hold: R.hold, loose: (b, sd, _, { k }) => { if (sd === 'l') b.grasp(R.give(lerp(28, 42, k)), ['l']); },
      hands: { r: { p: V(-WIDE, BAR.height, 0), axis: OVER, tight: 30, pole: ({ k }) => WIDE_POLE[0].clone().lerp(V(-0.8, -1, 0), k) }, l: { p: V(WIDE, BAR.height, 0), axis: flip(OVER), tight: 30, pole: ({ k }) => flip(WIDE_POLE[0].clone().lerp(V(-0.95, -1, 0.05), k)) } },
      posture: (b, { k }) => {
        b.pitch = lerp(...LEANED.lean, k); b.roll = -11 * k; b.spine = { flexion: LEANED.spine.map((v) => mix(v, k)), side_bend: -1.8 * k }; b.neck = { flexion: lerp(...LEANED.neck, k), side_bend: 1.5 * k };
        girdle(b, k, LEANED); legs(b, { thigh: lerp(...LEANED.thigh, k), knee: lerp(...LEANED.knee, k) });
      },
    });
    return reps(C, log, { state: ({ x }) => ({ k: x, x: -0.13 * x }), top: 0.085, rhythm: TWOSIDES(), levels: { ...LATS, teres_major: 0.9, biceps_brachii_long: 0.4, biceps_brachii_short: 0.4 }, gear: () => [{ kind: 'widebar', ...BAR, ahead: true, wide: 1.2 }] });
  },

  // Тело идёт к одной руке, другая остаётся прямой и ложится вдоль перекладины
  'n1368': (fig, log) => {
    const C = archer(fig, log, 0.51);
    return reps(C, log, { state: ({ x }) => ({ k: x, w: x, far: lerp(5, 10, x) }), top: 0.11, rhythm: TWOSIDES({ down: 2.2, up: 1.6 }), levels: { ...LATS, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.5 }, gear: () => [{ kind: 'widebar', ...BAR, ahead: true, wide: 1.2 }] });
  },

  // Подъём, потом наверху каретка: от одной кисти к другой и обратно
  'n1396': (fig, log) => {
    const C = archer(fig, log, 0.47);
    let even = 100;
    return reps(C, log, {
      state: ({ k, x }) => ({ k, w: x, ...(x > 1e-6 ? { far: lerp(even, 11, x) } : { x: 0 }) }), top: 0.11, levels: { ...LATS, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.5 }, gear: () => [{ kind: 'widebar', ...BAR, ahead: true, wide: 1.2 }],
      ready: (b) => { even = b.arm.l.elbow; }, ends: [['вправо', { x: 1 }]],
      rhythm: course({ k: 1, x: 1 }, [{ id: 'right', dur: 0.35 }, { id: 'cross', dur: 2.2, to: { x: -1 } }, { id: 'left', dur: 0.35 }, { id: 'back', dur: 1, to: { x: 0 } }, { id: 'down', dur: 2, to: { k: 0 } }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.4, to: { k: 1 } }, { id: 'go', dur: 1, to: { x: 1 } }]),
    });
  },

  // Ноги отталкиваются от ящика и отрываются от него, вниз — медленно, только на руках, стопы позади; внизу они снова встают на ящик
  'n1702': (fig, log) => {
    const TOP = 0.55, end = 6.9, up = 5.95, off = 6.5, rhythm = tempo([{ id: 'top', dur: 0.45 }, { id: 'down', dur: 4.45 }, { id: 'touch', dur: 1.05 }, { id: 'up', dur: end - up }]);
    return onFeet(fig, log, {
      bar: BAR.height, top: 0.09, floor: TOP, x: 0.1, rhythm, gear: () => [{ kind: 'pullup', ...BAR }, { kind: 'stepbox', top: TOP, width: 0.62, depth: 0.42, at: [0, 0.03] }],
      y: (low, high) => curve([[0, high, 0], [0.4, high, 0], [1.4, high - 0.07], [3.6, low + 0.09], [4.9, low, 0], [up, low, 0], [off, low + 0.3, 1]], end),
      step: {
        knee: curve([[0, 38], [1.6, 74], [4.9, 92], [5.3, 104], [5.62, 96], [6.1, 60], [off - 0.06, 24, -150], [off + 0.1, 12, 0], [end, 38]], end),
        heel: curve([[0, 66], [1.6, 90], [4.9, 98], [5.3, 68], [5.62, 16], [5.9, 0], [6.1, 8], [off, 52], [end, 66]], end), rise: curve([[0, 0], [6.05, 0], [off, 48], [end, 0]], end),
        z: curve([[0, -0.2], [1.6, -0.44], [4.9, -0.47], [5.3, -0.3], [5.62, -0.08], [5.9, -0.055], [off, -0.055], [end, -0.2]], end),
      },
      walk: [0, 0.8, 1.6, 2.4, 3.2, 4, 4.9, 5.1, 5.3, 5.5, 5.7, 5.95, 6.2, 6.35, 6.5, 6.65, 6.8],
    });
  },

  // Низкая перекладина: прыжок помогает подняться, вниз — медленно на руках; стопы мягко встают с носка на пятку, колени сгибаются до прямых рук
  'n1718': (fig, log) => {
    const H = 1.88, end = 5.3, dip = 4.3, off = 4.74, rhythm = tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 1.1 }, { id: 'up', dur: end - dip }]);
    return onFeet(fig, log, {
      bar: H, top: 0.09, floor: 0, x: 0.11, straight: 9, rhythm, gear: () => [{ kind: 'pullup', height: H, r: BAR.r }],
      y: (low, high) => curve([[0, high, 0], [0.4, high, 0], [1.3, high - 0.07], [3.2, 1.505], [3.75, 1.41], [dip, low, 0], [off, 1.5, 1.2]], end),
      dip: curve([[0, 0], [3.5, 0], [dip, 8], [off, 2], [end, 0]], end),
      step: { knee: curve([[0, 22], [3.2, 13], [dip, 13], [off - 0.05, 26, -160], [off + 0.12, 13, 0], [end, 22]], end), heel: curve([[0, 62], [3.2, 52], [off, 56], [end, 62]], end), rise: curve([[0, 0], [2.6, 0], [3.1, 50, 0], [3.75, 0], [dip + 0.03, 0], [off, 50], [end, 0]], end), z: () => -0.05 },
      walk: [0, 0.6, 1.2, 1.8, 2.4, 3, 3.2, 3.4, 3.6, 3.8, 4, 4.3, 4.45, 4.55, 4.6, 4.65, 4.7, 4.75, 4.8, 4.9, 5.1],
    });
  },
};
