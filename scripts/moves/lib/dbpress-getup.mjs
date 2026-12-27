// Турецкий подъём: из положения лёжа встать с весом на прямой руке и тем же путём лечь обратно.
// Стопа, ладонь и колено стоят на полу, пока на них опираются, вес всё время точно над правым плечом. Путь вниз — путь вверх наоборот.
// До положения сидя всё одинаково, дальше — два пути: lunge (таз вверх, левая нога под себя на колено, выпад) и squat (левая стопа к правой, присед).
import * as THREE from 'three';
import { openHand } from './hands.mjs';
import { cycle } from './cycle.mjs';
import { stand } from './base.mjs';
import { shifted } from './swings.mjs';
import { palm } from './still-press.mjs';
import { legLength } from './jumps-air.mjs';
import { legBy } from './flow-limbs.mjs';
import { Doll, SPINE, THIGH, V, Y, cm, curve, fitTrunk, flip, flipQ, footing, hoist, lerp, look, mix, posed, prop, rad, ride, rideQ, rideV, round, s5, shinFrom } from './dbpress-rig.mjs';

const MAT = 0.012, SINK = 0.02, ONE = new THREE.Quaternion(), step = (a, b, x) => s5(Math.min(1, Math.max(0, (x - a) / (b - a))));
const p3 = (v) => v.toArray().map(cm).join(' '), whole = (l) => l.map((v) => v.toFixed(0)).join('/');

/**
 * hold — хват; gear(b, frames, tracks) — снаряды; squat — встать через присед; first — с какой секунды подъёма начинается цикл (она на картинке);
 * share — вес снаряда в долях веса тела; turnOf — разворот рукояти к телу, °; wrist и bend — запястье и локоть руки с весом.
 */
