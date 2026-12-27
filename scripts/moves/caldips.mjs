// Брусья: отжимания с особыми условиями, упоры на прямых руках, ходьба на руках, выход силой вниз.
import { openHand, planted } from './lib/hands.mjs';
import { gripFor } from './lib/grip.mjs';
import { ACROSS, BARS, Body, SIDES, THREE, V, along, at, cm, dipper, elbowTo, even, footing, kneeRest, lerp, mixed, onBars, part, play, posture, prop, rails, round, s5, tell, timeline, track, xyz } from './lib/caldips.mjs';
import { handWalk } from './lib/caldips-walk.mjs';
import { overRail } from './lib/caldips-over.mjs';

const breath = (t, dur) => (1 - Math.cos((2 * Math.PI * t) / dur)) / 2;
/** Вдох: грудь чуть раскрывается. */
const air = (b, k) => { b.spine = { ...b.spine, flexion: b.spine.flexion.map((v, i) => v - (i > 1 ? k : 0)) }; };

/** Отжимание с локтями назад: внизу плечо вровень с полом, корпус слегка наклонён, ноги согнуты. */
const LOW = { pitch: 25, spine: [2, 2, 1, 0, 0], neck: [-3, -3, -3], pro: -8, up: 0, thigh: 2, spread: 1, turn: 0, knee: 88, foot: -28, bend: 88, flare: 18 };
const HIGH = { pitch: 9, spine: [1, 1, 1, 0, 0], neck: [-1, -1, -1], pro: 2, up: -9, thigh: -4, spread: 1, turn: 0, knee: 88, foot: -28, bend: 7, flare: 18 };
const DIP = { triceps: 1, pectoralis_major_abdominal: 0.5, pectoralis_major_sternocostal: 0.5, deltoid_anterior: 0.45 }, SLANT = 6;

/**
 * Упор на прямых руках: keys — позы для posture(), у каждой ещё over — где центр тяжести (z от ладоней); лопатки опущены. Возвращает place(u, air): air — вдох, грудь раскрыта на столько °.
 */
function support(fig, log, { keys, bend = 6, slant = 4, tilt, bars = BARS, at: marks = [0, 0.25, 0.5, 0.75, 1] }) {
  const { b, P } = onBars(fig, log, { bars, slant }), pose = track(keys.map((k) => ({ pro: 4, up: -10, over: 0, spread: 0.5, turn: 0, ...k })));
  const place = (u, puff = 0, o = { times: 3, iters: 25 }) => { const p = pose(u); posture(b, p); if (puff) air(b, puff); return prop(b, P, { bend, over: p.over, pole: V(-0.35, 0, -1), tilt }, o); };
  for (const u of [0, ...marks]) { const r = place(u, 0, { times: 8, iters: 100 }); log(`${u}: ошибка ${r.error.toFixed(1)}; ${tell(b, P)}`); }
  return { b, P, place };
}

