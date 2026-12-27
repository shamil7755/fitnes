// Скручивания и подъёмы корпуса: разные ноги, руки над головой, на груди и накрест за головой, повороты к колену, наклонная скамья, на боку, сидя.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, cm, flip, flipQ, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { air, alongside, backOf, behindEars, liftsText, matGear } from './lib/supine.mjs';
import { floorReport } from './lib/pilates-supine.mjs';
import { armLine, evenly, glide, step } from './lib/pilates-roll.mjs';
import { F, fromTop, longHand, mix, share, toward } from './lib/situps-floor.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { lay } from './lib/stretch-touch.mjs';
import { headClasp } from './lib/posterior2-prone.mjs';
import { armState, footTurn } from './lib/asana-pose.mjs';
import { wristOf } from './lib/flow-limbs.mjs';
import { fighter } from './lib/boxing.mjs';
import { ARM_L, ARM_R, arc, armShape, between, blendHand, chestHug, curling, deep, diamond, handNow, lean, legBy, levelAt, limb, notBelow, onBench, onSide, otherSide, overInsteps, reachTo, rides, say, sign, sitting, straightLegs, swingArm, turnOf, under } from './lib/crunches.mjs';
import { crossedNape } from './lib/crunches-nape.mjs';
import { floorText, legAlong, legDown, partOf, ray, matGear as sideMat, shellLeg, stacked } from './lib/sidelying.mjs';

const HIPS = { iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.3 };
const ABS = { rectus_abdominis: 1, external_oblique: 0.45 }, SIDE = { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.8 };
/** Стопы целиком на коврике, колени врозь на ширину таза. */
const feet = (b, foot) => SIDES.map((s) => b.step(s, { y: F, yaw: 8, ...foot, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));
const report = (b, res, log) => { floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log); return res; };