export function getup(fig, log, { hold, gear, levels, squat = false, first = 0, share = 0.16, turnOf = 34, wrist = -8, bend = 6 }) {
  const b = new Doll(fig, hold), H = openHand(fig, { spread: 5, curl: [4, 6, 6] }), under = b.patch('under', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.72 && p[1] < 1);
  const foot = squat ? { x: 0.2, z: 0.4, y: MAT, yaw: 20 } : { x: 0.17, z: 0.5, y: MAT, yaw: 8 }, J = (n, w) => b.joint(n, w), L = () => J('upper_arm_l'), R = () => J('upper_arm_r'), hipL = () => J('thigh_l'), sit = () => b.rest(under, Y, MAT, SINK);
  const girdle = (r, l) => { Object.assign(b.arm.r, { protraction: r[0], elevation: r[1] }); Object.assign(b.arm.l, { protraction: l[0], elevation: l[1] }); };
  /** Куда смотрит колено ноги, стоящей на полу целиком: за носком; w — и вверх, пока таз низко. */
  const aim = (s, w) => V((s === 'r' ? -1 : 1) * Math.sin(rad(foot.yaw)), w, Math.cos(rad(foot.yaw)));
  b.fingers.l = H.fingers;

  // ---------- места опор: лёжа рука отведена от тела, ладонь и пятка остаются здесь, пока не понадобятся ----------
  b.lie({ top: MAT, width: 0.3, sink: { hips: SINK, back: 0.012, head: 0.008 } });
  b.hipsAt(V(0, b.hips().y, 0));
  const lying = { q: b.turn(), neck: [b.neck.flexion * 3, 0, 0] }, off = squat ? 37 : 50, ray = (a) => V(Math.sin(rad(a)), 0, Math.cos(rad(a)));
  girdle([3, 4], [0, 0]);
  b.setArm('l', { flexion: 8, abduction: off, rotation: -20, elbow: 10, supination: -150 });
  const S0 = L(), E0 = S0.clone().addScaledVector(ray(off), Math.sqrt(0.2708 ** 2 - (S0.y - MAT - 0.046) ** 2)).setY(MAT + 0.046), W = E0.clone().addScaledVector(ray(off + 8), 0.2476).setY(MAT + H.lift - 0.003), flat = flipQ(H.turn(Y, flip(ray(off + 15))));
  const heel0 = b.heelOn('l', { x: 0, z: 0, y: MAT, yaw: 24, up: 64 }), long = legLength(b, 9), hip0 = hipL(), OUT = V(0.25, 1, 0.1);
  const heel = { p: hip0.clone().addScaledVector(ray(26), Math.sqrt(long ** 2 - (hip0.y - heel0.p.y) ** 2)).setY(heel0.p.y), q: heel0.q };
  /** Прямая левая нога лежит: таз чуть съезжает по коврику, чтобы она оставалась прямой. */
  const legOut = () => {
    for (let i = 0; i < 2; i++) { sit(); const h = hipL(), d = V(h.x - heel.p.x, 0, h.z - heel.p.z), r = Math.sqrt(long ** 2 - (h.y - heel.p.y) ** 2); b.shift.addScaledVector(d, r / d.length() - 1); }
    sit();
  };

  // ---------- ключевые позы ----------
  const keys = [], bell = () => b.hand('r').hold, reached = (far) => (L().distanceTo(W) - far) * 1000;
  /** Обе руки на месте: от них чуть сдвигаются плечевые суставы. pole — куда смотрит левый локоть, без него левая рука свободна. */
  const arms = (a, pole) => { b.turned = a; hoist(b, 'r', { axis: palm(a), wrist, bend, first: !b.ready }); b.ready = true; if (pole) prop(b, 'l', { p: W, q: flat, pole }); };
  const fit = (spec, a, pole) => { let r = spec; for (let i = 0; i < 3; i++) { r = { ...spec, ...fitTrunk(b, { ...spec, q: r.q, spine: r.spine }) }; arms(a, pole); } return r; };
  /** Запомнить позу: stop — в ней тело на миг останавливается. */
  const key = (name, t, { r, stop = false } = {}) => {
    log(`${name}: таз ${p3(b.hips())}, спина ${whole(b.bends)}, шея ${whole(b.nod)}, плечи л ${p3(L())} п ${p3(R())}, до ладони ${cm(L().distanceTo(W))}, грудь ${b.facing('spine_05').toArray().map((v) => v.toFixed(2)).join(' ')}${r ? `, невязка ${r.cost.toFixed(1)}` : ''}`);
    return (keys[keys.length] = { name, t, stop, q: b.turn(), spine: b.bends, neck: b.nod, hips: b.hips(), hipL: hipL(), L: L(), axis: b.turned, blades: ['r', 'l'].flatMap((s) => [b.arm[s].protraction, b.arm[s].elevation]) });
  };
  const BACK = V(0.1, -0.2, -1), ELBOW = 1.2, SIT = 2.4;
  b.trunk({ q: lying.q, spine: [0, 0, 0], neck: lying.neck }); legOut(); arms(turnOf, E0.clone().sub(L()));
  key('лёжа', 0, { stop: true });
  // плечо встаёт над локтем, грудь поворачивается влево и вверх
  girdle([3, 5], [-2, -4]);
  let r = fit({ q: posed(V(0.2, 0.42, -0.88), V(0.3, 0.9, 0.42)), spine: [24, 6, 16], limits: [[-10, 40], [-24, 24], [-30, 30]], between: legOut, goals: () => [(L().distanceTo(E0) - 0.2708) * 1000, (R().y - L().y - 0.23) * 200, (L().x - E0.x + 0.07) * 100, (L().z - E0.z - 0.05) * 100] }, turnOf + 10, E0.clone().sub(L()));
  look(b, bell(), { rest: [20, 0, 0] }); key('на локте', ELBOW, { r });
  girdle([3, 5], [-6, -4]);
  r = fit({ q: posed(V(0.16, 0.82, -0.55), V(0.12, 0.55, 0.82)), spine: [8, -2, 6], between: legOut, goals: () => [reached(0.505), (R().y - L().y - 0.13) * 200] }, turnOf + 12, BACK);
  look(b, bell()); key('сидя', SIT, { r, stop: true });
  /** Стоять ровно или в приседе: hip — высота таза, lean — наклон, back — сгиб спины; вес тела с грузом — над серединой стоп. */
  const upright = (feet, hip, lean, back) => {
    b.q = null; b.yaw = b.roll = 0;
    for (let i = 0; i < 3; i++) { stand(b, { feet, hip, lean, spine: SPINE.flexion.map((k) => k * back), neck: 0, load: [[share, bell()]] }, i === 2 ? log : null); b.bends = [back, 0, 0]; b.nod = [0, 0, 0]; arms(turnOf); }
    b.trunk({ q: b.turn(), spine: [back, 0, 0], neck: [0, 0, 0] });
  };
  const path = { b, foot, aim, W, heel, OUT, MAT, sit, hipL, L, bell, girdle, arms, fit, key, reached, upright, turnOf, share, BACK, SIT, keys }, way = squat ? viaSquat(path) : viaLunge(path), up = keys.at(-1).t;

  // ---------- путь: каналы идут через ключевые позы, опоры в каждом кадре считаются заново ----------
  const chan = (get) => ride(keys.map((k) => [k.t, get(k), ...(k.stop ? [get(k).map(() => 0)] : [])]));
  const Q = rideQ(keys.map((k) => [k.t, k.q, k.stop])), bends = chan((k) => k.spine), nod = chan((k) => k.neck), blades = chan((k) => k.blades), turned = chan((k) => [k.axis]);
  const hips = rideV([...keys.map((k) => [k.t, k.hips, k.stop]), ...way.hips].sort((a, c) => a[0] - c[0]));
  const pose = (k) => { b.trunk({ q: k.q, spine: k.spine, neck: k.neck, hips: k.hips }); girdle(k.blades.slice(0, 2), k.blades.slice(2)); };
  // левая рука: ладонь на полу до момента way.off, потом свободна — её место считается от плеча
  const free = way.free.map(([t, k, u, bent, twist]) => { pose(k); b.aim('l', { u, m: V(0, 0, 1), bend: bent, twist }); b.arm.l.fixed = undefined; const w = b.world(), S = J('upper_arm_l', w); return { t, p: J('hand_l', w).sub(S), q: new THREE.Quaternion().setFromRotationMatrix(w[b.id('hand_l')]), pole: J('forearm_l', w).sub(S) }; });
  const offL = keys.find((k) => k.t === way.off).L, handP = rideV([[way.off, W.clone().sub(offL)], ...free.map((f) => [f.t, f.p])]), handQ = rideQ([[way.off, flat], ...free.map((f) => [f.t, f.q])]), handE = rideV([[way.off, BACK], ...free.map((f) => [f.t, f.pole])]), onElbow = ride([[0, 1], [ELBOW + 0.1, 1], [SIT, 0]]);
  const at = (t) => {
    b.trunk({ q: Q(t), spine: bends(t), neck: nod(t) });
    const g = blades(t);
    girdle(g.slice(0, 2), g.slice(2));
    b.hipsAt(hips(t));
    if (t <= SIT) legOut(); else way.hold(t);
    const legs = [b.step('r', { ...foot, pole: aim('r', way.up?.(t) ?? 1) }), t <= SIT ? b.legTo('l', { ...heel, pole: OUT }) : way.leg(t)];
    hoist(b, 'r', { axis: palm(turned(t)[0]), wrist, bend });
    const S = L(), k = onElbow(t);
    return { legs, arm: prop(b, 'l', t <= way.off ? { p: W, q: flat, pole: E0.clone().sub(S).normalize().lerp(BACK, 1 - k) } : { p: handP(t).add(S), q: handQ(t), pole: handE(t) }) };
  };
  const LOW = 0.6, HIGH = 0.7, total = 2 * up + LOW + HIGH, from = first ? LOW + first : 0, where = (t) => (t < LOW ? 0 : t < LOW + up ? t - LOW : t < LOW + up + HIGH ? up : total - t);
  const rhythm = shifted({ total, phases: [['touch', 0, LOW], ['up', LOW, LOW + up], ['top', LOW + up, LOW + up + HIGH], ['down', LOW + up + HIGH, total]].map(([id, a, z]) => ({ id, from: round(a), to: round(z) })), u: () => 0 }, from), rows = [];
  pose(keys[0]); b.ready = false; arms(turnOf, E0.clone().sub(L()));
  for (let t = 0; t < up; t += 1 / 15) { way.prepare?.(t, at); at(t); }
  const parts = { таз: under, 'левая стопа': b.patch('footL', /^(foot|toes)_l/), 'левое колено': b.patch('kneeL', /^(thigh|shin)_l/), 'левый локоть': b.patch('elbowL', /^(forearm|upper_arm)_l/), спина: b.patch('backL', /^(spine|scapula|clavicle)/) };
  const res = cycle(b, log, { rhythm, levels, grips: 'r', gear: (f, tracks) => gear(b, f, tracks), pose: (_, t) => { const s = where((t + from) % total), r = at(s); rows.push({ s, r, low: Object.values(parts).map((p) => cm(b.gap(p, Y, MAT))), z: ((c) => `${cm(c.x)};${cm(c.z)}`)(b.com([[share, bell()]])) }); return {}; } });
  const miss = (r) => Math.max(r.arm.miss, ...r.legs.map((l) => l.miss));
  log(`ход (колени, левый локоть; до пола: ${Object.keys(parts).join(', ')}; центр тяжести x;z): ` + rows.slice(-Math.round(total * 15)).slice(0, Math.round((up - first) * 15)).filter((_, i) => i % 4 === 0).map(({ s, r, low, z }) => `${s.toFixed(1)}с ${r.legs.map((l) => l.knee.toFixed(0)).join('/')} ${r.arm.bend.toFixed(0)} ${low.join('/')} ${z}${miss(r) > 0.5 ? ` НЕ ДОСТАЁТ ${miss(r).toFixed(0)} мм` : ''}`).join('; '));
  return res;
}

