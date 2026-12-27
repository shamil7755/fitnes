// Игры с мячом: футбол, баскетбол, волейбол, теннис, лестница и челнок. Как человек ходит и летит мяч — lib/balls.mjs.
import * as THREE from 'three';
import { G, V, armOf, ballWay, bump, calm, carry, ease, flight, free, halves, look, mirrored, mixArm, offWall, onSkin, onSphere, player, reachHold, roll, round3, seen, speedAt, turned, facingHand, handQ, holdAt, wristTo } from './lib/balls.mjs';
import { FIST, SOFT } from './lib/gait.mjs';
import { lerp } from './lib/kit.mjs';
import { clamped } from './lib/walks-drill.mjs';
import { gripFor } from './lib/grip.mjs';
import { flip } from './lib/body.mjs';
import { clasp } from './lib/absfloor-clasp.mjs';

/** Настоящие радиусы мячей, м. */
const BALL = { football: 0.11, basketball: 0.12, volleyball: 0.105, tennis: 0.0335 };
const ballGear = (style) => (_, tracks) => [{ kind: 'gameball', style, r: BALL[style], seen: seen(tracks.ball, BALL[style]) }];

/** Высота середины мяча радиуса r, лежащего сверху на точках P в месте x, z. */
function onTop(P, x, z, r, sink = 0.003) {
  let y = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = (P[i] - x) ** 2 + (P[i + 2] - z) ** 2; if (d < r * r) y = Math.max(y, P[i + 1] + Math.sqrt(r * r - d)); }
  return V(x, y - sink, z);
}

/** Стопы стоят на месте весь круг. */
const planted = (T, x, z, h, more = {}) => ({ r: [{ on: 0, off: T, x: -x, z, h: -h, land: 0, lift: 0, ...more }], l: [{ on: 0, off: T, x, z: more.zl ?? z, h, land: 0, lift: 0, ...more }] });
/** Путь мяча из кусков: найти кусок для момента t. */
const partAt = (parts, t) => parts.find((p) => t >= p.from - 1e-9 && t <= p.to + 1e-9);

