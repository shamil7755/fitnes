// Кардиотренажёры, часть вторая: горизонтальный велотренажёр, велотренажёр с вентилятором, лестница, лыжный тренажёр, сани, канаты.
import { V, deg, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { ankle, halves, onPedal, pushing, strap, strokes } from './lib/cardio-cycle.mjs';
import { linkage } from './lib/ellipse-turn.mjs';
import { stand } from './lib/base.mjs';
import { clamped } from './lib/walks-drill.mjs';
import { behind, knees, tipsFor, under } from './lib/cardio3-ride.mjs';

const TURN = Math.PI * 2;
const text = (b, e) => `ошибка ${e.error.toFixed(1)}, ${b.text()}, локоть ${b.joint('forearm_r').toArray().map(cm).join(' ')}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`;

export const moves = {
  // Каретка впереди и чуть ниже сиденья, спина на спинке, руки на боковых рукоятях. Самое прямое колено — 28°
  'recumbent-bike': (fig, log) => {
    const slant = 6, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), yaw = 5, lean = 27;
    const G = { kind: 'recumbent', axle: [0.36, 0], crank: 0.165, pedal: [0.135, 0.013], seat: [0, 0], back: [0, lean], grip: [-0.302, 0.64, 0], r }, [q, top] = G.pedal, hips = V(0, 0.57, -0.72);
    const axle = (a) => V(-q, G.axle[0] + G.crank * Math.cos(a), G.axle[1] + G.crank * Math.sin(a));
    const trunk = (a) => {
      const k = Math.sin(a);
      b.pitch = -lean; b.roll = -0.5 * k; b.yaw = 0.8 * k;
      b.spine = { flexion: [3, 3, 3, 3, 3], side_bend: 0.1 * k, rotation: -0.16 * k };
      b.neck = { flexion: 3 };
      b.hipsAt(hips);
    };
    let tip = () => -55;
    const leg = (a, s = 'r', t = tip(a)) => onPedal(b, s, { axle: axle(a), x: q, tip: t, yaw, top });
    for (let i = 0; i < 4; i++) {
      tip = tipsFor(b, { trunk, leg: (a, t) => leg(a, 'r', t), want: (a) => -1 - 7 * Math.cos(a - rad(110)), start: -55 });
      for (let k = 0; k < 4; k++) hips.z -= (knees(trunk, leg)[0] - 28) * 0.0028;
    }
    const all = knees(trunk, leg);
    G.seat = [round(under(b, { trunk, legs: (a) => { leg(a); leg(a + Math.PI, 'l'); }, where: (x, z) => z < hips.z + 0.1 && Math.abs(x) < 0.17 }) + 0.017), round(hips.z)];
    const t = rad(lean - 6), n = V(0, Math.sin(t), Math.cos(t)); // спинка чуть круче таза: спина в ней слегка округлена
    G.back = [round(behind(b, { trunk, n }) + 0.014), lean - 6];
    log(`посадка: таз ${cm(hips.y)} ${cm(hips.z)}, сиденье ${cm(G.seat[0])}, спинка ${cm(G.back[0])}, колени ${all.map((v) => v.toFixed(0)).join('…')}°, педали носком вверх ${[0, 1, 2, 3].map((i) => (-tip(i * Math.PI / 2)).toFixed(0)).join(' ')}°`);
    G.grip = [-0.302, round(G.seat[0] + 0.15), round(hips.z + 0.2)];
    const P = V(...G.grip), axis = V(0, -0.52, -0.855).normalize(), pole = V(-0.5, -0.35, -1);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 2, elevation: -3 });
    trunk(0);
    b.aimAt('r', P.clone().add(V(0, 0.06, -0.05)), pole, 0);
    let e;
    const arm = (iters) => (e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, pole, 160)], { iters }));
    arm(200);
    const rhythm = pushing(16 / 15, 2), res = halves(b, log, {
      rhythm, first: rad(60) + rhythm.start * TURN, trunk, side: (a) => { leg(a); arm(40); return P; },
      tracks: (a) => ({ crank: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], tip: [round(rad(tip(a)), 1e5), round(rad(tip(a + Math.PI)), 1e5)] }),
      levels: { quadriceps: 1, gluteal: 0.65, hamstring: 0.55, calves: 0.45 }, gear: () => [{ ...G, strap: strap(fig, { z: -0.014, yaw }) }],
    });
    log(`руки: ${text(b, e)}, голеностоп ${ankle(b, 'r').toFixed(0)}°`);
    return res;
  },

  // Рычаги связаны с шатунами тягой: педаль идёт вперёд — рукоять с той же стороны идёт назад
  'air-bike': (fig, log) => {
    const slant = 8, r = 0.0175, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), yaw = 5;
    const G = {
      kind: 'airbike', axle: [0.3, 0], crank: 0.17, pedal: [0.135, 0.013], saddle: [0, 0], fan: [0.47, 0.62, 0.3], r,
      link: { pin: 0.035, pivot: [0.47, 0.25], arm: 0.19, rod: round(Math.hypot(0.02, 0.25)) },
      grip: { x: 0.235, up: 0.7, ahead: 0.03, lean: [30, 8] }, // рукоять на рычаге: от середины, вверх от оси и вперёд; наклон верха вперёд и внутрь, °
    }, [q, top] = G.pedal, hips = V(0, 1.02, -0.2);
    const link = linkage({ crank: [...G.axle, G.link.pin], pivot: G.link.pivot, arm: G.link.arm, rod: G.link.rod, seat: 0, lift: 0 });
    const axle = (a) => V(-q, G.axle[0] + G.crank * Math.cos(a), G.axle[1] + G.crank * Math.sin(a)), tip = (a) => 20 + 14 * Math.cos(a - rad(285));
    const swing = (a) => link(a).lever, edge = [Math.min, Math.max].map((m) => m(...Array.from({ length: 72 }, (_, i) => swing((i * Math.PI) / 36)))), back = (a) => (swing(a) - edge[0]) / (edge[1] - edge[0]); // 1 — рукоять у корпуса
    const trunk = (a) => {
      const k = Math.sin(a), w = back(a) - back(a + Math.PI); // плечо с той стороны, где рукоять впереди, тоже чуть впереди
      b.pitch = 13; b.roll = -1.2 * k; b.yaw = 1.2 * k;
      b.spine = { flexion: [2, 2.5, 3, 2.5, 1.5], side_bend: 0.26 * k, rotation: -0.24 * k - 0.9 * w };
      b.neck = { flexion: -5, rotation: 1.2 * w };
      b.hipsAt(hips);
    };
    const leg = (a, s = 'r') => onPedal(b, s, { axle: axle(a), x: q, tip: tip(a), yaw, top });
    for (let i = 0; i < 12; i++) {
      trunk(Math.PI / 2); leg(Math.PI / 2);
      hips.z += (axle(Math.PI / 2).z - 0.02 - b.joint('shin_r').z) * 0.9;
      hips.y -= (30 - knees(trunk, leg)[0]) * 0.0028;
    }
    G.saddle = [round(under(b, { trunk, legs: (a) => { leg(a); leg(a + Math.PI, 'l'); }, where: (x, z) => z < hips.z - 0.055 && Math.abs(x) < 0.09 }) + 0.017), round(hips.z)];
    log(`посадка: таз ${cm(hips.y)} ${cm(hips.z)}, седло ${cm(G.saddle[0])}, колени ${knees(trunk, leg).map((v) => v.toFixed(0)).join('…')}°, рычаг ${edge.map((v) => deg(v).toFixed(1)).join('…')}°`);
    const handle = (a) => {
      const l = swing(a), { x, up, ahead, lean: [f, i] } = G.grip, c = Math.cos(l), s = Math.sin(l), t = rad(f) - l;
      return { p: V(-x, G.link.pivot[0] + up * c + ahead * s, G.link.pivot[1] - up * s + ahead * c), axis: V(-Math.sin(rad(i)), -Math.cos(t) * Math.cos(rad(i)), -Math.sin(t) * Math.cos(rad(i))) };
    };
    let e;
    const arm = (a, iters) => {
      const { p, axis } = handle(a), k = back(a), pole = V(-0.55, -1, 0.05).lerp(V(-0.45, -0.7, -1), k);
      b.arm.r = { ...b.arm.r, protraction: lerp(10, -8, k), elevation: lerp(0, -4, k) }; // копия: прошлые кадры уже запомнены
      e = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { iters, lim: { hand: [-40, 40] } });
      return p;
    };
    trunk(0);
    b.aimAt('r', handle(0).p.add(V(0, 0, -0.08)), V(-0.5, -1, -0.3), 0);
    arm(0, 200);
    for (let i = 0; i < 24; i++) { const a = (i / 12) * Math.PI; trunk(a); leg(a); arm(a, 60); if (i % 6 === 0) log(`угол ${(deg(a)).toFixed(0)}: рукоять ${handle(a).p.toArray().map(cm).join(' ')}, ${text(b, e)}`); }
    const rhythm = pushing(1, 2);
    return halves(b, log, {
      rhythm, first: rad(-15) + rhythm.start * TURN, trunk, side: (a) => { leg(a); return arm(a, 40); },
      tracks: (a) => ({ crank: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], tip: [round(rad(tip(a)), 1e5), round(rad(tip(a + Math.PI)), 1e5)], swing: [round(swing(a), 1e5), round(swing(a + Math.PI), 1e5)] }),
      levels: { quadriceps: 1, gluteal: 0.7, hamstring: 0.5, calves: 0.5, latissimus_dorsi: 0.5, chest: 0.4, front_deltoids: 0.45, triceps: 0.45, biceps: 0.4, trapezius_middle: 0.4 }, gear: () => [{ ...G, strap: strap(fig, { z: -0.014, yaw }) }],
    });
  },

  // Ступени едут вниз и назад, человек остаётся на месте: стопа встаёт на верхнюю ступень, едет на ней и переступает через две
  'stair-mill': (fig, log) => {
    const slant = 9, r = 0.0175, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), yaw = 4, wide = 0.095, duty = 0.57, HEEL = 32;
    const G = { kind: 'stairmill', rise: 0.2, run: 0.255, step: [0.78, 0.14], rail: { x: 0.315, front: [1.66, 0.62], back: [1.24, -0.3], r } }, [yl, zn] = G.step, zl = zn + 0.052;
    // перенос в осях лестницы: сначала вверх, потом вперёд — носок проходит над краями двух ступеней
    const fx = clamped([[0, 0], [0.3, 0.02], [0.62, 0.27], [1, 2 * G.run]], 0, 0), fy = clamped([[0, 0], [0.3, 0.235], [0.62, 0.455], [0.85, 0.432], [1, 2 * G.rise]], 0, 0);
    const mod = (f) => ((f % 1) + 1) % 1, smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
    const off = duty - 0.22, loose = clamped([[0, HEEL], [0.25, 40], [0.7, 10], [1, 0]], (HEEL * 1.5 * (1 - duty)) / (duty - off), 0); // пятка поднимается ещё на ступени и опускается уже в воздухе
    const foot = (s, f0) => {
      const f = mod(f0), u = (f - duty) / (1 - duty), up = u > 0;
      const heel = up ? loose(u) : HEEL * smooth((f - off) / (duty - off) * 0.5) * 2;
      return b.step(s, { x: wide, yaw, heel: Math.max(0, heel), y: yl - 2 * G.rise * f + (up ? fy(u) : 0), z: zl - 2 * G.run * f + (up ? fx(u) : 0) });
    };
    const hips = V(0, yl + 0.68, 0), trunk = (a) => {
      const f = a / TURN, c = Math.cos(a - rad(60)); // вес — на той ноге, что стоит на верхней ступени
      b.pitch = 9; b.yaw = 2.5 * Math.cos(a); b.roll = -1.6 * Math.cos(a - rad(20));
      b.spine = { flexion: [1, 1, 0.5, 0, 0], rotation: -0.5 * Math.cos(a), side_bend: 0.32 * Math.cos(a - rad(20)) }; b.neck = { flexion: -2 };
      b.hipsAt(V(-0.014 * c, hips.y + 0.008 * Math.cos(4 * Math.PI * (f - 0.42)), 0));
    };
    const all = Array.from({ length: 48 }, (_, i) => (i / 48) * TURN), bend = () => all.map((a) => { trunk(a); return foot('r', a / TURN); });
    let [lo, hi] = [hips.y - 0.1, hips.y + 0.12]; // самое прямое колено — 12°
    for (let i = 0; i < 16; i++) { hips.y = (lo + hi) / 2; if (Math.min(...bend().map((k) => k.knee - k.miss)) > 12) lo = hips.y; else hi = hips.y; }
    log(`таз ${cm(hips.y)}, колени по кругу ${bend().filter((_, i) => i % 4 === 0).map((k) => k.knee.toFixed(0)).join(' ')}, не достаёт ${Math.max(...bend().map((k) => k.miss)).toFixed(1)} мм, носок от голеностопа ${cm(fig._sole.tip)}, пятка ${cm(fig._sole.back)}`);
    const { front: [yf, zf], back: [yb, zb], x } = G.rail, slope = Math.atan2(yf - yb, zf - zb), zh = 0.24, P = V(-x, yb + (zh - zb) * Math.tan(slope), zh), axis = V(0, -Math.sin(slope), -Math.cos(slope)), pole = V(-0.5, -0.4, -1);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 1, elevation: -3 });
    trunk(0);
    b.aimAt('r', P.clone().add(V(0, 0.06, -0.04)), pole, 0);
    let e;
    const arm = (iters) => (e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, pole, 160)], { iters, lim: { hand: [-40, 40] } }));
    arm(200);
    log(`руки: рукоять ${P.toArray().map(cm).join(' ')}, ${text(b, e)}`);
    const rhythm = pushing(1.8, 2, { ramp: 0.3, work: 0.6 });
    return halves(b, log, {
      rhythm, first: rhythm.start * TURN, trunk, side: (a) => { foot('r', a / TURN); arm(40); return P; },
      tracks: (a) => ({ stairs: [round(Math.cos(2 * a), 1e5), round(Math.sin(2 * a), 1e5)] }),
      levels: { gluteal: 1, quadriceps: 1, hamstring: 0.6, calves: 0.6, soleus: 0.5 }, gear: () => [G],
    });
  },

  // Рукояти тянут сверху вниз: сначала корпус и руки вместе, в конце руки разгибаются мимо бёдер
  'ski-erg': (fig, log) => {
    const slant = 8, r = 0.016, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), FLOOR = 0.034;
    const G = { kind: 'skierg', pulley: [0.17, 2.12, 0.62], z: 0.8, floor: FLOOR, r }, feet = { x: 0.105, z: 0, y: FLOOR, yaw: 6 };
    const key = (list) => clamped(list, 0, 0), Yh = key([[0, 0.455], [0.3, 0.17], [0.62, -0.26], [1, -0.545]]), Zh = key([[0, 0.35], [0.3, 0.37], [0.62, 0.23], [1, -0.07]]), Xh = key([[0, 0.17], [0.5, 0.2], [1, 0.262]]);
    const POLE = [V(-0.75, -0.6, -0.1), V(-0.5, -1, -0.1), V(-0.3, 0.1, -1)];
    let e, prev = null;
    const body = (w) => {
      const bow = [2, 3, 3.5, 3.5, 3].map((v) => v * w);
      stand(b, { feet, hip: FLOOR + lerp(0.882, 0.785, w), lean: lerp(1, 36, w), spine: bow, neck: lerp(-2, -4, w) });
    };
    const arm = (q, iters) => {
      const sh = b.joint('upper_arm_r'), p = V(-Xh(q), sh.y + Yh(q), sh.z + Zh(q)), pole = POLE[0].clone().multiplyScalar((1 - q) ** 2).addScaledVector(POLE[1], 2.4 * q * (1 - q)).addScaledVector(POLE[2], q * q);
      b.arm.r = { ...b.arm.r, protraction: lerp(8, -4, q), elevation: lerp(9, -5, q) };
      if (!prev) b.aimAt('r', p, pole, 0);
      e = b.reach('r', (h) => [at(h.hold, p), along(h.palm, V(1, 0, 0), 25), elbowTo(h, pole, 120)], { iters, wrist: 0, stiff: 3 });
      b.mirror('r', ['arm']);
      prev = p;
      return p;
    };
    const rhythm = tempo([{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 1 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 1.1 }]), clip = (x) => s5(Math.min(1, Math.max(0, x)));
    const share = (t) => { // [наклон корпуса, ход рук]: корпус чуть опережает руки, обратно — тоже
      const [, up, top, down] = rhythm.phases;
      if (t < up.from) return [0, 0];
      if (t < up.to + 0.05) { const x = (t - up.from) / 1.05; return [clip(x / 0.85), clip(x)]; }
      if (t < top.to) return [1, 1];
      const x = (t - down.from) / (down.to - down.from);
      return [1 - clip(x), 1 - clip(x / 0.95)];
    };
    body(0); arm(0, 200);
    for (let i = 0; i <= 20; i++) { body(i / 20); arm(i / 20, 80); if (i % 4 === 0) log(`ход ${i * 5} %: кисть ${prev.toArray().map(cm).join(' ')}, ${text(b, e)}, таз ${b.hips().toArray().map(cm).join(' ')}, большой палец ${b.hand('r').dir.negate().toArray().map((v) => v.toFixed(2)).join(' ')}`); }
    for (let i = 20; i >= 0; i--) { body(i / 20); arm(i / 20, 60); }
    let turn = 0;
    const total = rhythm.total, speed = (t) => { const [, up, , down] = rhythm.phases; return t > up.from && t < up.to ? lerp(0.8, 1.35, clip((t - up.from) / 1)) : lerp(1.35, 0.8, (((t - up.to) % total) + total) % total / (total - 1)); }, N = 2400, turns = [0];
    for (let i = 0; i < N; i++) turns.push(turns[i] + speed((i / N) * total));
    const res = strokes(b, log, {
      rhythm, levels: { latissimus_dorsi: 1, triceps: 0.8, abs: 0.8, gluteal: 0.45, hamstring: 0.4, quadriceps: 0.3, back_deltoids: 0.45, teres: 0.5 }, gear: () => [G],
      pose: (t) => {
        const [w, q] = share(t % total);
        body(w);
        const p = arm(q, 40).clone();
        turn = (turns[Math.round(((t % total) / total) * N)] / turns[N]) * 4 * TURN;
        const [g] = [b.grip('r', b.world())], quat = g[6] < 0 ? g.map((v, i) => (i > 2 ? -v : v)) : g;
        return { at: { r: p, l: V(-p.x, p.y, p.z) }, tracks: { grip: quat, fan: [round(Math.cos(turn), 1e4), round(Math.sin(turn), 1e4)] } };
      },
    });
    const { grip, ...tracks } = res.extra.tracks; // рукояти приложение ищет под своим именем
    Object.assign(res.extra, { grip, tracks });
    return res;
  },

  // Земля едет назад, сани и руки стоят: стопа отталкивается носком далеко позади таза и коротким шагом возвращается под него
  'sled-push': (fig, log) => {
    const slant = 6, r = 0.0215, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), top = 0.014, turn = 14 / 15, duty = 0.57, S = 0.5, wide = 0.085, yaw = 4;
    const hips = V(0, 0.775, 0), Z1 = -0.085, speed = S / (duty * turn), k1 = -S / duty * (1 - duty), mod = (f) => ((f % 1) + 1) % 1; // Z1 — голеностоп под стопой в начале опоры
    const swing = clamped([[0, Z1 - S], [0.45, Z1 - S * 0.47], [0.82, Z1 + 0.035], [1, Z1]], k1, k1), heelOn = clamped([[0, 16], [0.22, 14], [0.4, 32], [duty, 52]], -20, 60), heelUp = clamped([[0, 52], [0.35, 52], [0.75, 28], [1, 16]], 60 * (1 - duty), -20 * (1 - duty));
    const foot = (s, f0) => {
      const f = mod(f0), u = (f - duty) / (1 - duty);
      return u > 0 ? b.step(s, { x: wide, yaw, z: swing(u), y: top + 0.003 + 0.06 * 16 * u * u * (1 - u) ** 2, heel: heelUp(u) }) : b.step(s, { x: wide, yaw, z: Z1 - (S * f) / duty, y: top + 0.003, heel: heelOn(f) });
    };
    const trunk = (a) => {
      const c = Math.cos(a - rad(30));
      b.pitch = 41; b.yaw = 3 * c; b.roll = -1.2 * c;
      b.spine = { flexion: [2, 2, 2, 2, 1], rotation: -0.6 * c, side_bend: 0.24 * c }; b.neck = { flexion: -9 };
      b.hipsAt(V(-0.01 * c, hips.y + 0.007 * Math.cos(2 * a - rad(200)), hips.z));
    };
    const all = Array.from({ length: 24 }, (_, i) => (i / 24) * TURN), legs = () => all.map((a) => { trunk(a); return foot('r', a / TURN); });
    let [lo, hi] = [0.66, 0.88];
    for (let i = 0; i < 16; i++) { hips.y = (lo + hi) / 2; if (Math.min(...legs().map((k) => k.knee - k.miss)) > 27) lo = hips.y; else hi = hips.y; }
    log(`таз ${cm(hips.y)}, скорость ${speed.toFixed(2)} м/с, колени по кругу ${legs().map((k) => k.knee.toFixed(0)).join(' ')}`);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 6, elevation: 0 });
    trunk(rad(30));
    const X0 = 0.245, sh = b.joint('upper_arm_r'), P = V(-X0, sh.y - 0.09, 0), axis = V(0, -1, 0), pole = V(-0.6, -1, 0);
    P.z = sh.z + Math.sqrt(0.572 ** 2 - (P.y - sh.y) ** 2 - (P.x - sh.x) ** 2);
    b.aimAt('r', P.clone().add(V(0, 0, -0.1)), pole, 0);
    let e;
    const arm = (iters) => (e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, pole, 120)], { iters, lim: { hand: [-40, 40] } }));
    arm(200);
    for (const a of all) { trunk(a); arm(40); }
    log(`руки: рукоять ${P.toArray().map(cm).join(' ')}, ${text(b, e)}`);
    const rhythm = pushing(turn, 3, { ramp: 0.36, work: 0.6 }), G = { kind: 'sled', x: X0, z: round(P.z), hold: round(P.y), r, road: { loop: round(speed * turn), marks: 2, top } };
    return halves(b, log, {
      rhythm, first: rhythm.start * TURN, trunk, side: (a) => { foot('r', a / TURN); arm(40); return P; },
      tracks: (a) => ({ belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] }),
      levels: { quadriceps: 1, gluteal: 1, hamstring: 0.65, calves: 0.75, soleus: 0.6, abs: 0.3, triceps: 0.3, front_deltoids: 0.3 }, gear: () => [G],
    });
  },

  // Руки по очереди вверх и вниз, волна бежит по канату к креплению; форма каната считается в приложении (gear/cardio3.ts, ropes)
  'battle-ropes': (fig, log) => {
    const slant = 4, r = 0.019, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = { x: 0.2, z: 0, yaw: 14 }, X0 = 0.215;
    stand(b, { feet, hip: 0.8, lean: 21, spine: [2, 2.5, 3, 3, 2], neck: -5 }, log);
    const hips = b.hips(), Y0 = 0.895, A = 0.15;
    const trunk = (a) => {
      const k = Math.sin(a - 0.3);
      b.pitch = 21; b.roll = 0; b.yaw = 1.5 * k;
      b.spine = { flexion: [2, 2.5, 3, 3, 2], rotation: 0.9 * k, side_bend: 0.5 * k }; b.neck = { flexion: -5, rotation: -1.6 * k, side_bend: -0.7 * k };
      b.hipsAt(V(0, hips.y + 0.006 * Math.cos(2 * a), hips.z));
    };
    trunk(0);
    const z0 = b.joint('upper_arm_r').z + 0.325;
    let e;
    const arm = (a, iters) => {
      const k = Math.sin(a), p = V(-X0, Y0 + A * k, z0 + 0.085 * k), pole = V(-0.45, -0.75, -0.65), t = V(0.04, 0.2 + 0.25 * Math.cos(a), 1).normalize(); // t — куда канат выходит из кулака
      b.arm.r = { ...b.arm.r, protraction: 3 - 3 * k, elevation: -2 + 3 * k };
      e = b.reach('r', (h) => [at(h.hold, p), along(h.dir.clone().negate(), t, 7), along(h.palm, V(1, 0, 0), 14), elbowTo(h, pole, 130)], { iters, stiff: 5, lim: { deviation: [-25, 40] } });
      return p;
    };
    b.aimAt('r', V(-X0, Y0, z0 - 0.06), V(-0.45, -0.75, -0.65), 0);
    arm(0, 200);
    for (let i = 0; i < 40; i++) { const a = (i / 20) * TURN; trunk(a); arm(a, 60); if (i > 19 && i % 5 === 0) log(`угол ${((i - 20) * 18)}: ${text(b, e)}, большой палец ${b.hand('r').dir.negate().toArray().map((v) => v.toFixed(2)).join(' ')}`); }
    const rhythm = pushing(2 / 3, 3, { ramp: 0.3, work: 0.6 }), G = { kind: 'ropes', r, hand: [X0, Y0, round(z0)], swing: A, anchor: [0.055, 2.75], waves: 1.75 };
    return halves(b, log, {
      rhythm, first: rad(90), trunk, side: (a) => { b.step('r', feet); return arm(a, 40); },
      tracks: (a) => {
        const w = b.world(), end = (s) => { const h = b.hand(s, w); return [...h.hold.toArray(), ...h.dir.clone().negate().toArray()].map((v) => round(v, 1e5)); };
        return { ropeR: end('r'), ropeL: end('l'), wave: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] };
      },
      levels: { front_deltoids: 1, deltoid_lateral: 0.8, abs: 0.7, obliques: 0.6, latissimus_dorsi: 0.6, biceps: 0.5, triceps: 0.5, forearm: 0.6, quadriceps: 0.45, gluteal: 0.45, lower_back: 0.35 }, gear: () => [G],
    });
  },
};