/** Через выпад: таз вверх, левая нога проходит под ним и встаёт на колено, корпус выпрямляется, голень и таз поворачиваются вперёд, встать. */
function viaLunge({ b, foot, W, heel, OUT, hipL, L, bell, girdle, arms, fit, key, reached, upright, turnOf, BACK, SIT, keys }) {
  const BRIDGE = 3.05, UNDER = 3.9, KNEE = 5.0, TALL = 6.1, SQUARE = 6.8, LUNGE = 7.8, UP = 9.1, K = V(0.18, MAT + 0.042, 0.06), swept = 44;
  /** Таз стоит на левом бедре над коленом: dir — от колена к тазобедренному суставу. */
  const onKnee = (dir) => { const h = hipL(); b.shift.add(K.clone().addScaledVector(dir.clone().normalize(), THIGH)).sub(h); };
  // ладонь, колено и стопа — почти в линию
  girdle([3, 5], [-2, -4]);
  const r = fit({ q: posed(V(0.5, 0.78, -0.36), V(0.52, 0.05, 0.85)), spine: [0, 22, 10], between: () => onKnee(V(-0.2, 0.95, 0.24)), goals: () => [reached(0.505), (L().x - W.x + 0.06) * 200, (L().z - W.z) * 200, (b.joint('upper_arm_r').y - L().y - 0.33) * 200] }, turnOf + 40, V(0.1, 0, -1));
  look(b, bell()); const kneel = key('на колене и ладони', KNEE, { r, stop: true });
  girdle([3, 4], [0, 0]);
  b.trunk({ q: posed(V(0, 1, 0), V(Math.sin(rad(34)), 0, Math.cos(rad(34)))), spine: [2, 0, 0] }); onKnee(V(0, 1, 0.06)); arms(turnOf + 30); look(b, bell(), { weight: 0.9 }); const tall = key('на колене', TALL);
  b.trunk({ q: posed(V(0, 1, 0.03), V(0, 0, 1)), spine: [2, 0, 0] }); onKnee(V(0, 1, 0.05)); arms(turnOf); look(b, bell(), { weight: 0.55 }); const square = key('на колене прямо', SQUARE);
  // вес переходит на переднюю стопу: корпус чуть вперёд, задняя нога толкается носком
  b.trunk({ q: posed(V(0, 1, 0.31), V(0, -0.31, 1)), spine: [4, 0, 0], hips: V(0.03, 0.6, 0.33) }); arms(turnOf); look(b, bell(), { weight: 0.4 }); key('выпад', LUNGE);
  upright({ r: foot, l: { ...foot, x: 0.16 } }, 0.884, 0, 0); const end = key('стоя', UP, { stop: true });

  // левая нога: пятка — под таз — колено на пол — голень прямо — носок толкается — шаг к правой стопе
  const place = footing(b.fig).place, under = shinFrom(b, 'l', K, { turn: swept, phi: 80, floor: MAT }), back = shinFrom(b, 'l', K, { turn: 0, phi: 80, floor: MAT });
  b.trunk(kneel); const hipB = hipL(); b.legTo('l', { ...under, pole: K.clone().sub(hipB) });
  const footB = b.leg.l.foot.quat.clone(), toesB = b.leg.l.toes.quat.clone(), heelUp = curve([[SQUARE, 80], [LUNGE - 0.2, 70], [lerp(LUNGE, UP, 0.45), 40], [UP - 0.05, 0]]);
  const sweep = rideV([[BRIDGE, heel.p], [BRIDGE + 0.42, V(0.355, 0.15, 0.45)], [UNDER, V(0.2, 0.2, 0.16)], [KNEE - 0.35, under.p.clone().add(V(0.05, 0.05, 0.08))], [KNEE, under.p]]);
  let footA = null, hinge = null;
  return {
    off: KNEE, hips: [[BRIDGE, V(0.05, 0.29, 0.045)], [UNDER, V(0.07, 0.45, 0.115)]],
    free: [[TALL, tall, V(0.62, -0.78, -0.05), 26, 10], [SQUARE, square, V(0.45, -0.9, 0), 26, 8], [UP, end, V(0.2, -1, -0.08), 18, 4]],
    hold(t) {
      // пока таз в воздухе, плечо держится на длине прямой руки от ладони; потом таз стоит на бедре над коленом
      if (t < KNEE) { const d = W.clone().sub(L()), far = lerp(keys[2].L.distanceTo(W), kneel.L.distanceTo(W), step(SIT, KNEE, t)); b.shift.addScaledVector(d, 1 - far / d.length()); }
      else if (t <= SQUARE) { const d = hipL().sub(K); b.shift.addScaledVector(d, THIGH / d.length() - 1); }
    },
    leg(t) {
      if (t <= BRIDGE) return b.legTo('l', { ...heel, pole: OUT });
      if (t < KNEE) {
        // сначала таз поднялся с опорой на пятку, теперь стопа проходит под ним назад; ось колена почти не поворачивается, поэтому колено само идёт по дуге наружу и вниз
        const k = (t - BRIDGE) / (KNEE - BRIDGE), r = legBy(b, 'l', { p: sweep(t), q: heel.q, axis: hinge(t), toes: heel.q }, b.world()[b.id('pelvis')]);
        b.leg.l.foot = { quat: mix(footA, footB, step(0.02, 0.85, k)) }; b.leg.l.toes = { quat: mix(ONE, toesB, step(0.5, 0.95, k)) };
        return r;
      }
      if (t <= SQUARE) { const k = step(TALL - 0.3, SQUARE, t); return b.legTo('l', { ...shinFrom(b, 'l', K, { turn: lerp(swept, 0, k), phi: 80, floor: MAT, lift: 0.02 * Math.sin(Math.PI * k) ** 2 }), pole: K.clone().sub(hipL()) }); }
      const go = step(LUNGE - 0.32, UP - 0.05, t), f = place('l', { x: lerp(back.x, 0.16, go), z: lerp(back.z, foot.z, go), yaw: lerp(back.yaw, foot.yaw, go), phi: heelUp(t), floor: MAT, clear: 0.06 * Math.sin(Math.PI * go) ** 2 });
      return b.legTo('l', { p: f.p, q: f.q, toes: f.toes, pole: V(lerp(0.02, 0.14, go), 0, 1) });
    },
    prepare(t, at) {
      if (hinge || t < BRIDGE) return;
      at(BRIDGE); footA = b.leg.l.foot.quat.clone();
      hinge = rideV([[BRIDGE, OUT.clone().cross(heel.p.clone().sub(hipL())).normalize()], [KNEE, K.clone().sub(hipB).cross(under.p.clone().sub(hipB)).normalize()]]);
    },
  };
}

