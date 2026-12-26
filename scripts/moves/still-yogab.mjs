// Неподвижные картинки: йога сидя, лёжа и на коленях. Одна поза, помощники — lib/still-yogab.mjs
import { Body } from './lib/body.mjs';
import { freeze, frameAt } from './lib/still.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress } from './lib/hands.mjs';
import { inLine, longHand } from './lib/asana-pose.mjs';
import { THIGH, allFours, armSpan, flatLeg, kneel, onLap, palmDown, props, shape, shinDown } from './lib/yoga-floor.mjs';
import { F, SIDES, V, X, Y, Z, bisect, calm, done, foot, hand, handOn, leg, legSpan, lieDown, longLeg, matUnder, minimize, openHand, palmOnSkin, palmQ, part, rad, restArm, sit, skinAt, tent, trunk } from './lib/still-yogab.mjs';
import { moves as yoga } from './yoga.mjs';

const LEG = (s) => new RegExp(`^(thigh|shin)(_ease\\d)?_${s}$`), FOOT = (s) => new RegExp(`^(foot|toes)_${s}$`), LOW = (s) => new RegExp(`^(shin(_ease\\d)?|foot|toes)_${s}$`);
const TALL = { pitch: 0, spine: { flexion: [1, 0, -1, -1, -1] }, neck: { flexion: 0 } };

/** Ладонь сверху на своём колене, пальцы вперёд и чуть вниз: k — доля бедра. */
const onKnee = (b, s, k, log, { n = V(0, 1, 0), inward = 0.05, pole, ...more } = {}) => {
  const a = b.joint('thigh_' + s), d = b.joint('shin_' + s).sub(a), m = s === 'r' ? 1 : -1;
  return palmOnSkin(b, s, { host: LEG(s), c: a.clone().addScaledVector(d, k), n, dir: V(m * inward, -0.2, 1), hold: 'thigh_' + s, pole: pole ?? V(-m * 0.6, -0.5, -0.6), flex: [10, 12], firm: 4, ...more }, log);
};

