// Барре: плие и релеве у станка, пассе, фондю, выпад, перегибы корпуса и планка. Общее тело — lib/barre1.mjs и lib/barre2.mjs.
import { V, lerp, rad, s5 } from './lib/kit.mjs';
import { X } from './lib/body.mjs';
import { curve, loop } from './lib/jumps-air.mjs';
import { course } from './lib/lunge-kit.mjs';
import { AtBarre, FIRST, HIGH, SECOND, dir, soft, spot } from './lib/barre1.mjs';
import { Centre, FRONT, LOW, Lunge, OPEN, Plie, blend, lightly, port } from './lib/barre2.mjs';
import { kneeOut } from './lib/barre2-plank.mjs';
import { Plank, clock, film, onElbows, swap, under } from './lib/matplank.mjs';
import { mat } from './lib/pushups.mjs';

/** Доля пути внутри отрезка: разгон и торможение без рывков. */
const ease = (x) => s5(Math.min(1, Math.max(0, x)));
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** Мышцы одной ноги: q — перед бедра, f — сгибатели бедра, g — большая ягодичная, m — средняя, h — зад бедра, a — внутренняя сторона, c — икра. */
const leg = (s, { q = 0, f = 0, g = 0, m = 0, h = 0, a = 0, c = 0 }) => Object.fromEntries(Object.entries({ quadriceps: q, iliacus: f, psoas_major: f, gluteus_maximus: g, gluteus_medius: m, hamstring: h, abductors: a, calves: c, soleus: c * 0.8 }).filter(([, v]) => v).map(([k, v]) => [`${k}@${s}`, v]));
const PLIE = { quadriceps: 1, gluteus_maximus: 0.9, gluteus_medius: 0.6, abductors: 0.9, hamstring: 0.3 };
const breath = (t, T) => (1 - Math.cos((2 * Math.PI * t) / T)) / 2;
/** Рука во второй позиции: на вдохе чуть приподнимается. */
const second = (air = 0) => ({ ...SECOND, u: dir(75 + 1.6 * air, 87), protraction: 2 + air });

/**
 * Глубокое плие боком к станку: вниз — медленно, рука опускается вместе с телом и через перёд возвращается в сторону.
 * low — высота таза внизу, wide — куда смотрят колени внизу, °; most — насколько сгибается голеностоп, пока пятка стоит (null — она стоит всё время).
 */
function deep(fig, log, { place, wide = place.yaw, hold, low, most = null, times: [touch, up, top, down] = [0.4, 2.8, 0.5, 3], levels }) {
  const d = new Plie(fig, log, { place, hold }), { b } = d, rhythm = course([{ id: 'touch', dur: touch }, { id: 'up', dur: up }, { id: 'top', dur: top }, { id: 'down', dur: down }]), T = rhythm.total;
  const hand = port([[touch / 2, LOW], [touch + up * 0.47, FRONT], [touch + up * 0.98, OPEN], [touch + up + top + down * 0.1, OPEN]], T);
  const body = (t) => { d.body({ pitch: 0.5, neck: 0.5 }); d.arm(hand(t)); };
  body(touch + up);
  const high = d.sit({ knee: 3 }).y, heel = most ? d.heels({ low, high, most }) : () => 0;
  const pose = (u, t) => { body(t); const y = lerp(low, high, u), r = d.sit({ y, heel: heel(y), out: lerp(wide, place.yaw, soft(u)) }); r.hand = d.rest(30); return r; };
  for (const u of [1, 0.75, 0.5, 0.25, 0]) d.say2(`${u}`, pose(u, touch + up * u));
  log(`станок: ошибка ${pose(0, 0).hand.error.toFixed(2)}, ${b.text('l')}; наверху ${pose(1, touch + up).hand.error.toFixed(2)}, ${b.text('l')}`);
  const at = (t) => { const { id, x } = rhythm.find(t); return id === 'touch' ? 0 : id === 'top' ? 1 : id === 'up' ? ease(x) : 1 - ease(x); };
  return loop(b, log, { rhythm, fps: 15, levels, pose: (t) => { pose(at(t), t); return { at: { l: d.hold } }; }, gear: () => [d.gear()] });
}

