// Пресс в висе и в упоре, уголки: руки стоят на месте, двигаются таз и ноги.
import { gripFor } from './lib/grip.mjs';
import { OVER, legs } from './lib/hang.mjs';
import { girdle, hangCycle, hanging } from './lib/hangs.mjs';
import { cycle } from './lib/cycle.mjs';
import { toLine } from './lib/body.mjs';
import { tempo } from './lib/kit.mjs';
import { minimize, root } from './lib/solve.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { fist } from './lib/pushups.mjs';
import { track } from './lib/muscleup.mjs';
import { behindEars, backOf, lieDown, liftsText, matGear, settle } from './lib/supine.mjs';
import { floorReport } from './lib/pilates-supine.mjs';
import { F, fromTop, mix } from './lib/situps-floor.mjs';
import { Body, SIDES, THREE, V, Y, anchored, cm, elbowRest, hangOn, legBy, lerp, part, pressed, propped, rad, round, s5, sum, trunk, xyz } from './lib/hanglegs.mjs';
import { RING, ringAt, ringGrip } from './lib/hanglegs-ring.mjs';

/** Перекладина на стойке: высота оси, радиус. */
const BAR = { height: 2.32, r: 0.0155 };
/** Пресс — главный, сгибатели бедра помогают поднять ноги. */
const CORE = { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.35 };
/** Удержание: сама поза, выход из неё, короткий отдых, возвращение. */
const HOLD = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2 }]);
const breath = (t, dur = 3) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);

/**
 * Уголок на полу. Тело стоит на кулаках: запястье на 7 см выше, чем на ладонях, поэтому прямые руки свободно поднимают таз.
 * keys — корпус сидя (k = 0) и в уголке (k = 1); legsAt(b, u) ставит ноги, когда таз уже на месте; z0 — тазобедренные суставы сидя (кулаки — в z = 0);
 * over — где центр тяжести в уголке; hips — если часть веса на пятках, вместо этого место таза.
 */
function floorSit(fig, log, { half, turn = 20, pole, keys, legsAt, z0, over = 0.01, hips, levels, mat }) {
  const b = new Body(fig), H = fist(fig, turn, log), p = V(-half, F + H.lift, 0), pose = track(keys), lim = { hand: [-40, 40] }, seat = b.patch('seat', /^(pelvis|thigh|spine_01)/), heel = b.patch('heel', /^(foot|toes)/), calf = b.patch('calf', /^shin/);
  dress(b, H);
  const shape = (u, t = 9) => { const k = pose(u), air = 0.5 * breath(t); trunk(b, { ...k, spine: k.spine.map((v, i) => v - (i > 1 ? air : 0)) }); };
  const arms = (straight, o) => pressed(b, { p, q: H.q, pole, straight, lim }, { times: 0, ...o });
  // в уголке руки прямые и тяжесть над кулаками; сидя таз на коврике, а локти согнуты сколько придётся
  let z1 = hips ?? -0.14, e0 = 10;
  const place = (u, bend, t, iters = 30) => { shape(u, t); b.shift.z += lerp(z0, z1, u) - b.hips().z; const r = arms(bend, { iters }); legsAt(b, u); return r; };
  shape(1); b.shift.z += z1 - b.hips().z; propped(b, p, pole, 0);
  for (let i = 0; i < 9; i++) { place(1, 2, 9, 80); if (hips === undefined) z1 += over - b.com().z; }
  for (let i = 0, lo = 1, hi = 90; i < 12; i++) { e0 = (lo + hi) / 2; place(0, e0, 9, 60); if (b.gap(seat, Y, F) + 0.005 > 0) lo = e0; else hi = e0; }
  log(`сидя локти согнуты на ${e0.toFixed(0)}°`);
  const put = (u, t = 9, iters = 30) => place(u, lerp(e0, 2, u), t, iters);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = put(u, 9, 80); log(`${u}: таз ${xyz(b.hips())}, просвет под тазом ${cm(b.gap(seat, Y, F))}, под стопой ${cm(b.gap(heel, Y, F))}, под икрой ${cm(b.gap(calf, Y, F))}, плечо ${xyz(b.joint('upper_arm_r'))}, стопа ${xyz(b.joint('foot_r'))}, тяжесть z ${cm(b.com().z)}, ошибка ${r.error.toFixed(1)}, кулак довёрнут на ${r.tilt.toFixed(1)}°, ${b.text()}`); }
  return cycle(b, log, { rhythm: HOLD, levels, pose: (u, t) => { put(u, t); return {}; }, gear: () => [mat] });
}
/** Прямые ноги: сидя пятки лежат на коврике, в уголке ноги вдоль пола. to — на сколько каждая отведена в сторону, °. */
const straightLegs = (to = 0, close = 0.8) => {
  let down = null;
  const both = (b, swing, knee) => { for (const s of SIDES) legBy(b, s, { swing, knee, to: s === 'r' ? -to : to, close: to ? 0 : close, point: 34 }); };
  return (b, u) => {
    const knee = lerp(9, 2, part(u, 0, 0.6)); // сидя колени чуть согнуты, иначе икры вдавлены в коврик
    if (u < 0.999) down = root((g) => { both(b, g, knee); return (b.gap(b.patch('heel', /^(foot|toes)/), Y, F) + 0.003) * 1000; }, down ?? 85, 86, 1e-2, 10); // пятка на коврике при нынешней высоте таза
    both(b, lerp(down ?? 90, 92, u), knee);
  };
};

