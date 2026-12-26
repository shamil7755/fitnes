// Отведение ноги назад: в тренажёре стоя и на нижнем блоке с манжетой. Работает правая нога (она ближе к зрителю), левая стоит.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { elbowOnly } from './lib/base.mjs';
import { shortest } from './lib/cable.mjs';
import { root } from './lib/solve.mjs';
import { cycle } from './lib/cycle.mjs';
import { footOf, legOf, lowest, swing } from './lib/kick-foot.mjs';
import { cuffOn } from './lib/kick-cuff.mjs';

/** Отведение: цикл начинается в конце усилия, нога сзади. */
const BACK = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }];
const LEVELS = { 'gluteus_maximus@r': 1, 'hamstring@r': 0.5 };
/** Углы ноги для проверки: бедро от отвеса и к корпусу, колено, стопа к голени. */
const legText = (b, pitch) => { const [h, k, a] = ['thigh_r', 'shin_r', 'foot_r'].map((n) => b.joint(n)), t = deg(Math.atan2(h.z - k.z, h.y - k.y)), s = deg(Math.atan2(k.z - a.z, k.y - a.y)); return `бедро ${t.toFixed(0)}° от отвеса (${(t - b.pitch).toFixed(0)}° к корпусу), колено ${(s - t).toFixed(0)}°, стопа к голени ${(s - pitch).toFixed(0)}°, голеностоп ${a.toArray().map(cm).join(' ')}`; };