export const moves = {
  // Внизу, на 90° в локтях, — две секунды полной остановки
  'n100679': (fig, log) => {
    const { b, P } = onBars(fig, log, { slant: SLANT }), place = dipper(b, P, [LOW, HIGH]), time = timeline([['touch', 2.2], ['up', 1.3], ['top', 0.6], ['down', 1.9]]);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = place(u, { times: 5, iters: 80 }); log(`${u}: ошибка ${r.error.toFixed(1)}; ${tell(b, P)}`); }
    return play(b, log, {
      time, levels: { ...DIP, latissimus_dorsi: 0.25 }, gear: [rails(BARS)],
      pose: (t) => { const { id, x } = time.at(t); place(id === 'touch' ? 0 : id === 'top' ? 1 : id === 'up' ? s5(x) : 1 - s5(x)); return { at: { r: P } }; },
    });
  },

  // Опускание больше четырёх секунд; внизу стопы встают на ступень, и человек запрыгивает с неё обратно в упор
  'n100681': (fig, log) => {
    const { b, P } = onBars(fig, log, { slant: SLANT }), top = 0.28, heel = 42, feet = footing(b, { x: 0.1, z: -0.06, y: top + 0.002, yaw: 6, heel, swing: 6, knee: 86, rise: 0.02 }), UP = 0.95;
    let legs = () => feet.air(1);
    const place = dipper(b, P, [LOW, HIGH], { after: () => legs() }), rise = (x) => part(x, 0.04, 0.66);
    // толчок: пятки поднимаются вместе с тазом; носки отрываются, когда нога уже прямая
    legs = () => feet.stand(0); place(0, { times: 6, iters: 60 });
    const y0 = feet.hip().y, push = () => { const p = Math.max(0, (feet.hip().y - y0) / (feet.reach() - y0)); return feet.stand(heel * Math.min(1, p) ** 1.4); };
    let off = 1, from;
    for (let x = 0; x < 1; x += 0.01) { legs = push; place(rise(x)); if (feet.hip().y >= feet.reach()) { off = x; from = feet.last.clone().sub(feet.hip()); break; } }
    log(`носки отрываются через ${(off * UP).toFixed(2)} с после начала толчка, плечи тогда над жердью ${cm(b.joint('upper_arm_r').y - P.y)} см`);
    const time = timeline([['down', 4.6], ['stand', 1], ['up', UP], ['top', 0.6]], 2.1), back = 0.75;
    const pose = (t) => {
      const { id, x } = time.at(t), gone = id === 'up' ? (x - off) * UP : id === 'top' ? (1 - off) * UP + x * 0.6 : 0;
      legs = id === 'down' ? () => feet.air(1) : id === 'stand' ? () => (x < 0.7 ? feet.air(1 - s5(x / 0.7)) : feet.stand(heel * (1 - part(x, 0.68, 1)))) : gone <= 0 ? push : () => feet.air(part(gone / back, 0, 1), from);
      place(id === 'down' ? 1 - even(x, 0.16) : id === 'stand' ? 0 : id === 'up' ? rise(x) : 1);
      return { at: { r: P } };
    };
    for (const t of [0, 1.5, 2.5, 2.8, 3.1, 3.4, 3.6, 3.8, 3.9, 4, 4.2, 4.5, 4.8]) { pose(t); log(`${t.toFixed(1)} с ${time.at(t).id}: ${tell(b, P)}; колено ${b.leg.r.shin.flexion.toFixed(0)}`); }
    return play(b, log, { time, pose, levels: { ...DIP, latissimus_dorsi: 0.3 }, gear: [rails(BARS), { kind: 'stepbox', top, width: 0.42, depth: 0.4, at: [0, -0.01] }] });
  },

  // Стопы всё время стоят на скамье поперёк брусьев и держат часть веса
  'n100682': (fig, log) => {
    const B = { ...BARS, height: 1.18, length: 1.6, posts: 0.68 }, { b, P } = onBars(fig, log, { bars: B, slant: SLANT }), top = 0.43, foot = { x: 0.09, z: 0.27, y: top, yaw: 6 };
    const place = dipper(b, P, [{ ...LOW, pitch: 11, spine: [2, 2, 1, 1, 0], neck: [-2, -2, -2], up: 0, z: 0.185 }, { ...HIGH, pitch: 3, z: 0.03 }], { after: () => { b.steps(foot); } });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = place(u, { times: 5, iters: 80 }), [l] = b.steps(foot); log(`${u}: ошибка ${r.error.toFixed(1)}; колено ${l.knee.toFixed(0)}, не достаёт ${l.miss.toFixed(1)}; ${tell(b, P)}`); }
    const time = timeline([['touch', 0.3], ['up', 1.4], ['top', 0.5], ['down', 2]]);
    return play(b, log, {
      time, levels: { ...DIP, quadriceps: 0.3 }, gear: [rails(B, { z: 0.08 }), { kind: 'bench', top, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, round(foot.z + 0.06), 90] }],
      pose: (t) => { const { id, x } = time.at(t); place(id === 'touch' ? 0 : id === 'top' ? 1 : id === 'up' ? s5(x) : 1 - s5(x)); return { at: { r: P } }; },
    });
  },

  // Спиной к одной жерди: кисти на ней позади тела, вторая жердь держит ноги под коленями; таз опускается между жердями
  'n100688': (fig, log) => {
    const B = { ...BARS, height: 1.2, width: 0.53, length: 1.36, posts: 0.56 }, b = new Body(fig, { ...gripFor(fig, B.r, 12, log), slant: 12 }), P = V(-0.25, B.height - B.r, 0), pole = V(-0.42, 0, -1);
    const over = kneeRest(b, V(0, P.y, B.width), B.r);
    const pose = track([
      { k: 0, pitch: 4, spine: [3, 3, 2, 1, 0], neck: [-3, -3, -3], pro: -9, up: 5, knee: 66, y: -0.21 },
      { k: 1, pitch: -4, spine: [1, 1, 1, 0, 0], neck: [0, 0, 0], pro: -5, up: -8, knee: 58, y: 0.06 },
    ]);
    const body = (u, dy = 0) => {
      const p = pose(u);
      b.pitch = p.pitch; b.spine = { flexion: p.spine }; b.neck = { flexion: p.neck };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: p.pro, elevation: p.up });
      return over(P.y + p.y + dy, p.knee);
    };
    const arms = (iters = 40) => { const r = b.reach('r', (h) => [at(h.hold, P, 2000), along(h.dir, ACROSS), elbowTo(h, pole, 160)], { wrist: -35, iters, lim: { hand: [-85, 30] } }); b.mirror('r', ['arm']); return r; };
    b.shift.set(0, 1.2, 0.2); body(1);
    b.setArms({ flexion: -20, abduction: 10, rotation: 0, elbow: 25, supination: -160, hand: -40 });
    let high = 0, low = 0;
    // верх: локти почти прямые; низ: плечо чуть выше локтя
    for (let i = 0; i < 12; i++) { body(1, high); arms(120); high += (b.arm.r.elbow - 9) * 0.0016; }
    for (let i = 1; i <= 10; i++) { body(1 - i / 10, high * (1 - i / 10)); arms(60); }
    for (let i = 0; i < 12; i++) { body(0, low); arms(80); const h = b.hand('r'); low -= (h.shoulder.y - h.elbow.y - 0.05) * 0.6; }
    log(`сдвиг верхнего положения ${cm(high)} см, нижнего ${cm(low)} см`);
    const place = (u, it) => { const r = body(u, lerp(low, high, u)); return { r, e: arms(it) }; };
    const rear = b.patch('rear', /^(pelvis|spine|thigh|scapula)/, (p, n) => n[2] < 0 && Math.abs(p[0]) < 0.24), clear = () => { const Q = b.surface(rear); let m = Infinity; for (let i = 0; i < Q.length; i += 3) m = Math.min(m, Math.hypot(Q[i + 1] - P.y, Q[i + 2])); return m - B.r; };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { r, e } = place(u, 80); log(`${u}: ошибка ${e.error.toFixed(1)}; колено ${r.knee.toFixed(0)} ${xyz(b.joint('shin_r'))}, не достаёт ${r.miss.toFixed(1)}, сустав от жерди ${cm(r.d)}; спина до задней жерди ${cm(clear())} см; ${tell(b, P)}`); }
    const time = timeline([['touch', 0.3], ['up', 1.4], ['top', 0.5], ['down', 2]]);
    return play(b, log, {
      time, levels: { triceps: 1, deltoid_anterior: 0.5, pectoralis_major_sternocostal: 0.3, pectoralis_major_abdominal: 0.3, trapezius_lower: 0.25 }, gear: [rails(B, { across: true })],
      pose: (t) => { const { id, x } = time.at(t); place(id === 'touch' ? 0 : id === 'top' ? 1 : id === 'up' ? s5(x) : 1 - s5(x)); return { at: { r: P } }; },
    });
  },

  // Взрывной толчок: кисти отрываются от жердей, хлопок перед грудью, жерди пойманы согнутыми руками. Полёт — как у подброшенного тела
  'n100680': (fig, log) => {
    const FPS = 30, G = 9.81, UP = 0.2, FALL = 0.2167, SINK = 0.6, WAIT = 0.23, PUSH = 0.42, { b, P } = onBars(fig, log, { slant: SLANT }), grip = b.fingers.r, H = openHand(fig, { spread: 1, curl: [5, 7, 6] }, log);
    const ends = [{ ...LOW, neck: [-3, -3, -3] }, { ...HIGH, pitch: 11 }], place = dipper(b, P, ends), mid = track([{ k: 0, ...ends[0] }, { k: 1, ...ends[1] }]);
    const now = () => { const h = b.hand('r'), d = h.wrist.clone().sub(h.shoulder).normalize(), e = h.elbow.clone().sub(h.shoulder); return { y: b.com().y, w: h.wrist.clone().sub(h.shoulder), q: new THREE.Quaternion().setFromRotationMatrix(h.m), pole: e.addScaledVector(d, -e.dot(d)).normalize(), arm: { ...b.arm.r } }; };
    const N = 40, table = Array.from({ length: N + 1 }, (_, i) => { const u = 1 - i / N; place(u, { times: 5, iters: 60 }); return { u, ...now() }; }).reverse();
    const uAt = (y) => { let i = 0; while (i < N - 1 && table[i + 1].y < y) i++; return lerp(table[i].u, table[i + 1].u, (y - table[i].y) / (table[i + 1].y - table[i].y)); };
    const state = (u) => { place(1, { times: 3, iters: 40 }); for (let i = 1; i <= 8; i++) place(lerp(1, u, i / 8), { times: 3, iters: 40 }); return now(); };
    const u0 = 0.975, A = state(u0), top = A.y + (G * UP * UP) / 2, yc = (t) => top - (G * t * t) / 2, u1 = uAt(yc(FALL)), C = state(u1), low = table[0].y;
    log(`толчок: центр тяжести ${cm(low)} → ${cm(A.y)} см, взлёт до ${cm(top)}, жерди пойманы на ${cm(C.y)}, локти тогда ${C.arm.elbow.toFixed(0)}°`);
    // хлопок: ладони сходятся посередине, пальцы вперёд и вверх
    const clapQ = H.turn(V(-1, 0, 0), V(0, 0.55, 0.83)), clapPole = V(-0.8, -0.6, -0.1).normalize(), open = { ...H.fingers };
    const way = (S, x0) => track([{ k: 0, p: V(-H.lift - x0, -0.19, 0.34), pole: clapPole }, { k: 0.5, p: V(-0.045, -0.3, 0.27), pole: V(-0.8, -0.3, -0.5).normalize() }, { k: 1, p: S.w, pole: S.pole }]);
    const n1 = (G * FALL * SINK) / (C.y - low), n2 = (G * UP * PUSH) / (A.y - low), time = timeline([['fly', FALL], ['down', SINK], ['touch', WAIT], ['up', PUSH], ['top', UP]]), T = time.total;
    const fly = (t) => {
      const S = t < 0 ? A : C, w = Math.abs(t) / (t < 0 ? UP : FALL), c = s5(1 - w), p = mid(lerp(u0, u1, part(t, -UP, FALL)));
      posture(b, p);
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: p.pro + 9 * c, elevation: p.up + 2 * c });
      let r;
      for (let i = 0; i < 4; i++) {
        const o = b.joint('upper_arm_r'), at0 = way(S, o.x)(1 - c), hand = o.add(at0.p);
        r = planted(b, 'r', { p: hand, q: S.q.clone().slerp(clapQ, c), pole: at0.pole.normalize(), wrist: lerp(S.arm.hand, -10, c), rest: (h) => (h.a.supination - lerp(S.arm.supination, -60, c)) * 0.2 }, { iters: 40 });
        b.mirror('r', ['arm']);
        const m = b.com();
        b.shift.y += yc(t) - m.y; b.shift.z -= m.z;
      }
      return r;
    };
    let tilt = 0;
    const pose = (t) => {
      const { id, x } = time.at(t), s = id === 'fly' ? x * FALL : id === 'top' ? (x - 1) * UP : id === 'up' ? (x - 1) * PUSH - UP : FALL + (id === 'down' ? x * SINK : SINK + x * WAIT);
      // пальцы раскрываются в конце толчка и смыкаются, когда жердь уже под ладонью
      const o = s < 0 ? part(s, -UP - 0.1, -UP + 0.07) : 1 - part(s, FALL - 0.07, FALL + 0.12);
      for (const k of SIDES) b.fingers[k] = mixed(grip, open, o);
      if (id === 'fly' || id === 'top') { tilt = Math.max(tilt, fly(s).tilt); return {}; }
      place(uAt(id === 'down' ? low + (C.y - low) * (1 - x) ** n1 : id === 'up' ? low + (A.y - low) * x ** n2 : low));
      return { at: { r: P } };
    };
    for (let i = 0; i < 50; i += 2) { pose(i / FPS); if (i < 16 || i > 40) log(`${(i / FPS).toFixed(2)} с ${time.at(i / FPS).id}: кисть ${xyz(b.joint('hand_r'))}, ${tell(b, P)}`); }
    const res = play(b, log, { time, pose, fps: FPS, levels: { ...DIP, chest: 0.6, deltoid_anterior: 0.55 }, gear: [rails(BARS)] });
    log(`кисть в полёте довёрнута не больше чем на ${tilt.toFixed(0)}°, показатели хода ${n1.toFixed(1)} и ${n2.toFixed(1)}, повтор ${T} с`);
    return res;
  },

  // Упор на прямых руках: колени идут к груди, таз подворачивается, наверху остановка на две с половиной секунды
  'n100707': (fig, log) => {
    const S = support(fig, log, {
      keys: [
        { k: 0, pitch: 4, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], thigh: 6, knee: 12, spread: 0.5, foot: -32 },
        { k: 1, pitch: -13, spine: [7, 7, 5, 2, 0], neck: [-1, -1, -1], thigh: 121, knee: 126, spread: 0, foot: -24 },
      ],
    }), time = timeline([['hold', 2.5], ['down', 1.8], ['touch', 0.4], ['up', 1.3]]);
    return play(S.b, log, {
      time, levels: { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.45, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.4, triceps: 0.35, latissimus_dorsi: 0.2 }, gear: [rails(BARS)],
      pose: (t) => { const { id, x } = time.at(t); S.place(id === 'hold' ? 1 : id === 'touch' ? 0 : id === 'up' ? s5(x) : 1 - s5(x), id === 'hold' ? 0.5 * breath(x, 1) : 0); return { at: { r: S.P } }; },
    });
  },

  // Прямые ноги поднимаются чуть выше линии пола и опускаются без маха
  'n100706': (fig, log) => {
    const S = support(fig, log, {
      keys: [
        { k: 0, pitch: 4, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], thigh: 4, knee: 4, spread: 0.3, foot: -34 },
        { k: 1, pitch: -17, spine: [6, 6, 5, 3, 1], neck: [-1, -1, -1], thigh: 90, knee: 3, spread: 0, foot: -38 },
      ],
    }), time = timeline([['top', 0.5], ['down', 2.1], ['touch', 0.35], ['up', 1.4]]);
    return play(S.b, log, {
      time, levels: { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.45, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.6, triceps: 0.35, latissimus_dorsi: 0.2 }, gear: [rails(BARS)],
      pose: (t) => { const { id, x } = time.at(t); S.place(id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? s5(x) : 1 - s5(x)); return { at: { r: S.P } }; },
    });
  },

  // Из уголка прямые ноги уходят высоко вверх, корпус чуть отклоняется назад
  'n100684': (fig, log) => {
    const S = support(fig, log, {
      keys: [
        { k: 0, pitch: -3, spine: [3, 3, 2, 0, 0], neck: [-1, -1, -1], thigh: 88, knee: 3, spread: -0.3, foot: -38 },
        { k: 1, pitch: -36, spine: [6, 6, 5, 3, 1], neck: [2, 2, 2], thigh: 106, knee: 2, spread: -0.5, foot: -40 },
      ],
    }), time = timeline([['hold', 3], ['down', 1.5], ['touch', 0.7], ['up', 1.5]]);
    return play(S.b, log, {
      time, levels: { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5, iliacus: 0.7, psoas_major: 0.7, rectus_femoris: 0.7, quadriceps: 0.4, triceps: 0.6, trapezius_lower: 0.5, latissimus_dorsi: 0.3 }, gear: [rails(BARS)],
      pose: (t) => { const { id, x } = time.at(t); S.place(id === 'hold' ? 1 : id === 'touch' ? 0 : id === 'up' ? s5(x) : 1 - s5(x), id === 'hold' ? 0.5 * breath(x, 1) : 0); return { at: { r: S.P } }; },
    });
  },

  // Плечи уходят далеко вперёд кистей: сначала группировка, потом тело вытягивается в линию над жердями
  'n100678': (fig, log) => {
    const S = support(fig, log, {
      keys: [
        { k: 0, pitch: 5, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], pro: 4, up: -9, thigh: 2, knee: 6, spread: 0.5, foot: -34 },
        { k: 0.5, pitch: 74, spine: [6, 6, 5, 4, 2], neck: [-12, -12, -10], pro: 17, up: -8, thigh: 116, knee: 132, spread: 2, foot: -38 },
        { k: 1, pitch: 87, spine: [1, 1, 1, 1, 1], neck: [-13, -13, -11], pro: 17, up: -8, thigh: 1, knee: 1, spread: 0, foot: -40 },
      ], bend: 4, slant: 30, tilt: [-28, 34],
    }), time = timeline([['hold', 3], ['down', 1.5], ['tuck', 0.6], ['back', 1.5], ['touch', 0.5], ['up', 1.7], ['group', 0.9], ['out', 1.5]]);
    return play(S.b, log, {
      time, levels: { deltoid_anterior: 1, chest: 0.6, serratus_anterior: 0.35, abs: 0.6, triceps: 0.35, biceps: 0.35, trapezius_lower: 0.3, gluteal: 0.3, lower_back: 0.3 }, gear: [rails(BARS)],
      pose: (t) => { const { id, x } = time.at(t), k = s5(x); S.place({ hold: 1, down: 1 - 0.5 * k, tuck: 0.5, back: 0.5 - 0.5 * k, touch: 0, up: 0.5 * k, group: 0.5, out: 0.5 + 0.5 * k }[id], id === 'hold' ? 0.4 * breath(x, 1) : 0); return { at: { r: S.P } }; },
    });
  },

  // Прямое тело качается под плечами, как маятник: ноги идут вперёд и назад, плечи чуть отклоняются им навстречу
  'n100685': (fig, log) => {
    const T = 1.8, S = support(fig, log, {
      keys: [
        { k: 0, pitch: 34, spine: [-1, -1, -2, -2, -1], neck: [-5, -5, -4], thigh: -13, knee: 4, spread: 0.3, foot: -36, over: -0.115 },
        { k: 0.5, pitch: 4, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], thigh: 1, knee: 4, spread: 0.3, foot: -34, over: 0.012 },
        { k: 1, pitch: -27, spine: [2, 2, 2, 1, 0], neck: [2, 2, 2], thigh: 20, knee: 4, spread: 0, foot: -36, over: 0.14 },
      ],
    });
    const time = timeline([['up', T / 2], ['down', T / 2]], T / 2);
    return play(S.b, log, {
      time, levels: { deltoid_anterior: 1, deltoid_posterior: 0.4, chest: 0.5, triceps: 0.5, latissimus_dorsi: 0.35, abs: 0.35, trapezius_lower: 0.3 }, gear: [rails(BARS)],
      pose: (t) => { S.place((1 + Math.cos((2 * Math.PI * t) / T)) / 2); return { at: { r: S.P } }; },
    });
  },

  // Мелкие шаги прямыми руками вперёд: вес уходит на одну руку, и только потом другая отрывается от жерди
  'n100686': (fig, log) => handWalk(fig, log, {
    bars: { ...BARS, width: 0.58 }, way: 1, body: { pitch: 7, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], thigh: 1, knee: 6, foot: -34 },
    levels: { triceps: 1, chest: 0.5, deltoid_anterior: 0.5, deltoid_lateral: 0.4, trapezius_lower: 0.35, latissimus_dorsi: 0.35, abs: 0.25 },
  }),

  // То же спиной вперёд: корпус стоит отвесно, свободная рука уходит назад
  'n100687': (fig, log) => handWalk(fig, log, {
    bars: { ...BARS, width: 0.58 }, way: -1, body: { pitch: 2, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0], thigh: 4, knee: 6, foot: -34 },
    levels: { triceps: 1, chest: 0.45, deltoid_anterior: 0.45, deltoid_posterior: 0.45, trapezius_lower: 0.35, latissimus_dorsi: 0.35, abs: 0.25 },
  }),

  // Обратный путь выхода силой: пять секунд вниз через жердь до виса, потом толчок ног с пола возвращает в упор
  'n100726': (fig, log) => overRail(fig, log, { levels: { chest: 0.9, latissimus_dorsi: 1, triceps: 1, teres_major: 0.35, deltoid_anterior: 0.5, biceps: 0.45, forearm: 0.35, rhomboids: 0.35, abs: 0.25 } }),
};
