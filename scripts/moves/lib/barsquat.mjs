// Приседания со штангой: общий расчёт для всех вариантов — стойка, глубина, опора под тазом, темп, резина, цепи, силовая рама.
import * as THREE from 'three';
import { V, lerp, round, tempo } from './kit.mjs';
import { Body, cm } from './body.mjs';
import { strap } from './bands-ring.mjs';
import { cycle } from './cycle.mjs';
import { halve } from './lunge-kit.mjs';
import { back, weight } from './lunges3-bar.mjs';
import { apart, barOnBack, squatting, tell } from './squat-body.mjs';

/** Размеры снарядов, за которые цепляют ленту: как в src/body/gear/barsquat.ts (высота рамы и её штыри, гантели-якоря). */
const RACK = 2.1;
export const PEGS = { low: 0.1, high: RACK - 0.035, r: 0.0125 }, ANCHOR = { r: 0.098, grip: 0.017 };

export const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 };
/** Обычный присед: передняя часть бёдер и ягодицы, помогает внутренняя часть бёдер. */
export const PLAIN = { ...QUADS, gluteus_maximus: 0.9, abductors: 0.45, lower_back: 0.35, hamstring: 0.3 };
/** Присед на ящик: таз уходит назад, поэтому помогают ещё задняя часть бёдер и поясница. */
export const BOXED = { ...QUADS, gluteus_maximus: 1, abductors: 0.5, lower_back: 0.45, hamstring: 0.6 };
/** Ритм снизу вверх: пауза внизу, подъём, пауза стоя, опускание, с. */
export const rise = (touch, up, top, down) => [{ id: 'touch', dur: touch }, { id: 'up', dur: up }, { id: 'top', dur: top }, { id: 'down', dur: down }];

/** Самое низкое место таза и бёдер над опорой: опора — от from до to вдоль z, half — её половина вдоль x. */
export function under(b, from = -Infinity, to = Infinity, half = 1) {
  const P = b.surface(b.patch('seat', /^(pelvis|thigh)/));
  let low = Infinity, z = 0;
  for (let i = 0; i < P.length; i += 3) if (P[i + 2] > from && P[i + 2] < to && Math.abs(P[i]) < half && P[i + 1] < low) { low = P[i + 1]; z = P[i + 2]; }
  return { low, z };
}
/** Где кончаются икры и пятки сзади: опора должна стоять за ними. */
export const calves = (b) => { const P = b.surface(b.patch('calves', /^(shin|foot)/)); let z = Infinity; for (let i = 2; i < P.length; i += 3) z = Math.min(z, P[i]); return z; };

/**
 * Присед со штангой, которая ходит отвесно. hold(b) кладёт гриф и возвращает его место (функция кадра); pose — [внизу, стоя], как у squatting.
 * pose.line — где вдоль z идёт гриф, если его ведёт машина (вместо over). seat — опора под тазом: { top, deep, gap } — верх (если не задан, опора встаёт под тело), сколько её вдоль z, просвет до икр; тогда при заданном top сгиб колена внизу находится сам.
 * gear({ b, bar, seat }) — снаряды кроме штанги, body — настройки Body (хват), hands — где руки держат гриф (для проверки ладоней).
 */