export const moves = {
  // Складка в висе: из положения «бёдра вдоль пола, колени согнуты» голени идут к перекладине, колени выпрямляются
  'n321': (fig, log) => {
    const bow = [[5, 13], [4, 13], [3, 11], [1, 9], [0, 6]], end = { chest: -32, thigh: 176 };
    const H = hanging(fig, {
      hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.31, straight: 6,
      posture: (b, u) => {
        const spine = bow.map(([a, z]) => lerp(a, z, u)), chest = lerp(3, end.chest, u), pelvis = chest - sum(spine);
        b.pitch = pelvis; b.spine = { flexion: spine }; b.neck = { flexion: lerp(0, 6, u) };
        girdle(b, u, { protraction: [3, 0], elevation: [2, -2] });
        legs(b, { thigh: lerp(89, end.thigh, u) + pelvis, spread: lerp(0.5, 1.5, u), knee: lerp(91, 9, u), foot: lerp(-22, -36, u) });
      },
    }), { b, place } = H, shin = b.patch('shin', /^(shin|foot)/), A = V(-0.3, BAR.height, 0), C = V(0.3, BAR.height, 0);
    for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) place(u, 4, 60);
    // голень (на ладонь выше голеностопа) почти касается перекладины
    const near = () => ({ gap: (toLine(b.surface(shin), A, C).gap - BAR.r) * 1000, above: (b.joint('foot_r').y - BAR.height) * 1000 });
    const s = minimize([end.chest, end.thigh], ([c, t]) => { end.chest = c; end.thigh = t; place(1, 2, 20); const e = near(); return [e.gap - 16, (e.above - 115) * 0.4]; }, [[-70, 10], [140, 215]], { iters: 12, h: 0.3 });
    [end.chest, end.thigh] = s.x;
    place(1, 4, 60);
    log(`наверху: грудь ${end.chest.toFixed(1)}°, бёдра ${end.thigh.toFixed(1)}° от отвеса, до перекладины ${near().gap.toFixed(1)} мм, голеностоп выше неё на ${near().above.toFixed(0)} мм`);
    for (const u of [0.8, 0.6, 0.4, 0.2]) { place(u, 3, 60); log(`  ${u}: до перекладины ${near().gap.toFixed(0)} мм`); }
    return hangCycle(H, log, { rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.9 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.95 }]), levels: { ...CORE, latissimus_dorsi: 0.5, teres_major: 0.4, forearm: 0.25 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Колени по очереди: одно идёт вниз, другое одновременно вверх; грудь висит спокойно
  'n870': (fig, log) => {
    const stay = 0.2, swap = 1.0, half = stay + swap, HANG = [1, 1, 0, 0, 0], TUCK = [8, 8, 6, 3, 1];
    // w: 1 — вверху правое колено, −1 — левое
    const w = (t) => { const x = t % (2 * half), k = x % half, v = k < stay ? 1 : 1 - 2 * s5((k - stay) / swap); return x < half ? v : -v; };
    const rhythm = { total: round(2 * half), phases: [0, half].flatMap((o) => [['top', 0, stay], ['up', stay, half]].map(([id, a, z]) => ({ id, from: round(o + a), to: round(o + z) }))), u: (t) => (1 + w(t)) / 2 };
    const H = hanging(fig, {
      hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.29,
      posture: (b, u) => {
        const v = 2 * u - 1, c = 0.45 + 0.55 * v * v, pelvis = trunk(b, { chest: lerp(1, 5, c), spine: mix(HANG, TUCK, c), neck: [0, 0, 0], pro: 3, up: 3 });
        for (const s of SIDES) {
          const k = s === 'r' ? u : 1 - u;
          b.leg[s] = { thigh: { flexion: lerp(3, 127, k) + pelvis, abduction: lerp(1.5, -1.5, k) }, shin: { flexion: lerp(7, 113, part(k, -0.1, 1)) }, foot: { dorsiflexion: lerp(-30, -14, k) }, toes: { extension: -8 } };
        }
      },
    });
    return hangCycle(H, log, { rhythm, levels: { ...CORE, forearm: 0.25 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Кольца: сначала подворачивается таз, потом поднимаются прямые ноги, в конце таз приподнимается ещё выше
  'n1720': (fig, log) => {
    const axis = V(-Math.sin(rad(52)), 0, Math.cos(rad(52))), P = V(-0.245, 2.28, 0), hold = ringGrip(fig, { slant: 8 }, log);
    const pose = track([
      { k: 0, chest: 1, spine: [1, 1, 0, 0, 0], neck: [-1, -1, -1], pro: 4, up: 4, thigh: 1, knee: 5, foot: -30 },
      { k: 0.16, chest: 2, spine: [6, 6, 3, 1, 0], neck: [0, 0, 0], pro: 4, up: 2, thigh: 7, knee: 5, foot: -32 },
      { k: 0.68, chest: 2, spine: [8, 8, 6, 3, 1], neck: [1, 1, 1], pro: 3, up: 0, thigh: 86, knee: 5, foot: -36 },
      { k: 1, chest: 0, spine: [13, 13, 11, 8, 4], neck: [2, 2, 2], pro: 2, up: -1, thigh: 126, knee: 6, foot: -36 },
    ]);
    const H = hangOn(fig, { hold, P, axis, pole: V(-1, 0, 0.35), posture: (b, u) => { const k = pose(u), pelvis = trunk(b, k); legs(b, { thigh: k.thigh + pelvis, spread: 0.8, knee: k.knee, foot: k.foot }); } });
    for (const u of [0, 0.2]) H.place(u, 4, 60);
    return hangCycle(H, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]),
      levels: { ...CORE, forearm: 0.3, latissimus_dorsi: 0.25 },
      gear: () => [{ kind: 'pullup', height: 2.66, r: BAR.r }, { kind: 'hangrings', bar: 2.66, barR: BAR.r + 0.0012, ...RING, ...ringAt(P, axis) }],
    });
  },

  // Капитанский стул: прямые ноги до линии пола и секунда наверху, поясница прижата к спинке
  'n395': (fig, log) => {
    const down = { swing: 6, knee: 4 }, { b, P, G } = elbowRest(fig, log, { body: { spine: [0, 0, 0, 0, 0] }, legs: (o) => legs(o, { thigh: 6, spread: 0, knee: 4 }) }), pin = anchored(b), waist = b.patch('waist', /^(pelvis|spine)/);
    const pose = (u) => {
      b.spine = { flexion: [5, 5, 3, 1, 0].map((v) => v * u) }; pin();
      legs(b, { thigh: lerp(down.swing, 91, u) + b.pitch, spread: lerp(0, -0.5, u), knee: lerp(down.knee, 2, u), foot: lerp(-30, -36, u) });
      return { at: { r: P } };
    };
    for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: таз ${xyz(b.hips())}, наклон таза ${b.pitch.toFixed(1)}°, стопа ${xyz(b.joint('foot_r'))}, спина до спинки ${cm(b.gap(waist, V(0, 0, 1), 0))} см`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5 }]),
      levels: { rectus_abdominis: 1, external_oblique: 0.45, internal_oblique: 0.45, transversus_abdominis: 0.45, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.5, triceps: 0.15 }, pose, gear: () => [{ kind: 'captainschair', back: 0, ...G }],
    });
  },

  // Капитанский стул: колени идут вверх и вбок, вправо и влево по очереди; лопатки остаются на спинке
  'n1675': (fig, log) => {
    const { b, P, G } = elbowRest(fig, log, { legs: (o) => { for (const s of SIDES) legBy(o, s, { swing: 12, knee: 30 }); } }), pin = anchored(b);
    const one = { up: 1.5, top: 0.5, down: 1.7, touch: 0.2 }, half = sum(Object.values(one)), order = ['top', 'down', 'touch', 'up'];
    const spans = [0, 1].flatMap((n) => { let from = n * half; return order.map((id) => ({ id, from: round(from), to: round(from += one[id]), n })); });
    // side: 1 — вправо, −1 — влево; начинается слева: так поворот ног виднее на картинке; сторона меняется внизу
    const now = (t) => { const p = spans.find((k) => t < k.to - 1e-9) ?? spans.at(-1), x = (t - p.from) / (p.to - p.from), u = p.id === 'top' ? 1 : p.id === 'down' ? 1 - s5(x) : p.id === 'up' ? s5(x) : 0; return { u, side: (p.n === 0) === (p.id !== 'up') ? -1 : 1 }; };
    const pose = (_, t) => {
      const { u, side } = now(t % (2 * half)), k = u * side;
      b.spine = { flexion: [6, 6, 5, 3, 1].map((v) => v * u), rotation: [5, 5, 5, 5, 4].map((v) => v * k), side_bend: [2, 2, 1.5, 1, 0].map((v) => v * k) }; pin();
      for (const s of SIDES) legBy(b, s, { swing: lerp(12, 91, u), knee: lerp(30, 93, u), to: -36 * k, close: lerp(1.5, 0.5, u), point: lerp(26, 18, u) });
      return { at: { r: P } };
    };
    for (const t of [0, 1, 2, 2.4, 3.5, half, half + 1]) { pose(0, t); log(`${t.toFixed(1)} с: таз ${xyz(b.hips())}, повёрнут на ${b.yaw.toFixed(1)}°, наклон ${b.pitch.toFixed(1)}, крен ${b.roll.toFixed(1)}, колени ${xyz(b.joint('shin_r'))} | ${xyz(b.joint('shin_l'))}`); }
    return cycle(b, log, {
      rhythm: { total: round(2 * half), phases: spans.map(({ id, from, to }) => ({ id, from, to })), u: () => 0 },
      levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.8, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.35, triceps: 0.15 }, pose, gear: () => [{ kind: 'captainschair', back: 0, ...G }],
    });
  },

  // Брусья с подушками под предплечья: спинки нет, прямые ноги идут вверх быстро и как можно выше, секунда наверху
  'n980': (fig, log) => {
    const { b, P, G } = elbowRest(fig, log, { body: { chest: 3 }, legs: (o) => legs(o, { thigh: 4, spread: 0, knee: 4 }) }), pin = anchored(b), W = 2 * G.half, r = 0.0215;
    const pose = (u) => {
      b.spine = { flexion: mix([1, 1, 0, 0, 0], [12, 12, 10, 6, 2], part(u, 0.1, 1)) }; pin();
      legs(b, { thigh: lerp(4, 124, u) + b.pitch, spread: lerp(0, -0.5, u), knee: lerp(4, 5, u), foot: lerp(-30, -36, u) });
      return { at: { r: P } };
    };
    for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: таз ${xyz(b.hips())}, наклон таза ${b.pitch.toFixed(1)}°, стопа ${xyz(b.joint('foot_r'))}`); }
    const y = round(G.top - 0.087);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.25 }]),
      levels: { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.45, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.5, triceps: 0.15 }, pose,
      gear: () => [{ kind: 'dipbars', height: round(y + r), width: W, length: 1.04, z: 0.12, r }, { kind: 'elbowpads', ...G, bar: [y, r] }],
    });
  },

  // Группировка на двух скамьях: из приседа с опорой на прямые руки колени подтягиваются к груди
  'n1445': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), top = 0.43, p = V(-0.272, top + H.lift - 0.003, 0), q = H.turn(Y, V(-0.14, 0, 1)), pole = V(-0.82, 0, -0.57), lim = { hand: [-105, 60] };
    dress(b, H);
    const pose = track([
      { k: 0, chest: 8, spine: [1, 1, 1, 0, 0], neck: [-2, -2, -2], pro: 4, up: 1 },
      { k: 1, chest: 12, spine: [8, 8, 7, 4, 2], neck: [-3, -3, -3], pro: 5, up: -16 },
    ]), foot = { x: 0.08, z: 0.33, yaw: 6 };
    const Q = (s) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('foot_' + s)]);
    const legsAt = (u) => {
      for (const s of SIDES) {
        const knee = (k) => V(s === 'r' ? -0.12 : 0.12, 1, lerp(1, 0.3, k));
        b.step(s, { ...foot, pole: knee(0) });
        if (u < 1e-4) continue;
        const p0 = b.joint('foot_' + s), q0 = Q(s);
        legBy(b, s, { swing: 138, knee: 130, close: 0.5, point: 16 });
        const p1 = b.joint('foot_' + s), q1 = Q(s);
        b.legTo(s, { p: p0.lerp(p1, u).add(V(0, 0.03 * Math.sin(Math.PI * u), 0)), q: q0.slerp(q1, u), pole: knee(u) });
      }
    };
    let z1 = -0.05;
    const z0 = -0.07, place = (u, t = 9, iters = 30) => {
      const k = pose(u), air = 0.5 * breath(t);
      trunk(b, { ...k, spine: k.spine.map((v, i) => v - (i > 1 ? air : 0)) });
      b.shift.z += lerp(z0, z1, u) - b.hips().z;
      const r = pressed(b, { p, q, pole, straight: lerp(5, 2, u), wrist: -75, twist: [-122, 6], lim }, { times: 0, iters });
      legsAt(u);
      return r;
    };
    trunk(b, pose(1)); b.shift.z += z1 - b.hips().z; propped(b, p, pole, -20);
    for (let i = 0; i < 9; i++) { place(1, 9, 80); z1 += 0.012 - b.com().z; }
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = place(u, 9, 80); log(`${u}: таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, колено ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, тяжесть z ${cm(b.com().z)}, ошибка ${r.error.toFixed(1)}, ладонь довёрнута на ${r.tilt.toFixed(1)}°, ${b.text()}`); }
    return cycle(b, log, {
      rhythm: HOLD, levels: { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5, triceps: 0.55, trapezius_lower: 0.45, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.35, chest: 0.25 },
      pose: (u, t) => { place(u, t); return {}; }, gear: () => [{ kind: 'twinbench', top, width: 0.29, length: 1.2, thick: 0.075, x: 0.367, z: 0.2 }],
    });
  },

  // Уголок на полу, ноги вместе
  'n1523': (fig, log) => floorSit(fig, log, {
    half: 0.245, pole: V(-0.5, 0, -1), z0: -0.135, legsAt: straightLegs(),
    keys: [
      { k: 0, chest: 11, spine: [4, 4, 4, 3, 1], neck: [-2, -2, -2], pro: 4, up: -8 },
      { k: 1, chest: 20, spine: [5, 5, 4, 2, 0], neck: [-4, -4, -4], pro: 7, up: -19 },
    ],
    levels: { rectus_abdominis: 1, external_oblique: 0.45, internal_oblique: 0.45, transversus_abdominis: 0.5, triceps: 0.6, quadriceps: 0.45, rectus_femoris: 0.7, iliacus: 0.5, psoas_major: 0.5, trapezius_lower: 0.45, chest: 0.25 },
    mat: matGear(0.27, { width: 0.72, length: 1.75 }),
  }),

  // То же, но пятки остаются на коврике и берут часть веса
  'n1524': (fig, log) => {
    let heel = null;
    return floorSit(fig, log, {
      half: 0.245, pole: V(-0.5, 0, -1), z0: -0.125, hips: -0.15,
      legsAt: (b, u) => {
        if (!heel) { // пятки стоят там, где их достаёт почти прямая нога сидящего; носки вверх
          const { p, q } = b.heelOn('r', { x: 0.074, z: 0, y: F, yaw: 4, up: 66 }), H = V(-0.085, F + 0.11, -0.125), l = 0.815;
          p.z = H.z + Math.sqrt(l * l - (H.y - p.y) ** 2);
          heel = { p, q };
        }
        b.legTo('r', { ...heel, pole: V(0, 1, 0) }); b.mirror('r', ['leg']);
      },
      keys: [
        { k: 0, chest: 11, spine: [4, 4, 4, 3, 1], neck: [-2, -2, -2], pro: 4, up: -8 },
        { k: 1, chest: 25, spine: [6, 6, 5, 3, 1], neck: [-6, -6, -6], pro: 8, up: -20 },
      ],
      levels: { rectus_abdominis: 0.85, external_oblique: 0.35, internal_oblique: 0.35, transversus_abdominis: 0.45, triceps: 0.55, iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.35, trapezius_lower: 0.35 },
      mat: matGear(0.27, { width: 0.72, length: 1.75 }),
    });
  },

  // Ноги врозь: кулаки на полу между бёдрами, корпус подан вперёд
  'n1522': (fig, log) => floorSit(fig, log, {
    half: 0.088, turn: 25, pole: V(-1, 0, -0.7), z0: -0.185, over: 0.005, legsAt: straightLegs(60),
    keys: [
      { k: 0, chest: 20, spine: [5, 5, 5, 3, 1], neck: [-4, -4, -4], pro: 8, up: -8 },
      { k: 1, chest: 34, spine: [6, 6, 5, 3, 1], neck: [-8, -8, -8], pro: 11, up: -14 },
    ],
    levels: { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5, triceps: 0.6, quadriceps: 0.45, rectus_femoris: 0.7, iliacus: 0.6, psoas_major: 0.6, trapezius_lower: 0.45, chest: 0.3, deltoid_anterior: 0.3 },
    mat: matGear(0.12, { width: 1.9, length: 1.3 }),
  }),

  // Лёжа: правое плечо к левому колену, секунда наверху; стопы и таз на коврике, повторы сначала в одну сторону
  'n1057': (fig, log) => {
    const b = new Body(fig), B = backOf(b), feet = () => SIDES.map((s) => b.step(s, { y: F, yaw: 8, x: 0.11, z: 0.5, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));
    const low = lieDown(b, F, feet, {}, log), up = { spine: [7, 9, 14, 15, 13], neck: [4, 4, 5] }, turn = [4, 6, 9, 10, 10], bend = [0, 1, 2, 2, 1];
    const torso = (u) => {
      const s = part(u, 0.08, 1), lead = u * (1 + 0.25 * (1 - u));
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, up.spine[i], i > 2 ? lead : u)), rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) };
      b.neck = { flexion: mix(low.neck, up.neck, lead), rotation: 3 * s };
      b.arm.r.protraction = 9 * s; b.arm.l.protraction = -7 * s;
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); feet(); }
    };
    torso(0.5);
    const hands = behindEars(b, {}, log), elbow = (k) => V(-1, lerp(0.15, 0, k), lerp(0.1, 0.8, k * k));
    const pose = (u) => { torso(u); return [...hands.put(['r'], { pole: elbow(u) }), ...hands.put(['l'], { pole: elbow(0) })]; };
    for (const u of [0.8, 1, 0.5, 0.2, 0]) { const r = pose(u), w = b.world(); log(`${u}: ${liftsText(b, F)}; правое плечо ${xyz(b.joint('upper_arm_r', w))}, левое ${xyz(b.joint('upper_arm_l', w))}, локоть–колено ${cm(b.joint('forearm_r', w).distanceTo(b.joint('shin_l', w)))} см, кисти мимо ${r.map((x) => x.off.toFixed(2)).join(' ')} мм`); }
    const res = cycle(b, log, { rhythm: fromTop(1, 1.9, 0.3, 1.4), pose: (u) => pose(u), levels: { 'external_oblique@r': 1, 'internal_oblique@l': 1, 'external_oblique@l': 0.5, 'internal_oblique@r': 0.5, rectus_abdominis: 0.8, transversus_abdominis: 0.4 }, gear: () => [matGear(-0.06, { length: 1.7 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },
};
