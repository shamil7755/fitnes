// Турник: подтягивания разным хватом и с грузом, вис, подъёмы коленей и ног.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo, toLine, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { NEUTRAL, OVER, legs, pullUp, span } from './lib/hang.mjs';
import { dipBelt, girdle, hangCycle, hanging } from './lib/hangs.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { minimize } from './lib/solve.mjs';

/** Перекладина на стойке: высота оси, радиус. */
const BAR = { height: 2.32, r: 0.0155 };
/** Начинается наверху: это кадр для картинки. */
const FROM_TOP = [{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.3 }];
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
const CORE = { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.35 };
/** Общее у подтягиваний: чуть отклониться назад, лопатки вниз и вместе. */
const PULL = { lean: [2, -16], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -3], [-1, -3], [-1, -3]], protraction: [4, -14], elevation: [6, -6], pole: [V(-1, 0, 0.25), V(-0.55, -1, 0.1)], top: 0.09 };
const trail = (b, k) => legs(b, { thigh: lerp(2, -9, k), knee: lerp(8, 24, k) });

export const moves = {
  // Кисти намного шире плеч: локти идут в стороны и вниз, путь короче
  'wide-pull-up': (fig, log) => pullUp(fig, log, {
    ...PULL, hold: { ...gripFor(fig, BAR.r, 22, log), slant: 22 }, bar: BAR.height, half: 0.44, axis: OVER, elevation: [6, -4], pole: [V(-1, 0, 0.25), V(-0.9, -1, 0.05)], top: 0.1,
    leg: trail, rhythm: tempo(FROM_TOP), levels: { ...LATS, teres_major: 0.9, biceps_brachii_long: 0.35, biceps_brachii_short: 0.35 }, gear: () => [{ kind: 'widebar', ...BAR, ahead: true, wide: 1.2 }],
  }),

  // Ладони друг к другу на параллельных рукоятях: локти идут вниз перед корпусом
  'neutral-pull-up': (fig, log) => {
    const r = 0.0165, half = 0.235;
    return pullUp(fig, log, {
      ...PULL, hold: { ...gripFor(fig, r, 14, log), slant: 14 }, bar: BAR.height, half, axis: NEUTRAL, lean: [2, -18], pole: [V(-0.6, 0, 0.8), V(-0.35, -1, 0.25)], top: 0.1,
      leg: trail, rhythm: tempo(FROM_TOP), levels: { ...LATS, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.65 }, gear: () => [{ kind: 'neutralbar', height: BAR.height, r, ahead: 0.17, half, long: 0.085 }],
    });
  },

  // Пояс на тазе, под ним на цепи блин: он висит перед бёдрами и тянет вниз
  'weighted-pull-up': (fig, log) => {
    let belt;
    const own = (b) => (belt ??= dipBelt(b, {}, log));
    const tilt = [], res = pullUp(fig, log, {
      ...PULL, hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.29, axis: OVER,
      leg: (b, k) => legs(b, { thigh: lerp(0, -10, k), spread: 2, knee: lerp(12, 32, k) }), keep: (b) => b.com(own(b).load()).z, after: (b) => { tilt.push(own(b).where().a); return { tracks: own(b).tracks() }; },
      rhythm: tempo(FROM_TOP), levels: { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6, brachialis: 0.55 }, gear: () => [{ kind: 'pullup', ...BAR }, belt.gear],
    });
    log(`цепь отклонена от отвеса на ${Math.min(...tilt).toFixed(0)}–${Math.max(...tilt).toFixed(0)}°`);
    return res;
  },

  // Петля захлёстнута на перекладине, правое бедро у колена лежит в ней: внизу лента тянет вверх сильнее всего
  'band-pull-up': (fig, log) => {
    const width = 0.045, thick = 0.0045, x = -0.115, tail = 0.045, near = { head: Infinity, chest: Infinity };
    let band;
    const own = (b) => (band ??= strap('loop', [{ at: [x, BAR.height - 0.028, 0], half: 0.012, squeeze: 0.8 }, ring(b, 'r', 'thigh', { above: 0.1, reach: 0.042 })], { width, thick, tight: 1.25 }));
    const res = pullUp(fig, log, {
      ...PULL, hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.31, axis: OVER, lean: [-3, -17],
      leg: (b, k) => {
        legs(b, { thigh: lerp(2, -7, k), knee: lerp(8, 20, k) });
        b.leg.r = { thigh: { flexion: 72, abduction: 3 }, shin: { flexion: 96 }, foot: { dorsiflexion: -18 }, toes: { extension: -8 } };
      },
      after: (b) => {
        const a = V(x, BAR.height - 0.03, 0), c = b.joint('shin_r').add(V(0, 0.03, -0.03)), gap = (part) => toLine(b.surface(part), a, c).gap * 1000;
        near.head = Math.min(near.head, gap(b.patch('head', /^(head|neck)/))); near.chest = Math.min(near.chest, gap(b.patch('chest', /^(spine|clavicle|scapula)/)));
        return { tracks: own(b).tracks(b.world()) };
      },
      rhythm: tempo(FROM_TOP), levels: LATS, gear: (frames, tracks) => [{ kind: 'pullup', ...BAR }, { kind: 'hitch', x, height: BAR.height, r: BAR.r, width, thick, tail }, band.gear(tracks, log)],
    });
    log(`середина ленты: до головы ${near.head.toFixed(0)} мм, до корпуса ${near.chest.toFixed(0)} мм`);
    band.drift(res.frames, log);
    return res;
  },

  // Свободный вис: плечи подняты весом тела, только дыхание
  'dead-hang': (fig, log) => {
    const H = hanging(fig, {
      hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.24, straight: 4,
      posture: (b, u) => {
        b.pitch = 1; b.spine = { flexion: [0, 0, lerp(0, -0.5, u), lerp(0, -0.8, u), lerp(1, 0.2, u)] }; b.neck = { flexion: [2, 2, 2] };
        girdle(b, u, { protraction: [5, 4], elevation: [13, 11.5] });
        legs(b, { thigh: 2, spread: 1.5, knee: 8, foot: -30 });
      },
    });
    return hangCycle(H, log, { rhythm: tempo([{ id: 'up', dur: 2.2 }, { id: 'down', dur: 2.6 }]), levels: { forearm: 1, latissimus_dorsi: 0.6, teres_major: 0.4, trapezius_lower: 0.3, rectus_abdominis: 0.2 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Локти прямые всё время: плечи опускаются от ушей, лопатки сходятся, тело поднимается на несколько сантиметров
  'scapular-pull-up': (fig, log) => {
    const H = hanging(fig, {
      hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.27, straight: 5,
      posture: (b, u) => {
        b.pitch = lerp(1, -7, u); b.spine = { flexion: [0, 0, lerp(0, -3, u), lerp(0, -4, u), lerp(1, -3, u)] }; b.neck = { flexion: lerp(2, 1, u) };
        girdle(b, u, { protraction: [8, -12], elevation: [15, -12] });
        legs(b, { thigh: lerp(2, -3, u), knee: lerp(8, 12, u) });
      },
    });
    return hangCycle(H, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.1 }]), levels: { trapezius_lower: 1, trapezius_middle: 0.8, rhomboids: 0.7, latissimus_dorsi: 0.6, teres_major: 0.4, forearm: 0.2, serratus_anterior: 0.3 },
      gear: () => [{ kind: 'pullup', ...BAR, ahead: true }], note: (b) => `лопатка ${cm(b.joint('scapula_r').y)}`,
    });
  },

  // Корпус отклонён назад сильнее, верх груди касается перекладины
  'chest-to-bar-pull-up': (fig, log) => {
    const lean = -14;
    let k = 0, told = 0, where = '';
    const need = (b) => { // на сколько отодвинуть тело назад, чтобы оно только касалось перекладины
      const P = b.surface(b.patch('front', /^(neck|spine|clavicle)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.13)), R = BAR.r + 0.001;
      let z = -Infinity;
      for (let i = 0; i < P.length; i += 3) { const d = P[i + 1] - BAR.height; if (Math.abs(d) >= R) continue; const e = P[i + 2] + Math.sqrt(R * R - d * d); if (e > z) { z = e; where = `x ${cm(P[i])}`; } }
      return z;
    };
    return pullUp(fig, log, {
      ...PULL, hold: { ...gripFor(fig, BAR.r, 19, log), slant: 19 }, bar: BAR.height, half: 0.36, axis: OVER,
      lean: [2, lean], spine: [[0, 0], [0, -1], [-1, -2], [-1, -3], [0, -3]], neck: [[-1, -5], [-1, -5], [-1, -5]], protraction: [4, -18], elevation: [6, -8], pole: [V(-1, 0, 0.25), V(-0.6, -1, -0.3)], top: 0.05,
      leg: (b, u) => { k = u; legs(b, { thigh: lerp(4, 22, u), knee: lerp(6, 10, u) }); },
      keep: (b) => {
        const c = b.com().z, z = need(b), soft = 0.012, d = Math.max(-1, Math.min(1, (z - c) / soft));
        if (z === -Infinity) return c;
        if (k === 1 && told++ < 9) log(`центр тяжести z ${cm(c - z)}, касается ${where}`);
        return z > c + soft ? z : c + soft * (d + 1) ** 2 / 4;
      },
      rhythm: tempo(FROM_TOP), levels: { ...LATS, rhomboids: 0.75, trapezius_middle: 0.75, trapezius_lower: 0.7 }, gear: () => [{ kind: 'pullup', ...BAR, ahead: true }],
    });
  },

  // Колени поднимаются выше пояса, таз подкручивается к рёбрам
  'hanging-knee-raise': (fig, log) => {
    const bow = [[1, 11], [1, 10], [0, 7], [0, 5], [0, 3]];
    const H = hanging(fig, {
      hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.29,
      posture: (b, u) => {
        const spine = bow.map(([a, z]) => lerp(a, z, u)), chest = lerp(1, 7, u), pelvis = chest - spine.reduce((s, v) => s + v, 0);
        b.pitch = pelvis; b.spine = { flexion: spine }; b.neck = { flexion: lerp(-1, 2, u) };
        girdle(b, u, { protraction: [4, 1], elevation: [6, 1] });
        legs(b, { thigh: lerp(2, 118, u) + pelvis, spread: lerp(1.5, -3, u), knee: lerp(8, 112, u), foot: lerp(-30, -12, u) });
      },
    });
    return hangCycle(H, log, { rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.35 }]), levels: { ...CORE, forearm: 0.25 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Почти прямые ноги идут вверх до перекладины: спина скругляется, корпус отклоняется назад
  'toes-to-bar': (fig, log) => {
    const bow = [[1, 13], [1, 12], [0, 10], [0, 8], [0, 5]], end = { chest: -25, thigh: 172 };
    const H = hanging(fig, {
      hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.33, straight: 6,
      posture: (b, u) => {
        const spine = bow.map(([a, z]) => lerp(a, z, u)), chest = lerp(1, end.chest, u), pelvis = chest - spine.reduce((s, v) => s + v, 0);
        b.pitch = pelvis; b.spine = { flexion: spine }; b.neck = { flexion: lerp(-1, 5, u) };
        girdle(b, u, { protraction: [4, 0], elevation: [6, 0] });
        legs(b, { thigh: lerp(2, end.thigh, u) + pelvis, knee: lerp(6, 10, u), foot: lerp(-30, -34, u) });
      },
    }), { b, place } = H, foot = b.patch('foot', /^(foot|toes)_r/), A = V(-0.25, BAR.height, 0), C = V(0, BAR.height, 0);
    for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) place(u, 4, 60);
    // подъём стопы у пальцев касается перекладины спереди
    const touch = () => { const t = b.joint('toes_r'), f = t.clone().sub(b.joint('foot_r')).normalize(), g = toLine(b.surface(foot), A, C); return { gap: (g.gap - BAR.r - 0.001) * 1000, along: (BAR.height - t.y) * f.y * 1000 - t.z * f.z * 1000 }; };
    const s = minimize([end.chest, end.thigh], ([c, t]) => { end.chest = c; end.thigh = t; place(1, 2, 20); const e = touch(); return [e.gap, (e.along - 10) * 0.5]; }, [[-60, 10], [140, 215]], { iters: 12, h: 0.3 });
    [end.chest, end.thigh] = s.x;
    place(1, 4, 60);
    log(`наверху: грудь ${end.chest.toFixed(1)}°, бёдра ${end.thigh.toFixed(1)}° от отвеса, до перекладины ${touch().gap.toFixed(1)} мм, вдоль стопы ${touch().along.toFixed(0)} мм`);
    for (const u of [0.8, 0.6, 0.4, 0.2]) place(u, 3, 60);
    return hangCycle(H, log, { rhythm: tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 2.1 }]), levels: { ...CORE, latissimus_dorsi: 0.5, teres_major: 0.35, forearm: 0.25 }, gear: () => [{ kind: 'pullup', ...BAR }] });
  },

  // Корпус отклонён назад, ноги подняты к потолку: таз и ноги поворачиваются вокруг оси корпуса, грудь почти стоит на месте
  'hanging-windshield-wiper': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, BAR.r, 14, log), slant: 14 }), half = 0.34, P = { r: V(-half, BAR.height, 0), l: V(half, BAR.height, 0) }, pole = { r: V(-1, -0.25, -0.3), l: V(1, -0.25, -0.3) };
    const chest = -62, bow = [8, 8, 7, 5, 3], swing = 50, follow = 8, bent = span(34), pelvis = chest - bow.reduce((q, v) => q + v, 0);
    const posture = (w) => { // w — от −1 (ноги влево) до 1 (вправо)
      const a = -w * swing, c = -w * follow;
      b.pitch = pelvis; b.pelvis = { rotation: a };
      b.spine = { flexion: bow, rotation: (c - a) / 5 }; b.neck = { flexion: 6, rotation: -c / 3 };
      girdle(b, 0, { protraction: [0, 0], elevation: [-2, -2] });
      legs(b, { thigh: 176 + pelvis, spread: 0.5, knee: 8, foot: -34 });
    };
    const arms = (iters) => Object.fromEntries(['r', 'l'].map((s) => [s, b.reach(s, (h) => [at(h.hold, P[s]), along(h.dir, s === 'r' ? OVER : OVER.clone().negate()), elbowTo(h, pole[s], 160)], { iters, lim: { hand: [-40, 40] } })]));
    const place = (w, times = 3, iters = 30) => {
      posture(w);
      let e;
      for (let i = 0; i < times; i++) {
        e = arms(iters);
        const c = b.com(), d = (span(b.arm.r.elbow) + span(b.arm.l.elbow)) / 2;
        b.shift.x -= c.x; b.shift.z -= c.z; b.shift.y += d - bent;
      }
      return arms(iters);
    };
    posture(0);
    b.aim('r', { u: V(-0.25, 1, 0.35).normalize(), m: V(1, 0, 0), bend: 30, twist: 0 });
    b.mirror('r', ['arm']);
    b.shift.y = BAR.height - 0.56 - b.joint('upper_arm_r').y;
    for (const w of [0, 0, 0.25, 0.5, 0.75, 1, 0.5, 0, -0.5, -1]) {
      const e = place(w, 6, 60), h = b.hand('r');
      log(`${w}: плечи ${xyz(h.shoulder)}, таз ${xyz(b.hips())}, стопы ${xyz(b.joint('foot_r'))}, центр тяжести ${xyz(b.com())}, ошибка ${e.r.error.toFixed(1)} ${e.l.error.toFixed(1)}, ${b.text()} | ${b.text('l')}`);
    }
    { // насколько ноги расходятся с рукой на той стороне, куда они наклонены
      const L = b.surface(b.patch('leg', /^(thigh|shin|foot)_l/)), A = b.surface(b.patch('arm', /^(hand|radius|forearm)_l/));
      let m = Infinity;
      for (let i = 0; i < A.length; i += 9) for (let k = 0; k < L.length; k += 9) m = Math.min(m, Math.hypot(A[i] - L[k], A[i + 1] - L[k + 1], A[i + 2] - L[k + 2]));
      log(`от ноги до руки ${cm(m)} см`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.25 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.9 }]), levels: { ...CORE, external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.8, latissimus_dorsi: 0.5, forearm: 0.25 },
      pose: (u) => { place(1 - 2 * u, 4); return { at: P }; }, gear: () => [{ kind: 'pullup', ...BAR }],
    });
  },
};
