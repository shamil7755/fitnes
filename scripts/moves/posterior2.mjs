// Поясница без штанги: на коврике, на горизонтальной и римской скамье, в тренажёрах.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, cm, spin, toLine } from './lib/body.mjs';
import { sit } from './lib/base.mjs';
import { holdOn, legAt, leverOf, ray, rollerOn } from './lib/curls-legs.mjs';
import { gripFor } from './lib/grip.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { alongside, backOf, lieDown, liftsText } from './lib/supine.mjs';
import { cycle } from './lib/cycle.mjs';
import { cushion, pace, rolling } from './lib/pilates2-mat.mjs';
import { prone } from './lib/raises-prone.mjs';
import { HOLD, breath, flatLeg, touches } from './lib/yoga-floor.mjs';
import { F, armsAhead, armsBack, chestLift, headClasp, onElbows, say } from './lib/posterior2-prone.mjs';

const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const mat = (z, length, width = 0.7) => ({ kind: 'mat', width, length, thick: F, z });
/** Цикл начинается с верхней точки: она на картинке в списке. */
const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);

/** «Арч»: на коврике только живот и таз, руки вытянуты вперёд, ноги вместе. Возвращает lay(u, more): 0 — лежит, 1 — поднят. */
function arch(fig, log) {
  const b = new Body(fig), T = F, front = b.patch('front', /^(pelvis|spine|clavicle|scapula|thigh)/, (p, n) => n[2] > -0.3 && p[1] > 0.42 && Math.abs(p[0]) < 0.2), palm = b.patch('palm', /^(hand|thumb|index|middle|ring|little).*_r$/);
  prone(b, T, { apart: -1.9 }, log); // ноги вместе
  const leg = structuredClone(b.leg.r), low = { pitch: b.pitch, spine: [...b.spine.flexion], neck: b.neck.flexion, thigh: leg.thigh.flexion, shin: leg.shin.flexion, foot: leg.foot.dorsiflexion };
  const high = { pitch: 89, spine: [-5, -6, -6, -5, -3], neck: -1, thigh: -11, shin: 2, foot: -54 }, arms = armsAhead(b, {}), arm = [-15, 8];
  const lay = (u, k = 0) => {
    b.pitch = lerp(low.pitch, high.pitch, u); b.spine = { flexion: mix(low.spine, high.spine, u).map((v) => v - 0.35 * k) }; b.neck = { flexion: lerp(low.neck, high.neck, u) };
    for (const s of SIDES) {
      b.leg[s] = { thigh: { flexion: lerp(low.thigh, high.thigh, u), abduction: -1.9 }, shin: { flexion: lerp(low.shin, high.shin, u) }, foot: { dorsiflexion: lerp(low.foot, high.foot, u) }, toes: { extension: -6 } };
      Object.assign(b.arm[s], { protraction: 4, elevation: 13 });
    }
    b.shift.set(0, 0, 0);
    b.rest(front, Y, T, 0.0065);
    b.shift.z -= b.hips().z;
    return arms(lerp(arm[0], arm[1], u), lerp(0, arm[1] - 2, u));
  };
  for (let i = 0; i < 6; i++) lay(0);
  let lo = -30, hi = 0;
  for (let i = 0; i < 14; i++) { arm[0] = (lo + hi) / 2; lay(0); if (b.gap(palm, Y, T) > -0.001) hi = arm[0]; else lo = arm[0]; }
  const limb = b.patch('limb', /^(shin|foot|toes|forearm|hand|head)/);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = lay(u); log(`u ${u}: руки, голени и голова над ковриком не ниже ${cm(b.gap(limb, Y, T))} см, кисть довёрнута на ${r.tilt.toFixed(0)}°, голеностоп ${say(b.joint('foot_r'))}, кисть ${say(b.joint('hand_r'))}`); }
  return { b, lay, front };
}
/** Руки, скрещённые на груди, — как на римской скамье. */
const crossed = (fig, b, log) => crossArms(fig, b, {
  girdle: { protraction: 16, elevation: 0 },
  hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
}, log);
/** Выпуклый обвод точек [x, y] против часовой стрелки. */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 1e-7) h.pop(); h.push(q); } return h.slice(0, -1); };
  return [...half(p), ...half([...p].reverse())];
}
const ARCH = { lower_back: 1, gluteal: 0.7, hamstring: 0.4, trapezius_lower: 0.25, trapezius_middle: 0.2 };