export const moves = {
  // Ваджрасана: таз на пятках, ладони на бёдрах — исходное положение позы ребёнка
  's100040': (fig, log) => { const r = yoga['child-pose'](fig, log); return freeze(r, frameAt(r, 'low'), { levels: { quadriceps: 0.6, 'tibialis_anterior': 0.7, lower_back: 0.35 }, gear: [{ kind: 'mat', width: 0.66, length: 1.2, thick: F, z: -0.17 }] }); },

  // Сукхасана: голени скрещены, стопы под коленями
  's100043': (fig, log) => {
    const b = new Body(fig);
    trunk(b, TALL);
    const legs = () => { foot(b, 'r', { p: V(0.06, 0, 0.32), toe: V(1, 0, -0.1), up: V(0, 0, 1), pole: V(-1, 0.32, 0.2) }); foot(b, 'l', { p: V(-0.05, 0, 0.21), toe: V(-1, 0, 0.1), up: V(0, 0.1, 1), pole: V(1, 0.32, 0.2) }); };
    sit(b, legs);
    for (const s of SIDES) onKnee(b, s, 0.86, log);
    return done(b, log, { levels: { abductors: 0.8, gluteal: 0.5, lower_back: 0.5 }, gear: [matUnder(b, { length: 1.2 })] });
  },

  // Падмасана: каждая стопа на противоположном бедре подошвой вверх, тыльная сторона кистей на коленях
  's100041': (fig, log) => {
    const b = new Body(fig);
    trunk(b, TALL);
    const FEET = { r: { p: V(0.075, 0.2, 0.165), toe: V(1, 0.02, 0.1), up: V(0, -1, 0.25) }, l: { p: V(-0.07, 0.25, 0.225), toe: V(-1, -0.1, 0), up: V(0, -1, 0.2) } };
    // колени опускаются к коврику: правое лежит, левое чуть выше — его голень идёт поверх правой
    const legs = () => { for (const s of SIDES) { const m = s === 'r' ? -1 : 1, knee = b.patch('колено ' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}`), (p) => p[1] < 0.47 && p[1] > 0.32); bisect((k) => { foot(b, s, { ...FEET[s], pole: V(m, k, 0.45) }); return b.gap(knee, Y, F) - (s === 'r' ? -0.004 : 0.02); }, 0.3, -1.6, 14); } };
    sit(b, legs);
    const H = openHand(fig, { curl: [16, 14, 8] });
    for (const s of SIDES) { const m = s === 'r' ? -1 : 1, c = b.joint('thigh_' + s).lerp(b.joint('shin_' + s), 0.93), top = skinAt(b, LEG(s), c, Y, 0.03), d = V(m * 0.3, -0.08, 1).normalize(); b.fingers[s] = calm(0.35); hand(b, s, { p: V(c.x, top.y + 0.017, c.z).addScaledVector(d, -0.055), q: palmQ(H, s, V(0, -1, 0.1), d), pole: V(m, -0.7, -0.3), twist: 60 }); }
    return done(b, log, { levels: { abductors: 0.7, gluteal: 0.8, 'deep_hip_rotators': 0.8, lower_back: 0.45 }, gear: [matUnder(b, { length: 1.2 })] });
  },

  // Вирасана: таз на полу между стопами
  's100038': (fig, log) => {
    const b = new Body(fig);
    trunk(b, TALL);
    sit(b, () => hero(b));
    const H = openHand(fig, { spread: 4 });
    dress(b, H);
    b.aimAt('r', onLap(b, H, 0.55, { out: -0.12 }).p, V(-0.6, -0.2, -1), -120);
    for (let i = 0; i < 3; i++) props(b, onLap(b, H, 0.55, { out: -0.12 }), V(-0.6, -0.2, -1));
    return done(b, log, { levels: { quadriceps: 1, 'tibialis_anterior': 0.6, lower_back: 0.35 }, gear: [matUnder(b, { length: 1.2 })] });
  },

  // Дандасана: ноги прямые вместе, пальцы рук опираются у бёдер
  's100046': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { ...TALL, pitch: 1, scap: { elevation: -10, protraction: -4 } });
    sit(b, () => SIDES.forEach((s) => longLeg(b, s, { yaw: -2.2, point: -4, roll: 2, bend: 0, raise: 0.016 })), { sink: 0.001 });
    for (const s of SIDES) tent(b, s, { x: s === 'r' ? -0.235 : 0.235, z: -0.02, a: 28 });
    return done(b, log, { levels: { quadriceps: 0.7, hamstring: 0.6, abs: 0.6, lower_back: 1 }, gear: [matUnder(b)] });
  },

  // Джану Ширшасана: наклон к прямой ноге, кисти держат стопу
  's100047': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { pitch: 44, spine: { flexion: [9, 11, 11, 10, 8], rotation: -3 }, neck: { flexion: 6 }, scap: { protraction: 14, elevation: 4 } });
    sit(b, () => { longLeg(b, 'r', { yaw: 1, point: 4, roll: 4 }); foot(b, 'l', { p: V(0.055, 0, 0.27), toe: V(0.05, 0, 1), up: V(1, 0.12, 0), pole: V(1, 0.02, 0.15) }); });
    for (const s of SIDES) { const m = s === 'r' ? -1 : 1, a = b.joint('foot_r'), t = b.joint('toes_r'); palmOnSkin(b, s, { host: FOOT('r'), c: a.clone().lerp(t, 0.75), n: V(m, 0.1, -0.25), dir: V(0, 0.25, 1), hold: 'foot_r', pole: V(m, -0.5, 0), flex: [30, 40] }, log); }
    return done(b, log, { levels: { 'hamstring@r': 1, 'calves@r': 0.5, lower_back: 0.7 }, gear: [matUnder(b)] });
  },

  // Паривритта Джану Ширшасана: наклон боком к прямой левой ноге, грудь раскрыта вперёд и вверх
  's100048': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { roll: 31, pitch: 13, spine: { side_bend: [7, 8, 9, 9, 8], rotation: [-3, -4, -4, -4, -4] }, neck: { side_bend: 4, rotation: -8 }, scapR: { elevation: 0, protraction: 4 }, scapL: { protraction: 20 } });
    sit(b, () => { longLeg(b, 'l', { yaw: 73, point: 0, roll: 2 }); foot(b, 'r', { p: V(0.095, 0, 0.18), toe: V(0.95, 0, 0.32), up: V(-0.32, 0.1, 0.95), pole: V(-1, 0.15, 0.35) }); });
    // левое предплечье лежит на коврике перед прямой ногой, ладонью вверх
    const H = openHand(fig), d = b.joint('foot_l').sub(b.joint('shin_l')).setY(0).normalize();
    b.fingers.l = calm(0.8);
    handOn(b, 'l', { p: V(0.67, F + 0.035, 0.39), q: palmQ(H, 'l', V(0, -1, 0.1), d), pole: V(-0.4, -1, 0.5), twist: 60 });
    b.fingers.r = longHand.fingers; inLine(b, 'r', V(0.9, 0.1, 0.36), V(0.1, -1, 0.1), { bend: 16 });
    return done(b, log, { levels: { 'latissimus_dorsi@r': 1, 'obliques@r': 1, 'hamstring@l': 0.7, abductors: 0.4 }, gear: [{ ...matUnder(b, { along: 'x', length: 1.9, width: 0.8 }), z: 0.16 }] });
  },

  // Маричьясана III: корпус повёрнут к согнутому правому колену, левый локоть за ним, правая рука сзади
  's100051': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { pitch: 7, yaw: -6, spine: { flexion: [1, 0, 0, 0, 0], rotation: [-7, -8, -9, -10, -10] }, neck: { rotation: -12, flexion: -1 }, scapL: { protraction: 20 }, scapR: { protraction: -12, elevation: -6 } });
    sit(b, () => { longLeg(b, 'l', { yaw: 3, point: 0, roll: 3 }); foot(b, 'r', { p: V(-0.08, 0, 0.3), toe: V(-0.06, 0, 1), up: Y, pole: V(0.1, 1, 0.45) }); });
    const k = b.joint('shin_r'), H = openHand(fig, { spread: 0 });
    b.fingers.l = H.fingers;
    log('колено', k.toArray().map((v) => v.toFixed(3)).join(' '), 'плечо л', b.joint('upper_arm_l').toArray().map((v) => v.toFixed(3)).join(' '));
    hand(b, 'l', { p: V(k.x - 0.2, k.y + 0.13, k.z + 0.12), q: palmQ(H, 'l', V(1, 0, 0.1), V(0, 1, 0)), pole: V(-0.1, -1, 0.3) });
    tent(b, 'r', { x: -0.2, z: -0.27, yaw: 150, a: 28, pole: V(-0.3, 0, -1) });
    return done(b, log, { levels: { obliques: 1, lower_back: 0.8, 'gluteal@r': 0.6, rhomboids: 0.5 }, gear: [matUnder(b)] });
  },

  // Супта Баддха Конасана: подошвы сомкнуты, колени лежат на валиках
  's100065': (fig, log) => {
    const b = new Body(fig), z = 0.36;
    const q = V(-1, -0.12, 0), legs = () => { for (const s of SIDES) { const m = s === 'r' ? -1 : 1; foot(b, s, { p: V(m * 0.078, 0, z), toe: Z, up: V(m, 0.12, 0), pole: V(m, 0.42, 0) }); } };
    legs(); lieDown(b); legs();
    for (const s of SIDES) restArm(b, s, { out: 34 });
    const k = b.joint('shin_r'), h = b.joint('thigh_r').lerp(k, 0.97), top = lowNear(b, LEG('r'), h, 0.05);
    log('под коленом', top.toFixed(3), h.toArray().join(' '));
    const pads = SIDES.map((s) => ({ kind: 'bolster', at: [s === 'r' ? h.x : -h.x, F, h.z], size: [0.16, top - F - 0.003, 0.34] }));
    return done(b, log, { levels: { abductors: 1, gluteal: 0.4, lower_back: 0.3 }, gear: [{ ...matUnder(b, { width: 0.95 }) }, ...pads] });
  },

  // Випарита Карани: таз у стены, прямые ноги лежат на ней, руки свободно на полу
  's100066': (fig, log) => {
    const b = new Body(fig), legs = () => { for (const s of SIDES) { const m = s === 'r' ? -1 : 1, h = b.joint('thigh_' + s); leg(b, s, { ankle: h.add(V(m * 0.004, 0.8185, 0.055)), pole: V(m * 0.06, 0, -1), flex: -4 }); } };
    legs(); lieDown(b, { spine: [2, 2, 0, -3, -4] }); legs();
    for (const s of SIDES) restArm(b, s, { out: 30 });
    const w = b.world(), P = b.fig.surface(w).P; let back = -Infinity;
    for (let i = 0; i < P.length; i += 3) if (P[i + 1] > 0.05) back = Math.max(back, P[i + 2]);
    log('стена', back.toFixed(3));
    const mat = matUnder(b, { length: 1.2 }), wall = back - 0.004;
    return done(b, log, { levels: { hamstring: 1, calves: 0.6, lower_back: 0.4 }, gear: [{ ...mat, width: 0.8, z: wall - 0.77 }, { kind: 'wall', z: wall, width: 1.15, height: 1.2 }] });
  },

  // Супта Падангуштхасана: прямая правая нога вверх, ремень на стопе, концы в руках
  's100063': (fig, log) => {
    const b = new Body(fig, gripFor(fig, 0.012)), legs = () => { const h = b.joint('thigh_r'), l = legSpan(b, 3); leg(b, 'r', { ankle: h.add(V(0, l * Math.sin(rad(92)), l * Math.cos(rad(92)))), pole: V(-0.05, 0, -1), flex: 4 }); longLeg(b, 'l', { yaw: 3, point: 8 }); };
    legs(); lieDown(b, { spine: [2, 2, 0, -3, -4] }); legs();
    const sole = b.surface(b.patch('подошва', /^(foot|toes)_r/)), a = b.joint('foot_r'), t = b.joint('toes_r'), mid = a.clone().lerp(t, 0.55), top = (x) => { let y = 0; for (let i = 0; i < sole.length; i += 3) if (Math.abs(sole[i] - x) < 0.007 && Math.abs(sole[i + 2] - mid.z) < 0.012) y = Math.max(y, sole[i + 1]); return y; };
    let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < sole.length; i += 3) if (Math.abs(sole[i + 2] - mid.z) < 0.012) { x0 = Math.min(x0, sole[i]); x1 = Math.max(x1, sole[i]); }
    const G = { r: V(x0 - 0.07, 0.47, -0.3), l: V(x1 + 0.07, 0.47, -0.3) }, over = V(mid.x, top(mid.x), mid.z);
    for (const s of SIDES) {
      const m = s === 'r' ? -1 : 1;
      let best;
      for (const twist of [-90, -30, 30, -150]) {
        b.aimAt(s, G[s].clone().add(V(m * 0.05, -0.04, -0.05)), V(m * 0.8, -0.6, 0.2), twist);
        const o = b.reach(s, (h) => [[h.hold.x - G[s].x, h.hold.y - G[s].y, h.hold.z - G[s].z].map((v) => v * 1000), h.dir.clone().sub(V(m * 0.45, -0.55, -0.7).normalize()).multiplyScalar(14).toArray(), h.elbow.clone().sub(h.shoulder).normalize().sub(V(m * 0.6, 0.1, 0.7).normalize()).multiplyScalar(6).toArray()], { iters: 80, stiff: 3, lim: { deviation: [-18, 18], hand: [-35, 30] } });
        if (!best || o.error < best.error) best = { ...o, arm: b.arm[s] };
      }
      b.arm[s] = best.arm;
      const r = best;
      log(`хват ${s}: ошибка ${r.error.toFixed(1)}, ${b.text(s)}`);
    }
    const pts = [], side = [], put = (p, d) => { pts.push(p.toArray()); side.push(d); };
    const run = (s) => { const h = b.hand(s), out = h.dir, m = s === 'r' ? -1 : 1; return { hold: h.hold, tail: h.hold.clone().addScaledVector(out, 0.05), end: h.hold.clone().addScaledVector(out, 0.09).add(V(-m * 0.05, -0.08, -0.02)), up: h.hold.clone().addScaledVector(out, -0.05) }; };
    const R = run('r'), L = run('l'), e = 0.002, Zs = [0, 0, 1];
    for (const p of [R.end, R.tail, R.hold, R.up]) put(p, Zs);
    put(V(x0 - e, top(x0 + 0.008) - 0.035, mid.z), Zs); put(V(x0 - e + 0.002, top(x0 + 0.008) - 0.006, mid.z), Zs);
    for (const k of [0.2, 0.4, 0.6, 0.8]) { const x = x0 + (x1 - x0) * k; put(V(x, top(x) + e, mid.z), Zs); }
    put(V(x1 + e - 0.002, top(x1 - 0.008) - 0.006, mid.z), Zs); put(V(x1 + e, top(x1 - 0.008) - 0.035, mid.z), Zs);
    for (const p of [L.up, L.hold, L.tail, L.end]) put(p, Zs);
    return done(b, log, { levels: { 'hamstring@r': 1, 'calves@r': 0.6, 'gluteal@r': 0.4 }, gear: [matUnder(b), { kind: 'strap', pts, side, width: 0.03 }] });
  },

  // Джатхара Паривартанасана: прямые ноги вместе опущены вправо, лопатки на полу, взгляд влево
  's100068': (fig, log) => {
    const b = new Body(fig), side = b.patch('бок таза', /^(pelvis|thigh(_ease\d)?_r)$/, (p) => p[1] > 0.6), blade = (s) => b.patch('лопатка ' + s, /^(spine_0[45]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.1 && p[0] * (s === 'r' ? -1 : 1) > 0.03);
    const legs = () => {
      const h = b.joint('thigh_r'), g = b.joint('thigh_l'), l = legSpan(b, 3), lie = (s, y) => { const c = s === 'r' ? h : g; return foot(b, s, { p: V(c.x - Math.sqrt(l * l - 0.12 ** 2 - (c.y - (y || 0.05)) ** 2), y, h.z + 0.12), toe: V(0.1, 0, -1), up: V(1, 0, 0.1), pole: V(0, 0.05, -1) }); };
      lie('r', 0); lie('l', b.joint('foot_r').y + 0.112);
    };
    const put = ([p, r, y, f, c, e]) => { Object.assign(b, { pitch: p, roll: r, pelvis: { rotation: -48 }, spine: { rotation: [9, 9, 10, 9, 8], flexion: [f, f, 0, c, c], side_bend: [e, e, e, 0, 0] } }); b.shift.set(0, y / 100, 0); };
    b.yaw = 0; b.neck = { rotation: 16 };
    // таз лежит на боку и поднят выше лопаток: спина плавно приходит к нему
    const x = minimize([-90, 0, 12, 0, 0, 0], (v) => { put(v); legs(); const w = b.world(), gap = (p) => (b.gap(p, Y, F, w)) * 1000; return [gap(side) + 10, gap(blade('r')) + 5, gap(blade('l')) + 5, (v[0] + 90) * 0.1, v[1] * 1.5, v[3] * 0.3, v[4] * 0.3, v[5] * 0.3]; }, [], { h: 0.02, iters: 25 }).x;
    put(x); b.shift.z -= b.hips().z; b.shift.x -= b.joint('spine_05').x; legs();
    let lo = -25, hi = 25; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; b.neck = { rotation: 17, flexion: m }; if (b.gap(b.patch('вся голова', /^head/), Y, F) > -0.004) hi = m; else lo = m; }
    log('скручивание', x.map((v) => v.toFixed(1)).join(' '), 'шея', lo.toFixed(1));
    for (const s of SIDES) restArm(b, s, { out: s === 'r' ? 96 : 84 });
    return done(b, log, { levels: { obliques: 1, abs: 0.5, lower_back: 0.8, 'gluteal@l': 0.5 }, gear: [{ ...matUnder(b), width: 0.9 }] });
  },

  // Павана Муктасана: оба колена прижаты к груди, руки обхватили голени
  's100071': (fig, log) => {
    const b = new Body(fig);
    for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 126, abduction: 4 }, shin: { flexion: 128 }, foot: { dorsiflexion: -18 }, toes: {} }; Object.assign(b.arm[s], { protraction: 8, elevation: 2 }); }
    lieDown(b, { spine: [7, 7, 4, -2, -4] });
    for (const s of SIDES) {
      const m = s === 'r' ? -1 : 1, k = b.joint('shin_' + s), a = b.joint('foot_' + s), d = a.clone().sub(k).normalize(), front = b.joint('thigh_' + s).sub(k); front.addScaledVector(d, -front.dot(d)).normalize().negate();
      palmOnSkin(b, s, { host: LOW(s), c: k.clone().lerp(a, 0.42), n: front.clone().multiplyScalar(0.75).add(V(m * 0.75, 0, 0)), dir: V(-m, 0, 0).addScaledVector(front, 0.8).addScaledVector(d, 0.25), hold: 'shin_' + s, pole: V(m, -0.45, 0.1), flex: [25, 35] }, log);
    }
    return done(b, log, { levels: { lower_back: 1, gluteal: 0.8, abs: 0.3 }, gear: [matUnder(b, { length: 1.2 })] });
  },

  // Супта Вирасана: стопы по бокам от таза, спина и голова на валике
  's100039': (fig, log) => {
    const b = new Body(fig), top = F + 0.165, back = b.patch('верх спины', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.02 && Math.abs(p[0]) < 0.13), nape = b.patch('nape', /^head/, (p, n) => n[2] < -0.1);
    const spine = { flexion: [-9, -10, -8, -4, -1] };
    const put = (p) => { trunk(b, { pitch: p, spine, neck: b.neck }); sit(b, () => hero(b)); };
    let lo = -80, hi = -25;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; put(m); if (b.gap(back, Y, top) > -0.012) hi = m; else lo = m; }
    lo = -20; hi = 25;
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; b.neck = { flexion: m }; if (b.gap(nape, Y, top) > -0.012) hi = m; else lo = m; }
    log('наклон', b.pitch.toFixed(1), 'шея', lo.toFixed(1), 'плечи', b.joint('upper_arm_r').toArray().map((v) => v.toFixed(3)).join(' '));
    for (const s of SIDES) restArm(b, s, { out: 40 });
    return done(b, log, { levels: { quadriceps: 1, 'iliacus': 0.6, 'psoas_major': 0.6, abs: 0.5 }, gear: [matUnder(b, { width: 0.8 }), { kind: 'bolster', at: [0, F, -0.56], size: [0.3, 0.165, 0.76] }] });
  },

  // Макарасана: лёжа на животе, лоб на сложенных ладонях, ноги свободно разведены
  's100036': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -2 }), chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);
    dress(b, H);
    const last = {}, put = (p) => { trunk(b, { pitch: p, spine: { flexion: [-1, -2, -3, -4, -3] }, neck: b.neck, scap: { protraction: 6, elevation: 14 } }); b.hipsAt(V(0, 0.113, 0)); for (const s of SIDES) last[s] = flatLeg(b, s, { x: 0.2, last: last[s] }); };
    b.pitch = 85; bisect((p) => { put(p); return b.gap(chest, Y, F) + 0.012; }, 70, 100, 14);
    bisect((n) => { b.neck = { flexion: n }; return b.gap(part(b, 'голова'), Y, F) - 0.055; }, -25, 20);
    const h = b.joint('head'), z = h.z + 0.085;
    log('наклон', b.pitch.toFixed(1), 'шея', b.neck.flexion.toFixed(1), 'голова', h.toArray().map((v) => v.toFixed(3)).join(' '));
    handOn(b, 'l', { p: V(0.095, F + H.lift, z), q: palmQ(H, 'l', Y, V(-1, 0, 0.12)), pole: V(1, 0, 0.1), twist: -90 });
    handOn(b, 'r', { p: V(-0.095, F + 0.05, z - 0.004), q: palmQ(H, 'r', V(0, 1, 0), V(1, 0, 0.12)), pole: V(-1, 0, 0.1), twist: -90 }, F + 0.037);
    return done(b, log, { levels: { lower_back: 0.8, chest: 0.3, abs: 0.3 }, gear: [matUnder(b, { width: 0.8 })] });
  },

  // Сасангасана: макушка на полу у коленей, спина округлена, руки держат пятки
  's100037': (fig, log) => {
    const b = new Body(fig), spot = shinDown(fig, { x: 0.06, z: 0 }), head = part(b, 'голова'), heel = V(-0.11, 0.09, -0.43);
    const put = ([p, lean, k, n]) => {
      trunk(b, { pitch: p, spine: { flexion: [1.1, 1.1, 1.1, 1.1, 0.9].map((v) => v * k) }, neck: { flexion: n }, scap: { protraction: 2, elevation: -4 } });
      b.hipsAt(V(0, spot.K.y + THIGH * Math.cos(rad(lean)), -THIGH * Math.sin(rad(lean)))); kneel(b, 'r', spot); b.mirror('r', ['leg']);
    };
    const x = minimize([75, 8, 14, 12], (v) => {
      put(v); const w = b.world(), up = V(0, 1, 0).transformDirection(w[b.id('head')]), S = b.joint('upper_arm_r', w);
      return [(b.gap(head, Y, F, w) + 0.005) * 1000, (up.z + 0.12) * 60, (S.distanceTo(heel) - 0.49) * 500, (v[1] - 6) * 0.8, (v[2] - 15) * 1.5, (v[3] - 14) * 1.2, (v[0] - 75) * 0.1];
    }, [[20, 130], [-10, 30], [5, 25], [0, 24]], { h: 0.05, iters: 40 }).x;
    put(x); log('корпус', x.map((v) => v.toFixed(1)).join(' '), 'голова', b.joint('head').toArray().map((v) => v.toFixed(3)).join(' '));
    for (const s of SIDES) { const m = s === 'r' ? -1 : 1, a = b.joint('foot_' + s); palmOnSkin(b, s, { host: LOW(s), c: a.clone().add(V(m * 0.01, 0.01, -0.02)), n: V(m, 0.15, 0), dir: V(-m * 0.1, -0.1, -1), hold: 'foot_' + s, pole: V(m, 0.2, 0), flex: [18, 24], firm: 3 }, log); }
    return done(b, log, { levels: { lower_back: 1, 'trapezius': 0.7, rhomboids: 0.6, back_deltoids: 0.4 }, gear: [matUnder(b, { length: 1.2 })] });
  },

  // Уттана Шишосана: таз над коленями, грудь опущена к полу, руки вытянуты вперёд
  's100024': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }), spot = shinDown(fig, { x: 0.1, z: 0 }), chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);
    dress(b, H);
    const put = (p) => { trunk(b, { pitch: p, spine: { flexion: [-3, -7, -8, -8, -6] }, neck: b.neck, scap: { elevation: 10, protraction: 0 } }); b.hipsAt(V(0, spot.K.y + THIGH - 0.0005, 0)); kneel(b, 'r', spot); b.mirror('r', ['leg']); };
    bisect((p) => { put(p); return b.gap(chest, Y, F) - 0.035; }, 100, 170, 16);
    bisect((n) => { b.neck = { flexion: n }; return b.gap(part(b, 'голова'), Y, F) + 0.004; }, -30, 25);
    const y = F + H.lift, S = () => b.joint('upper_arm_r');
    let z = S().z + 0.5;
    for (let i = 0; i < 4; i++) {
      for (const s of SIDES) { const m = s === 'r' ? -1 : 1; handOn(b, s, { p: V(m * 0.18, y, z), q: palmQ(H, s, Y, Z), pole: V(m * 0.7, 0.5, -0.4) }); }
      const c = S(); z = c.z + Math.sqrt(armSpan(fig, 6) ** 2 - (c.y - y) ** 2 - (c.x + 0.18) ** 2);
    }
    log('наклон', b.pitch.toFixed(1), 'шея', b.neck.flexion.toFixed(1), 'плечи', S().toArray().map((v) => v.toFixed(3)).join(' '));
    return done(b, log, { levels: { 'latissimus_dorsi': 1, front_deltoids: 0.6, upper_back: 0.7, lower_back: 0.6 }, gear: [matUnder(b, { length: 1.75 })] });
  },

  // Вьягхрасана: упор на ладонях и коленях, правая нога поднята назад и вверх, спина прогнута
  's100025': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }), base = 0.485, palm = palmDown(H, { x: 0.195, z: base / 2, yaw: 4 }), spot = shinDown(fig, { x: 0.075, z: -base / 2 });
    dress(b, H);
    shape(b, { spine: [-5, -6, -7, -7, -6], neck: [-7, -8, -10], protraction: -4, elevation: -6 });
    b.pitch = 95; b.hipsAt(V(0, 0.47, -base / 2)); b.aimAt('r', palm.p, V(-0.17, 0, -1), -80);
    for (let i = 0; i < 3; i++) allFours(b, { palm, spot, bend: 3, times: 3 });
    leg(b, 'r', { ankle: b.joint('thigh_r').add(V(0.02, 0.5, -0.26)), pole: V(-0.05, -0.25, -1), flex: -38 });
    return done(b, log, { levels: { 'gluteal@r': 1, 'hamstring@r': 0.7, lower_back: 0.9, abs: 0.4 }, gear: [matUnder(b, { length: 1.6 })] });
  },

  // Ардха Пурвоттанасана: бёдра и корпус в одну горизонталь, ладони под плечами пальцами к стопам
  's100058': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), far = armSpan(fig, 1);
    dress(b, H);
    let hip = 0.49, ank = 0.42;
    const put = (p) => { trunk(b, { pitch: p, spine: { flexion: [-1, -2, -2, -2, -1] }, neck: { flexion: 4 }, scap: { protraction: -14, elevation: -6 } }); b.hipsAt(V(0, hip, 0)); };
    const stand = () => SIDES.map((s) => b.step(s, { x: 0.105, z: ank, y: F, yaw: 2, pole: V(0, 1, 0.3) }));
    for (let i = 0; i < 4; i++) { bisect((p) => { put(p); return b.joint('upper_arm_r').y - (F + H.lift + far); }, -100, -60, 16); stand(); const k = b.joint('shin_r'); ank += k.z - b.joint('foot_r').z; hip += k.y - hip + 0.026; }
    const S = b.joint('upper_arm_r');
    log('наклон', b.pitch.toFixed(1), 'таз', hip.toFixed(3), 'колено', b.joint('shin_r').toArray().map((v) => v.toFixed(3)).join(' '));
    for (const s of SIDES) { const m = s === 'r' ? -1 : 1; handOn(b, s, { p: V(S.x * -m * 1, F + H.lift, S.z), q: palmQ(H, s, Y, V(m * 0.1, 0, 1)), pole: V(m * 0.15, 0, -1), twist: -60 }); }
    return done(b, log, { levels: { gluteal: 1, hamstring: 0.8, back_deltoids: 0.6, triceps: 0.6, lower_back: 0.5 }, gear: [matUnder(b)] });
  },

  // Капотасана: глубокий прогиб назад на коленях, руки через голову держат стопы
  's100030': (fig, log) => {
    const b = new Body(fig), spot = shinDown(fig, { x: 0.12, z: 0 }), lean = 6;
    trunk(b, { pitch: -50, spine: { flexion: [-14, -15, -15, -14, -12] }, neck: { flexion: [-14, -14, -14] }, scap: { elevation: 14, protraction: 0 } });
    b.hipsAt(V(0, spot.K.y + THIGH * Math.cos(rad(lean)), THIGH * Math.sin(rad(lean)))); kneel(b, 'r', spot); b.mirror('r', ['leg']);
    for (const s of SIDES) { const m = s === 'r' ? -1 : 1, a = b.joint('foot_' + s); palmOnSkin(b, s, { host: LOW(s), c: a.clone().add(V(0, 0.01, -0.05)), n: V(m * 0.15, 1, -0.15), dir: V(0, 0, 1), hold: 'foot_' + s, pole: V(m * 0.35, -0.2, -1), flex: [15, 25] }, log); }
    return done(b, log, { levels: { quadriceps: 1, 'iliacus': 0.8, 'psoas_major': 0.8, chest: 0.7, abs: 0.7, lower_back: 0.6 }, gear: [matUnder(b, { length: 1.2 })] });
  },

  // Гомукхасана: колени одно над другим, кисти сцеплены за спиной
  's100045': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [8, 78, 34] });
    dress(b, H);
    trunk(b, { ...TALL, scapR: { elevation: 14, protraction: -6 }, scapL: { protraction: -12, elevation: -4 } });
    sit(b, () => {
      foot(b, 'l', { p: V(-0.26, 0, 0.1), toe: V(-0.7, 0, -0.7), up: V(-0.5, -0.7, 0.4), pole: V(0.12, -0.05, 1) });
      foot(b, 'r', { p: V(0.262, 0, 0.13), toe: V(0.7, 0, -0.7), up: V(0.5, -0.7, 0.4), pole: V(-0.12, 0.62, 1) });
    });
    const x = 0.01, y = 0.485, z = -0.165;
    hand(b, 'r', { p: V(x - 0.02, y + 0.125, z - 0.038), q: palmQ(H, 'r', V(0, 0.1, -1), V(0.12, -1, -0.1)), pole: V(-0.25, 1, 0), twist: -60 });
    hand(b, 'l', { p: V(x + 0.03, y - 0.125, z), q: palmQ(H, 'l', V(0, 0, 1), V(-0.18, 1, 0)), pole: V(1, -0.6, -0.4), twist: -60 });
    return done(b, log, { levels: { 'triceps@r': 1, 'latissimus_dorsi@r': 0.6, 'front_deltoids@l': 0.7, 'gluteal@r': 0.9, 'gluteal@l': 0.6 }, gear: [matUnder(b, { length: 1.2 })] });
  },
};

/** Самая низкая точка участка рядом с местом c. */
function lowNear(b, host, c, wide) { const P = b.surface(b.fig.select(host)); let y = Infinity; for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - c.x, P[i + 2] - c.z) < wide) y = Math.min(y, P[i + 1]); return y; }

/** Ноги героя: колени рядом, стопы снаружи от таза, подъёмом на коврике. */
function hero(b, { x = 0.225, z = 0.02 } = {}) {
  for (const s of SIDES) { const m = s === 'r' ? -1 : 1; foot(b, s, { p: V(m * x, 0, z), toe: V(m * 0.12, -0.12, -1), up: V(0, -1, 0.1), pole: V(-m * 0.14, 0.05, 1) }); }
}