export const moves = {
  // Пятки вместе: стоят на полу почти до самого низа, отрываются в глубине и первыми опускаются на пути вверх
  'n100711': (fig, log) => deep(fig, log, { place: { x: 0.05, z: -0.03, yaw: 50 }, hold: V(0.5, HIGH, 0.16), low: 0.47, most: 39, levels: { ...PLIE, calves: 0.45, soleus: 0.45 } }),
  // Стопы шире плеч: пятки всё время на полу, бёдра почти до горизонтали
  'n100532': (fig, log) => deep(fig, log, { place: { x: 0.36, z: -0.03, yaw: 50 }, wide: 74, hold: V(0.6, HIGH, 0.12), low: 0.48, levels: { ...PLIE, hamstring: 0.45 } }),

  // Широкая стойка, ноги прямые: подъём на полупальцы и медленное опускание
  'n100710': (fig, log) => {
    const place = { x: 0.32, z: -0.05, yaw: 48 }, top = 37, d = new Plie(fig, log, { place, hold: V(0.56, HIGH, 0.14), high: 0.004 }), { b } = d;
    const rhythm = course([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.15 }]), T = rhythm.total;
    const pose = (u, t) => { d.body({ pitch: 0.5, neck: 0.5 }); d.arm(second(breath(t, T))); const r = d.sit({ knee: 3, heel: top * u }); r.hand = d.rest(30); return r; };
    for (const u of [0, 0.5, 1]) d.say2(`${u}`, pose(u, 0));
    return loop(b, log, { rhythm, fps: 15, levels: { calves: 1, soleus: 0.8, abductors: 0.8, gluteus_medius: 0.45, gluteus_maximus: 0.4 }, pose: (t) => { const { id, x } = rhythm.find(t); pose(id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(x) : 1 - ease(x), t); return { at: { l: d.hold } }; }, gear: () => [d.gear()] });
  },

  // Лицом к опоре: присед с пятками вместе, внизу — четыре мелкие пульсации
  'n90083': (fig, log) => {
    const place = { x: 0.05, z: -0.03, yaw: 50 }, d = new Plie(fig, log, { place, both: true, mid: 0, hold: V(0.19, HIGH, 0.39) }), { b } = d, N = 4, one = 0.56, low = 0.725, small = 0.038;
    const rhythm = course([{ id: 'pulse', dur: N * one }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1.45 }]), T = rhythm.total;
    const body = () => { d.body({ pitch: 1, neck: 0.5 }); };
    body();
    const high = d.sit({ knee: 3 }).y, push = (small / 2) * (2 * Math.PI / one) ** 2, turn = 0.6, from = N * one, to = from + 1.35;
    // пульсации — ровная волна; у первой и последней низ мягче: из него тело поднимается до конца и в него приходит
    const wave = Array.from({ length: 2 * N + 1 }, (_, i) => [i * one / 2, i % 2 ? low + small : low, 0, i % 2 ? -push : i && i < 2 * N ? push : turn]), y = curve([...wave, [to, high, 0, 0], [to + 0.35, high, 0, 0], [T, low, 0, turn]]);
    const pose = (t) => { body(); const r = d.sit({ y: y(t) }); r.hand = d.rest(30); return r; };
    for (const t of [0, one / 2, to]) d.say2(`${t.toFixed(2)} с`, pose(t));
    log(`станок: ошибка ${pose(0).hand.error.toFixed(2)}, ${b.text('l')}; наверху ${pose(to).hand.error.toFixed(2)}, ${b.text('l')}`);
    return loop(b, log, { rhythm, fps: 20, levels: { quadriceps: 1, gluteus_maximus: 0.6, gluteus_medius: 0.5, abductors: 0.6, calves: 0.15, soleus: 0.15 }, pose: (t) => { pose(t); return { at: { l: d.at('l'), r: d.at('r') } }; }, gear: () => [d.gear()] });
  },

  // Носок скользит по опорной ноге к колену, пока поднимается опорная пятка; у колена — равновесие на полупальцах
  'n100538': (fig, log) => {
    const RISE = 42, KEEP = 3.4, d = new AtBarre(fig, log, { hold: V(0.53, HIGH, 0.2) }), { b } = d, flat = [0.085, b.arch(FIRST) + 0.02], ball = [FIRST.x + 0.092, FIRST.z + 0.105]; // над основанием большого пальца
    const rhythm = course([{ id: 'hold', dur: KEEP }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.2 }]), T = rhythm.total, hand = port([[0, FRONT], [KEEP, FRONT], [KEEP + 2.1, OPEN], [KEEP + 2.8, OPEN]], T);
    const away = V(-Math.sin(rad(44)), 0, Math.cos(rad(44)));
    let start;
    const put = (q, air, t, work) => {
      const k = soft(q), h = RISE * ease((q - 0.2) / 0.72); // сначала тело переходит на опорную ногу, потом отрываются носок и пятка
      d.body({ pitch: 0.5 - 0.4 * air + 0.35 * Math.sin((4 * Math.PI * t) / KEEP) * (t < KEEP ? 1 : 0), roll: 2 * k, spine: { flexion: [0, -0.1, -0.3, -0.5, -0.3].map((v) => v * air), side_bend: [1.2 * k, 0.8 * k, 0, -0.8 * k, -0.8 * k] }, neck: 0.5 });
      const a = hand(t); a.u.applyAxisAngle(X, rad(-1.6 * air)); d.arm(a);
      const r = d.stand({ heel: h, over: mix(flat, ball, ease((q - 0.06) / 0.34)), share: 0.95 * ease(q / 0.32), work });
      r.hand = d.rest(30);
      return r;
    };
    put(0, 0, 0, () => { const r = d.brush({ to: [0, 0], s: 0 }); start = d.tipNow(); return r; });
    // носок: из первой позиции по дуге к лодыжке и вверх по голени к колену; всё это поднимается вместе с опорной пяткой
    const drawn = (q, gap, air = 0, t = KEEP + 2) => put(q, air, t, () => {
      const up = b.joint('foot_l').y, y = lerp(start.y, up + 0.392, ease((q - 0.12) / 0.88)), n = d.beside(Math.max(y, up + 0.03), 0), w = soft((q - 0.08) / 0.5), out = rad(lerp(48, 80, soft((q - 0.08) * 1.3)));
      return d.toeTo(V(lerp(start.x, n.x, w), y, lerp(start.z, n.z, w)).addScaledVector(away, gap), { pole: V(-Math.sin(out), 0, Math.cos(out)), k: soft((q - 0.06) * 2) });
    });
    const gap = lightly(d, drawn, [0.22, 0.29, 0.36, 0.44, 0.52, 0.6, 0.7, 0.8, 1], { from: 0.12 }), pose = (q, air, t) => drawn(q, gap(q), air, t);
    for (const q of [0, 0.2, 0.4, 0.6, 0.8, 1]) d.say(`${q}`, pose(q));
    return loop(b, log, {
      rhythm, fps: 20, levels: { ...leg('l', { c: 1, q: 0.8, g: 0.5, m: 0.5 }), ...leg('r', { m: 0.4, f: 0.35, q: 0.3 }) }, gear: () => [d.gear()],
      pose: (t) => { const { id, x } = rhythm.find(t); pose(id === 'hold' ? 1 : id === 'touch' ? 0 : id === 'up' ? x : 1 - x, id === 'hold' ? (1 - Math.cos(4 * Math.PI * x)) / 2 : 0, t); return { at: { l: d.hold } }; },
    });
  },

  // Обе ноги сгибаются вместе, рабочая стопа — у щиколотки; потом обе вместе выпрямляются, рабочая — вперёд
  'n100544': (fig, log) => {
    const d = new AtBarre(fig, log, { hold: V(0.5, HIGH, 0.18) }), { b } = d, over = [0.095, b.arch(FIRST) + 0.02], DEEP = 56, UP = 47, az = -8, turn = 50;
    const rhythm = course([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.75 }, { id: 'top', dur: 0.55 }, { id: 'down', dur: 1.75 }]), T = rhythm.total, hand = port([[0.17, FRONT], [0.35 + 1.75 * 0.96, OPEN], [0.35 + 1.75 + 0.55 + 0.1, OPEN]], T);
    const put = (u, t, work) => { d.body({ pitch: 0.5, pelvis: -2 * u, spine: [0.6, 0.5, 0.4, 0.3, 0.2].map((v) => v * u), neck: 0.5 }); d.arm(hand(t)); const r = d.stand({ knee: lerp(DEEP, 3, u), over, share: 0.9, work }); r.hand = d.rest(30); return r; };
    const ankle = (q, gap) => put(0, 0, () => d.toeTo(d.beside(0.13, gap), { pole: V(-Math.sin(rad(70)), 0, Math.cos(rad(70))) })), low = ankle(0, lightly(d, ankle, [0], { gap: 0.004 })()), from = { knee: low.w.knee, ...d.read() };
    d.say('стопа у щиколотки', low);
    // бедро поднимается раньше, чем разгибается колено: носок от щиколотки сразу идёт вперёд и вверх, а не к полу
    const pose = (u, t = 0) => put(u, t, () => d.brush({ to: mix(from.to, spot(UP, az), u ** 0.62), knee: lerp(from.knee, 3, u ** 1.35), turn: lerp(from.turn, turn, ease((u - 0.1) / 0.9)), s: 1 }));
    for (const u of [0, 0.25, 0.5, 0.75, 1]) d.say(`${u}`, pose(u));
    return loop(b, log, {
      rhythm, fps: 20, levels: { ...leg('l', { q: 1, g: 0.8, m: 0.5, c: 0.2 }), ...leg('r', { q: 0.8, f: 0.45, g: 0.4 }) }, gear: () => [d.gear()],
      pose: (t) => { const { id, x } = rhythm.find(t); pose(id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(x) : 1 - ease(x), t); return { at: { l: d.hold } }; },
    });
  },

  // Широкий выпад, задняя пятка поднята: тело мелко ходит вверх и вниз на 4 см
  'n100546': (fig, log) => {
    const d = new Lunge(fig, log, { hold: V(0.5, HIGH, 0.18), front: { x: 0.1, z: 0.4, yaw: 6 }, rear: { x: 0.095, z: -0.66, yaw: 3 }, heel: 50 }), { b } = d, one = 0.95, N = 4, LOW_Y = 0.55, SMALL = 0.042;
    const rhythm = course(Array.from({ length: N }, () => [{ id: 'up', dur: one / 2 }, { id: 'down', dur: one / 2 }]).flat()), T = rhythm.total;
    const pose = (y, t) => { d.body({ pitch: 2, neck: 0 }); d.arm(second(breath(t, T))); const r = d.drop({ y }); r.hand = d.rest(30); return r; };
    for (const y of [LOW_Y, LOW_Y + SMALL]) { const r = pose(y, 0), j = (n) => b.joint(n).toArray().map((v) => (v * 100).toFixed(1)).join(' '); log(`таз ${(y * 100).toFixed(1)}: переднее колено ${r.w.knee.toFixed(0)}° (${j('shin_r')}, стопа ${j('foot_r')}), заднее ${r.l.knee.toFixed(0)}° (${j('shin_l')}, стопа ${j('foot_l')}), таз ${j('pelvis')}, станок: ошибка ${r.hand.error.toFixed(2)}, не достаёт ${r.w.miss.toFixed(0)} ${r.l.miss.toFixed(0)}`); }
    return loop(b, log, { rhythm, fps: 20, levels: { ...leg('r', { q: 1, g: 0.9, h: 0.45, m: 0.5 }), ...leg('l', { q: 0.7, g: 0.4, c: 0.15 }) }, pose: (t) => { pose(LOW_Y + SMALL * breath(t, one), t); return { at: { l: d.hold } }; }, gear: () => [d.gear()] });
  },

  // Без опоры: наклон вперёд с длинной спиной, подъём, руки раскрываются — и мягкий прогиб назад; голова идёт за рукой
  'n100547': (fig, log) => {
    const c = new Centre(fig, log), { b } = c, times = { back: 0.5, up: 1.7, fold: 2.2, low: 0.4, lift: 2.3, open: 2 }, rhythm = course(Object.entries(times).map(([id, dur]) => ({ id, dur }))), T = rhythm.total, at = Object.fromEntries(rhythm.phases.map((p) => [p.id, p.from]));
    const ROUND = { ...FRONT, out: 46 }, DOWN = { ...FRONT, up: 84, out: 32, bend: 54 }, WIDE = { up: 90, out: 93, m: [0.2, 0.4, 1], bend: 20, twist: 80, hand: 0, protraction: -4, elevation: 1 };
    const arch = curve([[0.25, 1], [at.fold + 0.25, 0], [at.open - 0.25, 0], [T - 0.15, 1]], T), fold = curve([[at.fold - 0.35, 0], [at.low, 1], [at.lift, 1], [at.open, 0]], T), open = curve([[0.2, 1], [at.fold - 0.2, 0], [at.open - 0.55, 0], [T - 0.55, 1]], T), look = curve([[0.1, 1], [at.fold - 0.1, 0], [at.open - 0.3, 0], [T - 0.4, 1]], T);
    const pose = (t) => {
      const f = fold(t), a = arch(t), o = open(t), n = look(t);
      return c.set({ pitch: 86 * f - 5 * a, spine: [-4, -6.5, -8, -8, -6].map((v, i) => v * a + [0.5, 0.5, 0, -0.5, -0.5][i] * f), neck: { flexion: -4.5 * a - 2 * f, rotation: 8 * n }, arm: blend(blend(ROUND, DOWN, f), WIDE, o) });
    };
    for (const [n, t] of [['прогиб', 0.2], ['прямо', at.fold], ['наклон', at.low + 0.2], ['подъём', at.lift + 1.2]]) { const r = pose(t), p = (j) => b.joint(j).toArray().map((v) => (v * 100).toFixed(0)).join(' '); log(`${n}: таз ${p('pelvis')}, голова ${p('head')}, кисть ${p('hand_r')}, колено ${r.w.knee.toFixed(0)}°, не достаёт ${r.w.miss.toFixed(1)}, центр тяжести ${(b.com().z * 100).toFixed(1)}`); }
    return loop(b, log, { rhythm, fps: 15, levels: { lower_back: 1, abs: 0.8, obliques: 0.3, hamstring: 0.5, gluteus_maximus: 0.5 }, pose: (t) => { pose(t); return {}; }, gear: () => [] });
  },

  // На предплечьях: колено выносится наружу к локтю той же стороны, таз остаётся на уровне плеч; потом другое
  'n100712': (fig, log) => {
    const A = onElbows(fig, log, { half: 0.185 }), b = new Plank(fig, { hand: A.hand, feet: { x: 0.085 } }), { spot, at } = under(b, A), pose = kneeOut(b, log, { spot, at });
    for (const k of [0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1]) log(pose.text(k, pose(k)));
    const fps = 20, c = clock([['touch', 0.5], ['back', 1.4], ['plank', 0.3], ['pull', 1.3]], { half: true, fps }), mid = 0.5 + 1.4 + 0.15;
    return film(b, log, {
      fps, dur: c.total, phases: c.phases, rest: swap(fig, mid, fps), levels: { rectus_abdominis: 1, external_oblique: 0.8, internal_oblique: 0.8, transversus_abdominis: 0.6, deltoid_anterior: 0.6, serratus_anterior: 0.35, iliacus: 0.35, psoas_major: 0.35 },
      pose: (t) => { const { id, x } = c.k(t); pose(id === 'touch' ? 1 : id === 'plank' ? 0 : id === 'pull' ? x : 1 - x, t < mid ? 1 - ease((t - mid + 0.5) / 0.5) : ease((t - mid) / 0.5)); },
      gear: () => { pose(0); return [mat(b, { from: -0.12, more: 0.1 })]; },
    });
  },
};
