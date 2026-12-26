// Йога на коврике: прогибы, планки и упор на руках.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo, wristOf } from './lib/flow-limbs.mjs';
import { between as stretched, straight, tiptoe } from './lib/prone.mjs';
import { onToes, setup } from './lib/pushups.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { minimize } from './lib/solve.mjs';
import { kneeling } from './lib/base.mjs';
import { bow, camel } from './lib/yoga3-holds.mjs';
import { boat, crow } from './lib/yoga3-balance.mjs';
import { F, HOLD, MAT, Y, arc, armSpan, armTwist, between, breath, cm, dress, elbowBack, flatLeg, gapOf, legSpan, openHand, palmDown, props, root, shape, spot3, touches } from './lib/yoga-floor.mjs';

const SWELL = [0, 0.2, 0.4, 0.4, 0.3];
/** На вдохе грудная клетка чуть раскрывается (k < 0) или округляется (k > 0). */
const swell = (spine, k) => spine.map((v, i) => v + SWELL[i] * k);
/** Коврик под телом от стоп до ладоней или макушки. */
const matUnder = (b, more = 0.08) => { const P = b.fig.surface(b.world()).P; let lo = Infinity, hi = -Infinity; for (let i = 2; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return { kind: 'mat', ...MAT, length: round(Math.max(MAT.length, hi - lo + 2 * more), 1e2), z: round((lo + hi) / 2, 1e3) }; };

export const moves = {
  // Из положения лёжа руки выпрямляются: таз и колени отрываются от коврика, опора — ладони и подъёмы стоп
  'upward-dog': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), q = kneeling(fig, 30), toes = kneeling(fig, 17);
    dress(b, H);
    const UP = { hip: 0.205, pitch: 72, spine: [-11, -13, -12, -11, -9], neck: [-1, -3, -4], protraction: -12, elevation: -10 }, LOW = { hip: 0.116, pitch: 80, spine: [0, 1, 3, 5, 6], neck: [2, 2, 2], protraction: 4, elevation: 2 };
    const chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);
    // лёжа: рёбра и лоб касаются коврика; отсюда — где стоят стопы
    let foot, last;
    const flat = () => { shape(b, LOW); b.pitch = LOW.pitch; b.hipsAt(V(0, LOW.hip, 0)); last = flatLeg(b, 'r', { last }); b.mirror('r', ['leg']); };
    LOW.pitch = root((p) => { LOW.pitch = p; flat(); return b.gap(chest, Y, F) + 0.01; }, 80, 81, 1e-5);
    root((n) => { LOW.neck = [n, n, n]; shape(b, LOW); return gapOf(b, 'голова') + 0.003; }, 2, 4, 1e-5);
    flat(); foot = b.joint('foot_r');
    const KNEE = { low: last.knee, up: 1 };
    /** Подъёмы стоп на месте, таз поднимается по дуге вокруг них. */
    const body = (c, u) => {
      shape(b, c); b.pitch = c.pitch;
      const far = legSpan(fig, lerp(KNEE.low, KNEE.up, u)), dx = 0.0869 - 0.092;
      b.hipsAt(V(0, c.hip, foot.z + Math.sqrt(far ** 2 - (c.hip - foot.y) ** 2 - dx * dx)));
      const l = b.legTo('r', { p: foot, q, toes, pole: V(0, -1, 0) });
      b.mirror('r', ['leg']);
      return l;
    };
    const palm = palmDown(H, { x: 0.19, z: 0, yaw: 2 }), far = armSpan(fig, 3);
    UP.pitch = root((p) => { UP.pitch = p; body(UP, 1); const S = b.joint('upper_arm_r'); return S.y - palm.p.y - Math.sqrt(far ** 2 - (S.x - palm.p.x) ** 2 - 0.015 ** 2); }, 72, 70, 1e-6);
    palm.p.z = b.joint('upper_arm_r').z - 0.015;
    const poles = [V(-0.1, 0.75, -1), elbowBack(90, 8)];
    const pose = (u, k = 0, iters) => {
      const c = between(LOW, UP, u);
      c.spine = swell(c.spine, -k);
      body(c, u);
      return props(b, palm, arc(poles[0], poles[1], u), { iters, rest: (h) => (h.a.supination + 150) * 0.25 }); // иначе предплечье посередине пути перекручивается
    };
    body(LOW, 0); b.aimAt('r', palm.p, poles[0], -60);
    for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const r = pose(u); log(`u ${u}: корпус ${b.pitch.toFixed(1)}°, колено ${spot3(b.joint('shin_r'))}, плечи ${spot3(b.joint('upper_arm_r'))}, ладонь z ${cm(palm.p.z)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, { rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t), 30); }, levels: { lower_back: 1, chest: 0.5, triceps: 0.45, abs: 0.35 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.9, z: -0.15 }] });
  },

  // Планка на прямых руках; на выходе колени опускаются на коврик, носки и ладони стоят на месте
  'yoga-plank': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), BEND = 2, SPINE = [0, -1, -1, 0, 1];
    dress(b, H);
    shape(b, { spine: SPINE, neck: [-1, -2, -2], protraction: 7, elevation: -5 });
    b.pitch = 72;
    const palm = palmDown(H, { x: 0.185, z: 0, yaw: 3 }), far = armSpan(fig, BEND), up = V(0, 0, 0);
    let toe = tiptoe(fig, { z: -1.32, floor: F });
    /** arm — на сколько ° руки отклонены назад от отвеса. */
    const put = (arm, thigh, knee, iters) => {
      let leg, r;
      for (let i = 0; i < 2; i++) {
        const dx = b.joint('upper_arm_r').x - palm.p.x, l = Math.sqrt(far ** 2 - dx * dx);
        up.set(0, palm.p.y + l * Math.cos(rad(arm)), palm.p.z - l * Math.sin(rad(arm)));
        leg = stretched(b, { up, toe, thigh, knee });
      }
      r = props(b, palm, elbowBack(90 - arm, 12), { iters });
      return { leg, r };
    };
    b.shift.y = 0.6; b.aimAt('r', palm.p, elbowBack(90, 12), -100);
    // пятки толкают назад: подошва почти отвесна
    for (let i = 0; i < 6; i++) { put(0, 0, 2); toe = tiptoe(fig, { floor: F, z: toe.ball.z + b.joint('foot_r').z - toe.on(72).p.z }); }
    put(0, 0, 2);
    log(`планка: корпус ${b.pitch.toFixed(1)}°, от прямой, мм: ${JSON.stringify(straight(b))}`);
    const DOWN = { arm: 10, thigh: 12, knee: 50 }, UP = { arm: 0, thigh: 0, knee: 2 };
    const s = minimize([DOWN.arm, DOWN.knee], ([arm, knee]) => { put(arm, DOWN.thigh, knee); return [(b.joint('shin_r').y - F - 0.04) * 1000, (b.leg.r.shin.flexion - knee) * 2, arm * 0.02]; }, [[-5, 30], [10, 110]], { iters: 20, h: 0.05 });
    [DOWN.arm, DOWN.knee] = s.x;
    log(`колени на коврике: ${JSON.stringify(DOWN)}, ошибка ${Math.sqrt(s.cost).toFixed(2)}`);
    const pose = (u, k = 0, iters) => { const c = between(DOWN, UP, u); b.spine = { flexion: swell(SPINE, k) }; return put(c.arm, c.thigh, c.knee, iters); };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { r, leg } = pose(u); log(`u ${u}: корпус ${b.pitch.toFixed(1)}°, подошва ${leg.lift.toFixed(0)}°, колено ${leg.knee.toFixed(0)}° ${spot3(b.joint('shin_r'))}, таз ${spot3(b.hips())}, плечи ${spot3(b.joint('upper_arm_r'))}, ошибка ${r.error.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, { rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t), 30); }, levels: { abs: 1, front_deltoids: 0.55, obliques: 0.4, quadriceps: 0.3, triceps: 0.3 }, gear: () => [matUnder(b)] });
  },

  // Удержание внизу: плечи на уровне локтей, локти у рёбер; выход — вверх в планку
  'chaturanga': (fig, log) => {
    const hand = openHand(fig, { spread: 5 }, log);
    hand.q = hand.turn(Y, V(-0.04, 0, 1));
    const s = setup(fig, log, { hand, base: F, width: 0.2, tuck: 4, lead: 0.045, gap: 0.07, lockout: 6, pole: V(-0.2, 0, -1), scapula: [-4, 8], spine: [0, -1, -1, 0, 1], neck: -3, feet: (b) => onToes(b, { floor: F, sole: [80, 60] }) }), { b } = s;
    const w = b.world();
    s.body(0, s.low);
    log(`низ: плечи ${spot3(b.joint('upper_arm_r'))}, от прямой, мм: ${JSON.stringify(straight(b, w))}`);
    return cycle(b, log, {
      rhythm: tempo(HOLD), levels: { triceps: 1, chest: 0.8, abs: 0.6, front_deltoids: 0.6, serratus_anterior: 0.4 },
      pose: (u, t) => { const l = s.body(1 - u, lerp(s.high, s.low, u) - 0.12 * breath(t)); s.arms(1 - u, 40); if (l.miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${l.miss.toFixed(1)} мм`); },
      gear: () => [matUnder(b)],
    });
  },

  // Лёжа на животе: грудь, руки вдоль тела и прямые ноги поднимаются вместе
  'locust-pose': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -4, curl: [5, 8, 6], thumb: LOOSE.thumb }), front = (y0, y1) => (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1;
    const P = { chest: [/^(spine|clavicle|scapula)/, front(1.05, 1.3)], thigh: [/^thigh/, front(0.45, 0.7)], knee: [/^(thigh|shin)/, front(0.3, 0.45)], foot: [/^(foot|toes)/], face: [/^head/, (p, n) => n[2] > 0.2], hand: [/^(hand|thumb|index|middle|ring|little).*_r$/], all: [/^(pelvis|spine|thigh)/, front(0.45, 1.3)] };
    const part = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, b.patch('саранча ' + k, ...v)])), gap = (k, w) => b.gap(part[k], Y, F, w) * 1000;
    dress(b, H);
    const LOW = { pitch: 88, spine: [-2, -2, 1, 3, 3], neck: [0, 0, 0], thigh: 3, shin: 4, foot: -48, apart: -0.7, arm: -4, out: 9, protraction: 4, elevation: 0 }, UP = { pitch: 89, spine: [-7, -8, -8, -7, -5], neck: [-1, -2, -2], thigh: -14, shin: 2, foot: -54, apart: -0.7, arm: 7, out: 8, protraction: -14, elevation: -5 };
    const body = (c) => {
      shape(b, c); b.pitch = c.pitch;
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: c.thigh, abduction: c.apart }, shin: { flexion: c.shin }, foot: { dorsiflexion: c.foot }, toes: { extension: -5 } };
    };
    const lie = minimize([88, 3, 5, -48, 0.12], ([pitch, thigh, shin, foot, y]) => { body({ ...LOW, pitch, thigh, shin, foot }); b.shift.set(0, y, 0); const w = b.world(); return [gap('chest', w) + 5, gap('thigh', w) + 5, (gap('knee', w) + 1) * 0.5, gap('foot', w) + 1, thigh * 0.3, (shin - 3) * 0.5, (foot + 45) * 0.1]; }, [[75, 95], [-10, 10], [0, 15], [-60, -20], [-1, 1]], { h: 0.01 });
    [LOW.pitch, LOW.thigh, LOW.shin, LOW.foot] = lie.x;
    root((n) => { LOW.neck = [n, n, n]; b.neck = { flexion: LOW.neck }; return gapOf(b, 'голова') + 0.003; }, 0, 2, 1e-5);
    // arm — наклон руки к полу (плюс — кисть выше плеча), out — кисть в стороне от плеча, °; ладони смотрят вниз
    let r;
    const pose = (u, k = 0) => {
      const c = between(LOW, UP, u);
      c.spine = swell(c.spine, -k);
      body(c);
      b.shift.set(0, 0, 0); b.rest(part.all, Y, F, 0.0065); b.shift.z -= b.hips().z;
      const a = rad(c.arm), o = rad(c.out), d = V(-Math.sin(o) * Math.cos(a), Math.sin(a), -Math.cos(o) * Math.cos(a)), q = H.turn(V(0, Math.cos(a), Math.sin(a)), d);
      r = armTo(b, 'r', { p: (S) => S.clone().addScaledVector(d, armSpan(fig, 5)), q, pole: V(0.1, 1, 0) });
      b.mirror('r', ['arm']);
      return r;
    };
    body(LOW); b.setArms({ flexion: -5, abduction: 10, elbow: 6, supination: -30 });
    for (let i = 0; i < 4; i++) pose(0);
    LOW.arm = root((x) => { LOW.arm = x; pose(0); return gap('hand') + 1; }, LOW.arm, LOW.arm - 1, 1e-2, 12);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); const w = b.world(); log(`u ${u}: над ковриком, мм: ${Object.keys(part).map((k) => `${k} ${gap(k, w).toFixed(0)}`).join(', ')}; рука ${lerp(LOW.arm, UP.arm, u).toFixed(1)}°, локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°`); }
    return cycle(b, log, { rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t)); }, levels: { lower_back: 1, gluteal: 0.8, hamstring: 0.5, upper_back: 0.4, back_deltoids: 0.35 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.95, z: -0.12 }] });
  },

  'bow-pose': bow,
  'camel-pose': camel,
  'crow-pose': crow,
  'boat-pose': boat,
};
