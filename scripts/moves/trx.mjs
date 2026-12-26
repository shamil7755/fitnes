// Петли и горизонтальные подтягивания.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, along, at, cm, elbowTo } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { UNDER, byElbow } from './lib/hang.mjs';
import { between, shoulders, straight, tiptoe } from './lib/prone.mjs';
import { onStraps, strapLine, underBar } from './lib/trx.mjs';

const TUBE = 0.016; // мягкая рукоять петель, м
const PULL = tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]);
const PUSH = tempo([{ id: 'down', dur: 2 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }]);
const BACK = { latissimus_dorsi: 1, rhomboids: 0.6, trapezius_middle: 0.6, teres: 0.5, biceps: 0.5, brachialis: 0.4, back_deltoids: 0.5, forearm: 0.25, abs: 0.2, gluteal: 0.25, lower_back: 0.2 };

/** Поперёк стропы в плоскости yz: большой палец сверху, мизинец снизу. */
const down = (line) => V(0, -line.z, line.y).normalize();

/** Рама петель, когда человек стоит к ним лицом. */
const facingFrame = (anchor, main) => [{ kind: 'straps', anchor, main, mast: round(anchor[1] + 0.52), base: [round(anchor[1] - 0.95), round(anchor[1] + 0.68)], half: 0.46, r: TUBE }];

const row = (fig, log, o) => {
  const { r, slant, ...rest } = o;
  return underBar(fig, log, {
    hold: { ...gripFor(fig, r, slant), slant }, r, bar: 0.98, level: 0.15, protraction: [8, -14], elevation: [2, -6], spine: [0, -1, -1, -1, -1], neck: [2, 2, 2], rhythm: PULL, levels: BACK, ...rest,
  });
};