/** Через присед: левая стопа подтягивается к правой, толчок рукой, глубокий присед, встать. */
function viaSquat({ b, foot, aim, W, heel, OUT, sit, hipL, L, bell, girdle, fit, key, reached, upright, turnOf, share, BACK, SIT, keys }) {
  const DRAWN = 3.5, PUSH = 4.2, DEEP = 5.2, UP = 6.8, seat = keys[2].hips.clone();
  girdle([3, 5], [-6, -4]);
  let r = fit({ q: posed(V(0.12, 0.92, -0.36), V(0.05, 0.36, 0.92)), spine: [14, -2, 4], between: () => { b.hipsAt(seat); sit(); }, goals: () => [reached(0.505), (b.joint('upper_arm_r').y - L().y - 0.1) * 200] }, turnOf + 8, BACK);
  look(b, bell()); key('стопы рядом', DRAWN, { r });
  girdle([3, 5], [-8, -6]);
  r = fit({ q: posed(V(0.1, 0.98, 0.06), V(0.02, -0.06, 1)), spine: [16, 4, 4], between: () => b.hipsAt(V(0.02, 0.2, 0.1)), goals: () => [reached(0.505)] }, turnOf + 4, BACK);
  look(b, bell(), { weight: 0.9 }); key('толчок рукой', PUSH, { r });
  girdle([3, 5], [0, 0]);
  upright(foot, 0.31, 32, 8); look(b, bell(), { weight: 0.75 }); const deep = key('присед', DEEP, { stop: true });
  upright(foot, 0.884, 0, 0); const end = key('стоя', UP, { stop: true });
  // левая стопа: пятка скользит к тазу, нога сгибается равномерно
  const goal = footing(b.fig).place('l', { ...foot, phi: 0, floor: MAT }), arch = b.arch(foot);
  let bent = null;
  return {
    off: PUSH, hips: [], up: (t) => 1 - step(PUSH, DEEP + 0.2, t),
    free: [[DEEP, deep, V(0.5, -0.55, 0.66), 50, 20], [UP, end, V(0.2, -1, -0.08), 18, 4]],
    hold(t) {
      if (t <= DRAWN) sit();
      else if (t < PUSH) { const d = W.clone().sub(L()); b.shift.addScaledVector(d, 1 - 0.505 / d.length()); }
      else b.shift.z += step(PUSH, DEEP, t) * (arch - b.com([[share, bell()]]).z);
    },
    leg(t) {
      if (t >= DRAWN) return b.step('l', { ...foot, pole: aim('l', this.up(t)) });
      const h = hipL(), far = legLength(b, lerp(9, bent ?? 100, step(SIT, DRAWN, t))), p = V(0, 0, 0);
      let lo = 0, hi = 1;
      for (let i = 0; i < 30; i++) { const k = (lo + hi) / 2; p.lerpVectors(heel.p, goal.p, k); p.y += 0.03 * Math.sin(Math.PI * k) ** 2; if (p.distanceTo(h) > far) lo = k; else hi = k; }
      const k = (lo + hi) / 2;
      return b.legTo('l', { p, q: mix(heel.q, goal.q, step(0.1, 0.95, k)), pole: OUT.clone().normalize().lerp(aim('l', 1).normalize(), step(0, 1, k)) });
    },
    prepare(t, at) { if (bent === null && t >= DRAWN) { at(DRAWN); bent = b.leg.l.shin.flexion; } },
  };
}
