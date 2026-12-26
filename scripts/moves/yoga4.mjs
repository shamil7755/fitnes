// Йога сидя и лёжа.
import { lerp, rad } from './lib/kit.mjs';
import { Body, along, at, elbowTo } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { glide as ramp, pace } from './lib/pilates2-mat.mjs';
import { longHand } from './lib/asana-pose.mjs';
import { evenly } from './lib/pilates-roll.mjs';
import { root } from './lib/solve.mjs';
import { Shell, drape, glide, into, keep, legShell } from './lib/stretch2-skin.mjs';
import { arc, armSpan, footTurn, legSpan, onLap, palmDown } from './lib/yoga-floor.mjs';
import { curve } from './lib/row.mjs';
import { lieDown } from './lib/supine.mjs';
import { SIDES, THREE, TOP, V, X, Y, Z, armText, bisect, breath, cm, fingertips, flip, flipQ, floors, footShell, handTo, inside, legsUp, longLeg, lowOf, mat, overhead, rhythm, say, sitDown, swing, table } from './lib/yoga4.mjs';

const mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k));
/** Корпус между двумя позами: { pitch, spine, neck, protraction, elevation }. */
function trunk(b, A, B, u, air = 0) {
  b.pitch = lerp(A.pitch, B.pitch, u);
  b.spine = { flexion: mix(A.spine, B.spine, u).map((v, i) => v + [0, 0.2, 0.4, 0.4, 0.3][i] * air) }; b.neck = { flexion: mix(A.neck, B.neck, u) };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(A.protraction, B.protraction, u), elevation: lerp(A.elevation, B.elevation, u) });
}
/** Расслабленная кисть: пальцы чуть согнуты. */
const SOFT = { ...Object.fromEntries(Object.entries({ index: [11, 19, 8, -1], middle: [15, 22, 9, -2], ring: [18, 24, 10, -3], little: [20, 24, 10, -4] }).flatMap(([n, [a, c, d, k]]) => [[n + '_01', { flexion: a, spread: k }], [n + '_02', { flexion: c }], [n + '_03', { flexion: d }]])), thumb_01: { flexion: 6, abduction: 10, rotation: 6 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 12 } };
const TALL = { pitch: 3, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0], protraction: 2, elevation: -2 };