export const moves = {
  // Упор на петлях: крепление чуть впереди головы, стропы проходят перед плечами и рук не касаются
  'trx-push-up': (fig, log) => {
    const T = { anchor: [1.95, 0.31], main: 0.35, lean: 9.5, x: [0.3, 0.25], low: 0.235, high: 0.16, turn: [22, 12], open: 7 };
    const b = new Body(fig, { ...gripFor(fig, TUBE, 10), slant: 10 });
    const own = Math.hypot((T.anchor[0] - T.high) / Math.cos(rad(T.lean)) - T.main, T.x[1]), line = strapLine({ anchor: T.anchor, main: T.main, own });
    const posture = (k) => {
      b.spine = { flexion: [-1, -2, -1, 0, 1] }; b.neck = { flexion: [-1, -2, -2] };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-12, 8, k), elevation: -4 });
    };
    const axis = (k) => { const a = rad(lerp(...T.turn, k)); return V(-Math.cos(a), 0, -Math.sin(a)); };
    const pole = (k) => V(-0.55, 0.15, -0.85).lerp(V(-0.5, 0, -0.87), k);
    const hand = (k) => line.at(lerp(...T.x, k), T.lean);
    let toe = tiptoe(fig, { z: -1.35 });
    const body = (y, z) => between(b, { up: V(0, y, z), toe });
    // плечи ходят по дуге вокруг носков: high0 — место плеч наверху
    b.pitch = 68; posture(1);
    const top = hand(1), up = V(0, top.y + 0.58, top.z - 0.045);
    for (let i = 0; i < 6; i++) { const leg = body(up.y, up.z); toe = tiptoe(fig, { z: toe.ball.z + (leg.lift - 62) * -0.004 }); }
    // носки такие, чтобы ноги и корпус были одной прямой
    for (let i = 0; i < 25; i++) { const leg = body(up.y, up.z); if (Math.abs(leg.lift - 64) < 0.05) break; toe = tiptoe(fig, { z: toe.ball.z + b.joint('foot_r').z - toe.on(64).p.z }); }
    const radius = () => { const s = shoulders(b); return Math.hypot(s.y - toe.ball.y, s.z - toe.ball.z); }, R = radius();
    const place = (y, k, iters) => {
      posture(k);
      const leg = body(y, toe.ball.z + Math.sqrt(R ** 2 - (y - toe.ball.y) ** 2)), p = hand(k);
      const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis(k)), elbowTo(h, pole(k), 160)], { wrist: -14, stiff: 3, iters });
      b.mirror('r', ['arm']);
      return { p, leg, ...r };
    };
    // верх: руки почти прямые — отсюда высота плеч
    b.aimAt('r', top.clone().add(V(0, 0.08, 0)), pole(1), 0);
    b.mirror('r', ['arm']);
    let y1 = up.y, f;
    for (let i = 0; i < 40; i++) { f = place(y1, 1, 60); y1 += (b.arm.r.elbow - T.open) * 0.0006; }
    log(`верх: плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, рукоять ${f.p.toArray().map(cm).join(' ')}, своя часть петли ${cm(own)}, подошва ${f.leg.lift.toFixed(0)}°, ошибка ${f.error.toFixed(2)}, ${b.text()}; линия, мм ${JSON.stringify(straight(b))}`);
    const y0 = hand(0).y + T.low;
    for (let i = 13; i >= 0; i--) f = place(lerp(y0, y1, i / 14), i / 14, 80);
    const bent = b.arm.r.elbow, h = b.hand('r');
    log(`низ: плечи ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, рукоять ${f.p.toArray().map(cm).join(' ')}, подошва ${f.leg.lift.toFixed(0)}°, ошибка ${f.error.toFixed(2)}, ${b.text()}`);
    for (let i = 1; i <= 14; i++) place(lerp(y0, y1, i / 14), i / 14, 60);
    return cycle(b, log, {
      rhythm: PUSH, grips: 'r',
      levels: { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, serratus_anterior: 0.3, abs: 0.35, obliques: 0.3, gluteal: 0.15 },
      pose: (u) => { const k = 1 - byElbow(1 - u, T.open, bent); return { at: { r: place(lerp(y0, y1, k), k, 30).p } }; },
      gear: () => [{ kind: 'straps', anchor: T.anchor, main: T.main, mast: 0.86, base: [-0.55, 1.0], half: 0.52, r: TUBE }],
    });
  },

  // Тяга: ладони друг к другу, рукояти приходят к нижним рёбрам
  'trx-row': (fig, log) => {
    const anchor = [2.05, 0.75], main = 0.35;
    return onStraps(fig, log, {
      hold: { ...gripFor(fig, TUBE, 8), slant: 8 }, lean: 43, anchor, main, x: [0.13, 0.21], wrist: 0,
      posture: (b, k) => {
        b.spine = { flexion: [0, 0, 0, lerp(0, -2, k), lerp(1, -2, k)] }; b.neck = { flexion: [2, 2, 2] };
        for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(10, -14, k), elevation: lerp(1, -6, k) });
      },
      axis: (u, line, front) => down(line.clone().lerp(front, 0.7 * u)),
      pole: [V(-0.3, -1, -0.1), V(-0.4, -0.55, -1)],
      goal: ({ start, shoulder }) => { const end = V(-0.21, shoulder.y - 0.21, shoulder.z + 0.105); return (k) => ({ p: start.clone().lerp(end, k) }); },
      rhythm: PULL, levels: BACK, gear: () => facingFrame(anchor, main),
    });
  },

  // Сгибание рук: локти стоят на высоте плеч, ладони вверх, кисти приходят ко лбу
  'trx-curl': (fig, log) => {
    const anchor = [2.05, 0.45], main = 0.3;
    return onStraps(fig, log, {
      hold: { ...gripFor(fig, TUBE, 14), slant: 14 }, lean: 36, anchor, main, x: [0.17, 0.17], wrist: 4, share: 'angle',
      posture: (b, k) => {
        b.spine = { flexion: [0, 0, 0, 0, 1] }; b.neck = { flexion: [1, 1, 1] };
        for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 0 });
      },
      axis: () => UNDER,
      pole: [V(-0.2, -1, 0), V(-0.2, -1, 0.2)],
      goal: ({ start, elbow }) => { const arm = start.clone().sub(elbow); return (k) => ({ elbow, p: arm.clone().applyAxisAngle(X, -rad(108 * k)).add(elbow) }); },
      rhythm: PULL, levels: { biceps: 1, brachialis: 0.6, forearm: 0.4, front_deltoids: 0.25, abs: 0.2, gluteal: 0.2, back_deltoids: 0.2 }, gear: () => facingFrame(anchor, main),
    });
  },

  // Гриф в стойках на уровне пояса, хват чуть шире плеч
  'inverted-row': (fig, log) => row(fig, log, {
    r: 0.014, slant: 12, half: 0.28, pole: [V(-0.6, -1, -0.2), V(-0.62, -0.75, -1)],
    gear: () => [{ kind: 'lowbar', height: 0.98, z: 0, half: 0.56, r: 0.014, hooks: true }, { kind: 'barbell', plates: [] }],
  }),
  // Низкая перекладина, хват заметно шире плеч, локти в стороны
  'wide-inverted-row': (fig, log) => row(fig, log, {
    r: TUBE, slant: 16, half: 0.4, level: 0.11, pole: [V(-1, -0.6, -0.2), V(-1, -0.25, -0.7)],
    levels: { ...BACK, latissimus_dorsi: 0.8, rhomboids: 0.9, trapezius_middle: 0.9, back_deltoids: 0.7 },
    gear: () => [{ kind: 'lowbar', height: 0.98, z: 0, half: 0.68, r: TUBE }],
  }),
};
