// Мостики, боковые и обратные планки, упражнения лёжа на боку: всё на коврике. t = 0 — самая узнаваемая поза.
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, flipQ, taking, xyz } from './lib/body.mjs';
import { BREATHING, tide } from './lib/breath-air.mjs';
import { onBack, wideArms } from './lib/breath-floor.mjs';
import { T, bisect, bridge } from './lib/bridges-floor.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo } from './lib/flow-limbs.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { beside, between, edgeFoot, fourOver } from './lib/matside-bridge.mjs';
import { onElbows, reachOut, straightLift, table } from './lib/matside-prop.mjs';
import { jackknife, kneeToElbow, tallSide, upperArm, waistHand } from './lib/matside-side.mjs';
import { fromTop, reverse, turnOf } from './lib/plankwork.mjs';
import { HOLD, breath, floorText, legAlong, legDown, lieOnArm, matGear as sideMat, palmAhead, ray } from './lib/sidelying.mjs';
import { armSpan, footTurn, legSpan } from './lib/yoga-floor.mjs';
import { BRIDGE, MAT, palms } from './posterior.mjs';

const mat = (z = 0.39) => ({ kind: 'mat', ...MAT, z });
/** Куда смотрит колено стоящей ноги: вверх и чуть наружу. */
const kneeOf = (s) => V(s === 'r' ? -0.08 : 0.08, 1, 0.6);
/** Ладони на коврике вдоль тела — как в обычном мостике. */
const flat = (fig, b, log) => { const H = openHand(fig, { spread: 3 }, log); dress(b, H); return palms(b, H, { x: 0.295, z: 0.482, pole: V(-1, -0.2, 0) }); };
/** Поднять таз и держать: дальше тело не двигается, legs() зовётся с ногами в этом положении. */
const lifted = (fig, b, how) => bridge(fig, () => {}, b, { rhythm: tempo([{ id: 'hold', dur: 0.2 }]), levels: {}, gear: () => [], ...how });

/** «Столик»: корпус наверху и сидя. */
const TABLE = () => ({ up: { pitch: -82, spine: [-1, -1, -1, -1, -1], neck: [5, 5, 5], protraction: -14, elevation: -6, lead: 0.05 }, sit: { pitch: -34, spine: [4, 4, 3, 2, 1], neck: [3, 3, 3], protraction: -8, elevation: 1, lead: 0.03 } });