export const moves = {
  // Прямые ноги вместе; корпус складывается от таза, ладони скользят по голеням к щиколоткам и держат их с боков
  'seated-forward-bend': (fig, log) => {
    const b = new Body(fig), FOLD = { pitch: 50, spine: [4, 5, 6, 5, 4], neck: [2, 2, 2], protraction: 12, elevation: 3 };
    trunk(b, TALL, FOLD, 1);
    let leg = null;
    const legs = () => { const l = leg ? leg.put() : longLeg(b, 'r', { open: -2.6, toe: 6, roll: 4 }); b.mirror('r', ['leg']); return l; };
    sitDown(b, legs); leg = longLeg(b, 'r', { open: -2.6, toe: 6, roll: 4 }, log); legs();
    const seat = table(6, (u) => { trunk(b, TALL, FOLD, u); return [sitDown(b, legs)]; });
    const body = (u, air = 0) => { trunk(b, TALL, FOLD, u, air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(); };
    const skin = b.patch('leg shell', /^(thigh(_ease\d)?|shin(_ease\d)?|foot|toes)_r$/), ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
    // место ладони на ноге: доля пути от таза до голеностопа, угол от верха ноги к наружной стороне, наклон пальцев
    const ROAD = { from: 0.44, to: 0.9, top: 18, side: 80, tilt: [-6, 12] };
    const knot = (u) => {
      body(u);
      const w = b.world(), hip = b.joint('thigh_r', w), d = b.joint('foot_r', w).sub(hip), L = d.length(); d.normalize();
      const up = Y.clone().addScaledVector(d, -d.y).normalize(), out = X.clone().negate().addScaledVector(d, d.x).normalize(), a = rad(lerp(ROAD.top, ROAD.side, ease((u - 0.25) / 0.75))), t = rad(lerp(...ROAD.tilt, ease(u)));
      const n = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a)), round = up.clone().multiplyScalar(-Math.sin(a)).addScaledVector(out, Math.cos(a));
      return { shell: new Shell({ a: hip, d, e: up, from: 0.08, to: L + 0.09 }).add(fig, skin, w).done(), at: { s: L * lerp(ROAD.from, ROAD.to, u ** 1.2), out: n }, dir: d.clone().multiplyScalar(Math.cos(t)).addScaledVector(round, Math.sin(t)) };
    };
    const slide = glide(b, 'r', 12, knot, table, log);
    const arms = (u) => { const h = slide(u); b.fingers.r = b.fingers.l = h.fingers; const r = handTo(b, 'r', h, swing(b, 'r', h.p, lerp(12, 4, u))); b.mirror('r', ['arm']); return r; };
    body(1); b.aimAt('r', slide(1).p, swing(b, 'r', slide(1).p, 4), -60);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), r = arms(u); log(`u ${u}: ${armText(r)}; колено ${l.knee.toFixed(1)}, таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, кисть ${say(b.joint('hand_r'))}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/голень r', 'кисть r/бедро r', 'кисть r/стопа r', 'предплечье r/бедро r', 'предплечье r/голень r', 'плечо r/корпус', 'плечо r/бедро r', 'корпус/бедро r', 'голова/бедро r', 'голова/голень r', 'бедро r/бедро l', 'голень r/голень l', 'стопа r/стопа l'])); }
    return cycle(b, log, { rhythm: rhythm(), pose: (u, t) => { body(u - 0.02 * breath(t), breath(t)); arms(u - 0.02 * breath(t)); }, levels: { hamstring: 1, lower_back: 0.7, gastrocnemius_medial: 0.45, gastrocnemius_lateral: 0.45 }, gear: () => [mat(0.38, 1.6)] });
  },

  // Прямые ноги широко в стороны, носки вверх; из положения сидя ладони уходят с бёдер на коврик, корпус наклоняется от таза
  'wide-seated-bend': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), FOLD = { pitch: 56, spine: [3, 4, 4, 3, 1], neck: [-1, -2, -2], protraction: 8, elevation: 4 }, OPEN = 52;
    dress(b, H);
    trunk(b, TALL, FOLD, 1);
    let leg = null;
    const legs = () => { const l = leg ? leg.put() : longLeg(b, 'r', { open: OPEN, toe: 6, roll: 0 }); b.mirror('r', ['leg']); return l; };
    sitDown(b, legs); leg = longLeg(b, 'r', { open: OPEN, toe: 6, roll: 0 }, log); legs();
    const seat = table(6, (u) => { trunk(b, TALL, FOLD, u); return [sitDown(b, legs)]; });
    const body = (u, air = 0) => { trunk(b, TALL, FOLD, u, air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(); };
    body(0);
    const lap = onLap(b, H, 0.8, { out: -0.1 });
    body(1);
    const S = b.joint('upper_arm_r'), floor = palmDown({ ...H, lift: H.lift + TOP - 0.01 }, { x: 0.185, z: 0, yaw: 0 }), poles = [V(-0.3, -0.5, -1), V(-0.62, -0.45, -0.6)];
    floor.p.z = S.z + Math.sqrt(armSpan(fig, 34) ** 2 - (S.y - floor.p.y) ** 2 - (S.x - floor.p.x) ** 2);
    const path = (u) => curve(lap.p, V(-0.22, 0.27, lerp(lap.p.z, floor.p.z, 0.45)), floor.p, u);
    const arms = (u) => { const r = handTo(b, 'r', { p: path(u), q: lap.q.clone().slerp(floor.q, u) }, arc(poles[0], poles[1], u), { wrist: -30, turn: 10, lim: { hand: [-90, 58] } }); b.mirror('r', ['arm']); return r; };
    b.aimAt('r', floor.p, poles[1], -80);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), r = arms(u); log(`u ${u}: ${armText(r)}; колено ${l.knee.toFixed(1)}, таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}, кисть ${say(b.joint('hand_r'))}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/бедро r', 'кисть r/голень r', 'предплечье r/бедро r', 'предплечье r/корпус', 'плечо r/корпус', 'плечо r/бедро r', 'корпус/бедро r', 'бедро r/бедро l'])); }
    return cycle(b, log, { rhythm: rhythm(2, 2), pose: (u, t) => { body(u, breath(t)); arms(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.9, lower_back: 0.45 }, gear: () => [mat(0.36, 1.6, 1.76)] });
  },

  // Подошвы вместе у паха, колени в стороны, спина прямая; ладони держат щиколотки. Небольшой наклон вперёд — только от таза
  'butterfly-pose': (fig, log) => {
    const b = new Body(fig), LEAN = { pitch: 20, spine: [3, 3, 3, 2, 0], neck: [-2, -2, -3], protraction: 6, elevation: 2 }, UP = { pitch: 4, spine: [-1, -1, 0, 0, 0], neck: [0, 0, 0], protraction: 4, elevation: -4 };
    // стопы стоят на наружных рёбрах, подошва к подошве
    const w0 = fig.pose({}).world, a0 = fig.joint(w0, 'foot_r'), foot = b.patch('foot r', /^(foot|toes)_r$/), v = V(0, 0, 0), q = footTurn(fig, Z, V(-Math.cos(rad(5)), Math.sin(rad(5)), 0));
    let edge = Infinity, sole = -Infinity;
    for (const i of foot.ids) { v.fromArray(fig.rest.P, i * 3).sub(a0).applyQuaternion(q); edge = Math.min(edge, v.y); sole = Math.max(sole, v.x); }
    const ankle = V(-sole - 0.0005, TOP - 0.003 - edge, 0.3);
    const legs = () => { const l = b.legTo('r', { p: ankle, q, pole: V(-1, 0.22, 0.12) }); b.mirror('r', ['leg']); return l; };
    const seat = table(5, (u) => { trunk(b, UP, LEAN, u); return [sitDown(b, legs)]; });
    const body = (u, air = 0) => { trunk(b, UP, LEAN, u, -air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(); };
    body(0);
    // ладонь сверху на голени у щиколотки, как на перекладине: пальцы вперёд и вниз
    const w = b.world(), shell = legShell(b, 'r', { bone: 'shin', face: Y, world: w, to: 1.15 }), d = shell.d, G = { s: 0.77, side: 12, turn: [57, 47] };
    const front = Z.clone().addScaledVector(d, -d.z).normalize(), up = Y.clone().addScaledVector(d, -d.y).normalize(); up.addScaledVector(front, -up.dot(front)).normalize();
    const a = rad(G.side), n = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a)), over = front.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, -Math.sin(a));
    // при наклоне локти уходят в стороны, и ладонь поворачивается на голени вслед за предплечьем
    const swivel = glide(b, 'r', 4, (u) => { const t = rad(lerp(...G.turn, u)); return { shell, at: { s: G.s * 0.3995, out: n }, dir: over.clone().multiplyScalar(Math.sin(t)).addScaledVector(d, Math.cos(t)), curl: [22, 34] }; }, table, log);
    const arms = (u, iters) => { const h = swivel(u); b.fingers.r = b.fingers.l = swivel(u * 0.35).fingers; const r = handTo(b, 'r', h, swing(b, 'r', h.p, 32), { iters }); b.mirror('r', ['arm']); return r; };
    b.aimAt('r', swivel(0).p, swing(b, 'r', swivel(0).p, 32), -60); arms(0, 100);
    for (const u of [0, 0.5, 1]) { const l = body(u), r = arms(u); log(`u ${u}: ${armText(r)}; колено ${l.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, не достаёт ${l.miss.toFixed(1)}, таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, голеностоп ${say(ankle)}, кисть ${say(b.joint('hand_r'))}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/стопа r', 'кисть r/голень r', 'кисть r/кисть l', 'кисть r/стопа l', 'предплечье r/бедро r', 'предплечье r/голень r', 'предплечье r/корпус', 'голень r/бедро r', 'стопа r/бедро r', 'стопа r/стопа l', 'корпус/бедро r', 'корпус/стопа r'])); }
    // начало — ровная спина: удержание, наклон вперёд, пауза, снова вверх
    return cycle(b, log, { rhythm: rhythm(2, 2), pose: (u, tt) => { body(1 - u, breath(tt)); arms(1 - u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, pectineus: 0.8, lower_back: 0.35 }, gear: () => [mat(0.12, 1.3, 1.05)] });
  },

  // Лёжа на спине: колени идут к подмышкам, голени отвесно, ладони держат наружные края стоп
  'happy-baby': (fig, log) => {
    const b = new Body(fig), DEEP = { knee: V(-0.3, 0.005, -0.325), shin: V(-0.03, 1, 0.02) }, EASY = { knee: V(-0.275, 0.095, -0.335), shin: V(-0.02, 1, -0.03) };
    const TH = 0.4223, SH = 0.3995, toe = (sh) => V(0.12, 0.02, -1).addScaledVector(sh, 0);
    let last;
    const legs = (u) => { // колено — от тазобедренного сустава (направление), голень и носок — в мире
      const h = b.joint('thigh_r'), k = EASY.knee.clone().lerp(DEEP.knee, u), dir = k.sub(V(-0.087, 0, 0)).normalize(), sh = EASY.shin.clone().lerp(DEEP.shin, u).normalize(), K = h.clone().addScaledVector(dir, TH), p = K.clone().addScaledVector(sh, SH);
      last = b.legTo('r', { p, q: footTurn(fig, toe(sh), sh.clone().negate()), pole: K.sub(h.clone().add(p).multiplyScalar(0.5)) });
      b.mirror('r', ['leg']);
      return last;
    };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 4 });
    const lying = [0, 1].map((u) => { legs(u); const r = lieDown(b, TOP, () => legs(u), { want: { seat: u ? 1 : -4, loin: -2 } }, log); return { ...r, y: b.shift.y }; });
    const blades = b.patch('blades', /^(spine|scapula|clavicle)/, (p, n) => n[2] < -0.3 && p[1] > 1.12 && p[1] < 1.34);
    let z0 = null;
    const body = (u, air = 0) => {
      const [A, B] = lying;
      b.pitch = lerp(A.pitch, B.pitch, u); b.spine = { flexion: mix(A.spine, B.spine, u).map((v, i) => v + [0.3, 0.3, 0, -0.3, -0.3][i] * air) }; b.neck = { flexion: mix(A.neck, B.neck, u) };
      b.rest(blades, Y, TOP, 0.004); // лопатки лежат и по коврику не едут
      const z = b.joint('spine_04').z; z0 ??= z; b.shift.z += z0 - z;
      return legs(u);
    };
    body(1);
    // ладонь на наружном крае стопы, пальцы заходят на подошву
    const w = b.world(), G = { s: 0.075, side: -6, turn: 90 }, foot = b.joint('foot_r', w), sole = Y, shell = footShell(b, 'r', X.clone().negate(), w), d = shell.d;
    const out = X.clone().negate().addScaledVector(d, d.x).normalize(), up = d.clone().cross(out); if (up.y < 0) up.negate();
    const a = rad(G.side), t = rad(G.turn), n = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), over = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(out, -Math.sin(a));
    const hold = drape(b, 'r', shell, { at: { s: G.s, out: n }, dir: over.multiplyScalar(Math.sin(t)).addScaledVector(d, Math.cos(t)), name: 'кисть на стопе', curl: [30, 40] }, log), grab = keep(b, 'foot_r', hold, w);
    b.fingers.r = b.fingers.l = hold.fingers;
    const arms = (iters) => { const h = grab(), r = handTo(b, 'r', h, V(-1, 0, 0.1), { iters }); b.mirror('r', ['arm']); return r; };
    b.aimAt('r', hold.p, V(-1, 0, 0), -60); arms(120);
    for (const u of [1, 0.5, 0]) { const l = body(u), r = arms(); log(`u ${u}: ${armText(r)}; колено ${l.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, кисть ${say(b.joint('hand_r'))}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть r/стопа r', 'кисть r/голень r', 'предплечье r/бедро r', 'предплечье r/голень r', 'предплечье r/стопа r', 'плечо r/бедро r', 'плечо r/голень r', 'голень r/бедро r', 'корпус/бедро r', 'корпус/голень r'])); }
    return cycle(b, log, { rhythm: rhythm(), pose: (u, tt) => { body(u - 0.06 * breath(tt), breath(tt)); arms(); }, levels: { adductor_longus: 0.9, adductor_brevis: 0.9, adductor_magnus: 1, gracilis: 0.9, gluteus_maximus: 0.7, lower_back: 0.6 }, gear: () => [mat(-0.32, 1.35, 0.9)] });
  },

  // Из положения с ногами вверх таз и спина отрываются позвонок за позвонком, стопы встают за головой; руки лежат ладонями вниз
  'plow-pose': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [0, 1, 2] });
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4, elevation: -4 });
    const FLAT = [0, 2, 3, 1, -3], OVER = [10, 13, 15, 14, 9], PART = [[0, 0.5], [0.08, 0.62], [0.2, 0.74], [0.34, 0.88], [0.5, 1]].map(([a, c]) => ramp([[0, 0], [a || 0.01, 0.01], [c - 0.001, 0.99], [1, 1]]));
    const chest = ramp([[0, -94], [0.45, -95], [1, -125]]), FOOT = [{ dorsiflexion: -30 }, { dorsiflexion: 6 }], TOES = [{ extension: 0 }, { extension: 48 }];
    let far = 212;
    const angle = (w) => ramp([[0, 90], [0.5, 146], [1, far]])(w);
    const legs = (w) => { const k = Math.max(0, (w - 0.5) / 0.5), e = k * k * (3 - 2 * k); legsUp(b, angle(w), { turnin: 0.32, foot: { dorsiflexion: lerp(FOOT[0].dorsiflexion, FOOT[1].dorsiflexion, e) }, toes: { extension: lerp(0, TOES[1].extension, e) } }); };
    const shape = (w) => ({ spine: FLAT.map((v, i) => lerp(v, OVER[i], PART[i](w))), chest: chest(w) }), foot = b.patch('foot r', /^(foot|toes)_r$/);
    // насколько опустить ноги, чтобы пальцы встали на коврик
    { const g = shape(1), torso = b.patch('torso', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45); b.spine = { flexion: g.spine }; b.pitch = g.chest - g.spine.reduce((a, v) => a + v, 0); legs(1); b.shift.y = 0; b.shift.y = TOP - 0.012 - b.gap(torso, Y, 0); far = bisect((a) => { far = a; legs(1); return b.gap(foot, Y, TOP) + 0.004; }, 185, 235); log(`ноги за голову до ${far.toFixed(1)}°`); }
    const put = overhead(b, { shape, legs }, log);
    put(1);
    const sh = b.joint('upper_arm_r'), palm = palmDown({ ...H, lift: H.lift + TOP - 0.01 }, { x: 0.255, z: sh.z + 0.47, yaw: 2 }), arm = b.patch('elbow', /^(upper_arm|forearm|radius)(_ease\d)?_r/), pole = V(-1, -0.2, 0);
    const arms = (iters) => { const r = handTo(b, 'r', palm, pole, { iters, lim: { hand: [-90, 58] }, rest: (h) => Math.min(0, b.gap(arm, Y, TOP, h.world) + 0.004) * 1500 }); b.mirror('r', ['arm']); return r; };
    put(0); b.aimAt('r', palm.p, pole, -80); arms(120);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { put(u); const r = arms(); log(`u ${u}: ${armText(r)}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['бедро r/корпус', 'бедро r/голова', 'голень r/голова', 'голова/корпус', 'бедро r/бедро l', 'голень r/голень l', 'стопа r/стопа l', 'кисть r/корпус', 'кисть r/бедро r'])); }
    const way = evenly((k) => { put(k); return [[1, b.hips()], [0.5, b.joint('foot_r')]]; }, { n: 60, ease: 0.4 }), r = pace([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.8 }]);
    return cycle(b, log, { rhythm: r, pose: (u, t) => { put(way(u) - 0.006 * breath(t)); arms(); }, levels: { lower_back: 1, hamstring: 0.9, gluteal: 0.4, upper_back: 0.5 }, gear: () => [mat(-1.15, 1.95)] });
  },

  // Плечи и локти на сложенном пледе, голова на коврике, ладони держат спину; ноги поднимаются из плуга до отвеса
  'shoulder-stand': (fig, log) => {
    const THICK = 0.05, b = new Body(fig), BASE = TOP + THICK, CHEST = -146, TALL2 = [3, 4, 6, 9, 9], FOLD = [17, 17, 11, 9, 9];
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -12, elevation: 0 });
    const foot = b.patch('foot r', /^(foot|toes)_r$/), torso = b.patch('torso', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45), nape = b.patch('nape head', /^head/, (p, n) => n[2] < -0.05), SOFT = 0.014;
    let far = 215;
    const legs = (u) => { const e = Math.min(1, u / 0.45), k = e * e * (3 - 2 * e); legsUp(b, lerp(far, 91, u), { foot: { dorsiflexion: lerp(6, -38, k) }, toes: { extension: lerp(48, -6, k) } }); };
    // грудная клетка стоит на месте, сгибаются только поясница и таз
    const put = (u, air = 0) => {
      const spine = mix(FOLD, TALL2, u); spine[2] += 0.3 * air; spine[1] -= 0.3 * air;
      b.spine = { flexion: spine }; b.pitch = CHEST - spine.reduce((a, v) => a + v, 0); legs(u);
      const c = b.joint('spine_05'); b.shift.z -= c.z; b.shift.y += (put.y ?? c.y) - c.y;
    };
    put(1); b.shift.y += BASE - SOFT - b.gap(torso, Y, 0); put.y = b.joint('spine_05').y;
    // шея согнута больше внизу: голова лежит затылком на коврике
    const neck = bisect((k) => { b.neck = { flexion: [k * 1.25, k, k * 0.75] }; return b.gap(nape, Y, TOP) + 0.003; }, 0, 40);
    far = bisect((a) => { far = a; put(0); return b.gap(foot, Y, TOP) + 0.004; }, 185, 245);
    put(1);
    log(`шея ${neck.toFixed(1)}° на сустав, ноги в плуге ${far.toFixed(1)}°, плечо ${say(b.joint('upper_arm_r'))}, таз ${say(b.hips())}, голеностоп ${say(b.joint('foot_r'))}, центр тяжести ${say(b.com())}, макушка ${say(b.joint('head'))}`);
    // ладони на спине у нижних рёбер: пальцы к тазу, высота такая, чтобы локоть стоял на пледе
    const w = b.world(), low = b.joint('spine_01', w), axis = low.clone().sub(b.joint('spine_05', w)).normalize(), back = V(0, 0, 1).addScaledVector(axis, -axis.z).normalize(), side = X.clone().negate();
    const skin = b.patch('back skin', /^(pelvis|spine|scapula)/, (p) => p[1] > 0.85 && p[1] < 1.35), shell = new Shell({ a: b.joint('spine_05', w), d: axis, e: back, from: -0.05, to: 0.42 }).add(fig, skin, w).done(), elbow = b.patch('elbow r', /^(upper_arm|forearm)(_ease\d)?_r/, (p) => Math.abs(p[1] - fig.joint(fig.pose({}).world, 'forearm_r').y) < 0.05);
    const G = { around: 40, tilt: -15 }, a = rad(G.around), t = rad(G.tilt), out = back.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), round = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(back, -Math.sin(a)), pole = V(-0.12, -1, 0.75);
    const lay = (s, l) => drape(b, 'r', shell, { at: { s, out }, dir: axis.clone().multiplyScalar(Math.cos(t)).addScaledVector(round, Math.sin(t)), curl: [4, 10], thumb: { abduction: 40, flexion: 0 }, name: 'кисть на спине' }, l);
    let hold;
    const arms = (iters) => { const r = handTo(b, 'r', hold, pole, { iters, lim: { hand: [-80, 58] } }); b.mirror('r', ['arm']); return r; };
    b.aimAt('r', shell.spot(0.2, out).p, pole, -60);
    { const s = bisect((s) => { hold = lay(s); arms(60); return b.gap(elbow, Y, BASE) + 0.006; }, 0.06, 0.32, 8); hold = lay(s, log); log(`ладонь на ${cm(s)} см от основания шеи`); }
    b.fingers.r = b.fingers.l = hold.fingers; arms(100);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { put(u); const r = arms(); log(`u ${u}: ${armText(r)}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}, таз ${say(b.hips())}, стопа ${say(b.joint('foot_r'))}, центр тяжести ${cm(b.com().z)}`); log('   над пледом: локоть ' + (b.gap(elbow, Y, BASE) * 1000).toFixed(0) + ', ' + floors(b, BASE)); log('   кожа: ' + inside(b, ['кисть r/корпус', 'предплечье r/корпус', 'плечо r/корпус', 'бедро r/корпус', 'бедро r/голова', 'голова/корпус', 'бедро r/бедро l', 'голень r/голень l'])); }
    const r = pace([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.6 }], (k) => k * k * k * (10 - 15 * k + 6 * k * k));
    return cycle(b, log, { rhythm: r, pose: (u, tt) => { put(u, breath(tt)); arms(); }, levels: { rectus_abdominis: 0.9, obliques: 0.6, lower_back: 0.8, gluteal: 0.6, neck: 0.5, back_deltoids: 0.4 }, gear: () => [mat(-0.15, 1.9), { kind: 'plaid', width: 0.74, length: 0.5, y: TOP, thick: THICK, z: 0.19 }] });
  },

  // Лёжа: таз поворачивается, правое колено уходит через тело влево, плечи и голова остаются на коврике, взгляд вправо
  'supine-twist': (fig, log) => {
    const b = new Body(fig), TURN = 72, TH = 0.4223, SH = 0.3995;
    const blades = b.patch('blades', /^(spine|scapula|clavicle)/, (p, n) => n[2] < -0.3 && p[1] > 1.12 && p[1] < 1.34), seat = b.patch('any seat', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.72 && p[1] < 1), head = b.patch('all head', /^head/);
    Object.assign(b.arm.r, { protraction: -4, elevation: 0 });
    const UPK = V(0.02, 0.33, -0.25), OVER = V(0.37, -0.15, 0.03), SHIN = [V(0.02, 0.25, 1), V(0.1, -0.1, 1)];
    let info;
    const legs = (u) => {
      // левая нога лежит прямо, чуть развёрнута вместе с тазом
      const roll = lerp(-6, 30, u), out = V(Math.sin(rad(roll)), Math.cos(rad(roll)), 0), toe = out.clone().multiplyScalar(Math.cos(rad(28))).addScaledVector(Z, Math.sin(rad(28))), q = flipQ(footTurn(fig, flip(toe), V(0, 0, -1)));
      const y = TOP - 0.003 - lowOf(b, 'l', q), h = b.joint('thigh_l'), p = V(lerp(0.11, 0.07, u), y, 0); p.z = h.z + Math.sqrt(legSpan(fig, 6) ** 2 - (h.y - y) ** 2 - (h.x - p.x) ** 2);
      const l = b.legTo('l', { p, q, pole: out });
      // правая: колено над животом → на полу слева
      const hr = b.joint('thigh_r'), dir = arc(UPK, OVER, u), K = hr.clone().addScaledVector(dir, TH), s = arc(SHIN[0], SHIN[1], u), A = K.clone().addScaledVector(s, SH);
      const r = b.legTo('r', { p: A, q: new THREE.Quaternion(), pole: K.clone().sub(hr.clone().add(A).multiplyScalar(0.5)) });
      b.leg.r.foot = { dorsiflexion: -22 }; b.leg.r.toes = {};
      info = { l, r };
    };
    const FLAT = [0, 2, 3, 1, -3], SHARE = [0.15, 0.19, 0.22, 0.23, 0.21];
    const solve = (u) => {
      const a = TURN * u;
      b.pelvis = { rotation: a }; b.spine = { flexion: FLAT.map((v) => v * (1 - u)), rotation: SHARE.map((k) => -k * (a - 7 * u)) }; b.neck = { flexion: 0, rotation: [-11, -13, -14].map((v) => v * u) };
      legs(u);
      b.pitch = root((p) => { b.pitch = p; const w = b.world(); return (b.gap(blades, Y, 0, w) + 0.004 - b.gap(seat, Y, 0, w) - 0.006) * 100; }, b.pitch || -92, (b.pitch || -92) + 1, 1e-4, 20);
      b.shift.y += TOP - 0.004 - b.gap(blades, Y, 0);
      const c = b.joint('spine_05'); b.shift.x -= c.x; b.shift.z -= c.z + 0.45;
      const n = bisect((k) => { b.neck.flexion = k; return b.gap(head, Y, TOP) + 0.003; }, -14, 16, 14);
      b.neck.flexion = n;
      legs(u);
      return [b.pitch, b.shift.x, b.shift.y, b.shift.z, n];
    };
    b.pitch = -92;
    const lying = table(8, solve);
    const body = (u, air = 0) => { const v = u - 0.02 * air, a = TURN * v, [p, x, y, z, n] = lying(v); b.pitch = p; b.pelvis = { rotation: a }; b.spine = { flexion: FLAT.map((k) => k * (1 - v)), rotation: SHARE.map((k) => -k * (a - 7 * v)) }; b.neck = { flexion: n, rotation: [-11, -13, -14].map((k) => k * v) }; b.shift.set(x, y, z); legs(v); };
    // правая рука лежит в стороне ладонью вверх
    body(1);
    b.fingers.r = SOFT;
    const S = b.joint('upper_arm_r'), low = { hand: b.patch('кисть низ', /^(hand|index|middle|ring|little|thumb).*_r/), fore: b.patch('предплечье низ', /^(forearm|radius)(_ease\d)?_r/) }, W = V(S.x - 0.478, TOP + 0.03, S.z + 0.05);
    const right = (iters = 40) => { const r = b.reach('r', (h) => [at(h.wrist, W), along(h.palm, V(0, 1, 0.1).normalize(), 20), elbowTo(h, V(0, -1, 0.35), 40)], { iters, lim: { elbow: [5, 40], supination: [-92, 8] } }), { hand, deviation, elbow, supination } = b.arm.r; return { s: 'r', error: r.error, tilt: 0, hand, deviation, elbow, supination, miss: b.joint('hand_r').distanceTo(W) * 1000 }; };
    b.setArm('r', { flexion: 0, abduction: 85, rotation: 60, elbow: 5, supination: -30 });
    for (let i = 0; i < 6; i++) { right(80); W.y -= b.gap(low.hand, Y, TOP) + 0.003; }
    right(80);
    // левая ладонь лежит на бедре у правого колена и ведёт его
    const w = b.world(), hip = b.joint('thigh_r', w), th = b.joint('shin_r', w).sub(hip), L = th.length(); th.normalize();
    const face = Y.clone().addScaledVector(th, -th.y).normalize(), cross = th.clone().cross(face).normalize(), shell = legShell(b, 'r', { face, world: w, to: 1.12 }), G = { k: 0.66, side: 40, turn: 105 };
    if (cross.z > 0) cross.negate(); // к голове
    const o = face.clone().multiplyScalar(Math.cos(rad(G.side))).addScaledVector(cross, Math.sin(rad(G.side))), fingers = th.clone().multiplyScalar(Math.cos(rad(G.turn))).addScaledVector(cross, -Math.sin(rad(G.turn)));
    const hold = drape(b, 'l', shell, { at: { s: G.k * L, out: o }, dir: fingers, name: 'левая кисть у колена' }, log), grab = keep(b, 'thigh_r', hold, w), poles = [V(1, -0.2, 0.2), V(0.8, -0.5, -0.3)];
    b.fingers.l = hold.fingers;
    const left = (u, iters) => { Object.assign(b.arm.l, { protraction: lerp(12, 6, u), elevation: 0 }); return handTo(b, 'l', grab(), arc(poles[0], poles[1], u), { iters }); };
    b.aimAt('l', hold.p, poles[1], -60); left(1, 120);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const r = [right(), left(u)]; log(`u ${u}: ${r.map(armText).join(' | ')}; таз ${b.pitch.toFixed(0)}° ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}, колено ${say(b.joint('shin_r'))} ${info.r.knee.toFixed(0)}°, голеностоп ${say(b.joint('foot_r'))}, левая нога ${info.l.knee.toFixed(0)}°`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть l/бедро r', 'кисть l/голень r', 'предплечье l/бедро r', 'предплечье l/корпус', 'бедро r/бедро l', 'голень r/бедро l', 'голень r/голень l', 'стопа r/голень l', 'бедро r/корпус', 'голень r/бедро r'])); }
    return cycle(b, log, { rhythm: rhythm(2.2, 2.2), pose: (u, t) => { body(u, breath(t)); right(); left(u); }, levels: { obliques: 0.9, lower_back: 0.8, 'gluteus_maximus@r': 0.9, 'gluteus_medius@r': 0.9 }, gear: () => [mat(-0.02, 1.9, 1.52)] });
  },

  // Левая нога прямая, правая стопа стоит за её коленом; корпус поворачивается вправо, левый локоть заводится за правое колено. Правая рука — на кончиках пальцев за спиной
  'seated-twist': (fig, log) => {
    const b = new Body(fig), SHARE = [0.13, 0.17, 0.21, 0.25, 0.24], FAR = -56, NEAR = -14, FOOT = { x: -0.24, z: 0.4, y: TOP, yaw: 2, pole: V(0.22, 1, 0.25) };
    const shape = (u, air = 0) => {
      const a = lerp(NEAR, FAR, u) + 1.2 * air;
      b.pitch = lerp(4, 8, u); b.spine = { flexion: [0, 1, 1, 1, 0].map((v) => v * u - 0.2 * air), rotation: SHARE.map((k) => k * a) }; b.neck = { rotation: [-8, -9, -10].map((v) => v * u) };
      Object.assign(b.arm.r, { protraction: lerp(-4, -10, u), elevation: -2 });
    };
    let leg = null;
    const legs = () => { leg?.put(); return b.step('r', FOOT); };
    shape(1); b.hipsAt(V(0, 0.115, 0)); leg = longLeg(b, 'l', { open: -4, toe: 8, roll: 2 }, log); const y = sitDown(b, legs); leg = longLeg(b, 'l', { open: -4, toe: 8, roll: 2 }, log);
    const body = (u, air) => { shape(u, air); b.hipsAt(V(0, y, 0)); return legs(); };
    const l = body(1);
    log(`правое колено ${say(b.joint('shin_r'))} согнуто на ${l.knee.toFixed(0)}°, стопа ${say(b.joint('foot_r'))}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}`);
    // правая кисть стоит на кончиках пальцев за спиной
    const tent = fingertips(b, 'r', { x: 0.165, z: -0.14, slope: 34, out: 14 }, log), back = V(-0.35, 0, -1);
    const right = (iters) => handTo(b, 'r', tent, back, { iters, turn: 10, lim: { hand: [-85, 58] } });
    body(0); b.aimAt('r', tent.p, back, 60); right(120);
    // левая рука: плечо опускается по дуге сверху вперёд и вниз, пока локоть не окажется за коленом; предплечье всё время смотрит вверх
    body(1);
    const hook = (k) => Object.assign(b.arm.l, { protraction: lerp(2, 16, k), elevation: lerp(12, 0, k) });
    hook(1); b.fingers.l = longHand.fingers;
    const HIGH = V(0.02, 1, 0.03).normalize(), RISE = V(-0.4, 0.88, 0.24).normalize(), LOW = V(0, -1, 0), lean = (a) => LOW.set(-Math.sin(rad(a)), -Math.cos(rad(a)), -0.04).normalize();
    const left = (k) => { hook(k); const u = arc(HIGH, LOW, k).addScaledVector(Z, 0.95 * Math.sin(Math.PI * k) ** 1.5).normalize(), f = arc(V(0.09, 1, -0.02), RISE, Math.min(1, k * 1.5)), bend = u.angleTo(f) * 180 / Math.PI; b.aim('l', { u, m: f.clone().addScaledVector(u, -f.dot(u)), bend, twist: lerp(-10, -30, k) }); Object.assign(b.arm.l, { hand: lerp(-4, -10, k), deviation: 0 }); };
    // плечо прижато к колену снаружи: наклоняем его, пока не выйдет из ноги
    const arm = b.patch('hook arm', /^(upper_arm(_ease\d)?|forearm(_ease\d)?)_l$/, (p) => p[1] < 1.3), limb = b.patch('hook leg', /^(thigh|shin)(_ease\d)?_r$/), touch = (a) => { lean(a); left(1); return into(b, arm, limb).mm; };
    let tip = 90; while (tip > 0 && touch(tip - 3) > -2) tip -= 3;
    const press = touch(tip);
    log(`плечо от отвеса ${tip}°, до ноги ${press.toFixed(1)} мм, левый локоть ${say(b.joint('forearm_l'))}, кисть ${say(b.joint('hand_l'))}, ладонь смотрит ${b.hand('l').palm.toArray().map((v) => v.toFixed(2)).join(' ')}, ${b.text('l')}`);
    const drop = (u) => u, turn = ramp([[0, 0], [0.75, 0.93], [1, 1]]);
    const pose = (u, air = 0, iters) => { const l = body(turn(u), air); left(drop(u)); return [l, right(iters)]; };
    for (const u of [0, 0.25, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) { const [l, r] = pose(u); log(`u ${u}: ${armText(r)}; колено ${l.knee.toFixed(0)}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}, левый локоть ${say(b.joint('forearm_l'))}, кисть ${say(b.joint('hand_l'))}`); log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['плечо l/бедро r', 'плечо l/голень r', 'предплечье l/бедро r', 'предплечье l/голень r', 'кисть l/бедро r', 'плечо l/корпус', 'предплечье l/корпус', 'предплечье l/голова', 'бедро r/корпус', 'бедро r/бедро l', 'голень r/бедро l', 'стопа r/бедро l', 'стопа r/голень l', 'голень r/голень l', 'плечо r/корпус', 'предплечье r/корпус'])); }
    return cycle(b, log, { rhythm: rhythm(2.2, 2.2), pose: (u, t) => { pose(u, breath(t)); }, levels: { obliques: 1, lower_back: 0.7, 'gluteus_maximus@r': 0.6, 'gluteus_medius@r': 0.7, 'piriformis@r': 0.6 }, gear: () => [mat(0.28, 1.55, 0.8)] });
  },
};