export const moves = {
  // Ноги лежат, пальцы в замке за головой: поднимаются грудь и локти
  'superman-hands-behind-head': (fig, log) => {
    const b = new Body(fig), lay = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 0, elevation: 2 }, up: { pitch: 84, spine: [-5, -7, -7, -6, -4], neck: [-1, -1, -1], protraction: -14, elevation: 0 } }, log);
    lay(1);
    const hands = headClasp(b, {}, log), pose = (u, iters) => { lay(u); return hands(V(-1, 0, lerp(0.1, -0.12, u)), iters); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u, 100); log(`u ${u}: кисти мимо ${r.map((e) => e.off.toFixed(1)).join(' и ')} мм, довёрнуты на ${r.map((e) => e.tilt.toFixed(0)).join(' и ')}°, ${b.text()}, локоть ${say(b.joint('forearm_r'))}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, { rhythm: fromTop(1.0, 1.8, 0.4, 1.4), pose: (u) => { pose(u); return {}; }, levels: { lower_back: 1, trapezius_middle: 0.4, back_deltoids: 0.35, gluteal: 0.35 }, gear: () => [mat(-0.1, 1.95)] });
  },

  // Руки вдоль тела, поднимаются только голова и грудь
  'prone-back-extension': (fig, log) => {
    const b = new Body(fig), lay = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 6, elevation: 0 }, up: { pitch: 85, spine: [-4, -5, -5, -4, -2], neck: [-1, -1, -1], protraction: -8, elevation: -5 } }, log);
    const arms = armsBack(b, { out: 7 }), rise = [0, -7], palm = b.patch('palm', /^(hand|thumb|index|middle|ring|little).*_r$/);
    lay(0);
    let lo = -25, hi = 15;
    for (let i = 0; i < 14; i++) { rise[0] = (lo + hi) / 2; arms(rise[0]); if (b.gap(palm, Y, F) > -0.001) hi = rise[0]; else lo = rise[0]; }
    const pose = (u) => { lay(u); return arms(lerp(rise[0], rise[1], u)); };
    for (const u of [0, 0.5, 1]) { const r = pose(u); log(`u ${u}: руки ${lerp(...rise, u).toFixed(1)}°, кисть довёрнута на ${r.tilt.toFixed(0)}°, над ковриком ${cm(b.gap(palm, Y, F))} см, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, { rhythm: fromTop(1.0, 1.9, 0.4, 1.4), pose: (u) => { pose(u); return {}; }, levels: { lower_back: 1, gluteal: 0.35, trapezius_middle: 0.25 }, gear: () => [mat(-0.1, 1.95)] });
  },

  'arch-hold': (fig, log) => {
    const { b, lay } = arch(fig, log);
    return cycle(b, log, { rhythm: tempo(HOLD), pose: (u, t) => { lay(u, breath(t)); return {}; }, levels: ARCH, gear: () => [mat(0.13, 2.3)] });
  },

  // Форма не меняется, тело перекатывается по животу, как лодка: то выше грудь, то ноги
  'arch-rock': (fig, log) => {
    const { b, lay, front } = arch(fig, log), bed = cushion(b, { part: front, top: F, volume: 1.2e-5 }), SWING = 9, HALF = 1.1;
    lay(1);
    const p0 = b.pitch, at = b.shift.z, set = (k) => { b.pitch = p0 - SWING + 2 * SWING * k; }; // k = 0 — грудь выше всего, 1 — ноги выше всего
    const z = rolling(b, bed, set, 80), limb = b.patch('limb', /^(shin|foot|toes|forearm|hand|head)/), mid = z(0.5);
    for (const k of [0, 0.5, 1]) { set(k); bed.settle(); log(`наклон ${b.pitch.toFixed(0)}°: до коврика руками, головой или ногами ${cm(b.gap(limb, Y, F))} см, сдвиг ${cm(z(k) - mid)} см`); }
    const rhythm = pace([{ id: 'down', dur: HALF }, { id: 'up', dur: HALF }], (k) => (1 - Math.cos(Math.PI * k)) / 2);
    return cycle(b, log, { rhythm, warm: false, pose: (u) => { set(1 - u); bed.settle(); b.shift.z = at + z(1 - u) - mid; return {}; }, levels: ARCH, gear: () => [mat(0.13, 2.3)] });
  },

  // Предплечья на коврике, локти под плечами
  'sphinx': (fig, log) => {
    const b = new Body(fig), k = { v: 1 }, E = onElbows(b, { face: (u) => lerp(25, 60, u), turn: (u) => lerp(40, 4, u) }, log);
    let lay, pose;
    const make = (say = () => {}) => { lay = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 4, elevation: 4 }, up: { pitch: 80, spine: [-7, -8, -8, -7, -5].map((v) => v * k.v), neck: [-2, -3, -3], protraction: -4, elevation: -6 } }, say); };
    // прогиб — такой, чтобы локти стояли ровно под плечами
    for (let i = 0; i < 9; i++) { make(); lay(1); k.v += (0.2705 + F + E.lift - b.joint('upper_arm_r').y) * 5; }
    make(log);
    pose = (u, more, iters) => { lay(u, more); return E.put(u, iters); };
    for (let i = 0; i < 4; i++) { const r = pose(1); E.lift -= (r.sink + 4) / 1000; }
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u, null, 100); log(`u ${u}: плечо ${say(b.joint('upper_arm_r'))}, локоть ${say(r.E)}, кисть ${say(r.W)}, мимо ${r.off.toFixed(1)} мм, не достаёт ${r.short.toFixed(1)}, предплечье над ковриком ${r.sink.toFixed(0)} мм, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, { rhythm: tempo(HOLD.map((p) => ({ ...p, dur: p.dur === 1.8 ? 2.2 : p.dur }))), pose: (w, t) => { const q = breath(t), u = 1 - (1 - w) ** 2; pose(u, [0, 0.1, 0.2, 0.2, 0.1].map((v) => v * q)); return {}; }, levels: { lower_back: 0.8, abs: 0.5, upper_back: 0.3, front_deltoids: 0.25 }, gear: () => [mat(0, 2.05)] });
  },

  // Бёдра и голени лежат на горизонтальной скамье под ремнём, корпус за её краем: от одной линии с ногами вниз, пока до пола не останется немного
  'bench-back-extension': (fig, log) => {
    const b = new Body(fig), bench = { top: 0.45, width: 0.28, length: 1.2, thick: 0.08 }, edge = -0.075, up = bench.top - F, press = 0.008;
    b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: [-1, -1, -1] };
    crossed(fig, b, log);
    const thigh = b.patch('квадрицепс', /^thigh/, (p, n) => n[2] > 0.2 && p[1] < 0.72 && p[1] > 0.5), low = b.patch('низ', /^(head|neck|hand|forearm|radius|upper_arm|index|middle|ring|little)/);
    let last, h = 0.11, bend = 120;
    // нога считается лёжа на полу, потом всё тело поднимается на высоту скамьи
    const lay = (pitch) => { b.pitch = pitch; b.hipsAt(V(0, h, 0)); last = flatLeg(b, 'r', { last }); b.mirror('r', ['leg']); };
    for (let i = 0; i < 8; i++) { lay(90); h -= b.gap(thigh, Y, F) + press; }
    const pose = (u) => { lay(lerp(bend, 90, u)); b.shift.y += up; };
    { let lo = 95, hi = 150; for (let i = 0; i < 16; i++) { bend = (lo + hi) / 2; pose(0); if (b.gap(low, Y, 0) > 0.045) lo = bend; else hi = bend; } }
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, колено ${last.knee.toFixed(1)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, над полом ${cm(b.gap(low, Y, 0))} см, бёдра над скамьёй ${cm(b.gap(thigh, Y, bench.top))} см`); }
    // ремень: обвод голеней и скамьи вместе с её балкой
    const zs = -0.66, P = b.surface(b.patch('голени', /^(shin|foot)/)), pts = [];
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - zs) < 0.028) pts.push([P[i], P[i + 1] + 0.001]);
    const w = bench.width / 2 + 0.0015, y0 = bench.top - bench.thick;
    pts.push([-w, bench.top - 0.02], [w, bench.top - 0.02], [-w, y0 + 0.02], [w, y0 + 0.02], [-w + 0.02, y0 - 0.0015], [w - 0.02, y0 - 0.0015], [-0.032, y0 - 0.082], [0.032, y0 - 0.082]);
    return cycle(b, log, {
      rhythm: fromTop(0.5, 1.9, 0.3, 1.4), pose: (u) => { pose(u); return {}; }, levels: { lower_back: 1, gluteal: 0.6, hamstring: 0.5 },
      gear: () => [{ kind: 'bench', ...bench, from: round(edge - bench.length), alone: true }, { kind: 'legstrap', line: hull(pts).map((p) => p.map((v) => round(v))), z: zs, width: 0.05 }],
    });
  },

  // Римская скамья: два повтора — на первом подъёме руки раскрываются буквой W, на втором — буквой Y
  'back-extension-yw': (fig, log) => {
    const b = new Body(fig), hip = V(0, 0.86, 0), tilt = 45, bend = 52, a = rad(tilt), down = V(0, -Math.cos(a), -Math.sin(a)), ahead = V(0, -Math.sin(a), Math.cos(a)), slope = 41;
    b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: [-1, -1, -1] };
    // стопы на подножке — как в обычной гиперэкстензии
    const feet = { x: 0.105, y: 0, z: 0, yaw: 6 }, ankle = hip.clone().addScaledVector(down, 0.8204).addScaledVector(ahead, -0.004);
    b.pitch = 0; b.hipsAt(V(0, 0.8, 0)); b.steps(feet);
    const h = b.joint('foot_r').y;
    Object.assign(feet, { tip: -slope, y: ankle.y - h * Math.cos(rad(slope)), z: ankle.z - h * Math.sin(rad(slope)) });
    // рука в осях корпуса (y — к голове, z — вперёд): плечо, предплечье, рукоять от большого пальца к мизинцу
    const W = { up: V(-1, -0.12, -0.06), fore: V(-0.22, 1, -0.02), dir: V(-0.75, -0.1, 0.65) }, Q = { up: V(-0.7, 1, -0.02), fore: V(-0.4, 1, 0.06), dir: V(-0.25, -0.12, 1) }, HANG = { up: V(-0.1, -1, 0.02), fore: V(-0.04, -1, 0.14), dir: V(0.1, 0, -1) };
    const arc = (p, q, k) => { const u = p.clone().normalize(), v = q.clone().normalize(), w = u.angleTo(v); return w < 1e-4 ? u : u.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(v, Math.sin(k * w)).normalize(); };
    const set = (u, to) => {
      const k = u, turn = spin(Y, 0);
      b.pitch = tilt + lerp(bend, 0, u); b.hipsAt(hip); b.steps(feet);
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(10, -16, k), elevation: lerp(0, to === Q ? 10 : -3, k) });
      turn.copy(b.turn());
      // внизу руки висят отвесно, наверху раскрыты относительно корпуса; путь идёт вперёд и в стороны
      const via = { up: V(-0.75, 0.1, 0.8), fore: V(-0.4, 0.75, 0.55), dir: V(-0.35, -0.65, 0.6) }, own = turn.clone().invert(), way = (n) => { const p = HANG[n].clone().applyQuaternion(own), m = 1 - k; return arc(arc(p, via[n], k), arc(via[n], to[n], k), k).applyQuaternion(turn); };
      const up = way('up'), fore = way('fore'), dir = way('dir');
      dir.addScaledVector(fore, -dir.dot(fore)).normalize(); // рукоять поперёк предплечья: запястье прямое
      return { up, fore, dir };
    };
    let roll = -80;
    // рука ставится прямо по направлениям, без подбора: у почти прямой руки подбор срывается; потом предплечье поворачивается так, чтобы рукоять смотрела куда надо
    const pose = (u, to) => {
      const g = set(u, to), m = g.fore.clone().addScaledVector(g.up, -g.fore.dot(g.up)).normalize(), want = deg(g.up.angleTo(g.fore));
      const bent = () => { const h = b.hand('r'); return deg(h.elbow.clone().sub(h.shoulder).angleTo(h.wrist.clone().sub(h.elbow))); };
      let k = Math.max(2, want - 8);
      for (let i = 0; i < 4; i++) { b.aim('r', { u: g.up, m, bend: k, twist: 0 }); k = Math.max(0, k + want - bent()); }
      Object.assign(b.arm.r, { hand: 0, deviation: 0 });
      const off = (x) => { b.arm.r.supination = x; return b.hand('r').dir.angleTo(g.dir); };
      let best = roll, step = 20;
      for (let i = 0; i < 24; i++) { const d = [best - step, best, best + step].map(off), j = d.indexOf(Math.min(...d)); if (j === 1) step /= 2; else best += (j - 1) * step; }
      roll = best;
      const error = deg(off(best));
      b.mirror('r', ['arm']);
      return { error };
    };
    // ритм: повтор с W, потом повтор с Y
    const D = { top: 0.6, down: 2.4, touch: 0.3, up: 2.2 }, one = Object.values(D).reduce((s, v) => s + v, 0), base = fromTop(D.top, D.down, D.touch, D.up);
    const rhythm = { total: round(one * 2), phases: [0, 1].flatMap((i) => base.phases.map((p) => ({ ...p, from: round(p.from + i * one), to: round(p.to + i * one) }))), u: (t) => base.u(t % one) };
    // на картинке — Y; руки меняются, пока висят внизу: середина паузы
    const swap = D.top + D.down + D.touch / 2, letter = (t) => { const x = ((t % (one * 2)) + one * 2) % (one * 2); return x < swap || x >= swap + one ? Q : W; };
    for (const [n, to] of [['Y', Q], ['W', W]]) { for (let i = 0; i <= 10; i++) { const r = pose(i / 10, to); if (i % 5 === 0) log(`${n} ${i / 10}: ошибка ${r.error.toFixed(1)}, ${b.text()}, локоть ${say(b.joint('forearm_r'))}, кисть ${say(b.joint('hand_r'))}`); } }
    for (let i = 10; i >= 0; i--) pose(i / 10, W);
    for (let i = 0; i <= 10; i++) pose(i / 10, Q);
    return cycle(b, log, {
      rhythm, grips: 'r', pose: (u, t) => { pose(u, letter(t)); return {}; }, levels: { lower_back: 1, gluteal: 0.5, hamstring: 0.4, trapezius_lower: 0.6, trapezius_middle: 0.6, back_deltoids: 0.55 },
      gear: () => [{ kind: 'hyper', hip: [hip.y, hip.z], tilt, pad: [0.12, 0.385, 0.087], roller: [0.745, -0.079], r: 0.045, plate: [round(feet.y), round(feet.z), slope] }, { kind: 'gripplates', r: 0.1, thick: 0.02, rim: 0.026 }],
    });
  },

  // Корпус лежит на высокой подушке, ноги с рычагом поднимаются до линии корпуса; ось рычага — на линии тазобедренных суставов
  'reverse-hyper': (fig, log) => {
    const r = 0.0155, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), H = 1.05, pad = { width: 0.28, thick: 0.08, back: 0.106, front: 0.47 };
    b.pitch = 90; b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: [-4, -4, -4] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: -2 });
    b.hipsAt(V(0, H, 0));
    const legs = (u) => legAt(b, { thigh: lerp(281, 181, u), bend: lerp(7, 3, u), foot: lerp(-22, -30, u), yaw: 5, toes: 2 });
    legs(1);
    const belly = b.patch('перед', /^(pelvis|spine|clavicle|scapula)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < pad.width / 2 && p[1] > 0.9 && p[1] < 1.29), top = round(b.gap(belly, Y, 0) + 0.014, 1e3);
    // валики: один за голенями, другой перед ними, стопы между ними
    const roll = 0.045, spot = (front) => { const c = rollerOn(b, { at: 0.335, r: roll, press: 0.006, front }).c.setX(0).sub(V(0, H, 0)); return c; };
    const back = spot(false), arm = back.length(), phi = (c) => deg(Math.atan2(c.y, c.z)), first = phi(back), fr = spot(true), off = rad(phi(fr) - first), front = [fr.length() * Math.cos(off), fr.length() * Math.sin(off)];
    const turned = (u) => { const w = b.world(), d = b.joint('foot_r', w).sub(b.joint('thigh_r', w)).setX(0); return deg(Math.atan2(d.y, d.z)); };
    // рычаг идёт за голеностопом: сгиб колена меняется на несколько градусов, поэтому угол берётся по самому валику
    const lever = (u) => { legs(u); const c = rollerOn(b, { at: 0.335, r: roll, press: 0.006, front: false }).c.sub(V(0, H, 0)); let v = Math.atan2(c.y, c.z) + Math.PI / 2; while (v > 1) v -= Math.PI * 2; return round(v, 1e5); };
    log(`лежит: подушка на ${cm(top)} см, рычаг ${cm(arm)} см от ${deg(lever(0)).toFixed(0)}° до ${deg(lever(1)).toFixed(0)}°, второй валик ${front.map(cm).join(' ')}, нога ${turned().toFixed(0)}°`);
    const soles = b.patch('стопы', /^(foot|toes)/), sh = b.joint('upper_arm_r'), axis = ray(34).negate(), place = (y) => V(-0.2, y, sh.z + 0.12);
    for (const u of [0, 0.15, 0.3]) { legs(u); log(`u ${u}: стопы над полом ${cm(b.gap(soles, Y, 0))} см`); }
    let y = sh.y - 0.42;
    const pole = V(-0.6, 0, -0.8);
    for (let i = 0; i < 10; i++) { holdOn(b, { p: place(y), axis, pole }); y += (64 - b.arm.r.elbow) * 0.002; }
    const p = place(round(y, 1e3)), head = b.surface(b.patch('череп', /^head/));
    holdOn(b, { p, axis, pole }, log);
    let far = -Infinity;
    for (let i = 2; i < head.length; i += 3) far = Math.max(far, head[i]);
    return cycle(b, log, {
      rhythm: fromTop(0.5, 2.1, 0.3, 1.6), pose: (u) => ({ at: { r: p }, tracks: { lever: lever(u) } }), levels: { gluteal: 1, hamstring: 0.75, lower_back: 0.7 },
      gear: () => [{ kind: 'reversehyper', pad: [top, pad.back, pad.front], width: pad.width, thick: pad.thick, axle: [H, 0], arm: round(arm), roller: roll, front: front.map((v) => round(v)), from: lever(0), hand: [0.2, p.y, round(p.z), 34], grip: round(r - 0.0025, 1e4), head: round(far) }],
    });
  },

  // Сидя: корпус отводит валик назад, таз стоит на сиденье, ось рычага — на линии тазобедренных суставов
  'back-extension-machine': (fig, log) => {
    const b = new Body(fig), seat = { top: 0.52, back: -0.13, front: 0.3 }, plate = { y: 0.14, z: 0.44, slope: 18 }, feet = { x: 0.12, z: plate.z, y: plate.y, yaw: 6, tip: plate.slope }, r = 0.06;
    crossed(fig, b, log);
    sit(b, { top: seat.top, z: 0, feet, seat: [seat.back, seat.front], half: 0.2, sink: 0.011 }, log);
    const hip = b.hips(), T = { pitch: [32, -8], spine: [[4, 4, 4, 3, 2], [0, 0, 0, 0, 0]], neck: [-3, 1] };
    const lay = (u) => { b.pitch = lerp(...T.pitch, u); b.spine = { flexion: mix(...T.spine, u) }; b.neck = { flexion: lerp(...T.neck, u) }; b.hipsAt(hip); return b.steps(feet); };
    // валик у лопаток: место на рычаге находится наверху, дальше рычаг сам идёт за спиной
    const back = b.patch('спина', /^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] < 0), gap = (y, z) => toLine(b.surface(back), V(-0.15, y, z), V(0.15, y, z)).gap - r;
    lay(1);
    const up = V(0, Math.cos(rad(T.pitch[1])), Math.sin(rad(T.pitch[1]))), out = V(0, up.z, -up.y), at = 0.375;
    let m = 0.12;
    for (let i = 0; i < 30; i++) { const c = hip.clone().addScaledVector(up, at).addScaledVector(out, m); m -= gap(c.y, c.z) + 0.012; }
    const c1 = up.clone().multiplyScalar(at).addScaledVector(out, m), arm = c1.length(), end = Math.atan2(c1.z, -c1.y);
    const lever = (u) => { // от спины наружу: наименьший угол, при котором валик вдавлен на 12 мм
      const full = end > 0 ? end : end + Math.PI * 2;
      let lo = full - 1.2, hi = full + 0.1;
      for (let i = 0; i < 18; i++) { const a = (lo + hi) / 2; if (gap(hip.y - Math.cos(a) * arm, hip.z + Math.sin(a) * arm) + 0.012 > 0) hi = a; else lo = a; }
      return round((lo + hi) / 2, 1e5);
    };
    const sacrum = b.patch('крестец', /^(pelvis|spine_01)/, (p, n) => n[2] < -0.3), yl = round(seat.top + 0.11, 1e3);
    let zl = Infinity; { const P = b.surface(sacrum); for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - yl) < 0.03) zl = Math.min(zl, P[i + 2]); }
    for (const u of [0, 0.5, 1]) { const l = lay(u); log(`u ${u}: колени ${l.map((e) => e.knee.toFixed(0)).join(' и ')}°, не достаёт ${l[0].miss.toFixed(1)}, рычаг ${deg(lever(u)).toFixed(1)}°, плечи ${say(b.joint('upper_arm_r'))}`); }
    lay(0);
    const from = lever(0);
    log(`ось ${cm(hip.y)} см, рычаг ${cm(arm)} см, упор за крестцом z ${cm(zl)}`);
    return cycle(b, log, {
      rhythm: fromTop(0.8, 2.1, 0.3, 1.5), pose: (u) => { lay(u); return { tracks: { lever: lever(u) } }; }, levels: { lower_back: 1, gluteal: 0.4, hamstring: 0.25 },
      gear: () => [{ kind: 'backmachine', seat: [seat.top, seat.back, seat.front], width: 0.38, thick: 0.08, axle: [round(hip.y), round(hip.z)], arm: round(arm), roller: r, low: [yl, round(zl + 0.004)], plate: [plate.y, plate.z, plate.slope], from }],
    });
  },

  // Лёжа на спине: правая пятка на полотенце скользит к тазу и обратно, левая нога лежит прямо
  'slider-leg-curl': (fig, log) => {
    const b = new Body(fig), thick = 0.021, up = [74, 27], Zk = { l: 0.9, r: [0.9, 0.49] };
    const put = (s, z, a, y, toes = 0) => { const e = b.heelOn(s, { x: 0.1, z, y, yaw: 8, up: a, sink: 0.003 }), l = b.legTo(s, { ...e, pole: V(s === 'r' ? -0.14 : 0.14, 1, 0) }); return l; };
    let u0 = 0;
    const legs = () => { const l = put('l', Zk.l, up[0], 0), r = put('r', lerp(Zk.r[0], Zk.r[1], u0), lerp(up[0], up[1], u0), thick); return { l, r }; };
    lieDown(b, F, legs, {}, log);
    // прямая нога: колено согнуто на 4°, у работающей в начале — на 7°
    for (const [s, k] of [['l', 4], ['r', 7]]) { let lo = 0.6, hi = 1.05; for (let i = 0; i < 18; i++) { const z = (lo + hi) / 2; if (s === 'l') Zk.l = z; else Zk.r[0] = z; const q = legs()[s]; if (q.knee > k && q.miss === 0) lo = z; else hi = z; } }
    const arms = alongside(b, F, {}, log);
    for (const u of [0, 0.5, 1]) { u0 = u; const l = legs(); log(`u ${u}: колено ${l.r.knee.toFixed(0)}° и ${l.l.knee.toFixed(0)}°, пятка z ${cm(lerp(...Zk.r, u))}, ${liftsText(b, F)}, голеностоп ${say(b.joint('foot_r'))}`); }
    const calf = b.patch('икра', /^(shin|thigh)_l/);
    log(`левая нога над полом ${cm(b.gap(calf, Y, 0))} см, таз ${cm(b.gap(backOf(b).seat, Y, F))} см`);
    return cycle(b, log, {
      rhythm: fromTop(0.4, 1.9, 0.3, 1.6), pose: (u) => { u0 = u; legs(); arms(); return { tracks: { towel: [-0.1, round(lerp(...Zk.r, u) + 0.0, 1e4)] } }; },
      levels: { 'hamstring@r': 1, 'gluteal@r': 0.4, 'gastrocnemius_medial@r': 0.3, 'gastrocnemius_lateral@r': 0.3 },
      gear: () => [{ kind: 'mat', width: 0.68, length: 1.22, thick: F, z: -0.33 }, { kind: 'towel', size: [0.15, 0.2, thick] }],
    });
  },
};
