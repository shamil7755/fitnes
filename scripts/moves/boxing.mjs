// Единоборства: бой с тенью, мешок, лапы, скакалка, «креветка», спрол. Стойка и удары — lib/boxing.mjs.
import { tempo } from './lib/kit.mjs';
import { FPS, loop } from './lib/jumps-air.mjs';
import { CROSS, HOOK, JAB, UPPER, back, curve, fighter, gloveSkin, intoBag, omit, put, round, skin, stance, swinging, track, xyz } from './lib/boxing.mjs';
import { shrimp, sprawl } from './lib/boxing-floor.mjs';
import { boxerSkip } from './lib/boxing-skip.mjs';
import { ownGloves } from './lib/boxshadow-rival.mjs';

/** Плечи, корпус и ноги; удар начинается от стопы. */
const PUNCH = { deltoid_anterior: 1, deltoid_lateral: 0.5, triceps: 0.6, obliques: 0.75, abs: 0.35, quadriceps: 0.25, calves: 0.35 };

const mix = (a, c) => { for (const [k, v] of Object.entries(c)) if (typeof v === 'object') mix(a[k], v); else a[k] = v; return a; };
/** Удар hit из стойки S, у которого запястье уходит вперёд на z: тело ставится в конец удара. */
const lunge = (b, S, hit, s, z) => { const h = structuredClone(hit); h.arms[s].at[2] = z; put(b, mix(structuredClone(S), h), { rounds: 10 }); return h; };

/** Весь повтор по ключам: печатает положение тела в каждом ключе и там, где рука или нога не достаёт. */
function fight(b, log, { T, base, keys, phases, levels, gear = () => [], grips = '', more }) {
  const at = track(base, keys, T), marks = new Set(keys.map(([t]) => Math.round((((t % T) + T) % T) * FPS))), rows = [];
  let worst = 0;
  const res = loop(b, log, {
    rhythm: tempo(phases), levels, gear, grips,
    pose: (t) => {
      const r = put(b, at(t)), i = Math.round(t * FPS);
      worst = Math.max(worst, r.off);
      if (marks.has(i) || r.off > 3 || /НОГА|взгляд/.test(r.info)) rows[i] = `${t.toFixed(2)} ${r.info}, голова ${xyz(b.joint('head'))}`;
      return more?.(t) ?? {};
    },
  });
  rows.forEach((r) => log(r));
  log(`запястья мимо цели до ${worst.toFixed(1)} мм`);
  return res;
}
/** Удар: корпус и ноги начинают в t0, рука — чуть позже, конец удара — в t1; кулак поворачивается во второй половине пути. flow — корпус идёт прямо из прошлого удара, без остановки в стойке. */
function strike(base, hit, side, t0, t1, hold = 0.07, flow = false) {
  const a = hit.arms[side], own = back(base, hit), t = t1 - t0, home = own.arms[side], other = omit(hit.arms, side), move = omit(a, 'twist', 'pole');
  return [
    ...(flow ? [] : [[t0, { ...omit(own, 'arms'), arms: { ...omit(own.arms, side) } }]]), [t0 + t * 0.2, { arms: { [side]: home } }],
    [t0 + t * 0.6, { arms: { [side]: { twist: home.twist + (a.twist - home.twist) * 0.22 } } }],
    [t1 - t * 0.12, omit(hit, 'arms')], [t1, { arms: { [side]: { ...move, twist: a.twist, pole: a.pole }, ...other } }],
    [t1 + hold, hit],
  ];
}
/** Приставной шаг: от a до b (м влево от места стойки), первой идёт стопа со стороны шага. */
function sidestep(base, t, a, b) {
  const first = b > a ? 'l' : 'r', then = first === 'l' ? 'r' : 'l', x = (s, v) => ({ x: base.feet[s].x + (s === 'l' ? v : -v) });
  const go = (s, t0) => [[t0, { feet: { [s]: { ...x(s, a), up: 0 } } }], [t0 + 0.16, { feet: { [s]: { up: 0.045 } } }], [t0 + 0.32, { feet: { [s]: { ...x(s, b), up: 0 } } }]];
  return [...go(first, t), ...go(then, t + 0.26), [t - 0.05, { cx: base.cx + a, hip: base.hip }], [t + 0.3, { hip: base.hip - 0.012 }], [t + 0.62, { cx: base.cx + b, hip: base.hip }]];
}
/** Та же поза после шага: центр тяжести сдвинут на dx. */
const moved = (o, dx) => ({ ...o, cx: o.cx + dx });
/** Стойка в перчатках: кулаки шире и чуть дальше от лица, локти прямо под ними — иначе перчатки зашли бы друг в друга. */
const gloved = (o) => mix(structuredClone(o), { arms: { l: { at: [0.138, -0.128, 0.28], pole: [0.28, -1, 0.05] }, r: { at: [-0.122, -0.11, 0.2], pole: [-0.32, -1, -0.05] } } });
/** Кросс в перчатках: передняя рука закрывает подбородок. */
const RIGHT = mix(structuredClone(CROSS), { arms: { l: { at: [0.13, -0.12, 0.2] } } });
const beats = (list) => list.map(([id, dur]) => ({ id, dur }));

