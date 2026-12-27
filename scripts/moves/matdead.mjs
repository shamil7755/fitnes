// Мёртвый жук и спокойные упражнения лёжа на спине: поясница прижата, туловище не двигается.
import { V, lerp, round, s5, tempo } from './lib/kit.mjs';
import { SIDES, Y, cm, other, sign, taking, xyz } from './lib/body.mjs';
import { alongside, matGear } from './lib/supine.mjs';
import { fold } from './lib/pilmat1-lying.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { tide } from './lib/breath-air.mjs';
import { onBack } from './lib/breath-floor.mjs';
import { handsReport, onSkin, skinReport } from './lib/breath-hands.mjs';
import { drape, keep, legShell } from './lib/stretch2-skin.mjs';
import { F, IN, OUT, STAND, TABLE, air, chinIn, fistsUp, handIn, handWay, laidArm, opener, overhead, quiet, slideArms, slider, spotOf, still, straightLeg } from './lib/matdead.mjs';

/** Главный — пресс, помогают косые, глубокие мышцы живота и сгибатели бедра. */
const CORE = { rectus_abdominis: 1, transversus_abdominis: 0.6, external_oblique: 0.5, internal_oblique: 0.5, iliacus: 0.45, psoas_major: 0.45, rectus_femoris: 0.35 };
/** Усилие на выдохе, возврат на вдохе. */
const BREATH = { up: OUT, top: OUT, down: IN, touch: IN };
const PAIR = (up, top, down, touch) => [{ id: 'up', dur: up }, { id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }];
const between = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, lerp(a[n], b[n] ?? a[n], k)]));
/** Сколько пройдено за отрезок, без разгона: 1 — удержание, 0 — отдых. */
const share = (rhythm, t) => { const p = rhythm.phases.find((k) => t < k.to - 1e-9) ?? rhythm.phases.at(-1), x = (t - p.from) / (p.to - p.from); return p.id === 'up' ? x : p.id === 'down' ? 1 - x : p.id === 'touch' ? 0 : 1; };
/** Своя часть общего хода: от a до z, с плавным началом и концом. */
const part = (x, a, z) => s5(Math.min(1, Math.max(0, (x - a) / (z - a))));
/** Стопы на коврике, колени согнуты. */
const bent = (b) => SIDES.map((s) => fold(b, s, 0, STAND));

