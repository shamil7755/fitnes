// Подъёмы ног и обратные скручивания: на коврике, на плоской и наклонной скамье, в Смите и в тренажёре.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { air, alongside, backOf, behindEars, lieDown, liftsText, matGear } from './lib/supine.mjs';
import { CLOSED, armTo, floorReport, leg, legDir } from './lib/pilates-supine.mjs';
import { armLine, evenly, glide, step } from './lib/pilates-roll.mjs';
import { glide as curve, cushion, rolling } from './lib/pilates2-mat.mjs';
import { F, fromTop, longHand, share, sum } from './lib/situps-floor.mjs';
import { dress } from './lib/hands.mjs';
import { root } from './lib/solve.mjs';
import { curling, handNow, lean, levelAt, onBench, reachTo, say } from './lib/crunches.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL } from './lib/elbow.mjs';
import { PAD, atCollarbones, headEdges, hipCurl, kneesToChest, lowThigh, onBall, onSlope, overShoulder, overheadHold, pair, slope, soleOver, together } from './lib/legraises.mjs';

const HIPS = { iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.3 };
const ABS = { rectus_abdominis: 1, external_oblique: 0.45, transversus_abdominis: 0.45, ...HIPS };
const report = (b, res, log) => { floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log); return res; };
/** Тело сгибается на мягком коврике и перекатывается по спине без скольжения: part — чем оно лежит. */
const bedOf = (b) => cushion(b, { part: b.patch('back', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), top: F, volume: 1e-5 });