export function barSquat(fig, log, { feet, plates, hold, half = 0.32, up, pose, rhythm = rise(0.3, 1.4, 0.4, 2.1), levels = PLAIN, seat = null, gear = () => [], body: own = { slant: 18 }, ready, hands = (p) => ({ r: V(-half, p.y, p.z) }), bars = true }) {
  const b = new Body(fig, own), set = { ...pose, knee: [...pose.knee] };
  b.spine = { flexion: back(-1) }; b.neck = { flexion: pose.neck[1] };
  b.hipsAt(V(0, 0.87, 0.05)); b.pitch = pose.start ?? 10;
  ready?.(b);
  b.steps(feet);
  if (pose.line !== undefined) set.over = Array(2).fill(pose.line - b.arch(feet));
  const bar = hold ? hold(b) : barOnBack(b, { half, up }, log), body = squatting(b, { feet, ...set, what: () => bar().z }), share = weight(plates) / 72;
  let rest = null;
  if (seat) {
    const { deep, gap = 0.03, sink = 0.013 } = seat, edge = () => Math.min(calves(b) - gap, b.hips().z + 0.16);
    body(1); body(0.5);
    if (seat.top) set.knee[0] = halve((k) => { set.knee[0] = k; body(0); const e = edge(); return under(b, e - deep, e).low - seat.top + sink; }, 70, 130, 18);
    body(0);
    const e = edge(), { low, z } = under(b, e - deep, e);
    rest = { top: round(seat.top ?? low + sink, 1e3), z: round(e, 1e3) };
    log(`опора: верх ${cm(rest.top)}, передний край ${cm(rest.z)}, тело ниже всего у z ${cm(z)}, икры до ${cm(calves(b))}, колено внизу ${set.knee[0].toFixed(0)}°`);
  }
  for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, [[share, bar()]]); }
  const toes = b.surface(b.patch('toe tips', /^toes_r/)); let tip = -Infinity;
  for (let i = 2; i < toes.length; i += 3) tip = Math.max(tip, toes[i]);
  const limb = apart(b, b.patch('arm', /^(upper_arm|forearm|radius).*_r$/), b.patch('lap', /^(thigh|shin).*_r$/));
  log(`внизу колено впереди носка на ${cm(b.joint('shin_r').z - tip)} см, от руки до бедра ${limb.gap.toFixed(0)} мм`);
  const more = gear({ b, bar, seat: rest });
  return cycle(b, log, {
    rhythm: tempo(rhythm), levels, gear: () => [...(bars ? [{ kind: 'barbell', plates }] : []), ...more],
    pose: (u) => { body(u); const p = bar(); return { at: hands(p), tracks: { bar: [round(p.y), round(p.z)] } }; },
  });
}

/** Крайние высоты грифа за повтор и где он ходит. */
const travel = ({ extra: { bar } }) => { const y = bar.map((p) => p[0]), z = bar.map((p) => p[1]); return { low: Math.min(...y), high: Math.max(...y), z: (Math.min(...z) + Math.max(...z)) / 2 }; };

/** Силовая рама вокруг человека: крюки чуть ниже стоячей высоты грифа, страховочные штанги чуть ниже нижней. */
export function caged(move, { front = 0.34, rear = -0.8, half = 0.56, height = RACK, ...more } = {}, log) {
  const { low, high, z } = travel(move);
  log?.(`рама: гриф ходит от ${cm(low)} до ${cm(high)} см у z ${cm(z)}`);
  move.extra.gear = [{ kind: 'powercage', half, front, back: rear, height, hook: round(high - 0.06, 1e3), stop: round(low - 0.014 - 0.045, 1e3), ...more }, ...move.extra.gear];
  return move;
}

/** Поворот опоры ленты: её ось — вдоль грифа (ALONG) или вперёд-назад (FORE): тогда лента по дороге перекручена на четверть оборота. */
const axis = (x, z) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z)).toArray().map((v) => round(v, 1e5));
const ALONG = axis(1, 0), FORE = axis(0, 1);
/**
 * Ленты-петли с обеих сторон: от грифа (место x от середины, толщина r) к опорам ends — [{ y, z, r, fore }], вниз или вверх; fore — опора стоит поперёк грифа.
 * tight — во сколько раз лента растянута в самый свободный момент.
 */
export function banded(move, { x, r = 0.0256, ends, width = 0.034, thick = 0.0045, tight = 1.08 }, log) {
  const on = (s) => move.extra.bar.map(([y, z]) => [s * x, y, z, ...ALONG]), tracks = { ...move.extra.tracks, bandR: on(-1), bandL: on(1) };
  const one = (s, track) => strap(track, [{ track, r }, ...ends.map((e) => ({ at: [round(s * x), e.y, e.z, ...(e.fore ? FORE : ALONG)], r: e.r }))], { width, thick, tight }).gear(tracks, s < 0 ? log : null);
  move.extra.gear = [...move.extra.gear, one(-1, 'bandR'), one(1, 'bandL')];
  move.extra.tracks = tracks;
  return move;
}
/** Цепи на втулках: стоя на полу остаётся несколько звеньев (spare), при опускании ложатся остальные. */
export function chained(move, { x = 0.815, lead = 0.46, spare = 5 } = {}, log) {
  const { low, high, z } = travel(move), step = 0.0608, links = Math.ceil((high - lead) / step) + spare;
  log?.(`цепи: карабин ходит от ${cm(low - lead)} до ${cm(high - lead)} см, звеньев в половине ${links}, на полу от ${spare} до ${links - Math.floor((low - lead) / step)}`);
  move.extra.gear = [...move.extra.gear, { kind: 'barchains', x, z: round(z, 1e3), lead, links }];
  return move;
}
export { lerp };