export const moves = {
  // ---------- мёртвый жук ----------
  // Прямые ноги над тазом: противоположные рука и прямая нога опускаются почти до пола и возвращаются
  'n100344': (fig, log) => {
    const UP = { thigh: 90, shin: 87, x: 0.085, point: 24, out: 0.06 }, LOW = { thigh: 7, shin: 4, x: 0.08, point: 26, out: 0.06 };
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, UP)) }, log), arm = overhead(S.b), rhythm = taking(PAIR(1.8, 0.5, 1.6, 0.3), { sides: ['l', 'r'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: { ...CORE, rectus_femoris: 0.45, deltoid_anterior: 0.2 }, gear: () => [matGear(-0.02, { length: 1.95 })], limbs: (_, t) => { for (const s of SIDES) { const k = rhythm.u(t, s); arm(s, k); air(S.b, other(s), between(UP, LOW, k)); } } });
  },

  // Руки над плечами стоят, обе ноги вместе вытягиваются вперёд-вниз и возвращаются
  'n100349': (fig, log) => {
    const AWAY = { thigh: 33, shin: 28, x: 0.07, point: 32, out: 0.08 };
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, { ...TABLE, x: 0.07 })) }, log), arm = overhead(S.b);
    const rhythm = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }]);
    return quiet(S, log, { rhythm, breath: BREATH, levels: { ...CORE, iliacus: 0.55, psoas_major: 0.55, rectus_femoris: 0.45, deltoid_anterior: 0.2 }, gear: () => [matGear(-0.06, { length: 1.86 })], limbs: (u) => { for (const s of SIDES) { arm(s, 0); air(S.b, s, between({ ...TABLE, x: 0.07 }, AWAY, u)); } } });
  },

  // Ноги «столиком» неподвижны, руки по очереди уходят за голову
  'n100351': (fig, log) => {
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, TABLE)) }, log), arm = overhead(S.b), rhythm = taking(PAIR(1.7, 0.5, 1.5, 0.3), { sides: ['r', 'l'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: { ...CORE, external_oblique: 0.45, internal_oblique: 0.45, iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.3, serratus_anterior: 0.4, deltoid_anterior: 0.35, latissimus_dorsi: 0.3 }, gear: () => [matGear(-0.2, { length: 1.84 })], limbs: (_, t) => { for (const s of SIDES) { arm(s, rhythm.u(t, s)); air(S.b, s, TABLE); } } });
  },

  // Рука и нога одной стороны опускаются вместе: другая половина не даёт корпусу повернуться
  'n100346': (fig, log) => {
    const LOW = { thigh: 5, shin: 3, x: 0.078, point: 28, out: 0.1 };
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, TABLE)) }, log), arm = overhead(S.b), rhythm = taking(PAIR(1.7, 0.5, 1.5, 0.3), { sides: ['r', 'l'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: { ...CORE, external_oblique: 0.8, internal_oblique: 0.8, deltoid_anterior: 0.2 }, gear: () => [matGear(-0.02, { length: 1.95 })], limbs: (_, t) => { for (const s of SIDES) { const k = rhythm.u(t, s); arm(s, k); air(S.b, s, between(TABLE, LOW, k)); } } });
  },

  // Стопы на полу, руки вверх: одна пятка уезжает по коврику, пока нога не выпрямится, и возвращается
  'n100350': (fig, log) => {
    const S = still(fig, { legs: bent }, log), arm = overhead(S.b), slide = slider(S.b, {}, log), rhythm = taking(PAIR(2, 0.5, 2, 0.35), { sides: ['r', 'l'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: { ...CORE, rectus_femoris: 0.3, hamstring: 0.3, deltoid_anterior: 0.2 }, gear: () => [matGear(-0.02, { length: 1.86 })], limbs: (_, t) => { for (const s of SIDES) { arm(s, 0); slide(s, rhythm.u(t, s)); } } });
  },

  // Лента огибает обе подошвы, концы — в кулаках над плечами: одна нога вытягивается вперёд и растягивает её, другая стоит «столиком»
  'n100345': (fig, log) => {
    const HOLD = { ...TABLE, point: 4, x: 0.09 }, AWAY = { thigh: 15, shin: 10, x: 0.085, point: 6, out: 0.1 };
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, HOLD)) }, log), { b } = S, fists = fistsUp(b, {}, log);
    const soles = SIDES.map((s) => ring(b, s, 'foot', { above: 0.045, reach: 0.034 })), belt = strap('sole', [{ fist: 'r' }, ...soles, { fist: 'l' }], { width: 0.042, thick: 0.0035, loop: false, tight: 1.06 });
    const rhythm = taking(PAIR(1.7, 0.5, 1.6, 0.35), { sides: ['r', 'l'], first: 1 });
    const limbs = (_, t) => {
      for (const s of SIDES) air(b, s, between(HOLD, AWAY, rhythm.u(t, s)));
      const w = b.world(), out = {}, tracks = belt.tracks(w), foot = { r: tracks.soleB, l: tracks.soleC };
      for (const s of SIDES) out[s] = fists(s, V(foot[s][0] + sign(s) * 0.045, foot[s][1], foot[s][2])).p;
      return { at: out, tracks: belt.tracks(b.world()) };
    };
    for (const s of SIDES) { limbs(0, 0); fists(s, V(sign(s) * 0.13, 0.3, 0.8), 200); }
    for (const t of [0, 1, 2.1, 3]) { limbs(0, t); log(`${t} с: кулак ${xyz(b.hand('r').hold)}, ${b.text('r')} | ${b.text('l')}; стопы ${xyz(b.joint('foot_r'))} | ${xyz(b.joint('foot_l'))}`); }
    return quiet(S, log, { rhythm, breath: BREATH, grips: 'rl', levels: { ...CORE, rectus_femoris: 0.5, vastus_lateralis: 0.4, vastus_medialis: 0.4, latissimus_dorsi: 0.3, triceps: 0.25, forearm: 0.2 }, gear: (frames, tracks) => { belt.drift(frames, log); return [matGear(-0.02, { length: 1.9 }), belt.gear(tracks, log)]; }, limbs });
  },

  // Руки и колени поднимаются в позу и держатся неподвижно, дыхание ровное; потом стопы и ладони возвращаются на коврик
  'n100347': (fig, log) => {
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, TABLE)) }, log), { b } = S;
    alongside(b, F, {}, log);
    const down = Object.fromEntries(SIDES.map((s) => [s, spotOf(b, s, V(sign(s), -0.25, 0))])), arm = overhead(b);
    for (const s of SIDES) arm(s, 0);
    const up = Object.fromEntries(SIDES.map((s) => [s, spotOf(b, s, V(sign(s) * 0.6, 0, 0.8))])), rhythm = tempo([{ id: 'hold', dur: 6 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.4 }]);
    // ноги поднимаются и опускаются по одной: так поясница не теряет опору
    const limbs = (_, t) => {
      const x = share(rhythm, t), arms = part(x, 0.1, 1);
      fold(b, 'r', part(x, 0, 0.72), STAND, TABLE); fold(b, 'l', part(x, 0.28, 1), STAND, TABLE);
      for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 3 * arms, elevation: 0 }); handWay(b, s, down[s], up[s], arms, { lift: 0.02, out: 0.2 }); }
    };
    const wave = rhythm.total / 3, breath = tide([[0, ...OUT], ...[0, 1, 2].flatMap((i) => [[wave * (i + 0.45), 0.25, 0.38], [wave * (i + 1), ...OUT]])]);
    return quiet(S, log, { rhythm, breath, levels: { ...CORE, transversus_abdominis: 0.8, deltoid_anterior: 0.2 }, gear: () => [matGear(-0.1, { length: 1.8 })], limbs });
  },

  // ---------- руки вдоль тела, работают ноги ----------
  // «Столик»: одна нога вытягивается вперёд над ковриком и возвращается
  'n100389': (fig, log) => {
    const AWAY = { thigh: 22, shin: 17, x: 0.08, point: 34, out: 0.08 };
    const S = still(fig, { legs: (b) => SIDES.forEach((s) => air(b, s, TABLE)) }, log), arms = alongside(S.b, F, {}, log), rhythm = taking(PAIR(1.7, 0.5, 1.6, 0.35), { sides: ['r', 'l'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: CORE, gear: () => [matGear(-0.02, { length: 1.86 })], limbs: (_, t) => { for (const s of SIDES) air(S.b, s, between(TABLE, AWAY, rhythm.u(t, s))); arms(); } });
  },

  // Стопы на полу, руки вдоль тела: пятка скользит по коврику вперёд и обратно, таз неподвижен
  'n100368': (fig, log) => {
    const S = still(fig, { legs: bent, want: { loin: 4, ribs: 0 } }, log), arms = alongside(S.b, F, {}, log), slide = slider(S.b, {}, log), rhythm = taking(PAIR(2, 0.5, 2, 0.35), { sides: ['r', 'l'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: { ...CORE, rectus_femoris: 0.3, hamstring: 0.35 }, gear: () => [matGear(-0.02, { length: 1.86 })], limbs: (_, t) => { for (const s of SIDES) slide(s, rhythm.u(t, s)); arms(); } });
  },

  // Стопы на полу: одно колено медленно раскрывается в сторону, стопа перекатывается на наружный край, таз не поворачивается
  'n100380': (fig, log) => {
    const S = still(fig, { legs: bent }, log), arms = alongside(S.b, F, {}, log), open = opener(S.b, {}, log), rhythm = taking(PAIR(2, 0.6, 1.9, 0.4), { sides: ['r', 'l'], first: 1 });
    return quiet(S, log, { rhythm, breath: BREATH, levels: { transversus_abdominis: 1, rectus_abdominis: 0.8, external_oblique: 0.7, internal_oblique: 0.7, adductor_longus: 0.6, adductor_magnus: 0.6, gluteus_medius: 0.3 }, gear: () => [matGear(-0.06, { length: 1.76 })], limbs: (_, t) => { for (const s of SIDES) open(s, 55 * rhythm.u(t, s)); arms(); } });
  },

  // Правое колено над тазом, правая ладонь упирается в бедро у колена: давят навстречу, ничего не двигается; потом стопа и рука возвращаются на коврик
  'n100373': (fig, log) => {
    let now = 1;
    const legs = (b) => { fold(b, 'l', 0, STAND); fold(b, 'r', now, STAND, { ...TABLE, x: 0.09, point: 14 }); };
    const L = onBack(fig, { legs, shapes: [{ seat: -4, loin: 4, ribs: 0 }, { seat: -3, loin: -6, ribs: -2 }] }, log), { b } = L;
    now = 0; L.trunk(0);
    alongside(b, F, {}, log);
    const rest = Object.fromEntries(SIDES.map((s) => [s, spotOf(b, s, V(sign(s), -0.25, 0))])), press = V(-0.35, -1, 0.3);
    now = 1; L.trunk(1);
    const H = drape(b, 'r', legShell(b, 'r', { face: V(0, 0, -1) }), { at: { s: 0.36, out: V(-0.1, 0, -1) }, dir: V(0.12, 1, 0), press: [5, 2], thumb: { flexion: -4, abduction: 22 }, lean: 0 }, log), on = keep(b, 'thigh_r', H);
    const rhythm = tempo([{ id: 'hold', dur: 5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2 }]);
    const limbs = (_, t) => {
      const x = share(rhythm, t), u = part(x, 0.8, 1), k = part(x, 0, 0.74);
      now = 1; L.trunk(u); const spot = { ...on(), fingers: H.fingers, pole: press }; // где бедро встретит ладонь
      now = part(x, 0.22, 0.98); Object.assign(b.arm.r, { protraction: 9 * k, elevation: -3 * k }); L.trunk(u);
      handWay(b, 'l', rest.l, rest.l, 0);
      return { r: handWay(b, 'r', rest.r, spot, k, { lift: 0.12, out: 0.06 }) };
    };
    const S = { b, air: L.air };
    for (const t of [0, 5.3, 5.7, 6.1, 6.3, 6.5, 6.7, 7.3, 7.9, 8, 8.1, 8.2, 8.4, 9]) { const { r } = limbs(0, t); log(`${t} с: колено ${xyz(b.joint('shin_r'))}, запястье ${xyz(b.joint('hand_r'))}, локоть ${r.bend.toFixed(0)}°, скрутка ${r.supination.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)}; кисть в бедре ${handIn(b, 'r', /^(thigh|shin)(_ease\d)?_r$/).toFixed(0)}, в туловище ${handIn(b, 'r', /^(pelvis|spine|scapula)/).toFixed(0)} мм`); }
    return quiet(S, log, { rhythm, breath: tide([[0, ...OUT], [1.5, 0.15, 0.35], [3.6, ...OUT], [5, 0.1, 0.25], [6.6, ...OUT], [8, 0.35, 0.4], [rhythm.total, ...OUT]]), levels: { ...CORE, iliacus: 0, psoas_major: 0, rectus_femoris: 0, 'iliacus@r': 0.6, 'psoas_major@r': 0.6, 'rectus_femoris@r': 0.5, 'triceps@r': 0.2, 'latissimus_dorsi@r': 0.2 }, gear: () => [matGear(-0.1, { length: 1.74 })], limbs });
  },

  // Левая нога согнута, правая прямая поднимается до уровня её колена и медленно опускается
  'n100372': (fig, log) => {
    let leg = null;
    const S = still(fig, { legs: (b) => { fold(b, 'l', 0, STAND); if (leg) leg('r', 0); else air(b, 'r', { thigh: 0, shin: -4, x: 0.095, point: 6 }); } }, log), { b } = S, arms = alongside(b, F, {}, log);
    leg = straightLeg(b, { high: b.joint('shin_l').y }, log);
    const rhythm = tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.6 }]);
    return quiet(S, log, { rhythm, breath: BREATH, levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 0.9, 'vastus_medialis@r': 0.9, 'vastus_intermedius@r': 0.9, 'iliacus@r': 0.6, 'psoas_major@r': 0.6, rectus_abdominis: 0.5, transversus_abdominis: 0.45 }, gear: () => [matGear(-0.02, { length: 1.86 })], limbs: (u) => { fold(b, 'l', 0, STAND); leg('r', u); arms(); } });
  },

  // ---------- колени согнуты, работают руки и дыхание ----------
  // Обе прямые руки уходят за голову и возвращаются, нижние рёбра не поднимаются
  'n100381': (fig, log) => {
    const S = still(fig, { legs: bent }, log), arm = overhead(S.b), rhythm = tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]);
    return quiet(S, log, { rhythm, breath: BREATH, levels: { transversus_abdominis: 1, rectus_abdominis: 0.7, external_oblique: 0.6, internal_oblique: 0.6, serratus_anterior: 0.6, deltoid_anterior: 0.5, latissimus_dorsi: 0.35 }, gear: () => [matGear(-0.18, { length: 1.88 })], limbs: (u) => { for (const s of SIDES) { arm(s, u); fold(S.b, s, 0, STAND); } } });
  },

  // Руки согнуты под прямым углом и лежат на полу: предплечья и кисти скользят к голове, пока руки почти не выпрямятся
  'n100466': (fig, log) => {
    const S = still(fig, { legs: bent, want: { loin: -2, ribs: -1 } }, log), arms = slideArms(S.b, { from: [-6, 97], to: [70, 24] }, log), rhythm = tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.1 }]);
    return quiet(S, log, { rhythm, breath: BREATH, levels: { trapezius_lower: 1, trapezius_middle: 0.8, serratus_anterior: 0.8, infraspinatus: 0.6, teres_minor: 0.6, deltoid_lateral: 0.6, deltoid_anterior: 0.5, transversus_abdominis: 0.4 }, gear: () => [matGear(-0.22, { width: 1.2, length: 2 })], limbs: (u) => { arms(u); bent(S.b); } });
  },

  // Бёдра отвесно, голени лежат на сиденье стула: на вдохе расходятся рёбра, на долгом выдохе они опускаются
  'n100374': (fig, log) => {
    let feet = null;
    const lay = (b) => SIDES.map((s) => air(b, s, { thigh: 90, shin: 0, x: 0.095, point: 8, out: 0.05 })), legs = (b) => (feet ? SIDES.map((s) => b.legTo(s, feet[s])) : lay(b));
    const L = onBack(fig, { legs, shapes: [{ seat: -4, loin: 2, ribs: 1 }, { seat: -3, loin: -6, ribs: -2 }] }, log), { b } = L;
    L.trunk(0.5); lay(b);
    { const w = b.world(); feet = Object.fromEntries(SIDES.map((s) => { const m = w[b.id('foot_' + s)], o = spotOf(b, s, null, w); o.q.setFromRotationMatrix(m); return [s, { p: b.joint('foot_' + s, w), q: o.q, pole: V(sign(s) * 0.05, 1, -1) }]; })); }
    const arms = alongside(b, F, { out: 0.13, toe: 16, bend: 24, pole: V(-1, -0.3, -0.3) }, log), calf = b.patch('икры', /^shin/), top = round(b.gap(calf, Y, 0) + 0.009, 1e3), chair = { kind: 'shinchair', z: 0.115, top, width: 0.42, depth: 0.42 };
    for (const u of [0, 1]) { L.trunk(u); arms(); L.report(u); log(`голени лежат на высоте ${cm(b.gap(calf, Y, 0))} см, верх сиденья ${cm(top)}; колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}`); }
    const rhythm = tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 5 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 3.7 }]), FULL = [0.45, 1], EMPTY = [-0.3, -0.35];
    return quiet({ b, air: L.air }, log, { rhythm, breath: { touch: FULL, up: EMPTY, top: EMPTY, down: FULL }, levels: { intercostals: 1, transversus_abdominis: 0.8, internal_oblique: 0.6, external_oblique: 0.5 }, gear: () => [matGear(-0.52, { length: 1.26 }), chair], limbs: (u) => { L.trunk(u); arms(); } });
  },

  // Одна ладонь на груди, другая на животе: на вдохе поднимается только рука на животе
  'n100375': (fig, log) => {
    const L = onBack(fig, { legs: bent, shapes: [{ seat: -4, loin: 5, ribs: 1 }] }, log), { b } = L, FULL = [0.92, 0], EMPTY = [-0.2, 0];
    L.trunk(); L.air([0.2, 0]);
    Object.assign(b.arm.r, { protraction: 6, elevation: 0 }); Object.assign(b.arm.l, { protraction: 2, elevation: 6 });
    // рука на груди спокойна: кожа под ней поднимается вместе с животом чуть-чуть, а кисть — вдвое меньше
    const calm = (spot) => { const o = spot(); return () => { const now = spot(); return { p: o.p.clone().lerp(now.p, 0.5), q: o.q.clone().slerp(now.q, 0.5) }; }; };
    const hands = { r: onSkin(b, 'r', { up: 0.15, turn: 25, dir: [1, -0.05], thumb: { flexion: -4, abduction: 20 } }, log), l: calm(onSkin(b, 'l', { up: 0.355, turn: 36, dir: [1, 0.35], thumb: { flexion: -4, abduction: 16 } }, log)) };
    const put = Object.fromEntries(SIDES.map((s) => [s, laidArm(b, s, hands[s], {}, log)])), arms = (iters) => SIDES.map((s) => put[s](iters));
    const rhythm = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 4.6 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 3.4 }]);
    for (const a of [FULL, EMPTY]) { L.air(a); const r = arms(80); log(`воздух ${a}: ошибка ${r.map((x) => x.error.toFixed(1)).join(' и ')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' и ')}°; запястья ${SIDES.map((s) => xyz(b.joint('hand_' + s))).join(' | ')}, локти ${SIDES.map((s) => xyz(b.joint('forearm_' + s))).join(' | ')}; ${b.text('r')} | ${b.text('l')}`); skinReport(b, log, 'в теле'); }
    handsReport(b, log);
    return quiet({ b, air: L.air }, log, { rhythm, breath: { top: FULL, down: EMPTY, touch: EMPTY, up: FULL }, levels: { transversus_abdominis: 1, intercostals: 0.4, rectus_abdominis: 0.5, external_oblique: 0.4, internal_oblique: 0.5 }, gear: () => [matGear(-0.06, { length: 1.76 })], limbs: () => { L.trunk(); arms(); } });
  },

  // Затылок лежит, подбородок мягко втягивается, шея сзади вытягивается и ложится ближе к полу
  'n100379': (fig, log) => {
    const S = still(fig, { legs: bent, want: { loin: 6, ribs: 1 } }, log), { b } = S, arms = alongside(b, F, {}, log), chin = chinIn(b, {}, log);
    const rhythm = tempo([{ id: 'hold', dur: 4 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.6 }]);
    return quiet(S, log, { rhythm, breath: tide([[0, 0, 0.1], [1.7, 0.4, 0.4], [4, 0, 0.1], [5.7, 0.4, 0.4], [8, 0, 0.1]]), levels: { neck: 1, sternocleidomastoid: 0.5, splenius: 0.6, semispinalis_capitis: 0.6 }, gear: () => [matGear(-0.06, { length: 1.76 })], limbs: (u) => { chin(u); bent(b); arms(); } });
  },
};
