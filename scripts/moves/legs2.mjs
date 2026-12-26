// Тренажёры для ног, часть вторая: одной ногой, широкая постановка, маятник, икры в гакк-машине и в жиме сидя, скамья для подъёма корпуса.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { kneeling } from './lib/base.mjs';
import { Body, SIDES, cm, flip, flipQ, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { cycle } from './lib/cycle.mjs';
import { holdOn, kneeOf, legAt, leverOf, prone, rollerGap, rollerOn, seated } from './lib/curls-legs.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { atBend, evenly, propped, ray, reclined } from './lib/legs-sled.mjs';

const PUSH = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }];
/** Начинается в конце усилия. */
const FROM_TOP = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }];
const GRIP = 0.0155; // рукояти у сиденья, м
const HAMS = { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.35, 'gastrocnemius_lateral@r': 0.35 };

/** Подъём на носки: начинается наверху, на вытянутых носках. */
const RAISE = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }];
const CALVES = { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.7 };
const EDGE = 0.102; // нижний край площадки выше голеностопа: на ней остаётся подушечка стопы
const say = (p) => p.toArray().map(cm).join(' ');

/** Работает только правая нога: у левой бедро лежит так же, а колено всё время согнуто на rest °. */
class OneLeg extends Body {
  mirror(from, what) {
    super.mirror(from, what);
    if (what?.includes('leg')) this.leg.l.shin.flexion = this.rest0;
    return this;
  }
}
const sitter = (fig, log, rest) => { const slant = 8, b = new OneLeg(fig, { ...gripFor(fig, GRIP, slant, log), slant }); b.rest0 = rest; return b; };