export const moves = {
  // стопа — стопа — бедро — бедро — голова: мяч ни разу не падает
  'football-juggling': (fig, log) => {
    const T = 3.4, r = BALL.football, F = 0.1, kick = { r: 0, l: 0.6 }, thigh = { r: 38 / 30, l: 58 / 30 }, head = 80 / 30;
    const sway = round3([[0, 0.055], [0.26, 0.02], [0.34, -0.02], [0.6, -0.06], [0.9, 0], [1.26, 0.06], [1.58, 0], [1.93, -0.06], [2.3, -0.005], [2.7, 0], [3.1, 0.01]], T);
    const up = round3([[0, 0.868], [0.28, 0.85], [0.6, 0.868], [0.92, 0.852], [1.27, 0.872], [1.58, 0.855], [1.93, 0.872], [2.3, 0.85], [2.5, 0.82], [2.68, 0.872], [2.95, 0.85]], T);
    const lean = round3([[0, 3], [0.6, 3], [1.27, -6], [1.6, -5], [1.93, -6], [2.45, -9], [2.7, -5], [3.05, 0]], T);
    const step = (s, on, off, swing) => ({ on, off, x: s * F, z: 0.1, h: s * 10, land: -16, flat: 0.1, rise: 0.12, lift: 24, swing });
    const shoot = [{ k: 0.24, thigh: 12, knee: 62, pitch: -40 }, { k: 0.5, thigh: 48, knee: 31, pitch: -12 }, { k: 0.6, thigh: 51, knee: 31, pitch: -9 }, { k: 0.8, thigh: 33, knee: 44, pitch: -8 }];
    const knee = [{ k: 0.28, thigh: 44, knee: 80, pitch: -40 }, { k: 0.5, thigh: 82, knee: 96, pitch: -22 }, { k: 0.6, thigh: 84, knee: 97, pitch: -20 }, { k: 0.82, thigh: 40, knee: 58, pitch: -20 }];
    let way;
    return player(fig, log, {
      total: T, r, body: {}, start: (b) => { b.fingers.r = b.fingers.l = SOFT; },
      hips: (t) => V(sway(t), up(t), 0),
      posture(t, b) {
        const p = lean(t), side = sway(t) / 0.06;
        b.pitch = p; b.pelvis = { side_bend: -3 * side }; b.spine = { flexion: [1, 1, 1, 2, 2], side_bend: 0.5 * side };
        if (way) look(b, way.at(((t % T) + T) % T), { up: 34, down: 34 }); else b.neck = { flexion: 6 };
      },
      feet: {
        r: [step(-1, 7 / 30, 28 / 30, knee), step(-1, 47 / 30, T - 0.3, shoot)],
        l: [step(1, 0.9, 1.6, knee), step(1, 68 / 30, T + 8 / 30, shoot)],
      },
      arms(t, b) {
        for (const [s, k] of [['r', 1], ['l', -1]]) {
          const w = sway(t) / 0.06 * k, h = bump(t, 2.3, 2.62, 2.75, 3.1);
          b.setArm(s, { flexion: 4 + 9 * w + 8 * h, abduction: 34 + 7 * w + 12 * h, rotation: -12, elbow: 52 - 8 * w + 14 * h, supination: -78, hand: 6, deviation: 0, protraction: 2, elevation: 0 });
        }
      },
      ball({ b, place }) {
        const skinAt = (t, re) => { place(t); return b.surface(b.patch(String(re), re)); }, on = [];
        for (const s of ['r', 'l']) {
          const k = s === 'r' ? -1 : 1;
          { const P = skinAt(kick[s], new RegExp(`^(foot|toes)_${s}`)), c = b.joint('toes_' + s); on.push([kick[s], onTop(P, c.x + k * 0.004, c.z + 0.035, r)]); }
          { const P = skinAt(thigh[s], new RegExp(`^(thigh|shin)(_ease\\d)?_${s}`)), a = b.joint('thigh_' + s), c = b.joint('shin_' + s); on.push([thigh[s], onTop(P, a.x + (c.x - a.x) * 0.7, a.z + (c.z - a.z) * 0.72, r)]); }
        }
        { const P = skinAt(head, /^(head|neck)/), c = b.joint('head'); on.push([head, onTop(P, 0, c.z + 0.085, r)]); }
        on.sort((a, c) => a[0] - c[0]);
        const parts = on.map(([t0, p], i) => { const [t1, q] = on[(i + 1) % on.length]; return flight(t0, p, i + 1 === on.length ? T : t1, q); });
        log(`касания: ${on.map(([t, p]) => `${t.toFixed(2)} с на ${(p.y * 100).toFixed(0)} см`).join(', ')}; вершины ${parts.map((p) => (p.top * 100).toFixed(0)).join(' ')} см`);
        way = ballWay(parts, T, { turn: (t) => V(t < 1.27 || t > 2.67 ? -5 : 3, 0, 0.6) });
        return way;
      },
      levels: { quadriceps: 1, iliacus: 0.8, psoas_major: 0.8, calves: 0.7, soleus: 0.6, abs: 0.6, tibialis_anterior: 0.5, gluteal: 0.4, neck: 0.3 },
      gear: ballGear('football'),
    });
  },

  // передача внутренней стороной стопы в стену, остановка другой ногой — и передача ею
  'football-wall-pass': (fig, log) => {
    const H = 1.9, T = 2 * H, r = BALL.football, wall = 3.2, { sym, anti } = halves(H), X = 0.13, kz = 0.5, gz = 0.4;
    // правая: передача в 0, левая принимает в 0.95 и передаёт в H; дальше — отражение
    const take = 0.95, kickAt = [-X + 0.055, 0.115, kz - r - 0.054], takeAt = [-X + 0.055, 0.12, gz - r - 0.057];
    const right = [
      { on: 0.42, off: 1.25, x: -0.15, z: 0.2, h: -14, land: -10, rise: 0.12, lift: 26, swing: [{ k: 0.5, up: 0.06 }] },
      { on: 1.5, off: H + 0.5, x: -0.13, z: 0.44, h: -6, land: 8, rise: 0.12, lift: 6, swing: [{ k: 0.35, up: 0.07, h: -40, pitch: -10 }, { k: 0.61, at: takeAt, h: -72, pitch: 8, pole: 6 }, { k: 0.72, at: [takeAt[0], 0.125, takeAt[2] - 0.03], h: -72, pitch: 7, pole: 6 }] },
      { on: H + 1.2, off: H + 1.45, x: -0.17, z: 0.1, h: -24, land: -14, flat: 0.08, rise: 0.12, lift: 30, swing: [{ k: 0.34, at: [-0.17, 0.27, -0.16], h: -42, pitch: -34 }, { k: 0.4286 + 0.1, at: kickAt, h: -76, pitch: 6, pole: 8 }, { k: 0.68, at: [-X + 0.075, 0.2, kz + 0.1], h: -66, pitch: 4, pole: 8 }] },
    ];
    right[2].swing[1].k = 0.45 / (0.45 + 0.42);
    const hx = anti([[0, 0.06], [0.3, 0.03], [0.6, -0.06], [0.95, -0.075], [1.2, -0.03], [1.5, -0.045]]), hy = sym([[0, 0.835], [0.35, 0.855], [0.75, 0.835], [0.95, 0.825], [1.25, 0.85], [1.55, 0.835]]), hz = sym([[0, 0.28], [0.35, 0.25], [0.55, 0.19], [0.8, 0.09], [1.0, 0.06], [1.3, 0.13], [1.6, 0.24]]);
    const turn = anti([[0, -4], [0.3, 10], [0.7, 6], [0.95, 9], [1.3, 0], [1.62, 14]]), pit = sym([[0, 9], [0.4, 8], [0.95, 9], [1.4, 11], [1.65, 6]]), arm = anti([[0, 1], [0.5, 0.2], [0.95, -0.45], [1.3, -0.3], [1.65, 0.75]]);
    let way;
    return player(fig, log, {
      total: T, r, start: (b) => { b.fingers.r = b.fingers.l = SOFT; },
      hips: (t) => V(hx(t), hy(t), hz(t) - 0.06),
      posture(t, b) {
        const y = turn(t), p = pit(t);
        b.yaw = 0; b.pitch = p; b.pelvis = { rotation: y, side_bend: hx(t) * -45 }; b.spine = { flexion: 1.5, rotation: -y * 0.3, side_bend: hx(t) * 9 };
        if (way) look(b, way.at(((t % T) + T) % T), { up: 25, down: 34, share: 0.85 }); else b.neck = { flexion: 6 };
      },
      feet: { r: right, l: mirrored(right, H) },
      arms(t, b) { for (const [s, k] of [['r', 1], ['l', -1]]) { const a = arm(t) * k; b.setArm(s, { flexion: -4 - 20 * a, abduction: 24 + 4 * a, rotation: -14, elbow: 46 - 6 * a, supination: -80, hand: 4, deviation: 0, protraction: 0, elevation: 0 }); } },
      ball() {
        const half = (k, t0) => {
          const zw = wall - r, p = V(-X * k, r, kz), q = V(X * k, r, gz), tw = t0 + 0.36, w = V(-0.02 * k, r, zw), go = roll(t0, p, tw, w, 0.86), back = roll(tw, w, t0 + take, q, 0.72), out = roll(t0 + take, q, t0 + H, V(X * k, r, kz), 0.6);
          return [go, back, out];
        }, parts = [...half(1, 0), ...half(-1, H)];
        log(`скорость мяча: к стене ${parts[0].v0.length().toFixed(1)}, от стены ${parts[1].v0.length().toFixed(1)}, при приёме ${parts[1].v1.length().toFixed(1)} м/с`);
        // мяч катится: поворот — по скорости
        const vel = (t) => { const p = parts.find((s) => t >= s.from && t <= s.to), d = 1e-3, a = Math.max(p.from, t - d), c = Math.min(p.to, t + d); return p.at(c).sub(p.at(a)).divideScalar(c - a); };
        way = ballWay(parts, T, { turn: (t) => { const v = vel(t); return V(v.z / r, 0, -v.x / r); } });
        return way;
      },
      levels: { abductors: 1, quadriceps: 0.9, iliacus: 0.6, psoas_major: 0.6, abs: 0.5, obliques: 0.4, gluteal: 0.5, calves: 0.5, hamstring: 0.4 },
      gear: (f, tracks) => [...ballGear('football')(f, tracks), { kind: 'wall', z: wall, width: 2.2, height: 1.5 }],
    });
  },

  // удар правой, перевод перед собой, удар левой, перевод обратно; взгляд вперёд
  'basketball-dribble': (fig, log) => {
    const f = 1 / 30, D = 19 * f, H = 2 * D, T = 2 * H, r = BALL.basketball, { sym, anti } = halves(H), rel = 11 * f, floor = 14 * f, last = 9 * f;
    const X = 0.35, z = 0.37, y = 0.68, side = V(-X, y, z), low = V(-X - 0.01, r, z + 0.05), cross = V(-0.27, y - 0.02, z + 0.02), mid = V(0, r, z + 0.1);
    const lean = anti([[0, -0.5], [0.3, -1], [0.78, -0.92], [1.06, -0.05]]), dip = sym([[0, 0], [0.2, 1], [0.45, 0.1], [D, 0], [D + 0.2, 1], [D + 0.45, 0.1]]);
    let parts, hands;
    const build = () => {
      const half = (k, t) => {
        const m = (v) => (k > 0 ? v.clone() : flip(v)), next = m(flip(side)), a = flight(t + rel, m(side), t + floor, m(low)), b = flight(t + floor, m(low), t + D, m(side)), c = flight(t + D + rel, m(cross), t + D + floor, m(mid)), d = flight(t + D + floor, m(mid), t + H, next);
        return { a, b, c, d, m, t };
      }, one = half(1, 0), two = half(-1, H);
      for (const [h, was] of [[one, two], [two, one]]) {
        h.first = carry(h.t, h.m(side), was.d.v1, h.t + rel, h.m(side), h.a.v0, [[h.t + 0.17, h.m(V(-X - 0.03, y + 0.1, z))]]);
        h.second = carry(h.t + D, h.m(side), h.b.v1, h.t + D + rel, h.m(cross), h.c.v0, [[h.t + D + 0.17, h.m(V(-X - 0.04, y + 0.1, z - 0.01))]]);
      }
      parts = [one, two].flatMap((h) => [h.first, h.a, h.b, h.second, h.c, h.d]);
      // кисть: пока мяч у руки — на нём, потом провожает его и ждёт; пальцы отпускают мяч чуть раньше, чем он набрал скорость
      const free = (from, to, via) => { const p = partAt(parts, from), q = partAt(parts, to + 1e-6) ?? parts[0]; return carry(from, p.at(from), speedAt(p, from).multiplyScalar(0.45), to, q.at(to), speedAt(q, to + 1e-6).multiplyScalar(0.6), via); };
      const g = one, p1 = free(last, D, [[last + 0.13, V(-X, y + 0.01, z - 0.02)]]);
      const p = partAt(parts, D + last), wait = carry(D + last, p.at(D + last), speedAt(p, D + last).multiplyScalar(0.45), T, side, g.first.v0.clone().multiplyScalar(0.4), [[D + last + 0.14, V(-0.23, y + 0.03, z - 0.01)], [D + last + 0.55, V(-0.33, y + 0.14, z - 0.08)], [T - 0.26, V(-0.36, y + 0.07, z - 0.05)]]);
      hands = [g.first, p1, g.second, wait].map((q, i) => ({ q, from: [0, last, D, D + last][i], to: [last, D, D + last, T][i] }));
    };
    build();
    const palm = calm([[0, [0.3, -1, 0.02]], [0.17, [0.12, -1, 0.05]], [last, [0, -1, 0.05]], [D, [0.08, -1, 0]], [D + 0.17, [0.35, -0.95, 0]], [D + last, [0.62, -0.85, 0.1]], [D + last + 0.16, [0.6, -0.8, 0.1]], [H + 0.1, [0.5, -0.9, 0.05]], [T - 0.25, [0.45, -0.9, 0]]], T);
    const fingers = V(0.12, 0, 1), hand = onSphere(fig, r, {}, log);
    return player(fig, log, {
      total: T, r, body: { grip: hand.grip, offset: hand.offset },
      hips: (t) => V(0.045 * lean(t), 0.735 - 0.022 * dip(t), -0.13),
      posture(t, b) {
        b.yaw = 0; b.pitch = 27 + 2 * dip(t); b.pelvis = { rotation: 5 * -lean(t), side_bend: -3 * lean(t) }; b.spine = { flexion: 2.4, rotation: -1.4 * lean(t), side_bend: 0.3 * lean(t) };
        look(b, V(0.1 * lean(t), 1.35, 3), { up: 44 });
      },
      feet: planted(T, 0.25, 0.06, 14),
      arms(t, b) {
        for (const s of ['r', 'l']) {
          const u = (((t + (s === 'r' ? 0 : H)) % T) + T) % T, h = hands.find((k) => u >= k.from && u <= k.to), c = h.q.at(u), [along, n] = facingHand(s, V(...palm(u)), fingers);
          // свободная рука — спокойно согнута перед собой; к мячу она подходит и от мяча уходит плавно
          const k = 1 - bump(u, D + last, D + last + 0.36, T - 0.42, T - 0.03), F = free(b, s, { flexion: 34, abduction: 26, rotation: -14, elbow: 58, supination: -150, hand: -6, deviation: 0, protraction: 6, elevation: 0 });
          if (k <= 0) { b.arm[s] = F; if (b.memory) delete b.memory[s]; continue; }
          b.arm[s] = { ...F };
          reachHold(b, s, s === 'r' ? c : flip(c), along, n, s === 'r' ? V(-0.6, -0.3, -0.75) : V(0.6, -0.3, -0.75), { wrist: -8 });
          mixArm(b, s, F, armOf(b, s), k);
        }
      },
      ball: () => (ballWay(parts, T, { turn: (t) => { const u = t % D; return V(u > last && u < D ? -7 : 0, 0, 0); } })),
      levels: { forearm: 1, front_deltoids: 0.8, triceps: 0.6, biceps: 0.5, quadriceps: 0.6, gluteal: 0.5, abs: 0.35 },
      gear: ballGear('basketball'),
    });
  },

  // передача сверху: мяч ложится в «корзинку» из пальцев, ноги и руки выталкивают его в стену
  'volleyball-set': (fig, log) => {
    const T = 0.9, hold = 0.2, tw = 0.5, r = BALL.volleyball, wall = 1.62, catchAt = V(0, 1.9, 0.2), freeAt = V(0, 2.0, 0.28);
    const [out, back] = offWall(hold, freeAt, T, catchAt, wall - r, ((wall - r - catchAt.z) / (wall - r - freeAt.z)) * (0.3 / 0.4));
    const rest = carry(0, catchAt, back.v1, hold, freeAt, out.v0), parts = [rest, out, back];
    log(`мяч о стену на ${out.to.toFixed(3)} с (нужно ${tw}) на высоте ${(out.at(out.to).y * 100).toFixed(0)} см, скорости ${out.v0.length().toFixed(1)} и ${back.v0.length().toFixed(1)} м/с`);
    const wait = carry(hold, freeAt, out.v0.clone().multiplyScalar(0.2), T, catchAt, back.v1.clone().multiplyScalar(0.15), [[hold + 0.1, V(0, 1.99, 0.3)], [T - 0.2, V(0, 1.93, 0.21)]]);
    const up = round3([[0, 0.818], [0.06, 0.812], [hold, 0.862], [0.32, 0.866], [0.62, 0.83]], T), fwd = round3([[0, -0.045], [hold, -0.02], [0.35, -0.015], [0.65, -0.04]], T);
    const hand = onSphere(fig, r, { spread: [-15, -5, 5, 16] }, log);
    return player(fig, log, {
      total: T, fps: 30, r, body: { grip: hand.grip, offset: hand.offset },
      hips: (t) => V(0, up(t), fwd(t)),
      posture(t, b) { b.yaw = 0; b.pitch = 5; b.spine = { flexion: [-1, -1, -1, -2, -2] }; look(b, V(0, 2.2, 0.9), { up: 40 }); },
      feet: planted(T, 0.17, 0.16, 8, { zl: 0.0 }),
      arms(t, b) {
        const u = ((t % T) + T) % T, c = u <= hold ? rest.at(u) : wait.at(u), open = ease(u, 0.02, hold + 0.05) * (1 - ease(u, 0.45, 0.8));
        for (const s of ['r', 'l']) {
          // ладони сзади-снизу по бокам мяча, большие пальцы смотрят к лицу
          const [along, n] = facingHand(s, V(0.62, 0.42 + 0.1 * open, 0.62), V(0.25, 1, -0.1 + 0.3 * open)), side = (v) => (s === 'r' ? v : flip(v));
          b.arm[s].protraction = 4 + 6 * open; b.arm[s].elevation = 10 + 6 * open;
          holdAt(b, s, c, along, n, side(V(-0.8, -0.45, 0.35)));
        }
      },
      ball: () => ballWay(parts, T, { turn: (t) => V(t > hold ? -3 : 0, 0, 0) }),
      levels: { front_deltoids: 1, triceps: 0.9, forearm: 0.8, quadriceps: 0.6, calves: 0.5, gluteal: 0.4, trapezius: 0.35 },
      gear: (f, tracks) => [...ballGear('volleyball')(f, tracks), { kind: 'wall', z: wall, width: 1.6, height: 3 }],
    });
  },

  // приём снизу: руки прямые и сложены вместе, мяч отскакивает от предплечий, толчок дают ноги
  'volleyball-bump': (fig, log) => {
    const T = 29 / 30, hold = 1 / 30, r = BALL.volleyball, wall = 1.95;
    const up = round3([[0, 0.765], [0.1, 0.79], [0.28, 0.815], [0.6, 0.79], [0.88, 0.75]], T), fwd = round3([[0, -0.08], [0.15, -0.05], [0.35, -0.045], [0.8, -0.1]], T), lift = round3([[0, 37], [0.1, 32], [0.28, 27], [0.6, 40], [0.9, 43]], T);
    const C = clasp(fig, { yaw: 20 });
    return player(fig, log, {
      total: T, r, start: (b) => { b.fingers.r = C.r.fingers; b.fingers.l = C.l.fingers; },
      hips: (t) => V(0, up(t), fwd(t)),
      posture(t, b) { b.yaw = 0; b.pitch = 20; b.spine = { flexion: 2 }; look(b, V(0, 1.3, 1.6), { up: 38 }); },
      feet: planted(T, 0.24, 0.2, 10, { zl: 0.02 }),
      arms(t, b) {
        const a = lift(t) * Math.PI / 180, d = V(0, -Math.sin(a), Math.cos(a)), n = V(0, Math.cos(a), Math.sin(a));
        for (const s of ['r', 'l']) { b.arm[s].protraction = 14; b.arm[s].elevation = 2; }
        // прямые руки: кисти сложены на такой дальности, что локти почти разогнуты
        const sh = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), turn = (v) => V(v.x, 0, 0).addScaledVector(n, v.y).addScaledVector(d, v.z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), n, d));
        const wr = (k) => sh.clone().addScaledVector(d, k).add(turn(C.r.p)), arm = b.joint('upper_arm_r');
        let k = 0.5; for (let i = 0; i < 20; i++) k += 0.496 - wr(k).distanceTo(arm);
        for (const s of ['r', 'l']) {
          wristTo(b, s, sh.clone().addScaledVector(d, k).add(turn(C[s].p)), q.clone().multiply(C[s].q), s === 'r' ? V(-0.5, -1, 0) : V(0.5, -1, 0));
        }
      },
      ball({ b, pose }) {
        const spot = (t) => { pose(t); pose(t); const a = lift(t) * Math.PI / 180, n = V(0, Math.cos(a), Math.sin(a)), P = b.surface(b.patch('fore', /^(forearm|radius)(_ease\d)?_[rl]/)), w = b.joint('hand_r').add(b.joint('hand_l')).multiplyScalar(0.5), e = b.joint('forearm_r').add(b.joint('forearm_l')).multiplyScalar(0.5); return onSkin(P, w.lerp(e, 0.5), n, r, 0.004); };
        const a = spot(0), c = spot(hold), zw = wall - r, [out, back] = offWall(hold, c, T, a, zw, ((zw - a.z) / (zw - c.z)) * (0.4 / (T - hold - 0.4)));
        log(`мяч на предплечьях на ${(a.y * 100).toFixed(0)} см, о стену на ${out.to.toFixed(3)} с на высоте ${(out.at(out.to).y * 100).toFixed(0)} см`);
        return ballWay([roll(0, a, hold, c), out, back], T, { turn: (t) => V(t > hold ? -4 : 0, 0, 0) });
      },
      levels: { quadriceps: 1, front_deltoids: 0.8, forearm: 0.7, gluteal: 0.7, abs: 0.4, calves: 0.4, chest: 0.35 },
      gear: (f, tracks) => [...ballGear('volleyball')(f, tracks), { kind: 'wall', z: wall, width: 1.7, height: 2.3 }],
    });
  },

  // по две стопы в каждую ячейку: шаг-шаг — и в следующую; едет лестница, человек остаётся перед зрителем
  'agility-ladder': (fig, log) => {
    const cell = 0.42, beat = 0.2, n = 5, T = n * 2 * beat, v = cell / (2 * beat), TOP = 0.012, P = 2 * beat, w = (t, at) => Math.cos((2 * Math.PI * (t - at)) / P);
    const steps = (x, h, from) => Array.from({ length: n }, (_, i) => ({ on: from + i * P, off: from + i * P + 0.235, x, z: 0.245 + i * cell, h, land: -20, flat: 0.08, keep: 9, rise: 0.12, lift: 30, drop: 0.6, swing: [{ k: 0.5, up: 0.085, pitch: -20 }] }));
    return player(fig, log, {
      total: T, fps: 60, ground: TOP, advance: V(0, 0, v * T), cam: (t) => V(0, 0, v * t),
      start: (b) => { b.fingers.r = b.fingers.l = FIST; },
      hips: (t) => V(-0.012 * w(t, 0.11), 0.832 + TOP + 0.007 * Math.cos((2 * Math.PI * (t - 0.02)) / beat), v * t + 0.05),
      posture(t, b) {
        const k = w(t, 0.33); // правая нога вынесена вперёд
        b.yaw = 0; b.pitch = 9; b.pelvis = { rotation: 5 * k, side_bend: 2 * w(t, 0.11) }; b.spine = { flexion: 1.6, rotation: -2.1 * k }; b.neck = { flexion: -3.5, rotation: 1.7 * k };
      },
      feet: { r: steps(-0.08, -4, 0), l: steps(0.08, 4, beat) },
      arms(t, b) { for (const [s, at] of [['r', 0.13], ['l', 0.33]]) { const k = w(t, at); b.setArm(s, { flexion: -12 + 26 * k, abduction: 13, rotation: -18, elbow: 92 + 8 * k, supination: -86, hand: 0, deviation: 0, protraction: 4 * k, elevation: -2 }); } },
      tracks: (t) => ({ way: turned(v * t, v * T) }),
      levels: { calves: 1, soleus: 0.9, quadriceps: 0.9, tibialis_anterior: 0.5, iliacus: 0.6, psoas_major: 0.6, gluteal: 0.45, hamstring: 0.45, abs: 0.3 },
      gear: () => [{ kind: 'gamefield', axis: 'z', length: 2.7, width: 0.95, top: TOP, loop: v * T, ladder: { cell, width: 0.5 } }],
    });
  },

  // змейка между фишками: внутренней стороной стопы — на другую сторону, внешней стороной другой стопы — ещё дальше
  'football-dribble': (fig, log) => {
    const H = 0.9, T = 2 * H, v = 5 / 3, r = BALL.football, TOP = 0.012, lead = 0.37, { sym, anti } = halves(H), f = 1 / 30, inT = 17 * f, outT = 26 * f;
    const at = (t, x) => V(x, r + TOP, v * t + lead), bx = -0.3, ox = -0.1;
    const hx = (t) => -0.235 * Math.cos((2 * Math.PI * (t - 0.66)) / T), slope = (t) => (0.235 * 2 * Math.PI / T) * Math.sin((2 * Math.PI * (t - 0.66)) / T), go = (t) => Math.atan2(slope(t), v) * 180 / Math.PI;
    const pts = [[outT - H, at(outT - H, -ox)], [inT, at(inT, bx)], [outT, at(outT, ox)], [inT + H, at(inT + H, -bx)], [outT + H, at(outT + H, -ox)]];
    const parts = pts.slice(1).map(([t1, p1], i) => roll(pts[i][0], pts[i][1], t1, p1, 0.8));
    // куда мяч уходит после касания: стопа стоит с противоположной стороны
    const push = (i, gap, u) => { u.normalize(); return { u, toe: pts[i][1].clone().addScaledVector(u, -(r + gap)) }; };
    const A = push(1, 0.028, V(0.8, 0, 0.6)), B = push(2, 0.03, V(0.72, 0, 0.7)), foot = (toe, h, y) => { const a = (h * Math.PI) / 180; return [toe.x - 0.115 * Math.sin(a), y + TOP, toe.z - 0.115 * Math.cos(a)]; };
    log(`толчок: внутренней стороной ${A.u.toArray().map((k) => k.toFixed(2)).join(' ')}, внешней ${B.u.toArray().map((k) => k.toFixed(2)).join(' ')}; мяч едет ${parts.map((p) => p.v0.length().toFixed(1)).join(' ')} м/с`);
    const S = 0.3, st = 0.27, jog = (more = []) => [{ k: 0.28, thigh: -2, knee: 72, pitch: -58 }, { k: 0.6, thigh: 30, knee: 68, pitch: -20 }, ...more];
    // правая: шаг в 0, 0.6 (перед ним — касание внутренней стороной) и 1.2; касание внешней — перед шагом в 0 (левая делает то же на полкруга раньше)
    const kIn = (inT - st) / (2 * S - st), kOut = (outT + H - (1.2 + st)) / (2 * S - st);
    const outAt = foot(V(-B.toe.x, 0, B.toe.z + v * H), 14, 0.105);
    const right = [
      { on: 0, off: st, x: 0.2, z: 0.25, h: go(0.1), swing: jog([{ k: kIn, at: foot(A.toe, -16, 0.1), h: -16, pitch: -6 }]) },
      { on: 0.6, off: 0.6 + st, x: A.toe.x + 0.015, z: v * 0.6 + 0.235, h: -6, swing: jog() },
      { on: 1.2, off: 1.2 + st, x: 0.02, z: v * 1.2 + 0.25, h: go(1.3), swing: jog([{ k: kOut, at: outAt, h: 14, pitch: -8 }]) },
    ].map((s) => ({ land: -8, flat: 0.07, rise: 0.15, lift: 34, drop: 0.5, ...s }));
    const wv = (t, a) => Math.cos((2 * Math.PI * (t - a)) / (2 * S));
    let way;
    return player(fig, log, {
      total: T, fps: 60, r, ground: TOP, advance: V(0, 0, v * T), cam: (t) => V(0, 0, v * t), start: (b) => { b.fingers.r = b.fingers.l = SOFT; },
      hips: (t) => V(hx(t), 0.836 + TOP + 0.016 * Math.cos((2 * Math.PI * (t + 0.02)) / S), v * t),
      posture(t, b) {
        const k = wv(t, -0.06), g = go(t);
        b.yaw = g * 0.8; b.pitch = 10; b.roll = 0; b.pelvis = { rotation: 6 * k, side_bend: 2.5 * wv(t, 0.13) - hx(t) * 14 }; b.spine = { flexion: 1.8, rotation: -2.6 * k };
        look(b, V(hx(t + 0.6) * 0.5, 0.75, v * t + 2.6), { share: 0.9 });
      },
      feet: { r: right, l: mirrored(right, H, v * T) },
      arms(t, b) { for (const [s, a] of [['r', 0.24], ['l', -0.06]]) { const k = wv(t, a); b.setArm(s, { flexion: -12 + 22 * k, abduction: 24, rotation: -16, elbow: 72 + 8 * k, supination: -82, hand: 3, deviation: 0, protraction: 3 * k, elevation: 0 }); } },
      ball() {
        const vel = (t) => { const u = t > outT + H ? t - T : t, p = parts.find((s) => u >= s.from - 1e-9 && u <= s.to + 1e-9); return speedAt(p, u); };
        way = ballWay(parts, T, { turn: (t) => { const s = vel(t); return V(s.z / r, 0, -s.x / r); } });
        // мяч уезжает вместе с человеком: за круг — на целый круг вперёд
        const near = way.at; way.at = (t) => { const c = Math.floor((t - (outT - H)) / T); return near(t - c * T).add(V(0, 0, c * v * T)); };
        way.track = (t, c) => { const p = way.at(t).sub(c), q = way.turned(t); return [...p.toArray().map((x) => Math.round(x * 1e4) / 1e4), ...q.toArray().map((x) => Math.round(x * 1e5) / 1e5)]; };
        return way;
      },
      tracks: (t) => ({ way: turned(v * t, v * T) }),
      levels: { quadriceps: 1, calves: 0.9, soleus: 0.8, hamstring: 0.6, gluteal: 0.6, abductors: 0.6, iliacus: 0.5, psoas_major: 0.5, tibialis_anterior: 0.5, abs: 0.3 },
      gear: (_, tracks) => [...ballGear('football')(_, tracks), { kind: 'gamefield', axis: 'z', length: 2.8, width: 1.4, top: TOP, loop: v * T, dash: 0.5, cones: [[1.2, 0], [1.2 + v * H, 0]] }],
    });
  },

  // ведение, два шага, прыжок с левой и бросок правой; мяч падает сквозь сетку в руки, и человек отходит назад
  'basketball-layup': (fig, log) => {
    const f = 1 / 30, T = 5.6, r = BALL.basketball, ring = 0.3, HIGH = 3.05, off = 45 * f, on = 62 * f, shot = 54 * f, through = shot + 21 * f, take = 93 * f, push = 0.3, floor = 0.45, back = 0.7;
    const hand = onSphere(fig, r, {}, log);
    // таз: разбег, взлёт с левой ноги, полёт по параболе, приземление на две, отход спиной вперёд
    const air = on - off, y0 = 0.885, y1 = 0.875, v0 = (y1 - y0) / air + G * air / 2, zOff = -0.98, zOn = -0.36, vz = (zOn - zOff) / air;
    const run = clamped([[0, -2.72], [0.45, -2.7], [0.8, -2.3], [1.1, -1.72], [off, zOff]], 0, vz), land = clamped([[on, zOn], [on + 0.25, -0.22], [2.7, -0.24], [take, -0.26], [3.3, -0.31], [3.55, -0.45], [3.87, -0.81], [4.17, -1.18], [4.48, -1.58], [4.78, -1.98], [5.08, -2.35], [5.36, -2.62], [T, -2.72]], vz, 0);
    const low = clamped([[0, 0.8], [0.3, 0.775], [0.7, 0.82], [0.95, 0.835], [1.17, 0.8], [1.33, 0.785], [off, y0]], 0, v0), rest = clamped([[on, y1], [on + 0.2, 0.755], [on + 0.55, 0.845], [take, 0.83], [take + 0.25, 0.81], [3.7, 0.845], [4.4, 0.845], [5.1, 0.83], [T, 0.8]], v0 - G * air, 0);
    const hz = (t) => (t <= off ? run(t) : t < on ? zOff + vz * (t - off) : land(t)), hy = (t) => (t <= off ? low(t) : t < on ? y0 + v0 * (t - off) - G * (t - off) ** 2 / 2 : rest(t));
    const m = (t) => ((t % T) + T) % T, chest = (t) => V(0, hy(m(t)) + 0.27, hz(m(t)) + 0.5);
    // мяч: удар об пол правой, взят двумя руками, вынос над головой, бросок, сквозь кольцо, ловля, у груди
    const pushAt = V(-0.24, 0.82, -2.36), bounce = V(-0.25, r, -2.24), up = V(-0.2, 0.86, -1.98), shotAt = V(-0.17, hy(shot) + 1.17, hz(shot) + 0.16), goal = V(0, HIGH, ring), net = V(0, HIGH - 0.45, ring), catchAt = V(0, 1.12, hz(take) + 0.48);
    const a = flight(push, pushAt, floor, bounce), c = flight(floor, bounce, back, up), d = flight(shot, shotAt, through, goal), slow = through + 5 * f, w = roll(through, goal, slow, net, 0.5), e = flight(slow, net, take, catchAt);
    const hold = carry(back, up, c.v1, shot, shotAt, d.v0, [[0.95, V(-0.08, 1.02, hz(0.95) + 0.5)], [1.25, V(-0.08, 1.14, hz(1.25) + 0.48)], [1.5, V(-0.14, 1.58, hz(1.5) + 0.36)], [1.68, V(-0.18, hy(1.68) + 0.98, hz(1.68) + 0.2)]]);
    const keep = carry(take, catchAt, e.v1.clone().multiplyScalar(0.6), T + push, pushAt, a.v0, [[take + 0.12, V(0, 1.03, hz(take) + 0.46)], ...[3.4, 3.6, 3.8, 4, 4.2, 4.4, 4.6, 4.8, 5, 5.2].map((t) => [t, chest(t)]), [5.45, V(-0.1, 1.08, hz(5.45) + 0.4)], [5.72, V(-0.23, 1.06, -2.38)]]);
    log(`бросок: ${d.v0.length().toFixed(1)} м/с, вершина ${(d.top * 100).toFixed(0)} см, в кольце ${d.v1.length().toFixed(1)} м/с; в руки ${e.v0.length().toFixed(1)}–${e.v1.length().toFixed(1)} м/с; взлёт ${v0.toFixed(1)} м/с, таз до ${(hy((off + on) / 2) * 100).toFixed(0)} см`);
    const parts = [a, c, hold, d, w, e, keep];
    // куда смотрят ладонь и пальцы правой: сверху — на ведении, сзади-снизу — на броске, сбоку-сзади — когда мяч в двух руках; у левой — почти всегда сбоку
    const two = [[0.95, 0.06, 0.26], [0.1, 0.22, 0.97]];
    const dirs = (list) => { const p = calm(list.map(([t, x]) => [t, x[0]]), T), g = calm(list.map(([t, x]) => [t, x[1]]), T); return (t) => [V(...p(t)), V(...g(t))]; };
    const R = dirs([[0.12, [[0.1, -1, 0.1], [0.15, 0, 1]]], [0.5, [[0.1, -1, 0.1], [0.15, 0, 1]]], [0.72, [[0.45, -0.75, 0.2], [0.1, 0.2, 1]]], [0.98, two], [1.25, two], [1.6, [[0.25, 0.6, 0.75], [0.1, 0.9, -0.3]]], [shot, [[0.08, 0.55, 0.83], [0.05, 0.95, -0.2]]], [shot + 0.2, [[0.05, -0.2, 1], [0, 1, 0.2]]], [2.6, [[0.75, 0.6, 0.2], [0.1, 0.1, 1]]], [take, [[0.72, 0.62, 0.3], [0.1, 0.2, 1]]], [3.45, two], [5.0, two], [5.4, [[0.6, -0.5, 0.5], [0.1, 0.4, 0.9]]]]);
    const L = dirs([[0, [[0.6, -0.3, 0.6], [0.1, 0.3, 0.9]]], [0.7, [[0.8, 0.2, 0.4], [0.1, 0.4, 0.9]]], [0.98, two], [1.25, two], [1.62, [[0.95, 0.1, 0.15], [0, 0.95, 0.3]]], [2.6, [[0.75, 0.6, 0.2], [0.1, 0.1, 1]]], [take, [[0.72, 0.62, 0.3], [0.1, 0.2, 1]]], [3.45, two], [5.3, two]]);
    // насколько кисть на мяче: 1 — держит
    const onR = (t) => Math.max(1 - ease(t, push + 0.01, push + 0.12), Math.min(ease(t, back - 0.14, back - 0.005), 1 - ease(t, shot + 0.04, shot + 0.62)), ease(t, take - 0.26, take - 0.01));
    const onL = (t) => Math.max(Math.min(ease(t, back - 0.02, back + 0.2), 1 - ease(t, 1.56, 1.96)), Math.min(ease(t, take - 0.26, take - 0.01), 1 - ease(t, 5.24, 5.5)));
    const step = (on, off, x, z, h, more = {}) => ({ on, off, x, z, h, land: -14, flat: 0.09, rise: 0.15, lift: 32, ...more });
    const jog = [{ k: 0.35, up: 0.1, pitch: -30 }, { k: 0.7, up: 0.08, pitch: -6 }], quiet = [{ k: 0.5, up: 0.06 }], hop = [{ k: 0.4, thigh: 34, knee: 48, pitch: -26 }, { k: 0.75, thigh: 24, knee: 34, pitch: -20 }];
    let way;
    return player(fig, log, {
      total: T, from: shot - 2 * f, r, body: { grip: hand.grip, offset: hand.offset },
      hips: (t) => { const u = m(t); return V(0.02 * bump(u, 0.9, 1.2, 1.4, 1.8), hy(u), hz(u)); },
      posture(t, b) {
        const u = m(t), fl = bump(u, 1.3, 1.62, 1.9, 2.1), go = bump(u, 0.5, 0.85, 1.25, 1.5), bk = bump(u, 3.4, 3.8, 4.6, 5), dr = 1 - ease(u, 0.6, 0.9) + ease(u, 5.0, 5.5);
        b.yaw = 0; b.pitch = 6 + 8 * go + 9 * dr - 4 * fl + 7 * bump(u, 2.02, 2.25, 2.5, 2.9) + 4 * bk; b.pelvis = { rotation: 8 * fl, side_bend: -4 * fl }; b.spine = { flexion: 1.4 - 2.2 * fl + dr, rotation: -0.4 * fl, side_bend: 1.6 * fl };
        const eye = V(0, lerp(1.5, HIGH + 0.1, ease(u, 0.8, 1.4)) - 1.7 * ease(u, 2.6, 3.4), ring + 0.2);
        look(b, eye, { up: 46 });
      },
      feet: {
        l: [step(1.17, off, 0.09, -1.17, 2, { land: 12, lift: 46, rise: 0.17, swing: [{ k: 0.35, thigh: -6, knee: 18, pitch: -50 }, { k: 0.75, thigh: 12, knee: 24, pitch: -30 }] }), step(on, 3.62, 0.15, -0.12, 8, { land: -30, lift: 10, swing: quiet }), step(3.87, 4.24, 0.12, -0.95, 6, { land: -22, lift: 8, swing: quiet }), step(4.48, 4.85, 0.13, -1.75, 6, { land: -22, lift: 8, swing: quiet }), step(5.08, T + 0.88, 0.17, -2.48, 8, { land: -20, lift: 36, swing: jog })],
        r: [step(0.82, 1.08, -0.09, -1.85, -2, { land: 8, lift: 36, swing: [{ k: 0.25, thigh: 2, knee: 70, pitch: -44 }, { k: 0.5, thigh: 80, knee: 98, pitch: -14 }, { k: 0.66, thigh: 74, knee: 92, pitch: -18 }, { k: 0.86, thigh: 30, knee: 42, pitch: -22 }] }), step(on, 3.3, -0.15, -0.1, -8, { land: -30, lift: 10, swing: quiet }), step(3.55, 3.92, -0.12, -0.55, -6, { land: -22, lift: 8, swing: quiet }), step(4.17, 4.54, -0.13, -1.35, -6, { land: -22, lift: 8, swing: quiet }), step(4.78, 5.14, -0.13, -2.12, -6, { land: -22, lift: 8, swing: quiet }), step(5.36, T + 0.5, -0.17, -2.64, -10, { land: -20, lift: 32, swing: jog })],
      },
      arms(t, b) {
        const u = m(t), c = way.at(u), idle = bump(u, 1.75, 1.95, 2.35, 2.75);
        for (const s of ['r', 'l']) {
          const k = Math.min(1, (s === 'r' ? onR : onL)(u)), side = (v) => (s === 'r' ? v : flip(v)), over = bump(u, 1.3, 1.62, 1.85, 2.2);
          b.arm[s].protraction = 5; b.arm[s].elevation = s === 'r' ? 14 * over : 5 * over;
          // свободная рука: на ведении — перед собой, после броска опускается через сторону
          const F = free(b, s, s === 'r' ? { flexion: 34 + 100 * bump(u, 1.6, 1.8, 2.0, 2.6) + 8 * idle, abduction: 18, rotation: -16, elbow: 62 - 26 * bump(u, 1.7, 1.85, 2.05, 2.6), supination: -110, hand: 18, deviation: 0, protraction: 6, elevation: 0 } : { flexion: 30 + 26 * idle + 40 * bump(u, 1.4, 1.7, 1.9, 2.5), abduction: 24 + 14 * idle, rotation: -20, elbow: 68, supination: -84, hand: 4, deviation: 0, protraction: 5, elevation: 0 });
          if (k <= 0) { b.arm[s] = F; if (b.memory) delete b.memory[s]; continue; }
          b.arm[s] = { ...F, protraction: 5, elevation: s === 'r' ? 14 * over : 5 * over };
          const [n, g] = (s === 'r' ? R : L)(u), [along, palm] = facingHand(s, n, g);
          const drop = s === 'r' && u > push && u < back ? V(-0.24, 0.86, lerp(-2.36, -2.0, (u - push) / (back - push))) : u < take && u > take - 0.3 ? catchAt : u > shot && u < shot + 0.6 ? shotAt.clone().add(V(0, hy(u) - hy(shot), hz(u) - hz(shot))) : c;
          reachHold(b, s, drop, along, palm, side(V(-0.75, -0.75 + 0.5 * over, 0.05 + 0.5 * over - 0.5 * bump(u, 5.3, 5.6, 5.7, 6))));
          mixArm(b, s, F, armOf(b, s), k);
        }
      },
      ball: () => (way = ballWay(parts, T, { turn: (t) => (t > shot && t < take ? V(-6, 0, 0) : t > push && t < back ? V(7, 0, 0) : V(0, 0, 0)) })),
      levels: { quadriceps: 1, gluteal: 0.8, calves: 0.9, soleus: 0.8, front_deltoids: 0.8, triceps: 0.6, forearm: 0.5, iliacus: 0.5, psoas_major: 0.5, hamstring: 0.4, abs: 0.35 },
      gear: (_, tracks) => [...ballGear('basketball')(_, tracks), { kind: 'gamehoop', ring, height: HIGH }],
    });
  },

  // форхенд — в стойку — бэкхенд; мяч отскакивает от стены и от пола
  'tennis-wall': (fig, log) => {
    const H = 44 / 30, T = 2 * H, r = BALL.tennis, wall = 4.6, HEAD = 0.425, m = (t) => ((t % T) + T) % T, tw = 0.45, yw = 1.7;
    const { grip, offset } = gripFor(fig, 0.0185, 6);
    // ракетка: turn — куда повёрнута (0 — удар справа, 180 — слева, 115 — стойка), tip — насколько голова выше ручки, °
    const turn = round3([[-0.42, -82], [-0.14, -52], [0, 0], [0.1, 48], [0.27, 150], [0.62, 115], [H - 0.42, 232], [H - 0.14, 226], [H, 180], [H + 0.12, 132], [H + 0.32, 72], [H + 0.66, 112]].map(([t, v]) => [m(t), v]), T);
    const tip = round3([[-0.42, 38], [-0.14, -10], [0, 2], [0.1, 14], [0.27, 32], [0.62, 36], [H - 0.42, 28], [H - 0.14, -8], [H, 2], [H + 0.12, 20], [H + 0.32, 58], [H + 0.66, 36]].map(([t, v]) => [m(t), v]), T);
    const F = V(-0.95, 0.95, 0.44), B = V(0.86, 0.95, 0.52), a = (d) => (d * Math.PI) / 180;
    const head = (t) => { const u = a(turn(t)), p = a(tip(t)); return V(-Math.cos(u) * Math.cos(p), Math.sin(p), Math.sin(u) * Math.cos(p)); }, face = (t) => { const u = a(turn(t)); return V(Math.sin(u), 0, Math.cos(u)); };
    // ладонь в миг удара: середина струн — у мяча
    const gap = r + 0.004, onF = F.clone().addScaledVector(face(0), -gap).addScaledVector(head(0), -HEAD), onB = B.clone().addScaledVector(face(H), gap).addScaledVector(head(H), -HEAD);
    const P = round3([[-0.42, [-0.52, 1.13, -0.22]], [-0.14, [-0.62, 0.86, -0.08]], [0, onF.toArray()], [0.1, [-0.36, 1.08, 0.58]], [0.27, [0.04, 1.4, 0.46]], [0.62, [-0.06, 1.04, 0.46]], [H - 0.42, [0.3, 1.06, 0.22]], [H - 0.14, [0.34, 0.86, 0.26]], [H, onB.toArray()], [H + 0.12, [0.14, 1.14, 0.68]], [H + 0.32, [-0.34, 1.46, 0.52]], [H + 0.66, [-0.08, 1.06, 0.46]]].map(([t, v]) => [m(t), v]), T);
    const yaw = round3([[-0.42, -64], [-0.14, -46], [0, -10], [0.27, 20], [0.62, 0], [H - 0.42, 62], [H - 0.14, 58], [H, 40], [H + 0.32, 14], [H + 0.66, 0]].map(([t, v]) => [m(t), v]), T);
    const hx = round3([[-0.4, -0.06], [0, -0.1], [0.3, -0.06], [0.7, 0], [H - 0.4, 0.05], [H, 0.12], [H + 0.3, 0.07], [H + 0.7, 0]].map(([t, v]) => [m(t), v]), T), hz = round3([[-0.45, -0.09], [0, 0.09], [0.25, 0.1], [0.7, -0.08], [H - 0.45, -0.09], [H, 0.1], [H + 0.25, 0.1], [H + 0.7, -0.08]].map(([t, v]) => [m(t), v]), T), hy = round3([[-0.3, 0.775], [0, 0.8], [0.25, 0.825], [0.7, 0.79], [H - 0.3, 0.775], [H, 0.8], [H + 0.25, 0.825], [H + 0.7, 0.79]].map(([t, v]) => [m(t), v]), T);
    // мяч: до стены, до пола и вверх к следующему удару
    const half = (t0, p, q) => {
      const zw = wall - r, w = V(lerp(p.x, q.x, 0.42), yw, zw), one = flight(t0, p, t0 + tw, w), v = one.v1.y, fall = (v + Math.sqrt(v * v + 2 * G * (yw - r))) / G, rest = H - tw - fall, vz = (zw - q.z) / (fall + 0.62 * rest);
      const d = V(lerp(p.x, q.x, 0.74), r, zw - vz * fall), two = flight(t0 + tw, w, t0 + tw + fall, d), three = flight(t0 + tw + fall, d, t0 + H, q);
      log(`мяч: к стене ${one.v0.length().toFixed(1)} м/с, от стены ${two.v0.length().toFixed(1)}, отскок от пола ${(-three.v0.y / two.v1.y).toFixed(2)} от скорости падения, в ${(d.z * 100).toFixed(0)} см от игрока`);
      return [one, two, three];
    };
    const parts = [...half(0, F, B), ...half(H, B, F.clone())], side = (s, v) => (s === 'r' ? v : flip(v));
    const pivot = (k, c) => (t) => { const u = m(t - c + T / 2) - T / 2; return k * lerp(12, 58, bump(u, -0.72, -0.42, 0.12, 0.55)); };
    const stay = { land: -14, flat: 0.1, rise: 0.14, lift: 30, swing: [{ k: 0.5, up: 0.06 }] };
    let way;
    return player(fig, log, {
      total: T, warm: false, r, body: { grip, offset, slant: 6 }, grips: 'r', fit: [2.7], start: (b) => { b.fingers.l = SOFT; }, // в 2,7 с замах слева: ракетка дальше всего
      hips: (t) => V(hx(t), hy(t), hz(t)),
      posture(t, b) {
        const y = yaw(t), c = bump(m(t + 0.6), 0.2, 0.6, 0.7, 1.1) + bump(m(t + 0.6 - H), 0.2, 0.6, 0.7, 1.1);
        b.yaw = y * 0.55; b.pitch = 13 + 3 * c; b.pelvis = {}; b.spine = { flexion: 2, rotation: (y * 0.45) / 5 };
        if (way) look(b, way.at(m(t)), { up: 24, down: 30, yaw: 66 });
      },
      feet: {
        r: [{ ...stay, on: H - 0.28, off: H + 0.34, x: 0.0, z: 0.42, h: 44, land: 6 }, { ...stay, on: H + 0.62, off: T + H - 0.62, x: -0.28, z: 0.0, h: pivot(-1, 0), keep: 10 }],
        l: [{ ...stay, on: 0.62, off: T - 0.62, x: 0.28, z: 0.0, h: pivot(1, H), keep: 10 }, { ...stay, on: T - 0.28, off: T + 0.34, x: -0.02, z: 0.42, h: -44, land: 6 }],
      },
      arms(t, b) {
        const D = head(t), N = face(t), p = V(...P(t)), u = m(t);
        b.arm.r.protraction = 6; b.arm.r.elevation = 4;
        reachHold(b, 'r', p, D.clone().negate(), N, V(-0.55, -0.8, -0.35 + 0.5 * bump(u, H - 0.6, H - 0.3, H, H + 0.3)), { soft: 1.6, elbow: 30, exact: true });
        // левая: в стойке поддерживает ракетку, на ударе справа идёт вперёд, слева — назад
        const back = bump(u, H - 0.52, H - 0.12, H + 0.25, H + 0.6), fwd = bump(m(t + 0.8), 0.2, 0.42, 0.7, 1.05);
        const A = free(b, 'l', { flexion: 40 + 22 * fwd - 62 * back, abduction: 26 + 16 * fwd + 14 * back, rotation: -18, elbow: 74 - 24 * fwd - 34 * back, supination: -92, hand: 4, deviation: 0, protraction: 5 - 8 * back, elevation: 0 });
        const k = Math.max(bump(u, 0.55, 0.8, H - 0.72, H - 0.5), bump(u, H + 0.6, H + 0.86, T - 0.76, T - 0.52));
        if (k > 0) { b.arm.l = { ...A, protraction: 6, elevation: 0 }; { const g = b.hand('r'), d = g.dir.clone().negate(); reachHold(b, 'l', g.hold.clone().addScaledVector(d, 0.2).addScaledVector(g.palm, 0.012), ...facingHand('l', flip(g.palm.clone().negate()), flip(d.clone().add(V(0, 0.4, 0)))), V(0.5, -0.9, -0.2)); } mixArm(b, 'l', A, armOf(b, 'l'), k); } else { b.arm.l = A; if (b.memory) delete b.memory.l; }
      },
      tracks(t, b) { if (Math.min(Math.abs(t), Math.abs(t - H)) < 1e-6) { const h = b.hand('r'), c = h.hold.clone().addScaledVector(h.dir, -HEAD), q = way.at(t), n = h.palm.clone().multiplyScalar(t ? -1 : 1), d = q.sub(c); log(`удар в ${t.toFixed(2)} с: мяч перед струнами на ${(d.dot(n) * 1000).toFixed(0)} мм, от середины головы ${(d.addScaledVector(n, -d.dot(n)).length() * 1000).toFixed(0)} мм, струны смотрят ${n.toArray().map((v) => v.toFixed(2)).join(' ')}`); } return {}; },
      ball: () => (way = ballWay(parts, T, { turn: (t) => V(t % H < tw ? -30 : 20, 0, 0) })),
      levels: { 'front_deltoids@r': 1, 'back_deltoids@r': 0.7, 'forearm@r': 1, 'chest@r': 0.5, obliques: 0.7, quadriceps: 0.6, calves: 0.5, gluteal: 0.5, 'biceps@r': 0.4, 'triceps@r': 0.4 },
      gear: (_, tracks) => [...ballGear('tennis')(_, tracks), { kind: 'gameracket', head: HEAD, r: 0.0165 }, { kind: 'wall', z: wall, width: 3.2, height: 2.4 }],
    });
  },

  // от линии до линии: выпад с касанием рукой, разворот, рывок; едет площадка, человек остаётся перед зрителем
  'cone-shuttle': (fig, log) => {
    const H = 2.4, T = 2 * H, TOP = 0.012, LINE = 4.57, { sym, anti } = halves(H), m = (t) => ((t % T) + T) % T;
    const hx = anti([[0, -4.11], [0.25, -3.99], [0.56, -3.25], [0.96, -1.5], [1.36, 0.6], [1.6, 1.85], [1.84, 2.95], [2.2, 3.9]]);
    const hy = sym([[0, 0.43], [0.26, 0.63], [0.56, 0.79], [0.85, 0.845], [1.5, 0.85], [1.75, 0.82], [2.0, 0.73], [2.22, 0.56]]), yaw = anti([[0, -50], [0.2, -8], [0.42, 58], [0.62, 86], [1.1, 90], [1.62, 88], [1.92, 74], [2.18, 58]]), lean = sym([[0, 72], [0.26, 40], [0.56, 27], [1.0, 13], [1.6, 4], [1.9, 16], [2.18, 48]]);
    // шаги правой: касание справа, четыре шага к левой линии, опора сзади у левой, три шага обратно
    const run = [{ k: 0.26, thigh: -4, knee: 82, pitch: -62 }, { k: 0.6, thigh: 42, knee: 84, pitch: -20 }, { k: 0.86, thigh: 30, knee: 36, pitch: -6 }], first = [{ k: 0.34, thigh: 24, knee: 92, pitch: -34 }, { k: 0.7, thigh: 46, knee: 74, pitch: -14 }], base = { land: -6, flat: 0.06, rise: 0.12, lift: 40, drop: 0.5, swing: run };
    const at = (t, x, more = {}) => ({ ...base, on: t, off: t + 0.15, x, z: 0.065, h: 88, ...more }), left = (t, x, more = {}) => ({ ...base, on: t + H, off: t + H + 0.15, x: -x, z: -0.065, h: -88, ...more });
    const right = [
      at(0.56, -2.93, { off: 0.7 }), at(0.96, -1.13, { off: 1.085 }), at(1.36, 1.0, { off: 1.48, swing: [run[0], { k: 0.6, thigh: 34, knee: 66, pitch: -14 }] }),
      { ...base, on: 1.84, off: H + 0.42, x: 3.36, keep: 14, z: 0.12, h: (t) => lerp(48, 25, ease(t, 1.95, 2.3)) - 62 * ease(t, H + 0.1, H + 0.4), land: 2, rise: 0.2, lift: 26, swing: first },
      left(0.76, -2.2, { off: 0.87 + H }), left(1.16, -0.08, { off: 1.29 + H }), left(1.58, 2.1, { off: 1.75 + H, swing: [{ k: 0.35, up: 0.14, pitch: -20 }, { k: 0.75, up: 0.1, pitch: 6 }] }),
      { ...base, on: T - 0.2, off: T + 0.26, x: -4.34, z: 0.2, h: -52, land: 14, flat: 0.08, rise: 0.12, lift: 26, swing: first },
    ];
    // рука впереди, когда впереди другая нога: правая стопа встала — правая рука сзади
    const beat = anti([[0.12, 0.2], [0.56, -0.9], [0.76, 1], [0.96, -1], [1.16, 1], [1.36, -1], [1.58, 0.9], [1.86, -0.5], [2.15, -0.1]]), palmQ = (b, s) => handQ(b, s, ...facingHand(s, V(-0.35, -0.72, -0.6), V(-0.6, -0.72, 0.35)));
    return player(fig, log, {
      total: T, fps: 45, ground: TOP, cam: (t) => V(hx(t), 0, 0), start: (b) => { b.fingers.r = b.fingers.l = SOFT; },
      hips: (t) => V(hx(t), hy(t) + TOP, 0.0),
      posture(t, b) {
        const k = beat(t), low = sym2(t);
        b.yaw = yaw(t); b.pitch = lean(t) * 0.72; b.pelvis = { rotation: 6 * k * (1 - low) }; b.spine = { flexion: (lean(t) * 0.28) / 5 + 0.6, rotation: -2.4 * k * (1 - low), side_bend: 3.4 * low * Math.sign(hx(t)) };
        const go = V(hx(t) + Math.sin((yaw(t) * Math.PI) / 180) * 2.4, 0.35 + 0.75 * (1 - low), Math.cos((yaw(t) * Math.PI) / 180) * 2.4); look(b, go, { up: 40, share: 0.85 });
        function sym2(x) { const u = ((x % H) + H) % H; return bump(u, H - 0.3, H - 0.04, H + 1, H + 2) + (1 - ease(u, 0.08, 0.36)); }
      },
      feet: { r: right, l: mirrored(right, H) },
      arms(t, b) {
        for (const s of ['r', 'l']) {
          const k = beat(t) * (s === 'r' ? 1 : -1), u = m(t + (s === 'r' ? 0 : H)), near = u > T / 2 ? u - T : u, low = bump(near, -0.34, -0.06, 0.1, 0.4), other = bump(m(t + (s === 'r' ? H : 0)) > T / 2 ? m(t + (s === 'r' ? H : 0)) - T : m(t + (s === 'r' ? H : 0)), -0.34, -0.06, 0.1, 0.4);
          const A = free(b, s, { flexion: -10 + 40 * k * (1 - other) - 34 * other, abduction: 14 + 24 * other, rotation: -18, elbow: 92 + 10 * k - 50 * other, supination: -86, hand: 0, deviation: 0, protraction: 5 * k, elevation: 0 });
          if (low <= 0) { b.arm[s] = A; continue; }
          b.setArm(s, { protraction: 14, elevation: -2 });
          const q = palmQ(b, s), p = V(-LINE, TOP + 0.137, 0.24); if (s === 'l') p.x = LINE;
          wristTo(b, s, p, q, s === 'r' ? V(-0.4, 0.2, -1) : V(0.4, 0.2, -1));
          mixArm(b, s, A, armOf(b, s), low);
        }
      },
      tracks: (t, b, c) => ({ way: [Math.round(c.x * 1e4) / 1e4] }),
      levels: { quadriceps: 1, gluteal: 1, hamstring: 0.8, calves: 0.9, soleus: 0.8, abductors: 0.5, obliques: 0.4, iliacus: 0.4, psoas_major: 0.4 },
      gear: () => [{ kind: 'gamefield', axis: 'x', length: 3.5, width: 1.3, top: TOP, dash: 0.5, lines: [-LINE, 0, LINE], cones: [[-LINE, -0.45], [0, -0.45], [LINE, -0.45]] }],
    });
  },
};
