// Кардиотренажёры: круговое движение, в котором левая сторона повторяет правую через полоборота, и стопа на педали.
import { V, deg, rad, round } from './kit.mjs';
import { Y, spin } from './body.mjs';

/** Кадров в секунду: педаль идёт по кругу быстро, и при обычных 15 кадрах стопа отставала бы от неё между кадрами на 3 мм. */
export const FPS = 30;
const TURN = Math.PI * 2;

/**
 * Ритм: ноги нажимают по очереди, у каждой — своя половина круга. ramp и work — какие её доли занимают разгон и усилие, остальное — мышцы отпускают.
 * Круг начинается с того, что правая отпускает: start — какая доля круга к этому времени прошла с начала её половины.
 */
export function pushing(turn, turns, { ramp = 0.25, work = 0.4 } = {}) {
  const half = [['down', ramp], ['up', work], ['top', 1 - ramp - work]].map(([id, k]) => ({ id, dur: (k * turn) / 2 })), of = (side) => (p) => ({ ...p, side });
  const one = [half[2]].map(of('r')).concat(half.map(of('l')), half.slice(0, 2).map(of('r'))), phases = [];
  let from = 0;
  for (let i = 0; i < turns; i++) for (const p of one) phases.push({ id: p.id, from: round(from), to: round((from += p.dur)), side: p.side });
  return { total: turn * turns, turn, phases, start: (ramp + work) / 2 };
}

/**
 * Повтор из двух зеркальных половин. trunk(a) ставит корпус при угле a (рад), side(a) — правые руку и ногу и возвращает место рукояти;
 * левая сторона — отражение правой через полоборота, поэтому и корпус через полоборота должен быть зеркальным. tracks(a) — числа для тренажёра.
 */
export function halves(b, log, { rhythm, first = 0, trunk, side, tracks, levels, gear }) {
  const n = Math.round(rhythm.turn * FPS), half = n / 2, keep = [], angle = (i) => first + (TURN * i) / n;
  if (n % 2) throw new Error('в круге должно быть чётное число кадров');
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < n; i++) { trunk(angle(i)); const at = side(angle(i)); keep[i] = { arm: b.arm.r, leg: b.leg.r, at }; }
  const res = b.repeat(rhythm, (t, i) => {
    const k = i % n, r = keep[k], l = keep[(k + half) % n];
    trunk(angle(k));
    b.arm.r = l.arm; b.leg.r = l.leg; b.mirror('r');
    b.arm.r = r.arm; b.leg.r = r.leg;
    return { at: { r: r.at, l: V(-l.at.x, l.at.y, l.at.z) }, tracks: tracks(angle(k)) };
  }, { log, fps: FPS });
  return { frames: res.frames, tempo: rhythm, extra: { fps: FPS, tracks: res.tracks, levels, gear: gear(res.frames, res.tracks) } };
}

/** Повтор, в котором обе стороны делают одно и то же: pose(t) ставит всё тело и возвращает { at, tracks } (см. Body.repeat). Первый круг — разгон. */
export function strokes(b, log, { rhythm, pose, levels, gear }) {
  const n = Math.round(rhythm.total * FPS);
  for (let i = 0; i < n; i++) pose(i / FPS); // разгон: первый кадр продолжает последний
  const { frames, tracks: { bar, ...tracks } } = b.repeat(rhythm, (t) => pose(t), { log, fps: FPS });
  return { frames, tempo: rhythm, extra: { fps: FPS, bar, tracks, levels, gear: gear(frames) } };
}

/** От голеностопа до подушечки стопы, м. */
export const BALL = 0.1147;
/** Стопа на педали: ось педали axle, подушечка стопы — над осью, носок наклонён вниз на tip °; x — середина педали от середины тренажёра, top — от оси до верха педали. */
export function onPedal(b, s, { axle, x, tip, yaw = 6, top, pole, sink }) {
  const d = BALL * Math.cos(rad(yaw)), c = Math.cos(rad(tip)), n = Math.sin(rad(tip));
  return b.step(s, { x: x - BALL * Math.sin(rad(yaw)), y: axle.y + top * c + d * n, z: axle.z + top * n - d * c, yaw, tip: -tip, pole, sink }); // y и z — точка педали под голеностопом
}

/** Угол в голеностопе: + носок на себя, − носок вытянут, 0 — подошва под прямым углом к голени. */
export function ankle(b, s, world = b.world()) {
  const f = b.joint('foot_' + s, world), shin = b.joint('shin_' + s, world).sub(f), toe = b.joint('toes_' + s, world).sub(f);
  return 90 - deg(shin.angleTo(toe)) + 23.8; // подушечка ниже голеностопа, поэтому линия к ней и у ровной стопы наклонена на 23,8°
}

/**
 * Ремешок поверх правой стопы, стоящей на педали: z — где он идёт (от оси педали, вперёд — плюс), gap — зазор до кожи.
 * Возвращает { z, line }: точки дуги от наружного края к внутреннему — [наружу от середины педали, вверх от её верха].
 */
export function strap(fig, { z, yaw = 6, width = 0.026, gap = 0.003, n = 12 }) {
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), { ids } = fig.select(/^(foot|toes)_r/, undefined, 0.5);
  const turn = spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)) - yaw), pts = ids.map((v) => V(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(a).applyQuaternion(turn));
  const low = Math.min(...pts.map((p) => p.y)), d = z + BALL * Math.cos(rad(yaw)), side = BALL * Math.sin(rad(yaw));
  const cut = pts.filter((p) => Math.abs(p.z - d) < width / 2 + 0.004).map((p) => [-p.x - side, p.y - low]);
  // касательные прямые со всех сторон сверху, отодвинутые на gap; их пересечения — углы ломаной
  const line = Array.from({ length: n }, (_, i) => { const f = (Math.PI * i) / (n - 1), c = Math.cos(f), s = Math.sin(f); return [c, s, Math.max(...cut.map(([x, y]) => x * c + y * s)) + gap]; });
  return { z, line: line.slice(1).map(([a2, b2, c2], i) => { const [a1, b1, c1] = line[i], k = a1 * b2 - a2 * b1; return [round((c1 * b2 - c2 * b1) / k), round((a1 * c2 - a2 * c1) / k)]; }) };
}
