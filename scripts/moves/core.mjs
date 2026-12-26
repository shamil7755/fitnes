// Планки, вис, блок, ролик: пресс держит корпус или сгибает его.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flipQ, spin, toLine, xyz } from './lib/body.mjs';
import { shortest, wheelOf } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { OVER, legs } from './lib/hang.mjs';
import { FIST, armPart, forearm, handPart, knees, lowest, onForearms, onKnees, profile } from './lib/prone.mjs';
import { minimize, root } from './lib/solve.mjs';

/** Статика: удержание, выход из позы, короткий отдых, возвращение. */
const HOLD = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]);
/** Дыхание во время удержания: 0 → 1 → 0 за один вдох и выдох. */
const breath = (t, dur = 3) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);
const CORE = { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5 };

export const moves = {
  // Предплечья на полу, локти под плечами, тело — прямая линия; отдых — опустить колени
  'plank': (fig, log) => {
    const F = 0.012, b = new Body(fig), spine = [2, 2, 1, 0, 0];
    b.spine = { flexion: spine }; b.neck = { flexion: [-1, -1, -1] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: -4 });
    const { pose, toe, wrist } = onForearms(b, { floor: F }, log);
    // отдых: колени на коврике, таз чуть согнут
    const rest = 5, bend = root((k) => { pose({ thigh: rest, knee: k }, 20); return (lowest(b, knees(b)) - F + 0.004) * 1000; }, 24, 28, 1e-3), { leg } = pose({ thigh: rest, knee: bend });
    log(`колени на коврике: сгиб ${bend.toFixed(1)}°, наклон ${b.pitch.toFixed(1)}°, подошва ${leg.lift.toFixed(0)}°, живот до пола ${cm(lowest(b, b.patch('belly', /^(spine|pelvis)/)) - F)} см`);
    return cycle(b, log, {
      rhythm: HOLD, levels: { ...CORE, serratus_anterior: 0.35, gluteus_maximus: 0.15, deltoid_anterior: 0.3 },
      pose: (u, t) => {
        const k = 0.4 * breath(t);
        b.spine.flexion = [2, 2, 1 + k / 2, k, k];
        b.neck.flexion = [-1 - k, -1 - k, -1 - k / 2];
        pose({ thigh: lerp(rest, 0, u), knee: lerp(bend, 2, u) }, 25);
      },
      gear: () => [{ kind: 'mat', width: 0.64, length: 1.83, thick: F, z: round((toe.ball.z + wrist.z + 0.08) / 2) }],
    });
  },

  // На левом предплечье, лицом к зрителю: локоть под плечом, стопы одна на другой; отдых — опустить бедро на коврик
  'side-plank': (fig, log) => {
    const F = 0.012, UPPER = 0.2708, FORE = 0.2476, b = new Body(fig), H = openHand(fig, { spread: 1, curl: [16, 14, 10] });
    dress(b, { fingers: FIST }, ['l']); dress(b, H, ['r']);
    b.yaw = -90; b.roll = 72;
    Object.assign(b.arm.l, { protraction: 2, elevation: -6 }); Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
    const foot = fig.select(/^(foot|toes)_l/), hip = b.patch('hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.1);
    const turnIn = { l: 35, r: 16.5 }; // разворот стоп: нижняя лежит на коврике всем наружным краем, верхняя — вдоль неё и касается её у пальцев
    let air = 0; // вдох, °
    // u = 1 — тело прямое; tilt — на сколько ° корпус отклонён от линии ног, когда бедро опущено
    const posture = (u, tilt) => {
      const k = tilt * (1 - u);
      b.spine = { flexion: [1, 1, -air / 2, -air, -air], side_bend: [-0.22 * k, -0.2 * k, -0.17 * k, -0.12 * k, -0.05 * k] };
      b.neck = { flexion: air * 0.8, side_bend: 0.05 * k };
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: -2 + (s === 'r' ? 0.225 : -0.24) * k }, shin: { flexion: 1 }, foot: { quat: s === 'r' ? spin(Y, turnIn.r) : flipQ(spin(Y, turnIn.l)) }, toes: {} };
    };
    const E = V(0.09, F + 0.043, 0), W = V(0, F + 0.036, 0), out = V(-Math.cos(rad(15)), 0, Math.sin(rad(15)));
    const lie = () => { const y = W.y; W.copy(E).addScaledVector(out, Math.sqrt(FORE ** 2 - (E.y - y) ** 2)).setY(y); };
    lie();
    const put = (roll, lean) => { // плечо над локтем (lean — на сколько ° отклонено к ногам)
      b.roll = roll;
      const was = b.joint('upper_arm_l');
      b.shift.add(V(E.x, E.y + UPPER * Math.cos(rad(lean)), E.z - UPPER * Math.sin(rad(lean)))).sub(was);
    };
    let mark = null, z0 = 0;
    const low = () => { const P = b.surface(foot); let m = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < P[m + 1]) m = i; return { y: P[m + 1], m, P }; };
    const place = (u, tilt) => {
      posture(u, tilt);
      const s = minimize([b.roll, place.lean ?? 0], ([roll, lean]) => { put(roll, lean); const { y, P } = low(); return [(y - F + 0.003) * 1000, mark === null ? lean * 10 : (P[mark + 2] - z0) * 1000]; }, [[40, 100], [-20, 30]], { h: 0.02, iters: 12 });
      put(s.x[0], s.x[1]);
      place.lean = s.x[1];
      return Math.sqrt(s.cost);
    };
    const prop = (iters) => forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }, { iters });
    // свободная рука лежит вдоль тела: ладонь на бедре сбоку, пальцы к колену
    const rest = fig.joint(fig.pose({}).world, 'thigh_r'), side = V(-0.99, 0.08, 0.1).normalize(), down = V(0.03, -1, 0.12).normalize();
    const lay = (u, iters) => {
      const m = b.world()[b.id('thigh_r')], turn = new THREE.Quaternion().setFromRotationMatrix(m), skin = V(-0.18, lerp(0.66, 0.735, u), 0.1);
      const p = skin.addScaledVector(side, H.lift - 0.004).addScaledVector(down, -0.075).sub(rest).applyMatrix4(m), q = turn.clone().multiply(H.turn(side, down));
      return { p, ...planted(b, 'r', { p, q, pole: V(-0.7, 0.2, -1).applyQuaternion(turn), wrist: 0 }, { iters }) };
    };
    b.aimAt('l', W, V(1, -1, 0), -10);
    let r;
    posture(1, 0);
    for (let i = 0; i < 9; i++) { place(1, 0); r = prop(); E.y -= lowest(b, armPart(b, 'l')) - F + 0.005; W.y -= lowest(b, handPart(b, 'l')) - F + 0.002; lie(); }
    place(1, 0); r = prop();
    { const { m, P } = low(); mark = m; z0 = P[m + 2]; }
    log(`боковая планка: корпус поднят на ${(90 - b.roll).toFixed(1)}°, плечо ${xyz(b.joint('upper_arm_l'))}, локоть ${xyz(E)}, кисть ${xyz(W)}, ошибка ${r.error.toFixed(2)}, ${b.text('l')}`);
    log(`предплечье над ковриком от локтя к кисти, мм: ${profile(b, armPart(b, 'l'), E, W, F)}, стопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}`);
    const tilt = root((k) => { place(0, k); prop(20); place(0, k); return (lowest(b, hip) - F + 0.005) * 1000; }, 28, 31, 1e-2);
    log(`бедро на коврике: наклон ${tilt.toFixed(1)}°, корпус ${(90 - b.roll).toFixed(1)}°, плечо отклонено на ${place.lean.toFixed(1)}°`);
    place(1, tilt);
    b.setArm('r', { flexion: 0, abduction: 8, rotation: 0, elbow: 14, supination: -90 });
    for (const u of [1, 0]) { place(u, tilt); prop(30); place(u, tilt); const a = lay(u); log(`свободная рука (${u}): ошибка ${a.error.toFixed(1)}, кисть довёрнута на ${a.tilt.toFixed(0)}°, ${b.text('r')}`); }
    place(1, tilt); lay(1);
    return cycle(b, log, {
      rhythm: HOLD, levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.5, 'internal_oblique@r': 0.5, 'gluteus_medius@l': 0.5, 'deltoid_lateral@l': 0.35 },
      pose: (u, t) => { air = 0.4 * breath(t); place(u, tilt); prop(25); place(u, tilt); lay(u, 30); },
      gear: () => [{ kind: 'mat', width: 0.64, length: 1.83, thick: F, z: -0.55 }],
    });
  },

  // Колени на коврике, прямые руки катят колесо вперёд, пока тело почти не выпрямится над полом
  'ab-wheel': (fig, log) => {
    const F = 0.012, R = 0.095, G = { kind: 'abwheel', r: R, grip: 0.0155, hand: 0.09 }, slant = 8, b = new Body(fig, { ...gripFor(fig, G.grip, slant, log), slant });
    const kneel = onKnees(b, { floor: F });
    // u = 1 — у коленей, 0 — далеко впереди. thigh — наклон бедра от отвеса, high — плечи над осью колеса, м
    const way = (u) => ({
      thigh: lerp(70, -3, u), high: 0.585 * Math.cos(rad(lerp(74, 9, u))), spine: [lerp(3, 6, u), lerp(3, 7, u), lerp(2, 6, u), lerp(1, 5, u), lerp(0, 3, u)], neck: lerp(-5, -5, u),
      wrist: lerp(-10, -18, u), protraction: lerp(2, 10, u), elevation: lerp(10, 0, u), pole: V(-1, lerp(-0.1, 0, u), lerp(0.15, -0.6, u)),
    });
    const pose = (u, iters) => {
      const w = way(u), P = V(-G.hand, R, 0);
      kneel.set(w.thigh);
      b.spine = { flexion: w.spine }; b.neck = { flexion: w.neck };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: w.protraction, elevation: w.elevation });
      let r;
      for (let i = 0; i < 2; i++) { // лопатка идёт за рукой, поэтому в два прохода
        const lay = (p) => { b.pitch = p; b.hipsAt(kneel.hip); return (b.joint('upper_arm_r').y - R - w.high) * 100; };
        lay(root(lay, b.pitch, b.pitch + 0.5, 1e-6));
        const s = b.joint('upper_arm_r'), far = s.z + Math.sqrt(0.59 ** 2 - w.high ** 2 - (s.x - P.x) ** 2); // колесо впереди плеч, а не позади
        r = b.reach('r', (h) => [(h.hold.x - P.x) * 5000, (h.hold.y - P.y) * 5000, (h.hold.z - far) * 100, along(h.dir, OVER), elbowTo(h, w.pole, 160), (h.a.elbow - 8) * 3], { wrist: w.wrist, stiff: 4, iters, lim: { hand: [-32, 32] } });
        b.mirror('r', ['arm']);
      }
      P.z = b.hand('r').hold.z;
      const leg = kneel.legs();
      return { P, leg, r };
    };
    b.pitch = 52;
    b.setArms({ flexion: 95, abduction: 0, rotation: 0, elbow: 12, supination: -150, hand: -15 });
    let start;
    for (const u of [1, 0.75, 0.5, 0.25, 0]) {
      const { P, leg, r } = pose(u, 80);
      start ??= P.z;
      log(`${u}: корпус ${b.pitch.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_r'))}, колесо ${P.z.toFixed(3)}, колено ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(1)} мм, грудь и живот до пола ${cm(lowest(b, b.patch('belly', /^(spine|pelvis|scapula|clavicle)/)))} см, голова ${cm(lowest(b, b.patch('head', /^(head|neck)/)))} см, колени до коврика ${((lowest(b, knees(b)) - F) * 1000).toFixed(0)} мм, ошибка ${r.error.toFixed(1)}, ладонь мимо на ${(1000 * Math.hypot(b.hand('r').hold.x + G.hand, b.hand('r').hold.y - R)).toFixed(2)} мм, ${b.text()}`);
    }
    let first = null;
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.65 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.25 }]), levels: { ...CORE, serratus_anterior: 0.4, latissimus_dorsi: 0.45, deltoid_anterior: 0.35, triceps_long: 0.3 },
      pose: (u) => {
        const { P } = pose(u, 40), h = b.hand('r'), turn = Math.atan2(h.palm.z, h.palm.y);
        first ??= turn;
        return { at: { r: P }, tracks: { wheel: [R, round(P.z), round((P.z - start) / R), round(first - turn)] } };
      },
      gear: () => [G, { kind: 'mat', width: 0.6, length: 0.84, thick: F, z: -0.2 }],
    });
  },

  // Вис на прямых руках: ноги поднимаются чуть выше горизонтали, таз подкручивается; центр тяжести всё время под перекладиной
  'hanging-leg-raise': (fig, log) => {
    const BAR = { height: 2.32, r: 0.0155 }, P = V(-0.29, BAR.height, 0), straight = 7, pole = V(-1, 0, 0.25), b = new Body(fig, { ...gripFor(fig, BAR.r, 15, log), slant: 15 });
    const bow = [[1, 9], [1, 8], [0, 6], [0, 4], [0, 3]];
    // u = 1 — ноги подняты. chest — наклон груди, thigh — бёдра от отвеса, °
    const posture = (u) => {
      const spine = bow.map(([a, z]) => lerp(a, z, u)), chest = lerp(1, 6, u), pelvis = chest - spine.reduce((s, v) => s + v, 0);
      b.pitch = pelvis; b.spine = { flexion: spine }; b.neck = { flexion: lerp(-1, -2, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, 0, u), elevation: lerp(6, 1, u) });
      legs(b, { thigh: lerp(2, 98, u) + pelvis, knee: lerp(6, 9, u), foot: lerp(-30, -34, u) });
    };
    const place = (u, times, iters) => {
      posture(u);
      let r;
      const hang = (i) => { // тело висит на прямых руках: на сколько рука не достаёт до перекладины, на столько тело выше или ниже
        const q = P.clone();
        r = b.reach('r', (h, [d]) => [at(h.hold, q.setY(P.y + d)), along(h.dir, OVER), elbowTo(h, pole, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], iters: i, lim: { hand: [-40, 40] } });
        b.mirror('r', ['arm']);
        b.shift.y -= r.extra[0];
      };
      for (let i = 0; i < times; i++) { hang(iters); b.shift.z -= b.com().z; }
      hang(iters);
      return r;
    };
    posture(0);
    b.aim('r', { u: V(-0.25, 1, 0.05).normalize(), m: V(1, 0, 0), bend: 8, twist: 0 });
    b.mirror('r', ['arm']);
    b.shift.y = BAR.height - 0.59 - b.joint('upper_arm_r').y;
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      const r = place(u, 5, 100), h = b.hand('r');
      log(`${u}: плечи ${xyz(h.shoulder)}, таз ${xyz(b.hips())}, стопы ${xyz(b.joint('foot_r'))}, центр тяжести z ${cm(b.com().z)} см, ошибка ${r.error.toFixed(1)}, ладонь мимо на ${(1000 * h.hold.distanceTo(P)).toFixed(2)} мм, ${b.text()}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.45 }]), levels: { ...CORE, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.35 },
      pose: (u) => { place(u, 3, 30); return { at: { r: P } }; },
      gear: () => [{ kind: 'pullup', ...BAR }],
    });
  },

  // На коленях у верхнего блока: таз стоит на месте, скругляется только спина; кулаки с канатом — у головы
  'cable-crunch': (fig, log) => {
    const F = 0.012, slant = 14, r = 0.0145, C = { kind: 'column', z: 0.95, pulley: 1.98, hold: 'rope', r }, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), long = 0.26;
    const kneel = onKnees(b, { floor: F }), bow = [[-3, 16], [-3, 17], [-2, 16], [0, 15], [0, 11]], tilt = 32;
    // где кулаки (точка фигуры в покое) и куда смотрят локти: руки держатся за верх груди и опускаются вместе с ней. Вверху кулаки перед лицом, внизу — у лба: пряди проходят по бокам головы
    const home = fig.joint(fig.pose({}).world, 'spine_05'), spot = [V(-0.15, 1.52, 0.28), V(-0.15, 1.65, 0.15)], out = [V(-0.2, -0.9, 0.4), V(-0.3, -0.75, 0.65)];
    const strand = ({ hold, dir }) => { // прядь каната: от кулака к карабину
      const from = hold.clone().addScaledVector(dir, -0.05), mid = V(0, from.y, from.z), d = wheelOf(C).sub(mid).normalize(), knot = mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - from.x * from.x)));
      return { from, knot, end: knot.clone().addScaledVector(d, 0.09), d: knot.clone().sub(from).normalize() };
    };
    const kink = (h) => deg(Math.acos(Math.max(-1, Math.min(1, -strand(h).d.dot(h.dir))))); // излом каната у большого пальца, °
    const pose = (u, iters) => {
      b.spine = { flexion: bow.map(([a, z]) => lerp(a, z, u)) }; b.neck = { flexion: lerp(1, 3, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(6, 10, u), elevation: lerp(6, 4, u) });
      b.pitch = tilt; b.hipsAt(kneel.hip);
      const m = b.world()[b.id('spine_05')], turn = new THREE.Quaternion().setFromRotationMatrix(m), P = spot[0].clone().lerp(spot[1], u).sub(home).applyMatrix4(m), pole = out[0].clone().lerp(out[1], u).applyQuaternion(turn);
      const e = b.reach('r', (h) => [at(h.hold, P, 5000), kink(h) * 0.3, elbowTo(h, pole, 160), (h.a.deviation - 10) * 0.4, (h.a.supination + 95) * 0.3], { iters, stiff: 6, lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      return { P, e };
    };
    b.pitch = tilt; kneel.set(-16);
    b.setArms({ flexion: 100, abduction: 20, rotation: 0, elbow: 110, supination: -90 });
    const head = b.patch('head', /^(head|neck)/);
    for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0]) {
      const { e } = pose(u, 120), h = b.hand('r'), l = strand(h);
      log(`${u}: плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, кулак ${xyz(h.hold)}, центр тяжести z ${cm(b.com([[-0.25, h.hold]]).z)} см, излом каната ${kink(h).toFixed(0)}°, от каната до головы ${((toLine(b.surface(head), l.from, l.knot).gap - r) * 1000).toFixed(0)} мм, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), levels: CORE, grips: 'r',
      pose: (u) => ({ at: { r: pose(u, 40).P } }),
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => strand(b.hand('r', f.world)).end)) }, { kind: 'mat', width: 0.6, length: 0.84, thick: F, z: -0.2 }],
    });
  },
};