/** Самое тесное место за повтор: на сколько мм перчатки заходят друг в друга и в голову, шею, плечи и грудь (минус — просвет). */
const own = () => { const best = { pair: [-1e3, 0], body: [-1e3, 0] }; return { add: (t, b) => { for (const [k, v] of Object.entries(ownGloves(b))) if (v > best[k][0]) best[k] = [v, t]; }, say: () => `свои перчатки: друг в друга ${best.pair[0].toFixed(0)} мм (${best.pair[1].toFixed(2)} с), в тело ${best.body[0].toFixed(0)} мм (${best.body[1].toFixed(2)} с)` }; };

export const moves = {
  // Джеб и кросс: цикл начинается с вытянутой правой
  'jab-cross': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 2.8, home = back(S, CROSS);
    return fight(b, log, {
      T, base: S, levels: PUNCH, phases: beats([['top', 0.1], ['down', 0.5], ['touch', 0.7], ['up', 1.5]]),
      keys: [
        [0, CROSS], [0.08, CROSS], [0.55, { arms: home.arms }], [0.65, omit(home, 'arms')], [0.95, { hip: S.hip - 0.012 }],
        ...strike(S, JAB, 'l', 1.2, 1.75, 0.05), [2.2, { arms: { l: S.arms.l } }], ...strike(S, CROSS, 'r', 2.12, T, 0).slice(0, -2),
      ],
    });
  },

  // Джеб, кросс и левый боковой, потом шаг влево и обратно; цикл начинается с бокового
  'jab-cross-hook': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 4.7, home = back(S, HOOK);
    return fight(b, log, {
      T, base: S, levels: { ...PUNCH, chest: 0.5 }, phases: beats([['top', 0.1], ['down', 0.5], ['touch', 1.65], ['up', 2.45]]),
      keys: [
        [0, HOOK], [0.07, HOOK], [0.55, { arms: home.arms }], [0.62, omit(home, 'arms')], ...sidestep(S, 0.7, 0, 0.2), ...sidestep(S, 1.55, 0.2, 0),
        ...strike(S, JAB, 'l', 2.25, 2.8, 0.05), [3.25, { arms: { l: S.arms.l } }], ...strike(S, CROSS, 'r', 3.15, 3.8, 0.05), [4.35, { arms: { r: S.arms.r } }], ...strike(S, HOOK, 'l', 4, T, 0, true).slice(0, -2),
      ],
    });
  },

  // Свободная серия: уклон, шаг, джеб, кросс, шаг, боковой, апперкот; цикл начинается с апперкота
  'shadow-boxing': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 6.8, home = back(S, UPPER), slip = { roll: 13, side: 2, pitch: 13, hip: 0.745, cx: 0.07 };
    return fight(b, log, {
      T, base: S, levels: { ...PUNCH, biceps: 0.4 }, phases: beats([['top', 0.1], ['down', 0.5], ['touch', 1.6], ['up', 1.8], ['touch', 0.8], ['up', 2]]),
      keys: [
        [0, UPPER], [0.07, UPPER], [0.55, { arms: home.arms }], [0.62, omit(home, 'arms')], [0.62, back(S, slip)], [1, slip], [1.06, slip], [1.45, back(S, slip)],
        ...sidestep(S, 1.52, 0, 0.2), ...strike(moved(S, 0.2), moved(JAB, 0.2), 'l', 2.2, 2.75, 0.05), [3.2, { arms: { l: S.arms.l } }], ...strike(moved(S, 0.2), moved(CROSS, 0.2), 'r', 3.1, 3.75, 0.05), [4.25, { arms: { r: S.arms.r } }], [4.25, omit(back(moved(S, 0.2), CROSS), 'arms')],
        ...sidestep(S, 4.32, 0.2, 0), ...strike(S, HOOK, 'l', 4.95, 5.6, 0.05), [6.1, { arms: { l: S.arms.l } }], ...strike(S, UPPER, 'r', 6, T, 0, true).slice(0, -2),
      ],
    });
  },

  // Мешок: джеб и кросс, после каждого мешок качается; цикл начинается с кросса
  'heavy-bag': (fig, log) => {
    const b = fighter(fig), S = gloved(stance(b)), cross = mix(structuredClone(RIGHT), { arms: { l: { at: [0.16, -0.12, 0.18] }, r: { at: [-0.07, -0.1, 0.575] } } }), T = 3.2, B = { kind: 'swingbag', at: [0.015, 0], r: 0.165, y: [0.6, 1.8], hook: 2.16 };
    const sway = swinging([[1.95, 0, 0.15], [T, 0, 0.24]], T), HIT = 0.012, home = back(S, cross), aside = { arms: { l: cross.arms.l } }, hits = {}; // aside — левая у подбородка, пока мимо неё проходит правая: иначе перчатки задели бы друг друга
    // мешок стоит там, куда достаёт кросс; джеб сам находит, докуда вытянуться
    const reach = (hit, s, t, z) => { const h = lunge(b, S, hit, s, z); return { h, deep: intoBag(gloveSkin(b, s), B, sway(t)) }; };
    let lo = 0.5, hi = 1.6;
    for (let i = 0; i < 24; i++) { B.at[1] = (lo + hi) / 2; if (reach(cross, 'r', T, 0.57).deep > HIT) lo = B.at[1]; else hi = B.at[1]; }
    B.at[1] = round(lo); hits.r = reach(cross, 'r', T, 0.57).h;
    lo = 0.45; hi = 0.68;
    for (let i = 0; i < 20; i++) { const z = (lo + hi) / 2; if (reach(JAB, 'l', 1.95, z).deep > HIT) hi = z; else lo = z; }
    hits.l = reach(JAB, 'l', 1.95, lo).h;
    log(`мешок в z ${B.at[1]}, джеб вытягивается на ${lo.toFixed(3)}`);
    const near = [], tight = own();
    const res = fight(b, log, {
      T, base: S, levels: { ...PUNCH, chest: 0.4 }, phases: beats([['top', 0.1], ['down', 0.5], ['touch', 0.8], ['up', 1.8]]), gear: () => [{ kind: 'fistgloves' }, B], grips: 'rl',
      keys: [
        [0, hits.r], [0.05, hits.r], [0.3, aside], [0.5, { arms: home.arms }], [0.65, omit(home, 'arms')], [1.0, { hip: S.hip - 0.012 }],
        ...strike(S, hits.l, 'l', 1.4, 1.95, 0.04), [2.4, { arms: { l: S.arms.l } }], ...strike(S, hits.r, 'r', 2.4, T, 0).slice(0, -2), [2.8, aside],
      ],
      more: (t) => {
        const a = sway(t), body = Math.max(...[['head', /^(head|neck)/], ['trunk', /^(spine|clavicle|scapula|pelvis)/], ['ups', /^(upper_arm|forearm|radius)/], ['legs', /^(thigh|shin|foot|toes)/]].map(([n, re]) => intoBag(skin(b, n, re), B, a)));
        near.push(`${t.toFixed(2)} перчатки ${['r', 'l'].map((s) => (intoBag(gloveSkin(b, s), B, a) * 1000).toFixed(0)).join(' ')}, тело ${(body * 1000).toFixed(0)}, мешок ${(a[1] * 57.3).toFixed(1)}°`);
        tight.add(t, b);
        return { tracks: { bag: a.map((v) => round(v, 1e5)) } };
      },
    });
    log(tight.say());
    log(near.slice(-96).filter((x, i) => i % 2 === 0 || /перчатки \d| [0-9]+, тело/.test(x)).join('\n'));
    return res;
  },

  // Лапы: джеб в правую лапу партнёра, кросс — в левую; лапа чуть встречает удар и подаётся назад
  'focus-mitts': (fig, log) => {
    const b = fighter(fig), S = gloved(stance(b)), cross = RIGHT, T = 3.2, home = back(S, cross), SINK = 0.008, paw = {}, hits = {};
    const aim = (hit, s, x, z, name) => {
      const h = structuredClone(hit); h.arms[s].at[0] = x;
      hits[s] = lunge(b, S, h, s, z);
      const P = gloveSkin(b, s), front = Math.max(...P.map((p) => p.z)), near = P.filter((p) => p.z > front - 0.01), c = near.reduce((a, p) => a.add(p), P[0].clone().set(0, 0, 0)).divideScalar(near.length);
      paw[name] = [c.x, c.y, front - SINK];
    };
    aim(cross, 'r', -0.21, 0.55, 'pawL'); aim(JAB, 'l', 0.15, 0.6, 'pawR');
    // партнёр держит обе лапы ровно: на одной высоте, ждёт удара чуть дальше
    log(`лапы ${JSON.stringify(paw)}`);
    const give = (t1) => curve([[t1 - 0.35, 0.025], [t1 - 0.02, 0, 0], [t1 + 0.05, 0.006, 0.3], [t1 + 0.14, 0.045], [t1 + 0.55, 0.025]], T), path = { pawR: give(1.95), pawL: give(T) }, idle = (t) => 0.006 * Math.sin((2 * Math.PI * t) / T);
    const man = { kind: 'padman', at: [0.02, round(Math.max(paw.pawL[2], paw.pawR[2]) + 0.43)] }, near = [], tight = own();
    const res = fight(b, log, {
      T, base: S, levels: { ...PUNCH, chest: 0.4 }, phases: beats([['top', 0.1], ['down', 0.5], ['touch', 0.8], ['up', 1.8]]), gear: () => [{ kind: 'fistgloves' }, man], grips: 'rl',
      keys: [
        [0, hits.r], [0.04, hits.r], [0.5, { arms: home.arms }], [0.65, omit(home, 'arms')], [1.0, { hip: S.hip - 0.012 }],
        ...strike(S, hits.l, 'l', 1.4, 1.95, 0.04), [2.4, { arms: { l: S.arms.l } }], ...strike(S, hits.r, 'r', 2.4, T, 0).slice(0, -2),
      ],
      more: (t) => {
        const tracks = Object.fromEntries(Object.entries(paw).map(([n, p]) => [n, [round(p[0]), round(p[1] + idle(t)), round(p[2] + path[n](t))]]));
        near.push(`${t.toFixed(2)} ${[['l', 'pawR'], ['r', 'pawL']].map(([s, n]) => ((Math.max(...gloveSkin(b, s).map((p) => p.z)) - tracks[n][2]) * 1000).toFixed(0)).join(' ')}`);
        tight.add(t, b);
        return { tracks };
      },
    });
    log(tight.say());
    log(`перчатка заходит в лапу (левая, правая), мм: ${near.slice(-96).filter((x) => x.split(' ').slice(1).some((v) => v > -30)).join('; ')}`);
    return res;
  },

  // Боксёрский шаг со скакалкой — см. lib/boxing-skip.mjs
  'boxer-rope-skip': (fig, log) => boxerSkip(fig, log, { levels: { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 1, fibularis_longus: 0.8, tibialis_anterior: 0.4, quadriceps: 0.5, forearm: 0.45, abs: 0.25 } }),
  // Спрол — см. lib/boxing-floor.mjs
  'sprawl': (fig, log) => sprawl(fig, log),
  // «Креветка» — там же
  'shrimp': (fig, log) => shrimp(fig, log),
};
export { fight, strike, beats, PUNCH };