export const moves = {
  // ---------- мостики ----------
  // Носки подняты, опора только на пятки
  'n100430': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log);
    return bridge(fig, log, b, {
      hands, rhythm: tempo(BRIDGE), gear: () => [mat(0.42)],
      legs: () => SIDES.map((s) => b.legTo(s, { ...b.heelOn(s, { x: 0.12, z: 0.94, y: T, up: 26, yaw: 6 }), pole: kneeOf(s) })),
      levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.3 },
    });
  },

  // Таз у верхней точки, вниз — всего на ладонь, и сразу обратно
  'n100429': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log), beat = tempo([{ id: 'top', dur: 0.1 }, { id: 'down', dur: 0.42 }, { id: 'touch', dur: 0.06 }, { id: 'up', dur: 0.42 }]), n = 4;
    const phases = Array.from({ length: n }, (_, i) => beat.phases.map((p) => ({ ...p, from: +(p.from + i * beat.total).toFixed(3), to: +(p.to + i * beat.total).toFixed(3) }))).flat();
    return bridge(fig, log, b, {
      hands, rhythm: { total: n * beat.total, phases, u: (t) => 1 - 0.27 * (1 - beat.u(t % beat.total)) }, gear: () => [mat()],
      legs: () => SIDES.map((s) => b.step(s, { x: 0.12, z: 0.86, yaw: 6, y: T, pole: kneeOf(s) })),
      levels: { gluteal: 1, hamstring: 0.55, lower_back: 0.3 },
    });
  },

  // Таз остаётся наверху, колени расходятся в стороны и сходятся; стопы перекатываются на наружный край
  'n100433': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log), foot = edgeFoot(b, { x: 0.12, z: 0.86, yaw: 6 });
    const legs = (k) => { const r = b.legTo('r', { ...foot(11 * k), pole: V(-Math.sin(lerp(0.08, 0.86, k)), Math.cos(lerp(0.08, 0.86, k)), 0.3) }); b.mirror('r', ['leg']); return r; };
    lifted(fig, b, { hands, legs: () => legs(0) });
    for (const k of [0, 0.5, 1]) { const r = legs(k); hands(b, 1); log(`колени ${k}: ${b.joint('shin_r').toArray().map(cm).join(' ')}, сгиб ${r.knee.toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, ${b.text()}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), pose: (u) => { legs(u); hands(b, 1); }, gear: () => [mat()],
      levels: { gluteal: 1, hamstring: 0.5, lower_back: 0.3, abs: 0.25 },
    });
  },

  // Лодыжка лежит на колене опорной ноги, поднимает только она
  'n100428': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log), four = fourOver(b, {}, log), stand = () => b.step('r', { x: 0.085, z: 0.86, yaw: 5, y: T, pole: V(-0.06, 1, 0.6) });
    lifted(fig, b, { hands, legs: () => { const r = stand(); four.cross(); return r; } });
    four.settle();
    return bridge(fig, log, b, {
      hands, rhythm: tempo(BRIDGE), legs: () => [stand(), four.cross()], gear: () => [mat()],
      levels: { 'gluteal@r': 1, 'gluteus_medius@r': 0.8, 'hamstring@r': 0.6, lower_back: 0.35, abs: 0.25 },
    });
  },

  // Таз наверху на одной ноге; другая, прямая, уходит в сторону и возвращается
  'n100432': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log), stand = () => b.step('r', { x: 0.085, z: 0.86, yaw: 5, y: T, pole: V(-0.06, 1, 0.6) });
    lifted(fig, b, { hands, legs: () => { const r = stand(); beside(b, 0); return r; } });
    const legs = (k) => { stand(); return beside(b, lerp(-1, 36, k)); };
    for (const k of [0, 0.5, 1]) { const l = legs(k); hands(b, 1); log(`нога ${k}: стопа ${b.joint('foot_l').toArray().map(cm).join(' ')}, колено ${l.knee.toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, ${b.text()}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), pose: (u) => { legs(u); hands(b, 1); }, gear: () => [mat()],
      levels: { 'gluteal@r': 1, 'gluteus_medius@r': 1, 'hamstring@r': 0.6, 'gluteus_medius@l': 0.6, lower_back: 0.35, abs: 0.35, 'rectus_femoris@l': 0.35 },
    });
  },

  // Таз вверх, прямые руки — за голову до коврика и обратно, таз вниз
  'n100478': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [4, 6, 4] }), far = armSpan(fig, 4), blade = [-4, 9];
    dress(b, H);
    let reach = 0, over = 86;
    const arms = () => {
      const a = (over * reach * Math.PI) / 180, d = V(-0.05 * reach, Math.cos(a), -Math.sin(a)).normalize(), r = armTo(b, 'r', { p: (S) => S.clone().addScaledVector(d, far), q: H.turn(V(-1, 0, 0).addScaledVector(d, d.x).normalize(), d), pole: V(-0.7, lerp(0, 0.5, reach), lerp(0.7, 0.5, reach)) }, { straight: -8 });
      b.mirror('r', ['arm']);
      return r;
    };
    const girdle = () => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: lerp(blade[0], blade[1], reach) }); };
    b.aim('r', { u: Y, m: V(0, 0, -1), bend: 4, twist: 0 }); b.mirror('r', ['arm']);
    const lay = between(b, { hands: () => { girdle(); arms(); }, legs: () => SIDES.map((s) => b.step(s, { x: 0.12, z: 0.86, yaw: 6, y: T, pole: kneeOf(s) })) }, log);
    const pose = (u, k) => { reach = k; girdle(); lay(u); return arms(); };
    // плечо у сустава мягкое и прижимается к коврику, поэтому касание ищется для кисти и предплечья
    const limb = b.patch('кисть и предплечье r', /^(forearm|radius|hand|index|middle|ring|little|thumb).*_r$/), top = b.patch('плечо r', /^upper_arm(_ease\d)?_r$/), gap = () => b.gap(limb, Y, T) * 1000;
    over = bisect((a) => { over = a; pose(1, 1); return 1 - gap(); }, 70, 104);
    for (const [u, k] of [[1, 1], [1, 0.5], [1, 0], [0, 0]]) { const r = pose(u, k); log(`таз ${u}, руки ${k}: до коврика ${gap().toFixed(0)} мм, плечо ${(b.gap(top, Y, T) * 1000).toFixed(0)} мм, локоть ${r.bend.toFixed(0)}°, супинация ${r.supination.toFixed(0)}°, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, кисть ${b.joint('hand_r').toArray().map(cm).join(' ')}`); }
    log(`руки за головой: ${over.toFixed(1)}° от отвеса`);
    // сначала таз, потом руки: каждый отрезок двигает что-то одно
    const rhythm = tempo([{ id: 'top', dur: 0.4 }, { id: 'back', dur: 1.3 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.2 }, { id: 'reach', dur: 1.4 }]), at = Object.fromEntries(rhythm.phases.map((p) => [p.id, p]));
    const part = (t, id) => { const { from, to } = at[id], x = Math.min(1, Math.max(0, (t - from) / (to - from))); return x * x * x * (10 - 15 * x + 6 * x * x); };
    return cycle(b, log, {
      rhythm, pose: (u, t) => { const s = t % rhythm.total; pose(u, 1 - part(s, 'back') + part(s, 'reach')); }, gear: () => [{ ...mat(0.23), length: 1.98 }],
      levels: { gluteal: 1, hamstring: 0.55, abs: 0.4, lower_back: 0.3, latissimus_dorsi: 0.3, front_deltoids: 0.3 },
    });
  },

  // ---------- боковые планки ----------
  // Прямая рука под плечом, свободная ладонь на поясе; выход — сесть на бедро, не сдвигая ладонь и стопы
  'n100409': (fig, log) => {
    const { b, place } = tallSide(fig, log);
    place(1);
    const palm = waistHand(b, {}, log);
    for (const u of [0, 0.5, 1]) { place(u); const r = palm(80); log(`ладонь на поясе ${u}: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text('r')}`); }
    return cycle(b, log, {
      rhythm: HOLD, pose: (u, t) => { place(u - 0.006 * breath(t, 3)); palm(30); }, gear: () => [{ kind: 'mat', width: 0.68, length: 1.95, thick: T, z: -0.55 }],
      levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.45, 'gluteus_medius@l': 0.6, 'deltoid_lateral@l': 0.6, 'deltoid_anterior@l': 0.45, 'triceps@l': 0.35 },
    });
  },

  // Та же планка: верхние рука и нога раскрываются звездой, внизу ноги вместе и ладонь на бедре
  'n100411': (fig, log) => {
    const { b, H, place, spots } = tallSide(fig, log);
    place(1, 6);
    const arm = upperArm(b, H, {}, log), h = b.joint('thigh_r'), d0 = spots.r.p.clone().sub(h), front = V(0, 0, 1).applyQuaternion(b.turn());
    const leg = (k) => { const r = new THREE.Quaternion().setFromAxisAngle(front, -rad(42 * k)), d = d0.clone().applyQuaternion(r); return b.legTo('r', { p: h.clone().add(d), q: r.multiply(spots.r.q), pole: V(-1, 0.05, 0) }); };
    const open = (k) => { leg(k); return arm(k); };
    for (const k of [0, 0.5, 1]) { const r = open(k); log(`раскрыто ${k}: стопа ${xyz(b.joint('foot_r'))}, кисть ${xyz(b.joint('hand_r'))}, сгиб локтя ${r.bend.toFixed(0)}, супинация ${r.supination.toFixed(0)}`); }
    return cycle(b, log, {
      rhythm: HOLD, pose: (u, t) => { open(u - 0.012 * breath(t, 3)); }, gear: () => [{ kind: 'mat', width: 0.68, length: 1.95, thick: T, z: -0.55 }],
      levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'gluteus_medius@l': 0.6, 'deltoid_lateral@l': 0.6, 'deltoid_anterior@l': 0.45, 'deltoid_lateral@r': 0.4, 'triceps@l': 0.35 },
    });
  },

  // На предплечье: верхние колено и локоть сходятся перед животом и касаются друг друга, потом тело снова вытягивается
  'n100412': (fig, log) => {
    const { b, place } = kneeToElbow(fig, log, { form: { flexion: [6, 8, 10, 11, 9], side_bend: [-1.5, -2, -2.5, -2.5, -1.5], rotation: [1, 2, 3, 3, 2], neck: 7 } });
    return cycle(b, log, {
      rhythm: fromTop(0.35, 1.6, 0.4, 1.3), pose: (u) => { place(u); }, gear: () => [{ kind: 'mat', width: 0.66, length: 1.83, thick: T, z: -0.55 }],
      levels: { rectus_abdominis: 0.7, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.8, 'internal_oblique@r': 0.8, 'gluteus_medius@l': 0.5, 'deltoid_lateral@l': 0.45 },
    });
  },

  // ---------- лёжа на боку ----------
  // Нижняя рука вытянута за голову, верхняя за головой: корпус и обе прямые ноги поднимаются навстречу друг другу
  'n100387': (fig, log) => {
    const b = new Body(fig), place = jackknife(b, { top: { roll: 97, side: [7, 8, 9, 9, 7], twist: [1, 2, 3, 3, 2], neck: 3 } }, log);
    return cycle(b, log, {
      rhythm: fromTop(0.7, 2, 0.3, 1.5), pose: (u) => { place(u); }, gear: () => [sideMat(0.15, 2.14)],
      levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, rectus_abdominis: 0.5, 'quadratus_lumborum@r': 0.35, 'gluteus_medius@r': 0.35 },
    });
  },

  // Нижняя нога согнута для опоры, верхняя прямая уходит назад и вверх, таз стоит на месте
  'n100437': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 50, bend: 88 }), high = (u) => { const a = lerp(3, -18, u); return legAlong(b, 'r', { dir: ray(a, lerp(-3, 19, u)), foot: lerp(2, -10, u), pole: ray(a + 90, lerp(0, 8, u)) }); };
    lieOnArm(b, { legs: () => { low(); high(0); } }, log);
    const put = palmAhead(b, {}, log);
    for (const u of [0, 1]) { high(u); log(`${u}: стопа ${xyz(b.joint('foot_r'))}; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: fromTop(0.6, 1.8, 0.3, 1.3), pose: (u) => { high(u); put(); }, gear: () => [sideMat(0.12, 2)],
      levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.8, 'hamstring@r': 0.45 },
    });
  },

  // ---------- упор сзади, лицом вверх ----------
  // Сидя с опорой на предплечья: таз поднимается, тело вытягивается в прямую
  'n100414': (fig, log) => {
    const b = new Body(fig), P = onElbows(b, {
      up: { spine: [-1, -1, -1, 0, 0], neck: [4, 4, 4], protraction: -14, elevation: -6, thigh: 0, sole: 58 }, sit: { spine: [4, 4, 3, 2, 1], neck: [6, 6, 6], protraction: -10, elevation: 0, thigh: 24, sole: 70 },
    }, log);
    return cycle(b, log, { rhythm: HOLD, pose: (u, t) => { P.pose(u, 0.4 * breath(t, 3)); }, gear: () => [{ kind: 'mat', width: 0.72, length: 1.95, thick: T, z: 0.42 }], levels: { gluteal: 1, hamstring: 0.8, lower_back: 0.5, deltoid_posterior: 0.5 } });
  },

  // Обратная планка на прямых руках: прямые ноги по очереди поднимаются до уровня таза и задерживаются
  'n100413': (fig, log) => {
    const b = new Body(fig), hand = openHand(fig, { spread: 5 }, log);
    const up = { spine: [-1, -1, 0, 0, 0], neck: [4, 4, 4], protraction: -14, elevation: -6, thigh: -1, sole: 54 }, sit = { spine: [3, 3, 2, 1, 1], neck: [4, 4, 4], protraction: -6, elevation: 2, thigh: 60, sole: 72 };
    const R = reverse(b, { up, sit, hand, lead: 0.05 }, log);
    R.pose(1);
    const lift = straightLift(b), hip = b.hips(), rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'top', dur: 1.2 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 0.35 }], { first: 1 });
    log(`${R.text()}; нога поднята: голеностоп ${(lift('r', 22), xyz(b.joint('foot_r')))}, таз ${xyz(hip)}`);
    return cycle(b, log, { rhythm, pose: (_, t) => { for (const s of SIDES) lift(s, 22 * rhythm.u(t, s)); }, gear: () => [{ kind: 'mat', width: 0.72, length: 1.95, thick: T, z: 0.36 }], levels: { gluteal: 1, hamstring: 0.85, lower_back: 0.4, triceps: 0.45, deltoid_posterior: 0.5, abs: 0.4 } });
  },

  // «Столик»: таз поднимается, пока корпус и бёдра не станут одной горизонтальной линией
  'n100415': (fig, log) => {
    const b = new Body(fig), P = table(b, TABLE(), log);
    return cycle(b, log, { rhythm: HOLD, pose: (u, t) => { P.pose(u, 0.4 * breath(t, 3)); }, gear: () => [{ kind: 'mat', width: 0.76, length: 1.6, thick: T, z: 0.42 }], levels: { gluteal: 1, hamstring: 0.6, triceps: 0.5, deltoid_posterior: 0.5, lower_back: 0.35 } });
  },

  // Из «столика» ноги по очереди выпрямляются вперёд до высоты таза, таз остаётся на месте
  'n100416': (fig, log) => {
    const b = new Body(fig), P = table(b, TABLE(), log), turn = (s) => turnOf(b.world()[b.id('foot_' + s)]);
    P.pose(1);
    const ends = Object.fromEntries(SIDES.map((s) => {
      const a = { p: b.joint('foot_' + s), q: turn(s) }, h = b.joint('thigh_' + s), d = V(0, 0.05, 1).normalize(), q = footTurn(fig, V(0, 1, 0).multiplyScalar(0.88).addScaledVector(d, 0.48), d.clone().multiplyScalar(-0.88).add(V(0, 0.48, 0)));
      return [s, [a, { p: h.addScaledVector(d, legSpan(fig, 2)), q: s === 'r' ? q : flipQ(q) }]];
    })), rhythm = taking([{ id: 'up', dur: 1.2 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 0.3 }], { first: 1 }), sole = b.patch('стопа r', /^(foot|toes)_r/);
    log(`нога над ковриком: ${[0.05, 0.1, 0.2, 0.4, 0.7, 1].map((k) => { const l = reachOut(b, 'r', ...ends.r, k); return `${k}: ${(b.gap(sole, Y, T) * 1000).toFixed(0)} мм, колено ${l.knee.toFixed(0)}°`; }).join('; ')}, голеностоп ${xyz(b.joint('foot_r'))}`);
    return cycle(b, log, { rhythm, pose: (_, t) => { for (const s of SIDES) reachOut(b, s, ...ends[s], rhythm.u(t, s)); }, gear: () => [{ kind: 'mat', width: 0.76, length: 1.75, thick: T, z: 0.5 }], levels: { gluteal: 1, hamstring: 0.6, triceps: 0.5, deltoid_posterior: 0.5, lower_back: 0.35 } });
  },

  // ---------- у стены ----------
  // Стопы на стене, таз и колени под прямым углом: таз отрывается от пола всего на ладонь и держится, дыхание ровное
  'n100440': (fig, log) => {
    const wall = 0.48, L = onBack(fig, { legs: (b) => SIDES.map((s) => b.step(s, { x: 0.1, z: wall, y: 0.538, tip: 90, yaw: 4, pole: V(s === 'r' ? -0.08 : 0.08, 1, 0) })), shapes: [{ seat: -4, loin: 2, ribs: 1 }, { seat: 32, loin: 6, ribs: -2 }] }, log), { b } = L;
    L.trunk(0);
    const arms = wideArms(b, log), air = tide([[0, -0.2, -0.15], [2.3, 0.55, 0.65], [5, -0.15, -0.1], [6.7, 0.7, 0.8], [8.1, -0.2, -0.15]]);
    for (const u of [0, 0.5, 1]) { const l = L.trunk(u); L.air([0.2, 0.3]); const r = arms(80); L.report(u); log(`колено ${l[0].knee.toFixed(0)}°, бедро к отвесу ${(Math.atan2(b.joint('shin_r').z - b.joint('thigh_r').z, b.joint('shin_r').y - b.joint('thigh_r').y) * 180 / Math.PI).toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, кисть: ошибка ${r.error.toFixed(1)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 5 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.4 }]),
      pose: (u, t) => { L.trunk(u); const a = L.air(air(t)); arms(40); return { tracks: { air: a } }; },
      levels: { hamstring: 1, gluteal: 0.8, abs: 0.5, obliques: 0.3 },
      gear: () => [{ ...mat(wall - 0.76), length: 1.5 }, BREATHING, { kind: 'wall', z: wall, width: 1.15, height: 0.95 }],
    });
  },
};