export const moves = {
  // Грудь и предплечья на опоре, стопа давит на площадку рычага: он качается вокруг оси рядом с тазобедренным суставом
  'glute-kickback-machine': (fig, log) => {
    const T = {
      lean: 40, neck: [-6, -7, -7], step: 0.1, hip: 0.866, stand: { x: 0.07, z: 0.07, yaw: 6 },
      low: { thigh: -20, knee: 70, ankle: 10 }, high: { thigh: 58, knee: 23 }, // бедро от отвеса (назад — плюс), сгиб колена, стопа к голени
      axle: -0.1, x: -0.1, yaw: 4, handle: 0.0165, slant: 14,
    };
    const b = new Body(fig, { ...gripFor(fig, T.handle, T.slant, log), slant: T.slant }), H = V(0, T.step + T.hip, 0);
    b.pitch = T.lean; b.neck = { flexion: T.neck };
    b.hipsAt(H);
    const stood = b.step('l', { ...T.stand, y: T.step });

    // предплечья лежат на подлокотниках, кисти держат почти отвесные рукояти
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 3 });
    const u = V(-0.03, -1, 0.06).normalize(), m = V(0.02, 0, 1).normalize(), tip = 8.5, axis = V(0, -Math.cos(rad(tip)), -Math.sin(rad(tip)));
    b.aim('r', { u, m, bend: 88, twist: 0 });
    const held = elbowOnly(b, 'r', { u, m, bend: 88, twist: 0, axis, wrist: 0, stiff: 1, iters: 200 });
    b.mirror('r', ['arm']);
    const hand = b.hand('r'), fore = b.surface(b.patch('fore', /^(forearm|radius)_r/));
    let under = Infinity;
    for (let i = 0; i < fore.length; i += 3) if (fore[i + 2] > hand.elbow.z - 0.02 && fore[i + 2] < hand.wrist.z - 0.04) under = Math.min(under, fore[i + 1]);
    const rest = [-(hand.elbow.x + hand.wrist.x) / 2, under + 0.011, hand.elbow.z - 0.06, hand.wrist.z - 0.035].map((v) => round(v));

    // грудная подушка: её наклон такой, чтобы и грудь, и живот лежали на ней
    const chest = b.patch('chest', /^(spine|pelvis)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < 0.12 && p[1] > 1.14 && p[1] < 1.27), belly = b.patch('belly', /^(spine|pelvis)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < 0.12 && p[1] > 0.96 && p[1] < 1.04);
    const face = (t) => V(0, Math.cos(rad(t)), -Math.sin(rad(t))), tilt = root((t) => b.gap(chest, face(t), 0) - b.gap(belly, face(t), 0) + 0.006, 40, 45), n = face(tilt), d = b.gap(chest, n, 0) + 0.014;
    const mid = b.joint('spine_04').add(b.joint('spine_05')).multiplyScalar(0.5), on = mid.clone().addScaledVector(n, d - mid.dot(n));

    // рычаг: голеностоп идёт по дуге вокруг оси A, площадка поворачивается вместе с ним и всё время под подошвой
    const f1 = legOf(fig, T.low), f2 = legOf(fig, T.high), A = V(0, ((f2.lengthSq() - f1.lengthSq()) / 2 - T.axle * (f2.z - f1.z)) / (f2.y - f1.y), T.axle);
    const R = f1.distanceTo(A), angle = (f) => Math.atan2(A.z - f.z, A.y - f.y), a1 = angle(f1), a2 = angle(f2);
    A.add(H);
    const sole = footOf(fig), plate = T.low.thigh + T.low.knee - T.low.ankle - deg(a1); // наклон площадки к рычагу, °
    const pose = (k) => {
      const a = lerp(a1, a2, k), pitch = deg(a) + plate;
      return { a, pitch, ...swing(b, 'r', { H, p: V(T.x, A.y - R * Math.cos(a), A.z - R * Math.sin(a)), pitch, yaw: T.yaw }) };
    };
    log(`стоит: колено ${stood.knee.toFixed(0)}°, не хватает ${stood.miss.toFixed(0)} мм; рука: ошибка ${held.error.toFixed(2)}, ${b.text()}, рукоять ${hand.hold.toArray().map(cm).join(' ')}`);
    log(`грудная подушка: наклон ${tilt.toFixed(1)}°, середина ${on.toArray().map(cm).join(' ')}; подлокотники ${rest.map(cm).join(' ')}`);
    log(`ось рычага ${cm(A.y)} ${cm(A.z)}, до тазобедренного сустава ${cm(A.distanceTo(H))} см, рычаг ${cm(R)} см, угол ${deg(a1).toFixed(1)} → ${deg(a2).toFixed(1)}°, площадка к рычагу ${plate.toFixed(1)}°`);
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { const { pitch, miss } = pose(k); log(`  ход ${k}: ${legText(b, pitch)}${miss ? `, НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм` : ''}`); }
    return cycle(b, log, {
      rhythm: tempo(BACK), levels: LEVELS, pose: (k) => ({ at: { r: hand.hold }, tracks: { lever: round(pose(k).a, 1e5) } }),
      gear: () => [{
        kind: 'glutekick', step: [T.step, 0, 0.31], chest: [round(on.y), round(on.z), round(tilt, 10)], rest, hand: [...[-hand.hold.x, hand.hold.y, hand.hold.z].map((v) => round(v)), tip], r: T.handle,
        axle: [round(A.y), round(A.z)], arm: round(R), foot: [round(plate, 100), round(sole.lift - 0.002), round(sole.back), round(sole.tip)], from: round(a1 - 0.02, 1e4),
      }],
    });
  },

  // Манжета на правом голеностопе, руки на поручне стойки: нога идёт по дуге назад, корпус и таз стоят на месте
  'cable-kickback': (fig, log) => {
    const T = {
      lean: 24, neck: [-4, -5, -5], hip: 0.874, stand: { x: 0.04, z: 0.035, yaw: 6 }, x: -0.1, yaw: 6, slant: 10,
      low: { thigh: -24, knee: 45, ankle: 12 }, mid: { knee: 42, ankle: 8 }, high: { thigh: 42, knee: 20, ankle: -12 },
      bar: { y: 1.1, out: 0.16, half: 0.29, r: 0.0155 }, hold: 0.19,
    };
    const C = { kind: 'column', z: 0.73, pulley: 0.2, hold: 'cuff', r: 0.0032 };
    const b = new Body(fig, { ...gripFor(fig, T.bar.r, T.slant, log), slant: T.slant }), H = V(0, T.hip, 0), P = V(-T.hold, T.bar.y, C.z - T.bar.out);
    b.pitch = T.lean; b.neck = { flexion: T.neck };
    b.hipsAt(H);
    const stood = b.step('l', T.stand);

    // руки держатся за поручень, локти чуть согнуты и смотрят вниз
    const pole = V(-0.2, -1, 0);
    b.aimAt('r', P.clone().add(V(0, 0.02, -0.08)), pole, -90);
    let held;
    for (let i = 0; i < 3; i++) held = b.reach('r', (h) => [at(h.hold, P), along(h.dir, X.clone().negate()), elbowTo(h, pole, 160)], { wrist: 0, iters: 150, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);

    // нога: по углам бедра, колена и голеностопа; на полпути колено ещё согнуто, чтобы стопа не задевала пол
    const mix = (name, k) => { const [p, q, r] = [T.low[name], T.mid[name], T.high[name]]; return p * (1 - k) ** 2 + 2 * k * (1 - k) * (2 * q - (p + r) / 2) + r * k * k; };
    const pose = (k) => {
      const thigh = lerp(T.low.thigh, T.high.thigh, k), knee = mix('knee', k), pitch = thigh + knee - mix('ankle', k);
      return { pitch, ...swing(b, 'r', { H, p: legOf(fig, { thigh, knee }).add(H).setX(T.x), pitch, yaw: T.yaw }) };
    };
    const cuff = cuffOn(fig, [0, 0.35, 0.7, 1].map((k) => { pose(k); return b.world(); }));
    log(`стоит: колено ${stood.knee.toFixed(0)}°, не хватает ${stood.miss.toFixed(0)} мм; рука: ошибка ${held.error.toFixed(2)}, ${b.text()}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, поручень ${P.toArray().map(cm).join(' ')}`);
    for (const k of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const { pitch, miss } = pose(k); log(`  ход ${k}: ${legText(b, pitch)}, до пола ${cm(lowest(b, 'r'))} см, центр тяжести ${b.com().toArray().map(cm).join(' ')}${miss ? `, НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм` : ''}`); }
    log(`манжета: форма голени под ней меняется на ${(cuff.spread * 1000).toFixed(1)} мм`);
    return cycle(b, log, {
      rhythm: tempo(BACK), levels: LEVELS, pose: (k) => { pose(k); return { at: { r: P }, tracks: { cuff: cuff.track(b.world()) } }; },
      gear: (_, tracks) => [{ ...C, rope: shortest(C, tracks.cuff.map((t) => cuff.end(C, t))), cuff: cuff.gear }, { kind: 'grabbar', z: C.z, ...T.bar }],
    });
  },
};