export const moves = {
  // Посадка как в разгибании двух ног: левая нога висит чуть позади валика
  'one-leg-extension': (fig, log) => seated(sitter(fig, log, 103), log, {
    seat: { top: 0.56, width: 0.33, thick: 0.07, tilt: 77, back: 0.68, rise: 5 },
    sink: { hips: 0.012, back: 0.01, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], neck: 1, thigh: 0,
    hand: { x: 0.238, ahead: 0.1, up: 20, elbow: 36, r: GRIP, twist: 0, wrist: 0, girdle: [-4, -5] },
    bend: [96, 6], foot: [2, 8], edge: 0.125, roller: { at: 0.315, r: 0.05, press: 0.01, front: true },
    rhythm: tempo(FROM_TOP), levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1 },
  }),

  // Лёжа: левая нога остаётся почти прямой, валик уносит правая
  'single-leg-curl': (fig, log) => prone(sitter(fig, log, 2), log, {
    top: 0.68, slope: [10, 9], sink: [0.014, 0.014], width: [0.27, 0.37], thick: 0.07, edge: [0.035, 0.07], spine: [0, 0, 0, 0, 0], neck: [-6, -6, -6],
    bend: [6, 118], foot: [2, 8], roller: { at: 0.32, r: 0.05, press: 0.01, front: false },
    hand: { x: 0.205, ahead: 0.12, up: 34, elbow: 64, r: GRIP, twist: 0, wrist: 0, girdle: [0, -2], pole: V(-0.6, 0, -0.8) },
    rhythm: tempo(FROM_TOP), levels: HAMS,
  }),

  // Стопы шире плеч, носки и колени наружу: бёдра расходятся по сторонам от корпуса
  'wide-leg-press': (fig, log) => {
    const { b, foot, tip, bar, P, gear } = reclined(fig, log);
    const put = (r) => { const q = foot(r), l = b.step('r', { x: 0.245, z: q.z, y: q.y, yaw: 28, tip }); b.mirror('r', ['leg']); return l.knee; };
    const low = atBend(put, 93, 0.3, 0.95), high = atBend(put, 10, 0.3, 0.95), way = evenly(put, low, high);
    for (const [r, name] of [[low, 'внизу'], [high, 'наверху']]) { const k = put(r); log(`${name}: колено ${k.toFixed(0)}° у ${b.joint('shin_r').toArray().map(cm).join(' ')}`); }
    return cycle(b, log, {
      rhythm: tempo(PUSH), levels: { quadriceps: 1, gluteus_maximus: 0.65, adductor_magnus: 0.6, adductor_longus: 0.45, hamstring: 0.3, soleus: 0.2 },
      gear: () => gear(low, high + 0.08).map((g) => ({ ...g, wide: 0.75 })),
      pose: (w) => { const r = way(w), c = bar(r); put(r); return { at: { r: P }, tracks: { bar: [round(c.y), round(c.z)] } }; },
    });
  },

  // Каретка гакк-машины, под носками — короткая площадка на весу: пяткам есть куда опуститься
  'hack-calf-raise': (fig, log) => {
    const { b, put, bar, P, gear } = propped(fig, log), tip = 41, high = 0.2, up = ray(tip);
    put(0);
    const e = ray(135), H = b.hips(), r0 = (0.79 - H.y) / e.y, A = H.addScaledVector(e, r0 - 0.812).addScaledVector(ray(45), 0.02), Q = A.addScaledVector(ray(tip + 90), -0.064);
    const stand = (r, heel) => { put(r); const l = b.step('r', { x: 0.115, z: Q.z, y: Q.y, yaw: 6, tip, heel }); b.mirror('r', ['leg']); return l.knee; };
    const ride = (heel) => atBend((r) => stand(r, heel), 6, r0 - 0.3, r0 + 0.4), lift = [-20, 34], ends = lift.map(ride), heel = b.patch('heel', /^foot_r/);
    ends.forEach((r, i) => { const k = stand(r, lift[i]), S = b.surface(heel); let m = 1; for (let j = 1; j < S.length; j += 3) m = Math.min(m, S[j]); log(`${i ? 'наверху' : 'внизу'}: колено ${k.toFixed(0)}°, таз ${say(b.hips())}, пятка над полом ${cm(m)} см`); });
    const mid = Q.clone().addScaledVector(up, EDGE + high / 2), top = mid.clone().addScaledVector(up, high / 2);
    return cycle(b, log, {
      rhythm: tempo(RAISE), levels: CALVES,
      gear: () => gear(ends[0], ends[1]).map((g) => ({ ...g, foot: [round(mid.y), round(mid.z)], tilt: tip, high, end: round(top.z + 0.06) })),
      pose: (w) => { const h = lerp(...lift, w) + 1e-6, r = ride(h), c = bar(r); stand(r, h); return { at: { r: P(r) }, tracks: { bar: [round(c.y), round(c.z)] } }; },
    });
  },

  // Сидя, ноги почти прямые: площадка едет вперёд по направляющим и поднимает груз за спиной
  'seated-calf-press': (fig, log) => {
    const slant = 8, S = { top: 0.44, width: 0.34, thick: 0.07, tilt: 64, back: 0.66, seat: 0.27, rise: 10 }, b = new Body(fig, { ...gripFor(fig, GRIP, slant, log), slant }), tip = 93, high = 0.26, up = ray(tip);
    b.spine = { flexion: [1, 1, 1, 1, 1] };
    for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 70, abduction: 3 }, shin: { flexion: 9 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: -3, elevation: -5 }); }
    b.lie({ top: S.top, width: S.width, sink: { hips: 0.012, back: 0.01, seat: 0.018 }, tilt: S.tilt, seat: S.rise, head: 3 });
    const H = b.hips(), y = H.y + 0.015;
    const put = (z, heel) => { const l = b.step('r', { x: 0.115, z, y, yaw: 6, tip, heel }); b.mirror('r', ['leg']); return l.knee; };
    const ride = (heel) => atBend((z) => put(z, heel), 9, H.z + 0.6, H.z + 1.1), lift = [-20, 34], ends = lift.map(ride);
    ends.forEach((z, i) => { const k = put(z, lift[i]); log(`${i ? 'носки от себя' : 'носки на себя'}: колено ${k.toFixed(0)}° у ${say(b.joint('shin_r'))}, площадка z ${z.toFixed(3)}`); });
    // рукояти по бокам сиденья: высота — по сгибу локтя
    const hand = { x: 0.24, ahead: 0.13, up: 24, elbow: 34 }, axis = ray(hand.up).negate(), pole = V(-0.45, 0, -1), place = (h) => V(-hand.x, h, H.z + hand.ahead);
    let h = b.joint('upper_arm_r').y - 0.5;
    for (let i = 0; i < 8; i++) { holdOn(b, { p: place(h), axis, pole }); h += (hand.elbow - b.arm.r.elbow) * 0.002; }
    const p = place(round(h, 1e3));
    holdOn(b, { p, axis, pole }, log);
    const edge = up.clone().multiplyScalar(EDGE); // нижний край от точки под голеностопом
    return cycle(b, log, {
      rhythm: tempo(RAISE), levels: CALVES,
      pose: (w) => { const a = lerp(...lift, w) + 1e-6, z = ride(a); put(z, a); return { at: { r: p }, tracks: { ride: [round(z + edge.z)] } }; },
      gear: () => [{ kind: 'calfpress', seat: { ...S, z: round(b.hinge) }, step: [round(y + edge.y), tip, high], low: round(ends[0] + edge.z), far: round(ends[1] + edge.z), hand: [hand.x, p.y, round(p.z), hand.up], r: GRIP }],
    });
  },

  // Стопы упираются в площадку, голени зажаты валиками; тело от коленей до головы — одна линия и поворачивается вокруг коленей на круглой подушке
  'glute-ham-raise': (fig, log) => {
    const b = new Body(fig), lean = [86, 4], [l1, l2] = ['shin_r', 'foot_r'].map((n) => b.rig.joints[b.id(n)].offset.length());
    b.neck = { flexion: [-1, -1, -1] };
    crossArms(fig, b, {
      girdle: { protraction: 16, elevation: 0 },
      hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
    }, log);
    const ankle = V(-0.1, 0.8, -0.4), foot = kneeling(fig, 90), drum = { r: 0.15, y: ankle.y - 0.2, z: 0.055 }, sink = 0.014;
    const front = b.patch('front', /^(thigh|shin)(_ease\d)?_r/, (p, n) => n[2] > -0.2 && p[1] > 0.25);
    let legs;
    const lay = (u, k) => {
      const a = rad(lerp(...lean, u)), at = V(0, k, ankle.z + Math.sqrt(l2 * l2 - (k - ankle.y) ** 2)).addScaledVector(V(0, Math.cos(a), Math.sin(a)), l1), pole = V(0, -Math.sin(a), Math.cos(a));
      b.pitch = lerp(...lean, u); b.hipsAt(at);
      legs = SIDES.map((s) => b.legTo(s, s === 'r' ? { p: ankle, q: foot, pole } : { p: flip(ankle), q: flipQ(foot), pole }));
    };
    // колено перекатывается по подушке: высота — чтобы кожа всегда лежала на ней
    const gap = () => toLine(b.surface(front), V(-0.2, drum.y, drum.z), V(0, drum.y, drum.z)).gap - drum.r + sink;
    const rest = (u) => { let lo = ankle.y - 0.08, hi = ankle.y + 0.12; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; lay(u, m); if (gap() > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
    drum.y += ankle.y - 0.033 - rest(0.5); // посередине хода колено чуть ниже голеностопа: внизу нога почти прямая, но не выгнута назад
    const N = 10, K = Array.from({ length: N + 1 }, (_, i) => rest(i / N));
    log(`колено на высоте ${K.map(cm).join(' ')} см`);
    // сглаженный путь колена: многочлен второй степени через начало, середину и конец
    const [k0, k1, k2] = [K[0], K[N / 2], K[N]], height = (u) => k0 * (1 - u) * (1 - 2 * u) + k1 * 4 * u * (1 - u) + k2 * u * (2 * u - 1);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { lay(u, height(u)); log(`${u}: колено ${legs[0].knee.toFixed(0)}°, в подушке на ${((sink - gap()) * 1000).toFixed(1)} мм, плечи ${say(b.joint('upper_arm_r'))}`); }
    // валики: один на ахиллах сверху, другой под голенью спереди
    lay(0.5, height(0.5));
    const r = 0.045, C = b.surface(b.patch('calf', /^(shin|foot)_r/)), edge = (z, k) => { let m = -k; for (let i = 0; i < C.length; i += 3) if (Math.abs(C[i + 2] - z) < 0.02) m = k > 0 ? Math.max(m, C[i + 1]) : Math.min(m, C[i + 1]); return m + k * (r - 0.008); };
    const z1 = ankle.z + 0.055, z2 = ankle.z + 0.085;
    let sole = 0;
    const F = b.surface(b.patch('sole', /^(foot|toes)_r/));
    for (let i = 2; i < F.length; i += 3) sole = Math.min(sole, F[i]);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }]), pose: (u) => { lay(u, height(u)); return {}; },
      levels: { hamstring: 1, gluteal: 0.5, gastrocnemius_medial: 0.4, gastrocnemius_lateral: 0.4, lower_back: 0.4 },
      gear: () => [{ kind: 'ghr', pad: [round(drum.y), drum.z, drum.r], rollers: [[round(edge(z1, 1)), round(z1)], [round(edge(z2, -1)), round(z2)]], r, plate: [round(ankle.y - 0.06), round(sole + 0.002)] }],
    });
  },

  // Стоя с наклоном вперёд: грудь и бёдра лежат на подушках, левая нога стоит на ступеньке, правая сгибается и уносит валик
  'standing-leg-curl-machine': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, GRIP, slant, log), slant }), lean = 38, step = 0.075, bend = [5, 108], foot = [0, 8], down = -90, soft = 9;
    b.pitch = lean; b.spine = { flexion: [-1, -1, -1, 0, 0] }; b.neck = { flexion: [-5, -5, -5] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 0 });
    // бёдра отвесные; у опорной ноги колено чуть согнуто
    b.hipsAt(V(0, 0.95, 0));
    let left;
    const stand = () => { left = b.step('l', { x: 0.15, z: -0.3995 * Math.sin(rad(soft)), y: step, yaw: 6 }); };
    const legs = (u) => { legAt(b, { thigh: down, bend: lerp(...bend, u), foot: lerp(...foot, u), yaw: 6, toes: 2 }); stand(); };
    for (let i = 0; i < 6; i++) { legs(0); b.shift.y += b.joint('foot_l').y + 0.3995 * Math.cos(rad(soft)) + 0.416 - b.hips().y; }
    legs(0);
    const { k } = kneeOf(b), H = b.hips(), roller = { at: 0.315, r: 0.05, press: 0.01, front: false }, on = rollerOn(b, roller), lever = (u) => leverOf(on.phi + bend[0] - lerp(...bend, u));
    const sole = b.patch('sole_r', /^(foot|toes)_r/), low = (u) => { legs(u); return cm(b.gap(sole, V(0, 1, 0), 0)); };
    log(`стоит: опорное колено ${left.knee.toFixed(1)}°, не достаёт ${left.miss.toFixed(1)} мм, таз ${say(H)}, рабочее колено ${say(k)}, опорное ${say(b.joint('shin_l'))}; рабочая стопа над полом ${[0, 0.2, 0.5, 1].map(low).join(' → ')} см; рычаг ${deg(lever(0)).toFixed(0)}° → ${deg(lever(1)).toFixed(0)}°`);
    legs(0);
    // подушка перед бёдрами: где у них передняя поверхность чуть выше колен
    const T = b.surface(b.patch('quads', /^thigh/)), front = (y) => { let m = -1; for (let i = 0; i < T.length; i += 3) if (Math.abs(T[i + 1] - y) < 0.015) m = Math.max(m, T[i + 2]); return m; }, y0 = k.y + 0.09, y1 = k.y + 0.25, zt = [front(y0), front((y0 + y1) / 2), front(y1)];
    const tilt = Math.atan2(zt[2] - zt[0], y1 - y0), thigh = [round((y0 + y1) / 2), round(Math.max((zt[0] + zt[2]) / 2, zt[1]) - 0.012), round(deg(tilt), 10)];
    // подушка под грудью: плоскость вдоль корпуса
    const t = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).sub(H).setX(0).normalize(), n = V(0, -t.z, t.y), ribs = b.surface(b.patch('ribs', /^spine/)), v = V(0, 0, 0);
    let deep = -1;
    for (let i = 0; i < ribs.length; i += 3) { v.set(ribs[i], ribs[i + 1], ribs[i + 2]).sub(H); const l = v.dot(t); if (Math.abs(v.x) < 0.12 && l > 0.2 && l < 0.44) deep = Math.max(deep, v.dot(n)); }
    const c = H.clone().addScaledVector(t, 0.32).addScaledVector(n, deep - 0.014), chest = [round(c.y), round(c.z), round(deg(Math.atan2(t.z, t.y)), 10)];
    log(`подушки: бёдра ${thigh.join(', ')}; грудь ${chest.join(', ')}`);
    const hand = { x: 0.23, y: 1.0, z: 0.6, up: 40 }, p = V(-hand.x, hand.y, hand.z);
    holdOn(b, { p, axis: ray(hand.up).negate(), pole: V(-0.7, -0.6, -0.6) }, log);
    const res = cycle(b, log, {
      rhythm: tempo(FROM_TOP), levels: HAMS, pose: (u) => { legs(u); return { at: { r: p }, tracks: { lever: lever(u) } }; },
      gear: () => [{ kind: 'standcurl', axle: [round(k.y), round(k.z)], arm: round(on.arm), roller: roller.r, from: lever(0), step, thigh, chest, hand: [hand.x, hand.y, hand.z, hand.up], r: GRIP }],
    });
    const gaps = res.frames.map((f, i) => { const a = res.extra.lever[i]; return -rollerGap(b, V(0, k.y - Math.cos(a) * on.arm, k.z + Math.sin(a) * on.arm), roller.r, f.world) * 1000; });
    log(`валик вдавлен в голень на ${Math.min(...gaps).toFixed(1)}…${Math.max(...gaps).toFixed(1)} мм`);
    return res;
  },

  // Каретка висит на длинных рычагах: их ось позади человека, поэтому таз идёт по дуге, а внизу спина становится почти отвесной
  'pendulum-squat': (fig, log) => {
    const { b, put, bar, P, gear } = propped(fig, log), tip = 22, high = 0.42, over = 20, deepest = 106, phi0 = 5, L = [-0.3, 1.0]; // L — таз от оси рычагов: вдоль спины и вперёд
    put(0);
    // каретка как в гакк-машине (там спина под 45°): всё, что на ней, отсчитано от таза вдоль спины и поперёк
    const H = b.hips(), e = ray(135), n = ray(45), from = (q) => { const d = q.clone().sub(H); return [d.dot(e), d.dot(n), q.x]; }, hub = from(bar(0)), grip = from(P(0)), pitch = b.pitch;
    const up = ray(tip), mid = V(0, 0.085 + high / 2 * up.y, 0), Q = mid.clone().addScaledVector(up, -0.07), A = Q.clone().addScaledVector(ray(tip + 90), 0.064);
    const shin = tip + 90 - over, low = A.clone().addScaledVector(ray(shin), 0.3995).addScaledVector(ray(shin + deepest), 0.4223);
    const along = (phi) => ray(90 + phi), across = (phi) => ray(phi), axle = low.clone().addScaledVector(along(phi0), -L[0]).addScaledVector(across(phi0), -L[1]);
    const on = (phi, [r, q, x]) => axle.clone().addScaledVector(along(phi), L[0] + r).addScaledVector(across(phi), L[1] + q).setX(x);
    const lay = (phi) => { b.pitch = pitch + 45 - phi; b.hipsAt(on(phi, [0, 0, 0])); const l = b.step('r', { x: 0.15, z: Q.z, y: Q.y, yaw: 12, tip }); b.mirror('r', ['leg']); return l.knee; };
    const top = atBend(lay, 10, phi0 + 10, phi0 + 45), way = evenly(lay, phi0, top, { path: 45 });
    for (const [phi, name] of [[phi0, 'внизу'], [(phi0 + top) / 2, 'посередине'], [top, 'наверху']]) { const k = lay(phi); log(`${name}: спина отклонена на ${phi.toFixed(0)}°, колено ${k.toFixed(0)}° у ${say(b.joint('shin_r'))}, таз ${say(b.hips())}, голеностоп ${say(b.joint('foot_r'))}`); }
    const g = gear(0, 0.3)[0], edge = mid.clone().addScaledVector(up, high / 2);
    return cycle(b, log, {
      rhythm: tempo(PUSH), levels: { quadriceps: 1, gluteus_maximus: 0.6, adductor_magnus: 0.4, hamstring: 0.25, soleus: 0.25 },
      pose: (w) => { const phi = way(w); lay(phi); return { at: { r: on(phi, grip) }, tracks: { lever: round(rad(phi), 1e5) } }; },
      gear: () => [{ kind: 'pendulum', axle: [round(axle.y), round(axle.z)], hub: [round(L[0] + hub[0]), round(L[1] + hub[1])], from: round(rad(phi0), 1e5), pad: g.pad, width: g.width, head: g.head, roll: g.roll, grip: g.grip, r: g.r, foot: [round(mid.y), round(mid.z)], tilt: tip, high, end: round(edge.z + 0.06), plates: [20] }],
    });
  },
};
