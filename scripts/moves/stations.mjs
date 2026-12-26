// Плечи в тренажёрах и на блоке: обратная «бабочка», жим вверх сидя, тяга к лицу.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { onBench, sit, stand } from './lib/base.mjs';
import { shortest, wheelOf } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { OVER, span } from './lib/hang.mjs';
import { SITTING } from './pec-deck.mjs';

export const moves = {
  // Та же «бабочка», но человек сидит лицом к спинке: рычаги идут от башни в стороны
  'reverse-pec-deck': (fig, log) => {
    const seat = { top: 0.41, width: 0.3, thick: 0.07, tilt: 85, back: 0.66, seat: 0.36, rise: 0 }, r = 0.0165, slant = 18;
    const b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), lean = 90 - seat.tilt;
    sit(b, { top: seat.top, z: 0, lean, spine: 0, neck: [-1, -1, -2], feet: { x: 0.385, z: 0.275, yaw: 43 }, seat: [-0.2, 0.15] }, log);
    // грудь лежит на спинке: она смотрит на человека и чуть вверх
    const n = V(0, Math.sin(rad(lean)), -Math.cos(rad(lean))), front = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < seat.width / 2);
    const d = b.gap(front, n, 0) + 0.014, zs = (n.y * seat.top - d) / -n.z;
    const sh = b.joint('upper_arm_r'), px = 0.158, pz = sh.z + 0.015, y = round(sh.y - 0.015);
    const spot = (a, R) => V(-px - Math.sin(a) * R, y, pz + Math.cos(a) * R), T = { open: rad(5), wide: rad(93), elbow: 13 };
    log(`спинка: место сгиба z ${zs.toFixed(3)}, до плеч ${cm(zs - sh.z)} см; рукояти на ${cm(y)} см от пола`);
    const errors = (h, a, R) => [at(h.hold, spot(a, R)), along(h.dir, V(0, -1, 0)), elbowTo(h, V(-Math.cos(a), -0.12, -Math.sin(a)), 250)];
    const girdle = (u) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(10, -14, u), elevation: -4 }); };
    // длина рычага: чтобы на полпути локоть был согнут как задумано
    const mid = (T.open + T.wide) / 2;
    girdle(0.5);
    b.aimAt('r', spot(mid, 0.48), V(-Math.cos(mid), -0.12, -Math.sin(mid)), 0);
    const m = b.reach('r', (h, [R]) => [errors(h, mid, R), (h.a.elbow - T.elbow) * 2], { extra: [[0.56, 0.4, 0.7]], wrist: -4, iters: 150 }), R = round(m.extra[0], 1e3);
    log(`рычаг ${cm(R)} см, ошибка ${m.error.toFixed(2)}, ${b.text()}`);
    const bend = [], pose = (u) => {
      const a = lerp(T.open, T.wide, u);
      girdle(u);
      const e = b.reach('r', (h) => errors(h, a, R), { wrist: -4, iters: 40 });
      b.mirror('r', ['arm']);
      bend.push(b.arm.r.elbow);
      return { at: { r: spot(a, R) }, tracks: { lever: round(Math.PI - a) }, e };
    };
    for (let k = 1; k <= 8; k++) pose(lerp(0.5, 1, k / 8));
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), pose,
      levels: { deltoid_posterior: 1, rhomboids: 0.6, trapezius_middle: 0.6 },
      gear: () => [{ kind: 'reversepec', seat: { ...seat, z: round(-zs) }, pivot: [px, round(-pz)], arm: R, hand: y, r, from: round(Math.PI - T.open) }],
    });
    log(`локоть ${Math.min(...bend).toFixed(0)}…${Math.max(...bend).toFixed(0)}°`);
    for (const [u, name] of [[1, 'в стороны'], [0, 'вперёд']]) { const { e } = pose(u), h = b.hand('r'); log(`руки ${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`); }
    return res;
  },

  // Рычаги идут из-за спины по бокам от человека: рукояти поднимаются от уровня ушей почти отвесно
  'shoulder-press-machine': (fig, log) => {
    const seat = { top: 0.41, width: 0.3, thick: 0.07, tilt: 83, back: 0.7, seat: 0.36, rise: 0 }, r = 0.0165, slant = 14, wrist = -12;
    const b = onBench(new Body(fig, { ...gripFor(fig, r, slant, log), slant }), { bench: seat, sink: SITTING.sink, spine: SITTING.spine, head: -3, feet: SITTING.feet }, log);
    const sh = b.joint('upper_arm_r'), t = rad(seat.tilt), hinge = round(b.hinge);
    // ось — на задней стойке башни (размеры башни — station в src/body/gear/machines.ts)
    const za = round(hinge - seat.back * Math.cos(t) - seat.thick * Math.sin(t) - 0.05 - 0.035 - 0.414), half = 0.325, low = V(-half, sh.y + 0.15, sh.z + 0.09), ya = round(low.y + 0.22);
    const R = round(Math.hypot(low.y - ya, low.z - za)), from = Math.atan2(low.y - ya, low.z - za);
    const spot = (a) => V(-half, ya + R * Math.sin(a), za + R * Math.cos(a)), pole = (u) => V(-0.5, -1, 0.3).lerp(V(-1, -0.2, 0.7), u);
    const girdle = (u) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(-6, 0, u), elevation: lerp(-3, 9, u) }); };
    const errors = (h, a, u) => [at(h.hold, spot(a)), along(h.dir, OVER), elbowTo(h, pole(u), 160)];
    girdle(0);
    b.aimAt('r', low.clone().add(V(0, -0.08, -0.02)), pole(0), -90);
    let e = b.reach('r', (h) => errors(h, from, 0), { wrist, iters: 200 });
    log(`внизу: рукоять ${low.toArray().map(cm).join(' ')}, рычаг ${cm(R)} см, ось ${cm(ya)} ${cm(za)}, угол ${deg(from).toFixed(0)}°, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    // вверх — по шагам, пока локти почти не выпрямятся
    let to = from;
    for (let i = 0; i < 60 && b.arm.r.elbow > 30; i++) { to += 0.015; const u = Math.min(1, (to - from) / 0.6); girdle(u); e = b.reach('r', (h) => errors(h, to, u), { wrist }); }
    girdle(1);
    for (let i = 0; i < 4; i++) { e = b.reach('r', (h, [k]) => [errors(h, k, 1), (h.a.elbow - 10) * 3], { extra: [[to, 0, 1]], wrist, iters: 120 }); to = e.extra[0]; }
    log(`наверху: рукоять ${spot(to).toArray().map(cm).join(' ')}, угол ${deg(to).toFixed(0)}°, ход ${cm(spot(to).y - low.y)} см, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    const pose = (u) => { const a = lerp(from, to, u); girdle(u); e = b.reach('r', (h) => errors(h, a, u), { wrist, iters: 40 }); b.mirror('r', ['arm']); return { at: { r: spot(a) }, tracks: { lever: round(a) }, e }; };
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }]), pose,
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6 },
      gear: () => [{ kind: 'shoulderpress', seat: { ...seat, z: hinge }, axle: [ya, za], arm: R, half, r, from: round(from) }],
    });
    for (const [u, name] of [[1, 'наверху'], [0.5, 'на полпути'], [0, 'внизу']]) { for (let i = 0; i < 3; i++) pose(u); const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`); }
    return res;
  },

  // Канат тянут к лицу, концы расходятся к вискам: локти на высоте плеч, предплечья в конце поднимаются
  'face-pull': (fig, log) => {
    const slant = 6, r = 0.0145, long = 0.26, C = { kind: 'column', z: 1.14, pulley: 1.76, hold: 'rope', r }, wheel = wheelOf(C);
    const b = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
    // одна нога впереди, корпус чуть отклонён назад: канат тянет вперёд
    stand(b, { feet: { r: { x: 0.12, z: -0.16, yaw: 16 }, l: { x: 0.11, z: 0.13, yaw: 6 } }, hip: 0.86, lean: -6, spine: [1, 1, 1, 1, 0], neck: [1, 1, 1], over: -0.045 }, log);
    const girdle = (u) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(12, -16, u), elevation: lerp(2, -2, u) }); };
    const knot = ({ hold, dir }) => { // карабин: на линии троса, прядь — long
      const out = hold.clone().addScaledVector(dir, -0.05), mid = V(0, out.y, out.z), d = wheel.clone().sub(mid).normalize();
      return mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x)));
    };
    girdle(0);
    const s0 = b.joint('upper_arm_r'), way = wheel.clone().sub(s0).setX(0).normalize(), head = b.joint('head');
    const far = V(-0.055, s0.y, s0.z).addScaledVector(way, 0.56), near = V(-0.205, head.y + 0.085, head.z + 0.05), pole = (u) => V(-0.8, -0.6, 0).lerp(V(-1, 0, -0.45), u);
    // чем сильнее согнута рука, тем строже локоть держится на высоте плеча
    const held = (h, p, u) => [at(h.hold, p, 3000), elbowTo(h, pole(u), lerp(160, 20, Math.min(1, u * 3))), (h.elbow.y - h.shoulder.y - 0.014) * 300 * Math.min(1, u * 3)], like = (a, w, k) => ['supination', 'deviation', 'hand'].map((n) => (a[n] - w[n]) * k);
    // у вытянутых рук и у лица прядь лежит в одной плоскости с кулаком и предплечьем, большой палец — со стороны ролика; между ними кисть поворачивается ровно
    const fist = (h) => knot(h).sub(h.hold).normalize().dot(h.palm) * 25, want = [{ supination: -120, deviation: 22, hand: -4 }, { supination: -140, deviation: 12, hand: -4 }], wrist = [];
    const settle = (u) => { const a = b.arm.r; wrist[u] = { supination: a.supination, deviation: a.deviation, hand: a.hand }; };
    b.aimAt('r', s0.clone().addScaledVector(far.clone().sub(s0).normalize(), span(24)), pole(0), -30);
    let e;
    for (let i = 0; i < 4; i++) { const q = far.clone(); e = b.reach('r', (h, [d]) => [held(h, q.copy(far).addScaledVector(way, d), 0), fist(h), like(h.a, want[0], 0.15), (h.a.elbow - 8) * 3], { extra: [[0, -0.3, 0.3]], iters: 150 }); far.addScaledVector(way, e.extra[0]); }
    settle(0);
    log(`руки вытянуты: рукоять ${far.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    const path = (v) => far.clone().lerp(near, v);
    for (let k = 1; k <= 20; k++) { const v = k / 20; girdle(v); e = b.reach('r', (h) => [held(h, path(v), v), like(h.a, want[k > 10 ? 1 : 0], 0.3)]); }
    e = b.reach('r', (h) => [held(h, near, 1), fist(h), like(h.a, want[1], 0.15)], { iters: 150 });
    settle(1);
    const place = (v, iters = 40) => { girdle(v); const w = Object.fromEntries(Object.keys(wrist[0]).map((n) => [n, lerp(wrist[0][n], wrist[1][n], v)])); e = b.reach('r', (h) => [held(h, path(v), v), like(h.a, w, 3)], { iters }); b.mirror('r', ['arm']); return { at: { r: path(v) }, e }; };
    // рукоять и локоть должны идти ровно: доля пути — по тому, сколько прошла рукоять и насколько согнулся локоть
    const N = 32, table = [[1, 0]];
    place(1, 100);
    for (let i = N - 1, was = b.arm.r.elbow; i >= 0; i--) { place(i / N); table.unshift([i / N, table[0][1] - far.distanceTo(near) / N / 0.3 - Math.abs(b.arm.r.elbow - was) / 60]); was = b.arm.r.elbow; }
    const share = (w) => { const c = lerp(table[0][1], 0, w), i = Math.max(1, table.findIndex(([, x]) => x >= c - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (c - c0) / (c1 - c0)))); };
    for (let k = 0; k <= N; k++) place(k / N);
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), pose: (u) => place(share(u)), grips: 'r',
      levels: { deltoid_posterior: 1, trapezius_middle: 0.7, rhomboids: 0.7, infraspinatus: 0.6, teres_minor: 0.6 },
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => { const p = knot(b.hand('r', f.world)); return p.addScaledVector(wheel.clone().sub(p).normalize(), 0.09); })) }],
    });
    for (const [u, name] of [[1, 'у лица'], [0.75, 'три четверти'], [0.5, 'на полпути'], [0.25, 'четверть'], [0, 'вытянуты']]) { for (let i = 0; i < 3; i++) place(share(u)); const h = b.hand('r'), s = knot(h).sub(h.hold); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, карабин ${knot(h).toArray().map(cm).join(' ')}, перегиб каната ${deg(s.angleTo(h.dir.clone().negate())).toFixed(0)}°, ошибка ${e.error.toFixed(1)}, ${b.text()}`); }
    return res;
  },
};