export const moves = {
  // ---------- на коврике: грудь лежит ----------
  // «Столик»: одна нога опускается, не разгибая колена, пока носок не коснётся коврика; поясница прижата
  'n1285': (fig, log) => {
    const b = new Body(fig), foot = (a, k) => ({ thigh: a, shin: a - 90, x: 0.085, point: lerp(54, 36, k) });
    lieDown(b, F, () => pair(b, foot(90, 1)), { want: { loin: -4 } }, log);
    const low = lowThigh(b, (a) => pair(b, foot(a, 0)), -0.002, 42), rhythm = taking([{ id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.35 }], { first: 1 });
    pair(b, foot(90, 1));
    const arms = alongside(b, F, {}, log), now = (t) => rhythm.phases.find((p) => t % rhythm.total < p.to - 1e-9) ?? rhythm.phases.at(-1), u = (t, s) => (now(t).side === s ? rhythm.u(t, s) : 1);
    const pose = (_, t) => { for (const s of SIDES) { const k = u(t, s); air(b, s, foot(lerp(low, 90, k), k)); } return { r: arms() }; };
    for (const t of [0, 1, 2]) { pose(0, t); log(`${t} с: бедро внизу под ${low.toFixed(1)}°, колено ${b.leg.r.shin.flexion.toFixed(0)}°, носок ${cm(soleOver(b))} см от коврика; ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: ABS, gear: () => [matGear(-0.12, { length: 1.72 })] }), log);
  },

  // Ноги стоят отвесно, колени вместе: обе ноги рисуют маленький круг, спина лежит неподвижно
  'n1561': (fig, log) => {
    const b = new Body(fig), T = 2.8, legs = (a) => together(b, { up: 88 + 8 * Math.cos(a), side: 8 * Math.sin(a), knee: 9 });
    lieDown(b, F, () => legs(0), { want: { loin: -4 } }, log);
    const arms = alongside(b, F, {}, log), pose = (_, t) => { legs((2 * Math.PI * t) / T); return { r: arms() }; };
    for (const t of [0, T / 4, T / 2]) { pose(0, t); log(`${t.toFixed(1)} с: стопа ${say(b.joint('foot_r'))}, колено ${b.leg.r.shin.flexion.toFixed(0)}°; ${liftsText(b, F)}`); }
    const rhythm = { total: T, phases: [{ id: 'down', from: 0, to: T / 2 }, { id: 'up', from: T / 2, to: T }], u: () => 0 };
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...ABS, external_oblique: 0.6, internal_oblique: 0.5 }, gear: () => [matGear(-0.32, { length: 1.32 })] }), log);
  },

  // Прямые ноги рисуют перевёрнутую букву W: снизу сбоку — вверх с отрывом таза — вниз к середине — снова вверх — вниз к другому боку и обратно
  'n1322': (fig, log) => {
    const b = new Body(fig), WIDE = 27, LOW = 3, HIGH = 92, one = [{ id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.25 }, { id: 'down', dur: 1.6 }], T = one.reduce((s, p) => s + p.dur, 0), arch = tempo(one);
    const legs = (u, x = 0) => together(b, { up: lerp(LOW, HIGH, u), side: WIDE * x, knee: 4, close: [3.6, 2], point: 48 });
    const C = hipCurl(b, { legs, top: [12, 13, 12, 7, -2] }, log), STOPS = [1, 0, -1, 0, 1]; // 1 — справа от человека
    const at = (t) => { const i = Math.min(3, Math.floor(t / T + 1e-9)), k = t - i * T, u = arch.u(k), rise = arch.rising(k) || k < one[0].dur; return { u, x: rise ? lerp(STOPS[i], STOPS[i + 1], u / 2) : lerp(STOPS[i + 1], STOPS[i], u / 2) }; };
    const body = ({ u, x }) => { const r = 7 * x; b.roll = r; b.spine = { ...b.spine, side_bend: [-0.3, -0.27, -0.2, -0.13, -0.1].map((k) => k * r) }; C.put(step(u, 0.35, 1), u, x); };
    body({ u: 0, x: 0 });
    alongside(b, F, { out: 0.12 }, log);
    const palms = Object.fromEntries(SIDES.map((s) => [s, handNow(b, s)])), pose = (_, t) => { body(at(t % (4 * T))); return { r: SIDES.map((s) => reachTo(b, s, palms[s], V(-1, -0.25, 0))) }; }; // плечи чуть смещаются, ладони стоят
    for (const t of [0, 1.7, 3.6, 5.3, 7.1]) { const { r } = pose(0, t); log(`${t} с: стопы ${say(b.joint('foot_r'))} | ${say(b.joint('foot_l'))}, до коврика ${cm(soleOver(b))} см; ${liftsText(b, F)}; руки не достают ${r.map((x) => x.miss.toFixed(0))}, локти ${r.map((x) => x.bend.toFixed(0))}, скрутка ${r.map((x) => x.supination.toFixed(0))}`); }
    const rhythm = { total: 4 * T, phases: [0, 1, 2, 3].flatMap((i) => arch.phases.map((p) => ({ id: p.id, from: round(i * T + p.from), to: round(i * T + p.to) }))), u: () => 0 };
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...ABS, external_oblique: 0.6, internal_oblique: 0.5 }, gear: () => [matGear(0, { length: 1.8, width: 0.9 })] }), log);
  },

  // Колени к груди, ноги выпрямляются вверх, таз отрывается от коврика; обратно тем же путём
  'n98': (fig, log) => {
    const b = new Body(fig), thigh = curve([[0, -1.5], [0.22, 64], [0.42, 121], [0.7, 92], [1, 90]]), shin = curve([[0, -3], [0.2, -18], [0.42, 22], [0.7, 85], [1, 87]]), curl = curve([[0, 0], [0.26, 0.02], [0.44, 0.2], [0.7, 0.3], [1, 1]]);
    const legs = (w) => pair(b, { thigh: thigh(w), shin: shin(w), x: 0.062, point: lerp(48, 40, step(w, 0.1, 0.5)) }), C = hipCurl(b, { legs, top: [13, 14, 13, 8, -2] }, log);
    const rhythm = fromTop(0.6, 3.3, 0.35, 3), body = (w) => C.put(curl(w), w);
    body(0);
    const arms = alongside(b, F, {}, log), pose = (_, t) => { body(glide(share(rhythm, t), 0.18)); return { r: arms() }; };
    for (const w of [0, 0.2, 0.42, 0.7, 1]) { body(w); arms(); log(`путь ${w}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, стопа ${say(b.joint('foot_r'))}, до коврика ${cm(soleOver(b))} см; ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: ABS, gear: () => [matGear(0, { length: 1.86 })] }), log);
  },

  // Угол в коленях не меняется: стопы в пяти сантиметрах от коврика — колени над грудью, таз подкручен
  'n78': (fig, log) => {
    const b = new Body(fig), KNEE = 105, foot = (a, k) => ({ thigh: a, shin: a - KNEE, x: 0.07, point: lerp(39, 34, k) });
    let low = 54;
    const legs = (u) => pair(b, foot(lerp(low, 143, u), u)), C = hipCurl(b, { legs, top: [14, 15, 14, 9, -3] }, log);
    low = lowThigh(b, (a) => pair(b, foot(a, 0)), 0.05, low);
    const body = (u) => C.put(step(u, 0.25, 1), u);
    body(0);
    const arms = alongside(b, F, {}, log), pose = (u) => { body(u); return { r: arms() }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, колено в мире ${say(b.joint('shin_r'))}, стопы ${cm(soleOver(b))} см от коврика; ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(1, 2, 0.25, 1.5), pose, levels: ABS, gear: () => [matGear(-0.14, { length: 1.6 })] }), log);
  },

  // Прямые ноги сгибаются и идут к животу, голени всё время параллельны полу
  'n418': (fig, log) => {
    const b = new Body(fig), legs = (u) => pair(b, { thigh: lerp(1.5, 126, u), shin: 0, x: 0.062, point: lerp(48, 34, u) }), C = hipCurl(b, { legs, top: [14, 15, 14, 9, -3] }, log), body = (u) => C.put(0.4 * step(u, 0.45, 1), u);
    body(0);
    const arms = alongside(b, F, {}, log), pose = (u) => { body(u); return { r: arms() }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, ${say(b.joint('shin_r'))}, стопы ${cm(soleOver(b))} см от коврика; ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(1, 2, 0.3, 1.5), pose, levels: ABS, gear: () => [matGear(0, { length: 1.84 })] }), log);
  },

  // ---------- на коврике: корпус сгибается навстречу ногам ----------
  // Прямые ноги поднимаются на 40°, руки тянутся параллельно им, верх корпуса оторван от коврика
  'n366': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), LEGS = [-1, 40], bed = bedOf(b);
    dress(b, H);
    const legs = (u) => { leg(b, 'r', { dir: legDir('r', lerp(...LEGS, u), CLOSED.inward), bend: 3, pole: V(-0.09, 1, -lerp(0, 0.85, u)) }); b.mirror('r', ['leg']); };
    const low = lieDown(b, F, () => legs(0), {}, log), top = [9, 9, 8, 6, 4], more = [2, 3, 4, 5, 5], neck = curve([[0, 0], [0.25, 7], [0.7, 6], [1, 4]]);
    const set = (u, pitch) => {
      b.pitch = pitch; b.shift.set(0, 0, 0);
      const lead = Math.min(1, u * 1.6);
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, top[i], lead) + more[i] * Math.sin(Math.PI * u)) }; b.neck = { flexion: low.neck.map((v) => lerp(v, 0, lead) + neck(u)) };
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: lerp(10, 0, u), protraction: lerp(0, 9, u) });
      legs(u);
    };
    const high = -60, pitch = (u) => lerp(low.pitch, high, u ** 1.5);
    const z = rolling(b, bed, (k) => set(k, pitch(k))), z0 = (set(0, pitch(0)), b.hips().z);
    const body = (u) => { set(u, pitch(u)); b.shift.z = z(u) - z0; return bed.settle(); };
    const arms = (u, iters) => { const { dir, back, pole } = armLine(lerp(186, LEGS[1] + 4, u), lerp(4, 1, u)), sh = b.joint('upper_arm_r'), r = armTo(b, 'r', { p: sh.addScaledVector(dir, 0.508), q: H.turn(back, dir), pole }, { iters }); b.mirror('r', ['arm']); return r; };
    body(1); b.aimAt('r', b.joint('upper_arm_r').addScaledVector(armLine(LEGS[1], 0).dir, 0.5), V(-1, 0, 0), -90); arms(1, 150);
    const pose = (u) => { body(u); return arms(u, 50); };
    for (const u of [1, 0.5, 0]) { const r = pose(u), w = b.world(); log(`u ${u}: таз ${(b.pitch + 90).toFixed(0)}°, грудь ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, ${liftsText(b, F)}; таз z ${cm(b.hips(w).z)}, кисть ${say(b.joint('hand_r', w))}, колено ${say(b.joint('shin_r', w))}, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(0.5, 2.2, 0.3, 1.6), pose, levels: { ...ABS, external_oblique: 0.5 }, gear: () => [matGear(-0.16, { length: 2.2 })] }), log);
  },

  // Из прямой линии тело сворачивается: колени к груди, таз и плечи отрываются, руки идут вперёд вдоль голеней
  'n179': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), bed = bedOf(b), TOP = [13, 14, 14, 12, 8], thigh = curve([[0, -1.5], [0.35, 48], [1, 132]]), shin = curve([[0, -3], [0.3, -14], [1, 26]]);
    dress(b, H);
    const legs = (u) => pair(b, { thigh: thigh(u), shin: shin(u), x: lerp(0.055, 0.075, u), point: lerp(48, 38, u) });
    const low = lieDown(b, F, () => legs(0), {}, log), neck = curve([[0, 0], [0.3, 6], [1, 7]]);
    const set = (u, pitch) => {
      b.pitch = pitch; b.shift.set(0, 0, 0);
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, TOP[i], step(u, 0, [1, 0.95, 0.85, 0.75, 0.7][i]))) }; b.neck = { flexion: low.neck.map((v) => lerp(v, 0, u) + neck(u)) };
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: lerp(10, 0, u), protraction: lerp(0, 10, u) });
      legs(u);
    };
    const high = root((p) => { set(1, p); return (b.com().z - bed.press().z) * 100; }, -115, -114, 0.02), pitch = (u) => lerp(low.pitch, high, step(u, 0, 1));
    const z = rolling(b, bed, (k) => set(k, pitch(k))), z0 = (set(0, pitch(0)), b.hips().z);
    const body = (u) => { set(u, pitch(u)); b.shift.z = z(u) - z0; return bed.settle(); };
    const arms = (u, iters) => { const { dir, back, pole } = armLine(lerp(186, 36, u), lerp(4, 3, u)), sh = b.joint('upper_arm_r'), r = armTo(b, 'r', { p: sh.addScaledVector(dir, 0.506), q: H.turn(back, dir), pole }, { iters }); b.mirror('r', ['arm']); return r; };
    body(1); b.aimAt('r', b.joint('upper_arm_r').addScaledVector(armLine(36, 0).dir, 0.5), V(-1, 0, 0), -90); arms(1, 150);
    const pose = (u) => { body(u); return arms(u, 50); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u), w = b.world(); log(`u ${u}: таз ${(b.pitch + 90).toFixed(0)}°, грудь ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, ${liftsText(b, F)}; таз z ${cm(b.hips(w).z)}, кисть ${say(b.joint('hand_r', w))}, стопа ${say(b.joint('foot_r', w))}, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(0.7, 2.3, 0.35, 1.8), pose, levels: { ...ABS, external_oblique: 0.5 }, gear: () => [matGear(-0.16, { length: 2.2 })] }), log);
  },

  // Пятки лежат на мяче, носки чуть внутрь; поясница прижата, плечи поднимаются сантиметров на десять
  'n188': (fig, log) => {
    const b = new Body(fig), BALL = { r: 0.275, flat: 0.012 }, L = onBall(b, { ...BALL, leg: { thigh: 97, x: 0.055, point: 16, yaw: -17, out: 0.02 }, ahead: 0.03 }, log);
    const c = curling(b, { legs: () => L.put(), top: { spine: [6, 8, 11, 12, 10], neck: [5, 5, 4] }, want: { loin: -4 } }, log);
    c.put(0);
    const at = L.pin(), hands = behindEars(b, { elbow: V(-1, 0.1, 0) }, log), sh0 = (c.put(0), b.joint('upper_arm_r').y);
    const pose = (u) => { c.put(u); const [r] = hands.put(['r']); b.mirror('r', ['arm']); return { r }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, плечи выше на ${cm(b.joint('upper_arm_r').y - sh0)} см, кисть мимо ${r.off.toFixed(2)} мм, довёрнута на ${r.tilt.toFixed(0)}°; ${liftsText(b, F)}`); }
    const ball = () => [0, round(at.y), round(at.z), 0];
    return report(b, cycle(b, log, { rhythm: fromTop(1, 1.9, 0.3, 1.3), pose: (u) => ({ ...pose(u), tracks: { ball: ball() } }), levels: { rectus_abdominis: 1, external_oblique: 0.45 }, gear: () => [matGear(-0.365, { length: 1.22 }), { kind: 'ball', ...BALL }] }), log);
  },

  // ---------- на скамье ----------
  // Таз у края плоской скамьи, руки держат её края у головы: прямые ноги за краем сгибаются, колени идут к груди
  'n273': (fig, log) => flat(fig, log, { legs: (u) => ({ thigh: lerp(1.5, 128, u), shin: lerp(-1.5, 4, u) - 22 * Math.sin(Math.PI * u), x: 0.06, point: lerp(48, 32, u) }), curl: (u) => 0.45 * step(u, 0.45, 1), rhythm: fromTop(1, 2, 0.3, 1.5), hands: (b, S) => headEdges(b, S, log) }),

  // То же положение, ладони под ягодицами: почти прямые ноги поднимаются от края скамьи до отвеса
  'n274': (fig, log) => flat(fig, log, { legs: (u) => ({ thigh: lerp(3, 92, u), shin: lerp(-3, 85, u), x: 0.062, point: 48 }), curl: (u) => 0.12 * step(u, 0.4, 1), rhythm: fromTop(1, 2.1, 0.3, 1.6), want: { ...PAD.want, seat: 10 }, hands: (b, S) => alongside(b, S.top - 0.006, { out: -0.09, bend: 60, toe: -24 }, log) }),

  // Скамья головой вверх, кисти на рукояти за головой: вытянутые вдоль пола ноги подтягиваются, таз отрывается, колени касаются груди
  'n204': (fig, log) => {
    let high = 150; // угол бедра наверху: колени как раз достают до груди
    const legs = (u) => ({ thigh: lerp(28, high, u), shin: lerp(20, 50, u) - 14 * Math.sin(Math.PI * u), x: 0.05, point: lerp(46, 36, u), out: 0.04 });
    return incline(fig, log, { tilt: 24, legs, top: [14, 15, 14, 10, 0], curl: (u) => step(u, 0.3, 1), rhythm: fromTop(1, 2.1, 0.3, 1.5), levels: ABS, fit: (put, b) => { const far = (a) => { high = a; put(1); return kneesToChest(b) + 1; }; while (far(high) > 12 && high < 178) high += 3; high = root(far, high, high + 1, 0.3, 12); far(high); log(`колени у груди: бедро под ${high.toFixed(1)}° к скамье, до груди ${kneesToChest(b).toFixed(1)} мм`); } });
  },

  // Скамья головой вверх: прямые ноги чуть выше подушки поднимаются к потолку, спина прижата
  'n1552': (fig, log) => incline(fig, log, { tilt: 32, legs: (u) => ({ thigh: lerp(13, 107, u), shin: lerp(9, 104, u), x: 0.055, point: 48 }), top: [14, 15, 14, 9, -3], curl: (u) => 0.16 * step(u, 0.35, 1), rhythm: fromTop(0.8, 2.2, 0.3, 1.6), levels: ABS }),

  // На скамье лежат только голова и верх спины: всё тело прямое, как доска, опускается почти до скамьи и поднимается
  'n1279': (fig, log) => {
    const r = 0.0165, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), TOP = 0.45, BAR = [0.07, 0.045, 0.13], LOW = 20, HIGH = 64;
    const back = cushion(b, { part: b.patch('upper back', /^(spine_0[2345]|scapula|clavicle|neck)/, (p, n) => p[1] > 1.12 && Math.abs(p[0]) < 0.15 && n[2] < 0.6), top: 0, volume: 4e-5 }), nape = b.patch('skull', /^(head|neck_02)/, (p, n) => n[2] < 0.1);
    let neck = 12;
    // line — под каким углом к скамье всё тело от плеч до стоп; чем оно выше, тем сильнее скруглён самый верх спины и согнута шея
    const set = (line) => {
      b.spine = { flexion: [0, 0, 0.02, 0.06, 0.09].map((k) => k * line) }; b.pitch = -90 - line - 0.05 * line; b.shift.set(0, 0, 0);
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: -1.5 }, shin: { flexion: 2 }, foot: { dorsiflexion: -40 }, toes: {} };
    };
    const at = (k) => lerp(LOW, HIGH, k), rest = () => { back.settle(); neck = root((x) => { b.neck.flexion = x; return (b.gap(nape, Y, 0) + 0.004) * 100; }, neck, neck + 1, 1e-3); };
    const roll = rolling(b, back, (k) => { b.neck = { flexion: 0.3 * at(k) }; set(at(k)); }, 120), z0 = (set(at(0)), rest(), -b.joint('head').z);
    const body = (k) => { set(at(k)); rest(); b.shift.z = z0 + roll(k); };
    body(0);
    const up = round(0.2 - b.joint('head').z, 1e3), hold = overheadHold(b, { bar: BAR, end: up }, log), S = { tilt: 0, top: TOP }, grip = onSlope(hold.p, S);
    const pose = (u) => { body(u); const e = hold.put(); slope(b, S); return { r: e, at: { r: grip } }; };
    for (const u of [0, 0.5, 1]) { const { r: e } = pose(u), w = b.world(), f = b.joint('foot_r', w), h = b.joint('upper_arm_r', w); log(`u ${u}: тело под ${(Math.atan2(f.y - h.y, f.z - h.z) * 57.3).toFixed(0)}°, шея ${(b.neck.flexion * 3).toFixed(0)}°, голова ${say(b.joint('head', w))}, плечо ${say(h)}, таз ${say(b.hips(w))}, стопа ${say(f)}, рука: ошибка ${e.error.toFixed(1)}, ${b.text()}; ${liftsText(b, TOP)}`); }
    const rhythm = tempo([{ id: 'touch', dur: 0.7 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.3 }, { id: 'down', dur: 2.6 }]);
    return cycle(b, log, { rhythm, pose, levels: { ...ABS, external_oblique: 0.6, transversus_abdominis: 0.6, latissimus_dorsi: 0.5, lower_back: 0.3, gluteal: 0.3 }, gear: () => [{ kind: 'absbench', top: TOP, z: 0, tilt: 0, up, low: 0.95, width: 0.3, thick: 0.07, grip: [...BAR, r] }] });
  },

  // Скамья вниз головой, рукояти резины у ключиц, трубка идёт через плечи к основанию скамьи: корпус садится, руки не двигаются
  'n859': (fig, log) => {
    const slant = 8, hold = { ...gripFor(fig, KNURL, slant, log), slant }, b = new Body(fig, hold), R = 0.0062;
    atCollarbones(b, hold, {}, log);
    const S = onBench(b, { top: { pitch: -8, spine: [3, 4, 5, 5, 4], neck: [3, 3, 3] } }, log), to = levelAt(b, S.body, 89), rhythm = fromTop(1, 2.4, 0.3, 1.8), a = rad(S.G.tilt);
    // резина проходит под задней поперечиной скамьи
    const rear = S.G.z - S.G.length * 0.6 * Math.cos(a) + (S.G.thick + 0.042) * Math.sin(a) - 0.1, foot = [0.011, round(rear - 0.034)], tube = overShoulder(b, { foot, r: R });
    const way = evenly((x) => { S.body(to * x); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')]]; }, { ease: 0.4 }), long = [], pose = (_, t) => { const r = S.body(to * way(share(rhythm, t))), l = tube(); long.push(l.len); return { r, tracks: l.tracks }; };
    for (const t of [0, 1.2, 2.3, 3.5]) { pose(0, t); const l = tube(); log(`${t} с: корпус под ${lean(b).toFixed(0)}° к полу, резина ${cm(l.len)} см, x ${cm(l.x)}, у кулака и плеча ${l.way.slice(0, 3).map((q) => q.map(cm).join(':')).join(' ')}, сходит ${l.way.slice(-2).map((q) => q.map(cm).join(':')).join(' ')}`); }
    const res = cycle(b, log, { rhythm, pose, grips: 'r', levels: { ...ABS, ...HIPS }, gear: () => [S.G, { kind: 'benchtube', x: round(-b.hand('r').hold.x), foot, r: R, grip: KNURL, rest: round((Math.min(...long) - b.hand('r').hold.x) / 1.04) }] });
    log(`резина натянута в 1.04–${((Math.max(...long) + res.extra.gear[1].x) / res.extra.gear[1].rest).toFixed(2)} раза, в покое ${cm(res.extra.gear[1].rest * 2)} см`);
    return res;
  },
};

/** Плоская скамья: таз лежит у её края, ноги за краем. legs(u) — ноги для air, curl(u) — насколько подкручен таз, hands(b, скамья) — поставить руки, возвращает put(). */
function flat(fig, log, { legs, curl, rhythm, want = PAD.want, hands }) {
  const b = new Body(fig), S = { top: 0.45, width: 0.29, thick: 0.06, length: 1.2 }, EDGE = 0.06, C = hipCurl(b, { floor: S.top, legs: (u) => pair(b, legs(u)), top: [14, 15, 14, 9, -3], sink: PAD.sink, want }, log), body = (u) => C.put(curl(u), u);
  body(0);
  const arms = hands(b, S), pose = (u) => { body(u); return { r: arms() }; };
  for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, ${say(b.joint('shin_r'))}, стопа ${say(b.joint('foot_r'))}; ${liftsText(b, S.top)}; руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
  return cycle(b, log, { rhythm, pose, levels: ABS, gear: () => [{ kind: 'bench', ...S, from: round(EDGE - S.length), alone: true }] });
}
/** Наклонная скамья головой вверх с рукоятью за головой. legs(u) — ноги для air, углы от подушки; fit(put, b) — подогнать верхнее положение. */
function incline(fig, log, { tilt, legs, top, curl, rhythm, levels, fit }) {
  const r = 0.0165, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), S = { tilt, top: 0.55 }, BAR = [0.07, 0.045, 0.13];
  const C = hipCurl(b, { floor: 0, legs: (u) => pair(b, legs(u)), top, ...PAD }, log), body = (u) => C.put(curl(u), u);
  fit?.(body, b);
  body(0);
  const up = round(0.2 - b.joint('head').z, 1e3), hold = overheadHold(b, { bar: BAR, end: up }, log), grip = onSlope(hold.p, S);
  const pose = (u) => { body(u); const r = hold.put(); slope(b, S); return { r, at: { r: grip } }; };
  for (const u of [0, 0.5, 1]) { const { r } = pose(u), w = b.world(); log(`u ${u}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, ${say(b.joint('shin_r', w))}, стопа ${say(b.joint('foot_r', w))}, таз ${say(b.hips(w))}, плечо ${say(b.joint('upper_arm_r', w))}, локоть ${say(b.joint('forearm_r', w))}, рука: ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
  return cycle(b, log, { rhythm, pose, levels, gear: () => [{ kind: 'absbench', top: S.top, z: 0, tilt, up, low: 0.15, width: 0.3, thick: 0.07, grip: [...BAR, r] }] });
}
