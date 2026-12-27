// Планки на коврике: удержания на предплечьях, ладонях и коленях, касания коленом, «хип-дипс», отведение ноги, шаги, повороты и переходы.
import { FLAT, Plank, V, cruise, rollOver, lerp, air, armToTrunk, aside, bearWalk, pikeHold, BREATHING, clock, ease, elbow, film, footstep, hipDip, hold, kneesDown, low, onBench, onElbows, onHands, onKneesAndHands, palm, placedAt, stand, openArm, stepper, swap, sideWalk, turner, both, tune, under, wave } from './lib/matplank.mjs';
import { mat } from './lib/pushups.mjs';
import { twoHands } from './lib/deadbug-prone.mjs';
import { root } from './lib/solve.mjs';
import { cm } from './lib/body.mjs';

const CORE = { rectus_abdominis: 1, external_oblique: 0.55, internal_oblique: 0.55, transversus_abdominis: 0.55 };
const REACH = 0.1; // коврик длиннее тела на столько, чтобы на нём лежали и ладони перед головой, м

export const moves = {
  // ---------- на предплечьях ----------
  // Локти далеко впереди плеч: чем они дальше, тем тяжелее прессу
  'n100417': (fig, log) => {
    const back = 0.16, A = onElbows(fig, log, { half: 0.185 }), b = new Plank(fig, { hand: A.hand, feet: { x: 0.08 } }), { spot } = under(b, A, { back });
    low(b, spot, back);
    const on = placedAt(b, FLAT, spot, null, back), off = kneesDown(b, on, spot, null, { flex: 10, back });
    return hold(b, log, { spot, on, off, levels: { ...CORE, latissimus_dorsi: 0.5, deltoid_anterior: 0.5, serratus_anterior: 0.35, gluteus_maximus: 0.3 }, gear: (o) => [mat(o, { from: -0.12, more: 0.24 })] });
  },
  // Кулаки сжаты, локти чуть впереди плеч, таз подкручен; дыхание короткое
  'n100401': (fig, log) => {
    const back = 0.05, A = onElbows(fig, log, { fists: true, half: 0.172 }), b = new Plank(fig, { hand: A.hand, feet: { x: 0.075 } }), tight = { ...FLAT, line: 4, knee: 1, spine: [4, 4, 3, 0, 0], blades: 13 }, { spot } = under(b, A, { back, pose: tight });
    low(b, spot, back);
    const on = placedAt(b, tight, spot, null, back), off = kneesDown(b, { ...on, spine: [0, 0, 0, 0, 0], blades: 6 }, spot, null, { flex: 6, back });
    return hold(b, log, { spot, on, off, time: [3.6, 1.6, 0.4, 2], breaths: 4, deep: [0.02, 0.45], levels: { ...CORE, gluteal: 0.6, quadriceps: 0.35, serratus_anterior: 0.35, deltoid_anterior: 0.3 }, gear: (o) => [mat(o, { from: -0.12, more: REACH })] });
  },
  // Прямая нога поднята на уровень таза и держится, таз ровный; потом другая
  'n100393': (fig, log) => {
    const A = onElbows(fig, log, { half: 0.185 }), b = new Plank(fig, { hand: A.hand, feet: { x: 0.085 } }), { spot, at } = under(b, A), side = 0.02;
    // k — насколько поднята правая нога, w — насколько вес ушёл на левую стопу, breath — вдох
    const pose = (k, w, breath = 0) => {
      b.spine = { flexion: FLAT.spine.map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * breath) }; b.blades(FLAT.blades - 1.2 * breath);
      b.lay({ at: V(side * w, at.y - 0.002 * breath, at.z), line: FLAT.line, raise: { r: k }, high: 0.17, point: 108 }); b.props(spot);
    };
    for (const [k, w] of [[0, 0], [0.5, 1], [1, 1]]) { pose(k, w); log(`нога поднята ${k}: ${b.text()} | голеностоп ${b.joint('foot_r').toArray().map(cm)} таз ${b.joint('thigh_r').toArray().map(cm)}, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см`); }
    const time = clock([['hold', 3], ['down', 1.1], ['touch', 0.6], ['up', 1.1]], { half: true }), wind = air({ hold: 3, total: time.total });
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: swap(fig, 3 + 1.1 + 0.3), levels: { ...CORE, gluteus_maximus: 0.6, hamstring: 0.35, deltoid_anterior: 0.35, serratus_anterior: 0.3 },
      // во второй половине паузы и дальше поднимается уже другая нога: этот отрезок записан в отражённом виде
      pose: (t) => { const u = time.k(t), k = u.id === 'hold' ? 1 : u.id === 'down' ? 1 - ease(u.x, 0, 1) : u.id === 'up' ? ease(u.x, 0, 1) : 0, w = Math.max(1 - ease(t, 3.7, 4.4), ease(t, 4.4, 5.1)); pose(k, w, t < 3 ? wind(t)[1] : 0); },
      tracks: (t) => ({ air: wind(t) }), gear: () => { pose(0, 0); return [mat(b, { from: -0.12, more: REACH }), BREATHING]; },
    });
  },
  // Одно колено сгибается, легко касается коврика и возвращается; таз остаётся на той же высоте. Потом другое
  'n100477': (fig, log) => {
    const A = onElbows(fig, log, { half: 0.185 }), b = new Plank(fig, { hand: A.hand, feet: { x: 0.095 } }), { spot, at } = under(b, A), F = { x: 0.095, z: 0, yaw: 4 }, side = 0.012;
    let phi = 64;
    const body = (w) => { b.spine = { flexion: FLAT.spine }; b.blades(FLAT.blades); b.lay({ at: V(side * w, at.y, at.z), line: 3 }); b.props(spot); phi = b.phi.r; };
    const down = (() => { body(1); const start = phi; return root((a) => { b.step('r', F, { phi: a }); return (b.under('r') + 0.002) * 100; }, 92, 94, 1e-3) - start; })();
    const pose = (k, w) => { body(w); b.step('r', F, { phi: phi + down * k }); };
    for (const k of [0, 0.5, 1]) { pose(k, 1); log(`колено опущено ${k}: подошва ${(phi + down * k).toFixed(0)}°, колено согнуто на ${b.info.legs.r.knee.toFixed(0)}°, над ковриком ${(b.under('r') * 1000).toFixed(0)} мм; ${b.text().split('\n')[0]}, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см`); }
    const time = clock([['touch', 0.2], ['up', 0.8], ['top', 0.2], ['down', 0.9]], { half: true });
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: swap(fig, 0.2 + 0.8 + 0.1 + 1 / 30), levels: { ...CORE, quadriceps: 0.35, iliacus: 0.3, psoas_major: 0.3, serratus_anterior: 0.35, deltoid_anterior: 0.35 },
      pose: (t) => { const u = time.k(t); pose(u.id === 'touch' ? 1 : u.id === 'top' ? 0 : u.id === 'up' ? 1 - ease(u.x, 0, 1) : ease(u.x, 0, 1), Math.max(1 - ease(t, 0.75, 1.1), ease(t, 1.1, 1.45))); },
      gear: () => { pose(0, 0); return [mat(b, { from: -0.12, more: REACH })]; },
    });
  },
  // Плечи и предплечья стоят, таз поворачивается и опускается то одним боком, то другим почти до пола
  'n100400': (fig, log) => {
    const A = onElbows(fig, log, { half: 0.185 }), b = new Plank(fig, { hand: A.hand, feet: { x: 0.13 } }), { spot, at } = under(b, A), pose = hipDip(b, log, { spot, at, roll: 40, drop: 0.068, foot: 0.75 });
    const time = clock([['down', 0.3], ['up', 0.9], ['down', 0.9]], { half: true });
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: both(fig), levels: { rectus_abdominis: 0.85, external_oblique: 1, internal_oblique: 1, transversus_abdominis: 0.6, serratus_anterior: 0.35, deltoid_anterior: 0.35, gluteus_medius: 0.3 },
      pose: (t) => { const x = Math.min(1, Math.max(0, (t - 0.15) / (time.total - 0.3))); pose(1 - 2 * ease(x, 0, 1)); },
      gear: () => { pose(0); return [mat(b, { from: -0.12, more: REACH })]; },
    });
  },
  // Предплечья на коврике; ноги по одной встают на низкую скамью, тело держится прямым, потом ноги по одной возвращаются на коврик
  'n100418': (fig, log) => onBench(fig, log, { top: 0.36, levels: { ...CORE, deltoid_anterior: 0.5, serratus_anterior: 0.35, gluteus_maximus: 0.3 } }),

  // ---------- на прямых руках ----------
  'n100391': (fig, log) => onKneesAndHands(fig, log, { levels: { ...CORE, deltoid_anterior: 0.5, serratus_anterior: 0.35, gluteus_maximus: 0.3 } }),
  // Стопы намного шире плеч; отдых — переступить в обычную планку и снова расставить ноги
  'n100392': (fig, log) => {
    const H = palm(fig, log, 6), wide = { x: 0.42, z: 0, yaw: 10 }, slim = { x: 0.11, z: -0.055, yaw: 4 }, b = new Plank(fig, { hand: H, feet: wide }), how = { straight: elbow(30), bent: elbow(30) }, { spot, at } = onHands(b, H, { x: 0.2, phi: 66, how }), put = stepper(b, { spot, at, how });
    const pose = (r, l, x = 0, breath = 0) => put({ r: footstep(wide, slim, r), l: footstep(wide, slim, l) }, { x, breath });
    for (const [r, l] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1]]) { pose(r, l); log(`стопы ${r} ${l}: ${b.text()}; колени ${b.info.legs.r.knee.toFixed(0)} ${b.info.legs.l.knee.toFixed(0)}, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см`); }
    const c = clock([['hold', 3.2], ['down', 1.9], ['touch', 0.4], ['up', 1.9]]), wind = air({ hold: 3.2, total: c.total }), part = (x, a, d) => Math.min(1, Math.max(0, (x - a) / (d - a)));
    return film(b, log, {
      dur: c.total, phases: c.phases, levels: { ...CORE, deltoid_anterior: 0.5, serratus_anterior: 0.35, gluteus_maximus: 0.3 }, tracks: (t) => ({ air: wind(t) }),
      pose: (t) => {
        const u = c.k(t), x = u.x, inward = u.id === 'down', go = inward ? [part(x, 0.04, 0.46), part(x, 0.54, 0.96)] : [1 - part(x, 0.04, 0.46), 1 - part(x, 0.54, 0.96)], lean = 0.022 * (ease(x, 0, 0.2) - 2 * ease(x, 0.4, 0.62) + ease(x, 0.85, 1));
        if (u.id === 'hold') pose(0, 0, 0, wind(t)[1]); else if (u.id === 'touch') pose(1, 1); else pose(...go, lean);
      },
      gear: () => { pose(0, 0); return [mat(b, { from: -0.12, width: 1.08, more: 0.02 }), BREATHING]; },
    });
  },
  // Плечи уходят далеко вперёд за кисти на прямых руках, тело катится через носки; потом обычная планка
  'n100465': (fig, log) => {
    const H = palm(fig, log, 42), how = { straight: elbow(24), bent: elbow(24) }, b = new Plank(fig, { hand: H, feet: { x: 0.085 } }), plank = { ...FLAT, id: 'обычная планка', elbow: 6, phi: 46 }, { spot } = onHands(b, H, { x: 0.19, phi: plank.phi, bend: plank.elbow, how });
    const lean = { ...FLAT, elbow: 4, line: 4, knee: 1, phi: 108, spine: [1, 2, 2, 2, 2], neck: [-5, -5, -5], blades: 18, lift: -8 };
    return hold(b, log, { spot, how, on: lean, off: plank, time: [3.2, 1.5, 0.6, 1.7], levels: { deltoid_anterior: 1, chest: 0.5, serratus_anterior: 0.6, abs: 0.6, triceps: 0.3 }, watch: (o) => `плечи впереди запястий на ${((o.joint('upper_arm_r').z - spot.p.z) * 100).toFixed(1)} см`, gear: (o) => [mat(o, { from: -0.12, more: 0.06 })] });
  },
  // С четверенек ноги выпрямляются, таз уходит вверх: перевёрнутая буква V на ладонях и носках
  'n100419': (fig, log) => pikeHold(fig, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, trapezius: 0.35, triceps: 0.6, serratus_anterior: 0.35, abs: 0.3 } }),
  // Прямая нога уходит в сторону в плоскости тела и возвращается, корпус не качается; потом другая
  'n100395': (fig, log) => {
    const H = palm(fig, log, 6), how = { straight: elbow(30), bent: elbow(30) }, b = new Plank(fig, { hand: H, feet: { x: 0.09 } }), { spot, at } = onHands(b, H, { x: 0.2, phi: 64, how }), side = 0.03;
    const pose = (k, w) => { b.spine = { flexion: FLAT.spine }; b.blades(FLAT.blades); b.lay({ at: V(side * w, at.y - 0.001, at.z), line: FLAT.line }); b.props(spot, how); return aside(b, 'r', k); };
    for (const k of [0, 0.1, 0.3, 0.6, 1]) { pose(k, 1); log(`нога в стороне ${k}: стопа ${b.joint('foot_r').toArray().map(cm)}, над ковриком ${(b.gap(b.patch('стопа r', /^(foot|toes)_r/), V(0, 1, 0), b.floor) * 1000).toFixed(0)} мм, колено ${b.info.legs.r.knee.toFixed(0)}°, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см`); }
    const time = clock([['top', 0.4], ['down', 1.35], ['touch', 0.4], ['up', 1.35]], { half: true });
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: swap(fig, 0.4 + 1.35 + 0.2), levels: { ...CORE, gluteus_medius: 0.6, gluteus_minimus: 0.6, gluteus_maximus: 0.4, deltoid_anterior: 0.5, serratus_anterior: 0.35 },
      pose: (t) => { const u = time.k(t); pose(u.id === 'top' ? 1 : u.id === 'touch' ? 0 : u.id === 'up' ? ease(u.x, 0, 1) : 1 - ease(u.x, 0, 1), Math.max(1 - ease(t, 1.55, 1.95), ease(t, 1.95, 2.35))); },
      gear: () => { pose(0, 0); return [mat(b, { from: -0.12, width: 0.92, more: 0.04 })]; },
    });
  },
  // Рука и нога одной стороны вместе шагают вбок, другие подтягиваются; два шага в одну сторону, два — в другую
  'n100399': (fig, log) => {
    const H = palm(fig, log, 6), how = { straight: elbow(26), bent: elbow(26) }, half = 0.2, feet = 0.12, step = 0.25, b = new Plank(fig, { hand: H, feet: { x: feet } }), { spot, at } = onHands(b, H, { x: half, phi: 64, how });
    return sideWalk(b, log, { spot, at, how, half, feet, step, levels: { ...CORE, deltoid_anterior: 0.5, deltoid_lateral: 0.5, serratus_anterior: 0.35, triceps: 0.3, gluteus_medius: 0.35 } });
  },
  // Тело целиком поворачивается на одной прямой руке, стопы переваливаются на рёбра на своих местах, другая рука — вверх; потом в другую сторону
  'n100407': (fig, log) => {
    const H = palm(fig, log, 6), hands = twoHands(fig, null), how = { straight: elbow(30), bent: elbow(30) }, foot = { x: 0.26, z: 0, yaw: 4 }, b = new Plank(fig, { hand: H, feet: foot }), phi = 62, { spot, at } = onHands(b, H, { x: 0.2, phi, lead: 0.025, bend: 4, how });
    b.feet = { r: { ...foot }, l: { ...foot } };
    const S0 = b.info.l.S.x - spot.p.x * -1, still = (u) => { const roll = -90 * u, f = { ...foot, roll: roll * 0.86 }; return { roll, feet: { r: f, l: f }, phi: { r: phi, l: phi }, line: lerp(FLAT.line, 0, u), over: lerp(S0, 0, ease(u, 0, 1)), spine: FLAT.spine.map((v) => lerp(v, 0, u)), blades: { r: lerp(FLAT.blades, 0, u), l: lerp(FLAT.blades, 3, u) }, lift: { r: lerp(FLAT.lift, 0, u), l: lerp(FLAT.lift, -5, u) } }; };
    const T = turner(b, log, { spot, how, start: [b.pitch, b.yaw, at.x, at.y, at.z], first: [0, still] }), arm = openArm(b, { spot, how, hands });
    const pose = (u) => { b.fingers.l = b.fingers.r = H.fingers; T.pose(u, still); arm(u); };
    for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { pose(u); log(`поворот ${u}: ${T.text()}, свободная кисть ${b.joint('hand_r').toArray().map(cm)}`); }
    const time = clock([['top', 0.8], ['down', 1.9], ['touch', 0.4], ['up', 1.9]], { half: true });
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: swap(fig, 0.8 + 1.9 + 0.2), levels: { ...CORE, external_oblique: 0.8, internal_oblique: 0.8, deltoid_anterior: 0.5, deltoid_lateral: 0.5, serratus_anterior: 0.35, gluteus_medius: 0.3 },
      pose: (t) => { const u = time.k(t); pose(u.id === 'top' ? 1 : u.id === 'touch' ? 0 : u.id === 'up' ? ease(u.x, 0, 1) : 1 - ease(u.x, 0, 1)); },
      gear: () => { pose(0); return [mat(b, { from: -0.14, width: 1.06, more: 0.04 })]; },
    });
  },
  // Из планки тело катится над одной прямой рукой через бок в обратную планку и тем же путём возвращается
  'n100473': (fig, log) => {
    const H = palm(fig, log, 6), hands = twoHands(fig, null), how = { straight: elbow(30), bent: elbow(30) }, foot = { x: 0.1, z: 0, yaw: 4 }, b = new Plank(fig, { hand: H, feet: foot }), phi = 62, { spot, at } = onHands(b, H, { x: 0.2, phi, lead: 0.02, bend: 4, how });
    b.feet = { r: { ...foot }, l: { ...foot } };
    const R = rollOver(b, log, { H, hands, spot, how, at, phi, foot }), aside = 0.2;
    for (const u of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1]) { R.pose(u); log(`поворот ${u}: ${R.text()}`); }
    const time = clock([['top', 1], ['down', 3.4], ['touch', 0.4], ['up', 3.4]], { first: 2.2 }); // показ начинается посреди поворота; 123 кадра — чтобы рука вверху попала в рамку кадра
    // весь путь — от одного края коврика до другого: он сдвинут так, чтобы середина коврика была посередине
    const pose = (u) => { R.pose(u); b.shift.x -= aside; };
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { ...CORE, external_oblique: 0.8, internal_oblique: 0.8, deltoid_anterior: 0.5, deltoid_lateral: 0.5, deltoid_posterior: 0.5, serratus_anterior: 0.35, gluteus_maximus: 0.5, gluteus_medius: 0.4 },
      pose: (t) => { const u = time.k(t); pose(u.id === 'top' ? 1 : u.id === 'touch' ? 0 : u.id === 'up' ? cruise(u.x) : 1 - cruise(u.x)); },
      gear: () => { pose(0); return [mat(b, { from: -0.14, width: 1.24, more: 0.04 })]; },
    });
  },
  // Колени подходят под таз и висят над самым ковриком, потом ноги выпрямляются в планку; каждый раз первой шагает другая нога
  'n100420': (fig, log) => bearWalk(fig, log, { levels: { ...CORE, quadriceps: 0.5, deltoid_anterior: 0.5, serratus_anterior: 0.35, iliacus: 0.3, psoas_major: 0.3 } }),
  // Ладони и носки стоят: таз уходит вверх и назад, руки и спина — одна прямая, пятки тянутся к полу; потом обратно в планку
  'n100421': (fig, log) => {
    const H = palm(fig, log, 6), how = { straight: elbow(30), bent: elbow(28) }, b = new Plank(fig, { hand: H, feet: { x: 0.1 } }), { spot } = onHands(b, H, { x: 0.2, phi: 62, how }), plank = { ...FLAT, id: 'планка', elbow: 5, phi: 62 };
    const dog = tune(b, { ...FLAT, id: 'собака', line: 92, elbow: 4, phi: 34, spine: [0, 0, -1, -2, -2], neck: [5, 5, 4], blades: 2, lift: 4 }, ['line'], (o) => [(armToTrunk(o, spot) - 176) * 0.2], spot, how);
    log(`собака: излом ${dog.line.toFixed(1)}°`);
    return wave(b, log, {
      spot, how, levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, trapezius: 0.35, ...CORE, rectus_abdominis: 0.6, external_oblique: 0.4, internal_oblique: 0.4, transversus_abdominis: 0.4, triceps: 0.35, hamstring: 0.3, serratus_anterior: 0.35 },
      phases: [['top', 0.5], ['down', 1.8], ['touch', 0.4], ['up', 1.8]], keys: [{ ...dog, t: 0 }, { ...dog, t: 0.5 }, { ...plank, t: 2.3 }, { ...plank, t: 2.7 }], gear: (o) => { stand(o, plank, spot, how); return [mat(o, { from: -0.12, more: 0.04 })]; },
    });
  },
};