export const moves = {
  // ---------- скручивания: поясница лежит ----------
  // Подошвы вместе, колени разведены: ноги лежат ромбом, руки скрещены на груди
  'n285': (fig, log) => {
    const b = new Body(fig), legs = diamond(b, { z: 0.35, open: V(-1, 0.3, 0) });
    chestHug(fig, b, log);
    const c = curling(b, { legs, top: { spine: [7, 9, 12, 13, 11], neck: [5, 5, 4] } }, log), pose = (u) => { const r = c.put(u); return { r }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: колено ${r.knee.toFixed(0)}°, ${say(b.joint('shin_r'))}, корпус под ${lean(b).toFixed(0)}°, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(1, 1.9, 0.3, 1.3), pose, levels: ABS, gear: () => [matGear(-0.12, { length: 1.56, width: 1 })] }), log);
  },

  // Прямые руки у ушей, ладони одна на другой: они всё время продолжают линию корпуса
  'n187': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), legs = () => feet(b, { x: 0.12, z: 0.4 });
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 14 });
    const c = curling(b, { legs, top: { spine: [5, 7, 10, 11, 9], neck: [3, 3, 3] } }, log);
    const LONG = 0.503, sum = (a) => a.reduce((s, v) => s + v, 0);
    const arms = (u) => { // a — на сколько ° руки над горизонтом: лёжа кисти у коврика, наверху — вдоль головы
      const chest = b.pitch + 90 + sum(b.spine.flexion), a = rad(lerp(-6.5, chest + sum(b.neck.flexion) * 0.5 - 4, u)), up = V(0, Math.sin(a), -Math.cos(a)), back = V(0, -Math.cos(a), -Math.sin(a)), out = [];
      for (const s of SIDES) {
        const k = s === 'r' ? -1 : 1, sh = b.joint('upper_arm_' + s), x = k * 0.028, l = Math.sqrt(LONG ** 2 - (sh.x - x) ** 2);
        const p = sh.clone().setX(x).addScaledVector(up, l).addScaledVector(back, s === 'r' ? 0 : -0.029), d = up.clone().add(V(-k * 0.12, 0, 0)).normalize();
        out.push({ p, q: s === 'r' ? H.turn(back, d) : flipQ(H.turn(flip(back), flip(d))) });
      }
      return SIDES.map((s, i) => reachTo(b, s, out[i], V(-1, -0.35 * Math.cos(a), -0.35 * Math.sin(a))));
    };
    c.put(0);
    for (const s of SIDES) b.setArm(s, { flexion: 172, abduction: 0, elbow: 8, supination: -60 });
    const pose = (u) => { c.put(u); return { r: arms(u) }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, локоть ${r.map((x) => x.bend.toFixed(0))}°, скрутка ${r.map((x) => x.supination.toFixed(0))}, кисть ${say(b.joint('hand_r'))}, локоть ${say(b.joint('forearm_r'))}; кисть в кисти ${deep(b, /^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d)_r$/, /^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d)_l$/).toFixed(0)} мм, рука у головы ${deep(b, /^upper_arm(_ease\d)?_r$/, /^(head|neck)/).toFixed(0)} мм; ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(1, 1.8, 0.3, 1.3), pose, levels: ABS, gear: () => [matGear(-0.32, { length: 1.84 })] }), log);
  },

  // Бёдра стоят отвесно, лодыжки скрещены на весу, руки скрещены на груди
  'n835': (fig, log) => {
    const b = new Body(fig);
    let up = 8;
    const legs = () => { const l = limb(b, 'l', { thigh: { up: 90, out: 6 }, shin: { up: -5, out: -24 }, point: 52 }); limb(b, 'r', { thigh: { up: 90, out: 6 }, shin: { up, out: -24 }, point: 52 }); return l; };
    chestHug(fig, b, log);
    const c = curling(b, { legs }, log);
    // верхняя голень ложится на нижнюю: мягкие ткани чуть продавлены
    c.put(0);
    const LEG = (s) => new RegExp(`^(shin|foot|toes)(_ease\\d)?_${s}$`), gap = (a) => { up = a; legs(); return deep(b, LEG('r'), LEG('l')); };
    let lo = 0, hi = 22;
    for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (gap(m) < -4) lo = m; else hi = m; }
    log(`верхняя голень под ${up.toFixed(1)}°, в нижней на ${gap(up).toFixed(1)} мм`);
    const pose = (u) => { c.put(u); };
    for (const u of [0, 1]) { pose(u); log(`u ${u}: колени ${say(b.joint('shin_r'))} | ${say(b.joint('shin_l'))}, голеностопы ${say(b.joint('foot_r'))} | ${say(b.joint('foot_l'))}, корпус под ${lean(b).toFixed(0)}°, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(0.5, 1.9, 0.3, 1.4), pose, levels: { ...ABS, iliacus: 0.3, psoas_major: 0.3 }, gear: () => [matGear(-0.3, { length: 1.46 })] }), log);
  },

  // Руки накрест: предплечья скрещены за макушкой, каждая ладонь лежит на другой стороне затылка
  'n1326': (fig, log) => {
    const b = new Body(fig), legs = () => feet(b, { x: 0.125, z: 0.5 }), hands = crossedNape(b, {}, log);
    const c = curling(b, { legs, top: { spine: [8, 10, 13, 14, 12], neck: [4, 4, 4] }, want: { nape: hands.under } }, log);
    const pose = (u) => { c.put(u); return { r: hands.put() }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, локти ${say(b.joint('forearm_r'))} | ${say(b.joint('forearm_l'))}, сгиб ${r.map((x) => x.bend.toFixed(0))}°, скрутка ${r.map((x) => x.supination.toFixed(0))}, не достаёт ${r.map((x) => x.miss.toFixed(1))} мм, рука в руке ${deep(b, ARM_R, ARM_L).toFixed(0)}, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(1.6, 1.9, 0.3, 1.3), pose, levels: ABS, gear: () => [matGear(-0.08, { length: 1.72 })] }), log);
  },

  // ---------- скручивания с поворотом ----------
  // Правая лодыжка лежит на левом колене, пальцы в замке за головой: левый локоть идёт к правому колену
  'n256': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.1, z: 0.37, y: F, yaw: 4, pole: V(0.05, 1, 0) };
    const legs = () => {
      let r;
      for (let i = 0; i < 2; i++) {
        b.step('l', foot);
        const K = b.joint('shin_l'), t = K.clone().sub(b.joint('thigh_l')).normalize(), n = V(0, t.z, -t.y).normalize();
        const p = K.clone().addScaledVector(t, -0.075).addScaledVector(n, 0.098).add(V(0.05, 0, 0)), u = b.joint('shin_r').sub(p).normalize();
        r = b.legTo('r', { p, q: footTurn(b, 'r', u.x < -0.5 ? u : V(-1, 0, 0), t.clone().addScaledVector(n, 0.35)), pole: V(-1, 0.25, -0.1) });
      }
      return r;
    };
    const clasp = headClasp(b, { tip: 6 }, log);
    clasp(undefined, 200);
    const own = Object.fromEntries(SIDES.map((s) => [s, rides(b, s, 'head')])), lift = under(b);
    const c = curling(b, { legs, top: { spine: [10, 14, 18, 18, 15], neck: [4, 4, 5] }, turn: [6, 9, 12, 13, 12], bend: [1, 2, 3, 3, 2], want: { nape: lift + 1 } }, log);
    const elbow = (k) => V(-1, lerp(0.35, 0.1, k), lerp(0.05, 0.75, k * k));
    const pose = (u) => { c.put(u, -u); return { r: [reachTo(b, 'r', own.r(), elbow(-0.2 * u), 'spine_05'), reachTo(b, 'l', own.l(), elbow(u), 'spine_05')] }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, локоть — колено ${cm(b.joint('forearm_l').distanceTo(b.joint('shin_r')))} см, локти ${say(b.joint('forearm_r'))} | ${say(b.joint('forearm_l'))}, сгиб ${r.map((x) => x.bend.toFixed(0))}, скрутка ${r.map((x) => x.supination.toFixed(0))}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}, руки в голове ${lift.toFixed(0)}, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(0.6, 1.8, 0.3, 1.3), pose, levels: SIDE, gear: () => [matGear(-0.16, { length: 1.6 })] }), log);
  },

  // Голени лежат на скамье; одна рука у головы, другая на коврике сбоку. Лёжа руки меняются, стороны чередуются
  'n483': (fig, log) => {
    const b = new Body(fig), legs = () => SIDES.map((s) => air(b, s, { thigh: 104, shin: 0, x: 0.075, point: 12, out: 0.02 }));
    const c = curling(b, { legs, top: { spine: [11, 15, 19, 19, 16], neck: [4, 4, 5] }, turn: [7, 10, 13, 14, 13], bend: [2, 3, 4, 4, 3], reach: 14 }, log);
    c.put(0);
    const near = behindEars(b, {}, log), H = openHand(fig, { spread: 4, curl: [2, 3, 2] }), sh = b.joint('upper_arm_r');
    near.put(SIDES, { iters: 80 });
    const head = Object.fromEntries(SIDES.map((s) => [s, rides(b, s, 'head')])), spot = V(sh.x - 0.41, H.lift, sh.z + 0.24), turn = H.turn(Y, V(-0.75, 0, 1));
    const floor = { r: { p: spot, q: turn, fingers: H.fingers }, l: { p: flip(spot), q: flipQ(turn), fingers: H.fingers } };
    const up = (s, u) => reachTo(b, s, head[s](), V(-1, lerp(0.15, 0, u), lerp(0.1, 0.85, u * u)), 'spine_05'), down = (s) => reachTo(b, s, floor[s], V(-0.4, 0.5, -1));
    // лёжа предплечье переходит от головы к коврику через отвесное положение, локоть остаётся у коврика
    const states = Object.fromEntries(SIDES.map((s) => {
      up(s, 0); const A = armState(b, s); down(s); const B = armState(b, s), k = sign(s);
      b.aim(s, { u: V(k, -0.16, 0.12), m: V(0, 1, 0), bend: 100, twist: 30 });
      return [s, { up: A, down: B, mid: { ...armState(b, s), fingers: H.fingers } }];
    }));
    const rhythm = taking([{ id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 1.6 }], { sides: ['l', 'r'], first: 1 }), half = rhythm.total / 2, change = rhythm.phases.find((p) => p.id === 'touch');
    // лёжа руки меняются местами: первая уходит от головы на коврик, вторая — к голове
    const even = evenly((x) => { swingArm(b, 'r', states.r.down, states.r.mid, states.r.up, x); return [[1, b.joint('middle_03_r')], [0.6, b.joint('forearm_r')]]; }, { ease: 0.4 });
    const arm = (s, t, u) => {
      const k = Math.min(1, Math.max(0, ((t % half) - change.from) / (change.to - change.from))), first = t < half ? 'l' : 'r', at = even(s === first ? 1 - k : k);
      if (at > 0.9995) return up(s, u);
      if (at < 0.0005) return down(s);
      swingArm(b, s, states[s].down, states[s].mid, states[s].up, at);
      return { bend: b.arm[s].elbow, supination: b.arm[s].supination };
    };
    const pose = (_, t) => { const r = rhythm.u(t, 'r'), l = rhythm.u(t, 'l'); c.put(r + l, r - l); return { r: SIDES.map((s) => arm(s, t, s === 'r' ? r : l)) }; };
    for (const t of [0, 1, 2.1, 2.4, 2.7, 3.6, 4.2]) { const { r } = pose(0, t), w = b.world(); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, локоть — колено ${cm(b.joint('forearm_l', w).distanceTo(b.joint('shin_r', w)))} и ${cm(b.joint('forearm_r', w).distanceTo(b.joint('shin_l', w)))} (${say(b.joint('forearm_l', w))} | ${say(b.joint('shin_r', w))}), сгиб ${r.map((x) => x.bend.toFixed(0))}, скрутка ${r.map((x) => x.supination.toFixed(0))}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}, кисти ${SIDES.map((s) => say(b.joint('hand_' + s, w))).join(' | ')}, ${liftsText(b, F)}`); }
    // скамья стоит поперёк под голенями
    const P = b.surface(b.patch('calf', /^(shin|foot)/, (p) => p[1] < 0.36)); let top = Infinity; for (let i = 1; i < P.length; i += 3) top = Math.min(top, P[i]);
    log(`голени лежат на высоте ${cm(top)} см`);
    return report(b, cycle(b, log, { rhythm, pose, levels: SIDE, gear: () => [matGear(-0.35, { length: 1.3 }), { kind: 'bench', top: round(top + 0.008), width: 0.32, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [0, round(b.joint('foot_r').z - 0.1), 90] }] }), log);
  },

  // Стопы широко, лёжа между касаниями; корпус скручивается вверх и вбок, пальцы касаются своей пятки
  'n10': (fig, log) => {
    const b = new Body(fig), legs = () => feet(b, { x: 0.25, z: 0.37, yaw: 12 }), L = longHand(fig);
    const c = curling(b, { legs, top: { spine: [5, 7, 10, 11, 9], neck: [5, 5, 4] }, turn: [0, 0, 0, 0, 0], bend: [-6, -7, -8, -8, -6], head: 0, reach: 0 }, log);
    c.put(0);
    const rest = alongside(b, F, { out: 0.1, bend: 12 }, log); rest();
    const low = Object.fromEntries(SIDES.map((s) => [s, handNow(b, s)]));
    const rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'top', dur: 1 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.3 }], { sides: ['r', 'l'], first: 1 });
    // near — рука у своей пятки, far — другая: едет вдоль тела над ковриком
    const high = (s, near) => {
      const k = sign(s), heel = fig.anchor(b.world(), 'heel_' + s), to = near ? heel.add(V(k * 0.034, 0.044, 0.01)) : V(k * 0.33, F + 0.13, 0.4), r = toward(b, L, s, { to, back: V(k, near ? 0.12 : 0.6, 0), l: 0.503 });
      return { p: r.p, q: r.q, fingers: L.fingers };
    };
    const pose = (_, t) => {
      const u = { r: rhythm.u(t, 'r'), l: rhythm.u(t, 'l') }, x = u.r + u.l, s = u.r - u.l;
      for (const k of SIDES) b.arm[k].elevation = -7 * u[k] + 3 * u[k === 'r' ? 'l' : 'r'];
      c.put(x, s);
      return { r: SIDES.map((k) => reachTo(b, k, blendHand(low[k], high(k, u[k] > 1e-6), x, V(0, 0.045, 0)), V(-1, lerp(-0.25, -0.7, x), -0.1))) };
    };
    for (const t of [0, 1.4, 2.4, 3.2, 3.8]) { const { r } = pose(0, t), w = b.world(), tip = (k) => say(b.joint('middle_03_' + k, w)); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, пальцы ${tip('r')} | ${tip('l')}, пятка ${say(fig.anchor(w, 'heel_r'))}, сгиб ${r.map((x) => x.bend.toFixed(0))}, скрутка ${r.map((x) => x.supination.toFixed(0))}, не достаёт ${r.map((x) => x.miss.toFixed(0))}, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: SIDE, gear: () => [matGear(-0.14, { length: 1.6, width: 0.86 })] }), log);
  },

  // ---------- подъёмы корпуса ----------
  // Стопы под мягким упором; из седа корпус опускается только на три четверти пути и снова поднимается
  'n0': (fig, log) => {
    const b = new Body(fig), stand = () => feet(b, { x: 0.14, z: 0.55, y: 0 }), S = sitting(b, { legs: stand }, log), from = levelAt(b, S.body, 22.5);
    S.body(1);
    const bar = overInsteps(b), hands = behindEars(b, {}, log), rhythm = fromTop(0.5, 1.9, 0.25, 1.5);
    const way = evenly((x) => { S.body(lerp(from, 1, x)); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')]]; }, { ease: 0.4 });
    const pose = (_, t) => { const legs = S.body(lerp(from, 1, way(share(rhythm, t)))), [r] = hands.put(['r']); b.mirror('r', ['arm']); return { r, legs }; };
    for (const t of [0, 1.2, 2.4, 3.2]) { const { r, legs } = pose(0, t); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, колено ${legs[0].knee.toFixed(0)}°, локоть ${say(b.joint('forearm_r'))}, кисть мимо ${r.off.toFixed(2)} мм, довёрнута на ${r.tilt.toFixed(0)}°; ${liftsText(b, F)}`); }
    log(`упор ${bar.bar.map(cm).join(' ')} см`);
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...ABS, ...HIPS }, gear: () => [matGear(-0.36, { length: 1.34 }), bar] }), log);
  },

  // Очень медленно, руки скрещены на груди: ягодицы и бицепсы бёдер напряжены всё время
  'n367': (fig, log) => {
    const b = new Body(fig), stand = () => feet(b, { x: 0.125, z: 0.57 });
    chestHug(fig, b, log);
    const S = sitting(b, { legs: stand }, log), rhythm = fromTop(0.7, 3, 0.8, 4), pose = (_, t) => ({ r: S.body(S.way(share(rhythm, t))) });
    for (const t of [0, 1.5, 3, 4.4, 6]) { const { r } = pose(0, t); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, колено ${r[0].knee.toFixed(0)}°, предплечье в животе ${deep(b, ARM_R, /^(pelvis|spine_0[123])/).toFixed(0)} и ${deep(b, ARM_L, /^(pelvis|spine_0[123])/).toFixed(0)} мм, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...ABS, internal_oblique: 0.4, gluteus_maximus: 0.35, hamstring: 0.35 }, gear: () => [matGear(-0.05, { length: 1.76 })] }), log);
  },

  // Подъём до половины: скрещённые на груди руки раскрываются «воротами» и помогают оторваться от коврика
  'n1324': (fig, log) => {
    const b = new Body(fig), stand = () => feet(b, { x: 0.125, z: 0.54 }), H = openHand(fig, { spread: 4, curl: [6, 10, 6] });
    chestHug(fig, b, log);
    const hug = Object.fromEntries(SIDES.map((s) => [s, armState(b, s)]));
    // ворота: плечи в стороны, предплечья вдоль головы, ладони вперёд; посередине пути предплечья смотрят вперёд
    const shape = (o) => Object.fromEntries(SIDES.map((s) => [s, armShape(b, s, { H, ...o })]));
    const gate = shape({ u: V(-1, 0.08, -0.1), f: V(0.02, 1, 0.12), palm: V(0, -0.1, 1), girdle: { protraction: -8, elevation: 2 } }), half = shape({ u: V(-0.75, -0.35, 0.55), f: V(0.25, 0.55, 0.8), palm: V(0.9, 0, -0.3), girdle: { protraction: 8, elevation: 0 } });
    const arms = (x) => SIDES.forEach((s) => swingArm(b, s, hug[s], half[s], gate[s], s === 'r' ? glide(x / 0.86, 0.4) : glide((x - 0.14) / 0.86, 0.4)));
    arms(1);
    const S = sitting(b, { legs: stand, top: { pitch: -14, spine: [8, 9, 9, 7, 4], neck: [2, 2, 2] } }, log), to = levelAt(b, S.body, 42), rhythm = fromTop(0.5, 2, 0.3, 1.4);
    const way = evenly((x) => { S.body(to * x); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')]]; }, { ease: 0.4 });
    const pose = (_, t) => { const x = share(rhythm, t); S.body(to * way(x)); arms(x); };
    for (const x of [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]) { S.body(to * way(x)); arms(x); log(`${x}: корпус под ${lean(b).toFixed(0)}°, кисти ${say(b.joint('hand_r'))} | ${say(b.joint('hand_l'))}, рука в руке ${deep(b, ARM_R, ARM_L).toFixed(0)}, в туловище ${deep(b, ARM_R, /^(pelvis|spine|clavicle|neck|head)/).toFixed(0)} и ${deep(b, ARM_L, /^(pelvis|spine|clavicle|neck|head)/).toFixed(0)}, ${b.text('r')} | ${b.text('l')}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...ABS, deltoid_posterior: 0.35, trapezius_middle: 0.35, rhomboids: 0.35 }, gear: () => [matGear(-0.06, { length: 1.76 })] }), log);
  },

  // Прямые руки лежат за головой; корпус садится прямо, руки тянутся к потолку
  'n1232': (fig, log) => {
    const b = new Body(fig), stand = () => feet(b, { x: 0.125, z: 0.54 }), H = longHand(fig);
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: 12 });
    const S = sitting(b, { legs: stand, top: { pitch: -7, spine: [4, 4, 3, 1, -1], neck: [-1, -1, -1] }, round: [5, 7, 8, 8, 6] }, log);
    const arms = (w) => {
      const chest = b.pitch + 90 + b.spine.flexion.reduce((a, v) => a + v, 0), a = Math.min(lerp(-5.5, 91, step(w, 0, 0.92)), Math.max(chest + 4, -5.5)), up = 14 + 6 * step(w, 0.6, 1);
      for (const s of SIDES) b.arm[s].elevation = up;
      const { dir, pole } = armLine(180 - a, lerp(4, 2, w)), sh = b.joint('upper_arm_r');
      const r = reachTo(b, 'r', { p: sh.addScaledVector(dir, 0.506), q: H.turn(V(-1, 0, 0), dir), fingers: H.fingers }, V(-1, 0, 0).add(pole.multiplyScalar(0.2)));
      b.mirror('r', ['arm']);
      return { ...r, a, chest };
    };
    b.setArm('r', { flexion: 172, abduction: 0, elbow: 5, supination: -60 }); b.mirror('r', ['arm']);
    const rhythm = fromTop(0.6, 2.6, 0.4, 2), pose = (_, t) => { const w = S.way(share(rhythm, t)); S.body(w); return { r: arms(w) }; };
    for (const w of [0, 0.25, 0.5, 0.75, 1]) { S.body(w); const r = arms(w); log(`${w}: корпус под ${lean(b).toFixed(0)}°, грудь ${r.chest.toFixed(0)}°, руки ${r.a.toFixed(0)}°, локоть ${r.bend.toFixed(0)}°, скрутка ${r.supination.toFixed(0)}°, кисть ${say(b.joint('hand_r'))}, у головы ${deep(b, /^upper_arm(_ease\d)?_r$/, /^(head|neck)/).toFixed(0)} мм`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...ABS, ...HIPS, front_deltoids: 0.3 }, gear: () => [matGear(-0.2, { length: 2.1 })] }), log);
  },

  // Из седа локоть проходит поперёк корпуса наискось, возвращается в центр, и только потом корпус опускается
  'n1327': (fig, log) => {
    const b = fighter(fig), stand = () => feet(b, { x: 0.14, z: 0.52 }), H = openHand(fig), fist = b.fingers.r;
    const shape = (o) => Object.fromEntries(SIDES.map((s) => [s, armShape(b, s, { H, fingers: fist, ...o })]));
    const guard = shape({ u: V(-0.22, -0.9, 0.38), f: V(0.42, 0.86, 0.32), palm: V(0.9, 0, -0.5), girdle: { protraction: 4, elevation: 2 } });
    // кулак всё время у лица, вперёд и поперёк груди идёт локоть
    const hit = shape({ u: V(0.42, -0.2, 0.88), f: V(-0.3, 0.72, -0.62), palm: V(0.3, -0.15, -0.8), girdle: { protraction: 16, elevation: 4 } }), side = shape({ u: V(-0.75, 0, 0.66), f: V(0.35, 0.9, -0.1), palm: V(0.7, 0, -0.6), girdle: { protraction: 8, elevation: 6 } });
    const arms = (z) => { b.arm.r.fixed = undefined; swingArm(b, 'r', guard.r, side.r, hit.r, Math.max(0, z)); swingArm(b, 'l', guard.l, side.l, hit.l, Math.max(0, -z)); };
    arms(0);
    const S = sitting(b, { legs: stand, top: { pitch: -20, spine: [7, 8, 8, 6, 4], neck: [2, 2, 2] } }, log), turn = [6, 9, 11, 12, 11], tilt = [1, 2, 2, 2, 1];
    // от удара до удара: пауза, обратно в центр, вниз, лёжа, вверх, удар другой рукой
    const HALF = 4.5, P = [['top', 0, 1], ['down', 1, 2.5], ['touch', 2.5, 2.7], ['up', 2.7, 3.6], ['top', 3.6, 4.5]];
    const list = [0, 1].flatMap((i) => P.map(([id, a, z]) => ({ id, from: round(i * HALF + a), to: round(i * HALF + z) }))), rhythm = { total: 2 * HALF, phases: list.reduce((o, p) => { const was = o.at(-1); if (was?.id === p.id) was.to = p.to; else o.push({ ...p }); return o; }, []), u: () => 0 };
    const twist = (z) => { b.spine.rotation = turn.map((v) => v * z); b.spine.side_bend = tilt.map((v) => v * z); b.neck.rotation = 2 * z; };
    const hitAt = evenly((z) => { twist(z); S.body(1); arms(z); return [[1, b.joint('hand_r')], [1, b.joint('forearm_r')]]; }, { ease: 0.45 });
    const at = (t) => {
      const x = t % HALF, now = t % (2 * HALF) < HALF ? -1 : 1; // −1 — удар левым локтем вправо
      const w = x < 1 || x >= 3.6 ? 1 : x < 2.5 ? S.way(1 - (x - 1) / 1.5) : x < 2.7 ? 0 : S.way((x - 2.7) / 0.9);
      return { w, z: x < 0.2 ? now : x < 1 ? now * hitAt(1 - (x - 0.2) / 0.8) : x < 3.6 ? 0 : -now * hitAt((x - 3.6) / 0.9) };
    };
    const pose = (_, t) => {
      const { w, z } = at(t); // z > 0 — правый локоть влево
      twist(z); const r = S.body(w); arms(z); return { r };
    };
    for (const t of [0, 0.4, 0.7, 1.8, 2.6, 3.3, 3.8, 4.1, 4.5]) { pose(0, t); const w = b.world(); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, локти ${say(b.joint('forearm_r', w))} | ${say(b.joint('forearm_l', w))}, кулаки ${say(b.joint('hand_r', w))} | ${say(b.joint('hand_l', w))}, колено ${say(b.joint('shin_r', w))}; руки в теле ${deep(b, ARM_R, /^(pelvis|spine|clavicle|neck|head)/).toFixed(0)} и ${deep(b, ARM_L, /^(pelvis|spine|clavicle|neck|head)/).toFixed(0)}, в ногах ${deep(b, ARM_L, /^(thigh|shin)/).toFixed(0)}, рука в руке ${deep(b, ARM_R, ARM_L).toFixed(0)} мм`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...SIDE, rectus_abdominis: 1, ...HIPS }, gear: () => [matGear(-0.06, { length: 1.76 })] }), log);
  },

  // Ноги прямые, локти согнуты под прямым углом, как у бегуна: корпус садится с поворотом, колено идёт к другому локтю
  'n1037': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [28, 38, 20], thumb: { thumb_01: { flexion: 0, abduction: 6, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 14 } } });
    const shape = (o) => Object.fromEntries(SIDES.map((s) => [s, armShape(b, s, { H, ...o })]));
    const LOW = { u: V(-0.3, -0.93, -0.22), f: V(0.05, 0.12, 1), palm: V(1, 0, 0), girdle: { protraction: 0, elevation: 0 } }, BACK = { u: V(-0.32, -0.62, -0.72), f: V(0.12, -0.45, 0.88) }, low = shape(LOW);
    const L = straightLegs(b, {}, log), S = sitting(b, { legs: () => L.put(0, 0), top: { pitch: -24, spine: [8, 9, 9, 8, 6], neck: [3, 3, 3] }, settled: L.pin }, log), turn = [6, 8, 10, 12, 11], tilt = [0, 1, 1, 2, 1];
    // s = 1 — правый локоть к левому колену; k — насколько поднято колено
    const to = levelAt(b, S.body, 68), trunk = (w, s, k = Math.abs(s)) => { b.spine.rotation = turn.map((v) => v * s); b.spine.side_bend = tilt.map((v) => v * s); b.neck.rotation = 2 * s; S.body(w); L.put(s < 0 ? k : 0, s > 0 ? k : 0); };
    trunk(to, 1);
    const knee = b.joint('shin_l'), chest = () => turnOf(b.world()[b.id('spine_05')]), toChest = (v) => v.clone().applyQuaternion(chest().invert());
    let E = knee.clone().add(V(-0.035, 0.084, -0.03)), u = E.clone().sub(b.joint('upper_arm_r')), fore;
    for (let i = 0; i < 3; i++) { fore = armShape(b, 'r', { H, u: toChest(u), f: toChest(V(-0.2, 1, -0.45)), palm: V(1, 0, -0.2), girdle: { protraction: 12, elevation: 0 } }); u = E.clone().sub(b.joint('upper_arm_r')); }
    log(`наверху: корпус под ${lean(b).toFixed(0)}°, колено ${say(knee)}, локоть ${say(b.joint('forearm_r'))}, плечо ${say(b.joint('upper_arm_r'))}`);
    fore = { r: fore }; b.mirror('r', ['arm']); fore.l = armState(b, 'l');
    // рука к колену идёт вместе с корпусом; другой локоть сначала остаётся у коврика, где лежал, и отходит назад, когда плечо уже высоко
    trunk(0, 0); for (const s of SIDES) between(b, s, low[s], low[s], 0);
    const spot = Object.fromEntries(SIDES.map((s) => [s, b.joint('forearm_' + s)]));
    const arms = (x, s) => {
      const near = s > 0 ? 'r' : 'l', far = near === 'r' ? 'l' : 'r', C = chest(), m = glide((x - 0.32) / 0.68, 0.45), own = (v) => (far === 'r' ? v.clone() : flip(v)), W = (v) => own(own(v.clone()).applyQuaternion(C));
      between(b, near, low[near], fore[near], glide(x, 0.4));
      // локоть и кисть всё время выше коврика: если не хватает высоты, рука отходит в сторону
      for (let i = 0; i < 3; i++) {
        Object.assign(b.arm[far], { protraction: lerp(0, -12, m), elevation: 0 });
        const sh = b.joint('upper_arm_' + far), u = notBelow(arc(own(spot[far].clone().sub(sh)).normalize(), W(BACK.u), m), (0.05 + 0.02 * m - sh.y) / 0.2708, V(-1, 0.5, 0)), y = sh.y + 0.2708 * u.y;
        armShape(b, far, { H, u, f: notBelow(arc(W(LOW.f), W(BACK.f), m), (0.075 - y) / 0.2476, V(0, 1, 0.3)), palm: W(LOW.palm), bone: null });
      }
      if (x < 0.2) between(b, far, low[far], armState(b, far), glide(x / 0.2, 0.4)); // у коврика рука приходит ровно туда, откуда начнёт на другую сторону: без сдвига кистей при смене сторон
    };
    const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.25 }], { sides: ['l', 'r'], first: 1 });
    const way = evenly((x) => { trunk(to * x, 0); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')], [0.5, b.joint('root')]]; }, { ease: 0.45 });
    const pose = (_, t) => { const p = rhythm.phases.find((k) => t < k.to - 1e-9) ?? rhythm.phases.at(-1), q = (t - p.from) / (p.to - p.from), x = p.id === 'top' ? 1 : p.id === 'touch' ? 0 : p.id === 'up' ? q : 1 - q, s = p.side === 'r' ? 1 : -1; trunk(to * way(x), s * glide(x, 0.4)); arms(x, s); };
    for (const t of [0, 1.1, 1.8, 2.2, 2.7, 3.2, 3.5]) { pose(0, t); const w = b.world(); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, локоть — колено ${cm(b.joint('forearm_l', w).distanceTo(b.joint('shin_r', w)))} и ${cm(b.joint('forearm_r', w).distanceTo(b.joint('shin_l', w)))}, локти ${say(b.joint('forearm_r', w))} | ${say(b.joint('forearm_l', w))}, стопа ${say(b.joint('foot_r', w))}, рука в бедре ${deep(b, ARM_L, /^(thigh|shin)/).toFixed(0)} и ${deep(b, ARM_R, /^(thigh|shin)/).toFixed(0)}, ${b.text('r')} | ${b.text('l')}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...SIDE, rectus_abdominis: 1, ...HIPS }, gear: () => [matGear(0, { length: 1.96 })] }), log);
  },

  // ---------- на наклонной скамье ----------
  // Быстро вверх, без паузы и очень медленно вниз; руки скрещены на груди, голова на одной линии с корпусом
  'n990': (fig, log) => {
    const b = new Body(fig);
    chestHug(fig, b, log);
    const S = onBench(b, { top: { pitch: -30, spine: [8, 10, 11, 10, 8], neck: [2, 2, 1] } }, log), rhythm = tempo([{ id: 'down', dur: 4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }]), to = levelAt(b, S.body, 72);
    const way = evenly((x) => { S.body(to * x); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')]]; }, { ease: 0.4 }), pose = (_, t) => ({ r: S.body(to * way(share(rhythm, t))) });
    for (const t of [0, 1.5, 3, 4.2, 5]) { pose(0, t); log(`${t} с: корпус под ${lean(b).toFixed(0)}° к полу, спина до подушки ${Object.entries(backOf(b)).map(([k, p]) => `${k} ${((b.gap(p, S.n, S.d)) * 1000).toFixed(0)}`).join(' ')} мм`); }
    return cycle(b, log, { rhythm, pose, levels: { ...ABS, ...HIPS }, gear: () => [S.G] });
  },

  // Корпус держится над скамьёй и не ложится: правый локоть с поворотом идёт к левому колену, левая ладонь на бедре
  'n202': (fig, log) => {
    const b = new Body(fig), S = onBench(b, { leg: { thigh: 28, shin: -72, x: 0.12, point: 18, out: 0.1, yaw: 8 }, top: { pitch: -31, spine: [14, 16.4, 17.5, 16.5, 12.6], neck: [3, 3, 3] } }, log), turn = [7, 10, 13, 14, 13], tilt = [1, 3, 5, 5, 4], from = levelAt(b, S.body, 40);
    const trunk = (x) => { b.spine.rotation = turn.map((v) => v * x); b.spine.side_bend = tilt.map((v) => v * x); b.neck.rotation = 3 * x; b.arm.r.protraction = 10 * x; b.arm.l.protraction = -4 * x; return S.body(lerp(from, 1, x)); };
    trunk(0.5);
    const near = behindEars(b, {}, log); near.put(['r'], { iters: 80 });
    const head = rides(b, 'r', 'head');
    // левая ладонь лежит на бедре и не двигается
    const K = b.joint('shin_l'), T = b.joint('thigh_l'), dir = K.clone().sub(T).normalize(), n = V(0.25, dir.z, -dir.y).normalize();
    b.aimAt('l', T.clone().lerp(K, 0.4).addScaledVector(n, 0.1), V(1, 0.2, -0.4), -60);
    lay(b, 'l', { host: /^thigh(_ease\d)?_l$/, to: T.clone().lerp(K, 0.45).addScaledVector(n, 0.075), n, dir, hold: 'thigh_l', pole: V(1, 0.1, -0.5), wrist: -30 }, log);
    const palm = handNow(b, 'l');
    const pose = (u) => { trunk(u); return { r: [reachTo(b, 'r', head(), V(lerp(-1, -0.36, u ** 1.5), lerp(0.1, -0.6, u ** 1.5), lerp(0.15, 1, u ** 1.5)), 'spine_05'), reachTo(b, 'l', palm, V(-1, 0.15, -0.6))] }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}° к полу, локоть — колено ${cm(b.joint('forearm_r').distanceTo(b.joint('shin_l')))} (${say(b.joint('forearm_r'))} | ${say(b.joint('shin_l'))}), сгиб ${r.map((x) => x.bend.toFixed(0))}, не достаёт ${r.map((x) => x.miss.toFixed(0))}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}`); }
    return cycle(b, log, { rhythm: fromTop(1, 2, 0.4, 1.6), pose, levels: { ...SIDE, ...HIPS }, gear: () => [S.G] });
  },

  // ---------- лёжа на боку ----------
  // На правом боку, колени чуть согнуты, ноги лежат друг на друге: левый локоть идёт к потолку, от коврика отрываются только плечи. Решается на левом боку и отражается
  'n484': (fig, log) => {
    const b = new Body(fig), down = () => legDown(b, { ahead: 16, bend: 38, foot: -14 });
    let top = null, phi = 6;
    const legs = () => { const r = down(); if (top) top(phi); else b.leg.r = { thigh: { flexion: 34, abduction: -4 }, shin: { flexion: 38 }, foot: {}, toes: {} }; return r; };
    const S = onSide(b, { legs, top: { side: [3.5, 4.5, 5, 5, 4], neck: 3, twist: [2, 4, 6, 7, 6] } }, log);
    S.put(0);
    top = shellLeg(b, { foot: -14 });
    const knee = (s) => b.patch('knee ' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}$`), (p) => p[1] > 0.2 && p[1] < 0.6), gap = (a) => { top(a); return stacked(b, knee('r'), knee('l')); };
    let lo = -4, hi = 40;
    for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (gap(m) < -0.004) lo = m; else hi = m; }
    phi = hi;
    log(`верхнее колено поднято на ${phi.toFixed(1)}°, колени: зазор ${(gap(phi) * 1000).toFixed(0)} мм, бёдра ${(stacked(b, partOf(b, 'бедро r'), partOf(b, 'бедро l')) * 1000).toFixed(0)} мм`);
    const pose = (u) => ({ r: S.put(u) });
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: плечи ${say(b.joint('upper_arm_l'))} | ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}, нижняя рука: сгиб ${r[1].bend.toFixed(0)}, скрутка ${r[1].supination.toFixed(0)}, не достаёт ${r[1].miss.toFixed(0)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}; ${floorText(b)}`); }
    return otherSide(fig, cycle(b, log, { rhythm: fromTop(1, 2, 0.3, 1.4), pose, levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, 'quadratus_lumborum@r': 0.35, rectus_abdominis: 0.5 }, gear: () => [sideMat(0.05, 2)] }));
  },

  // На левом боку, ноги прямые: корпус и обе ноги поднимаются навстречу друг другу, на коврике остаются таз и нижняя рука
  'n670': (fig, log) => {
    const b = new Body(fig), LIFT = 25, AHEAD = [7, 15], leg0 = { bend: 3, foot: -18 };
    let low = null, flat = null, over = null;
    const legs = (u) => {
      if (low === null) { const r = legDown(b, { ahead: AHEAD[0], ...leg0 }); b.leg.r = { thigh: { flexion: 7, abduction: -6 }, shin: { flexion: 3 }, foot: { dorsiflexion: -18 }, toes: {} }; return r; }
      const up = low + LIFT * u, ahead = lerp(...AHEAD, u), r = legAlong(b, 'l', { dir: ray(ahead, up), ...leg0 });
      b.leg.l.foot = { quat: flat.clone().slerp(b.leg.l.foot.quat, step(u, 0, 0.5)) };
      legAlong(b, 'r', { dir: ray(ahead, up - over(u)), ...leg0 });
      return r;
    };
    const S = onSide(b, { legs, top: { side: [6, 7, 8, 8, 6], neck: 3, twist: [1, 3, 5, 5, 4] }, elbow: [V(-1, 0.1, 0.1), V(-1, -0.4, 0.3)] }, log);
    S.put(0);
    const d = b.joint('foot_l').sub(b.joint('thigh_l')).normalize(); low = deg(Math.asin(d.y)); flat = b.leg.l.foot.quat.clone();
    // верхняя нога лежит на нижней на всём пути
    const SHIN = (s) => b.patch('calf and foot ' + s, new RegExp(`^(shin(_ease\\d)?|foot|toes)_${s}$`), (p) => p[1] < 0.42), list = [];
    for (let i = 0; i <= 4; i++) { let lo = -16, hi = 14; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; over = () => m; legs(i / 4); if (stacked(b, SHIN('r'), SHIN('l')) > 0.004) lo = m; else hi = m; } list.push((lo + hi) / 2); }
    over = (u) => { const x = Math.min(3.999, u * 4), i = Math.floor(x); return lerp(list[i], list[i + 1], x - i); };
    log(`нижняя нога на коврике под ${low.toFixed(1)}°, верхняя круче на ${list.map((v) => v.toFixed(1)).join(' ')}°`);
    const pose = (u) => ({ r: S.put(u) });
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: плечи ${say(b.joint('upper_arm_l'))} | ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}, колени ${say(b.joint('shin_r'))} | ${say(b.joint('shin_l'))}, стопы ${say(b.joint('foot_r'))} | ${say(b.joint('foot_l'))}, ноги: голени ${(stacked(b, SHIN('r'), SHIN('l')) * 1000).toFixed(0)}, бёдра ${(stacked(b, partOf(b, 'бедро r'), partOf(b, 'бедро l')) * 1000).toFixed(0)} мм, нижняя рука: сгиб ${r[1].bend.toFixed(0)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}; ${floorText(b)}`); }
    return cycle(b, log, { rhythm: fromTop(0.7, 2, 0.3, 1.5), pose, levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, rectus_abdominis: 0.5, 'quadratus_lumborum@r': 0.35, 'gluteus_medius@r': 0.35, 'adductor_magnus@l': 0.3, 'adductor_longus@l': 0.3 }, gear: () => [sideMat(0.05, 2)] });
  },

  // ---------- сидя ----------
  // Ладони на полу позади таза: колени подтягиваются к груди и вбок, ноги выпрямляются на весу, потом то же в другую сторону
  'n1325': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), sit = b.patch('sit low', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1);
    dress(b, H);
    const LONG = { T: V(0, Math.sin(rad(15)), Math.cos(rad(15))), S: V(0, Math.sin(rad(11)), Math.cos(rad(11))) }, turn = [4, 5, 5, 4, 4], tilt = [4, 4, 3, 2, 1];
    // u — насколько колени подтянуты, s = 1 — влево, −1 — вправо
    const legs = (u, s) => SIDES.map((k) => { const m = sign(k), T = arc(LONG.T, V(0.42 * s, 0.9, 0.12), u).add(V(-m * lerp(0.034, 0.01, u), 0, 0)), S = arc(LONG.S, V(0.2 * s, -0.42, 0.85), u).add(V(-m * lerp(0.03, 0.016, u), 0, 0)); return legBy(b, k, { T, S, front: V(0.3 * s * u, 1, -0.1), point: lerp(34, 24, u) }); });
    const body = (u, s) => {
      const x = u * s;
      b.pitch = lerp(-46, -54, u); b.roll = -7 * x; b.yaw = 10 * x;
      b.spine = { flexion: mix([3, 3, 2, 1, 0], [8, 8, 7, 5, 3], u), rotation: turn.map((v) => -v * x), side_bend: tilt.map((v) => v * x) }; b.neck = { flexion: lerp(3, 4, u), rotation: 4 * x };
      for (const k of SIDES) Object.assign(b.arm[k], { protraction: -8, elevation: lerp(-4, -7, u) });
      let r;
      for (let i = 0; i < 3; i++) { r = legs(u, s); b.rest(sit, Y, F, 0.012); b.hipsAt(V(0, b.hips().y, 0)); }
      return legs(u, s) ?? r;
    };
    body(0, 1);
    const sh = b.joint('upper_arm_r'), palm = { p: V(sh.x - 0.06, F + H.lift - 0.002, sh.z + 0.02), q: H.turn(Y, V(-0.45, 0, 1)), fingers: H.fingers }, hands = { r: palm, l: { p: flip(palm.p), q: flipQ(palm.q), fingers: H.fingers } };
    const arms = () => SIDES.map((k) => reachTo(b, k, hands[k], V(-0.35, 0, -1)));
    const rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.25 }], { sides: ['l', 'r'], first: 1 });
    const pose = (_, t) => { const l = rhythm.u(t, 'l'), r = rhythm.u(t, 'r'), leg = body(l + r, l >= r ? 1 : -1); return { leg, r: arms() }; };
    for (const t of [0, 0.9, 1.9, 2.4, 3.1]) { const { r, leg } = pose(0, t), w = b.world(); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, колени ${leg.map((x) => x.knee.toFixed(0)).join(' ')}° ${say(b.joint('shin_r', w))} | ${say(b.joint('shin_l', w))}, стопы ${say(b.joint('foot_r', w))} | ${say(b.joint('foot_l', w))}, плечи ${say(b.joint('upper_arm_r', w))} | ${say(b.joint('upper_arm_l', w))}, руки: сгиб ${r.map((x) => x.bend.toFixed(0))}, скрутка ${r.map((x) => x.supination.toFixed(0))}, не достаёт ${r.map((x) => x.miss.toFixed(0))}, запястья ${SIDES.map((k) => wristOf(b, k).map((v) => v.toFixed(0)).join('/')).join(' ')}; бедро в животе ${deep(b, /^(thigh)(_ease\d)?_[lr]$/, /^spine_0[2345]/, w).toFixed(0)}, ноги ${deep(b, /^(thigh_ease2|shin(_ease\d)?|foot|toes)_r$/, /^(thigh_ease2|shin(_ease\d)?|foot|toes)_l$/, w).toFixed(0)} мм`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...SIDE, rectus_abdominis: 1, ...HIPS }, gear: () => [matGear(0.15, { length: 1.8, width: 0.86 })] }), log);
  },
};
