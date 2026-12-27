// Жим вперёд с санями за спиной: шаг к рукоятям, остановка, жим — и сани подъезжают. Тело на экране стоит, а полоса под ним едет назад.
import { V, lerp, round, s5 } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, flip } from './body.mjs';
import { OVER } from './hang.mjs';

const FPS = 15;
/** Плавная кривая от p0 к p1; v0 и v1 — скорости на концах (на всю длину). */
const ease = (x, p0, v0, p1, v1) => { const x3 = x ** 3, x4 = x3 * x, x5 = x4 * x; return p0 + (p1 - p0) * (10 * x3 - 15 * x4 + 6 * x5) + v0 * (x - 6 * x3 + 8 * x4 - 3 * x5) + v1 * (-4 * x3 + 7 * x4 - 3 * x5); };
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const q = clamp(x); return q * q * (3 - 2 * q); };

/**
 * Повтор — два шага и два жима, вторая половина — отражение первой. dur — сколько секунд идут пауза на прямых руках, шаг, пауза у груди и жим.
 * Рукояти в это время: на шаге они стоят в воздухе (тело подходит к ним, полоса едет назад на D), на жиме уходят вперёд на те же D и тянут за собой сани.
 *
 * at0 — рукояти у груди [от середины, выше плечевых суставов, впереди них], x1 — от середины на прямых руках, lockout — сгиб локтя там, °.
 * feet: x — стопа от середины, yaw — носок наружу, front — насколько голеностоп передней стопы впереди таза, heel — на сколько ° поднята пятка задней, clear — высота переноса.
 * body: hip — высота таза, z — где он стоит, lean — наклон, spine, neck, turn — поворот таза за шагом, sway и bob — его ход вбок и вверх посреди шага.
 * eye — проушины саней [от середины, высота], reach — на сколько они позади рукояти на прямых руках (по горизонтали), top — толщина полосы.
 */
export function sledPress(b, log, { dur, at0: [x0, up, ahead], x1, lockout = 10, feet, body, begin, pole, axis = () => OVER, protraction = [-6, 8], elevation = [-3, -2], wrist = -10, eye, reach, top = 0.014, levels, gear, near }) {
  const names = ['top', 'down', 'touch', 'up'], list = [...names, ...names].map((id) => ({ id, dur: dur[id] })), one = names.reduce((s, id) => s + dur[id], 0), n = Math.round(one * 2 * FPS), half = n / 2;
  if (n % 2) throw new Error('в половине повтора должно быть целое число кадров');
  let from = 0;
  const rhythm = { total: round(one * 2), phases: list.map((p) => ({ id: p.id, from: round(from), to: round((from += p.dur)) })) };
  /** Что происходит на секунде t: step — доля шага по времени, moved — сколько его прошла полоса, u — насколько выжаты руки, k — номер половины. */
  const now = (t) => {
    const k = Math.floor(t / one + 1e-9) % 2; let x = t - Math.floor(t / one + 1e-9) * one;
    const [a, d, c] = [dur.top, dur.top + dur.down, dur.top + dur.down + dur.touch];
    const step = clamp((x - a) / dur.down), moved = s5(step);
    return { k, step, moved, u: x < d ? 1 - moved : x < c ? 0 : s5(clamp((x - c) / dur.up)) };
  };
  let D = 0.45;
  // ---------- ноги ----------
  const lift = [0.1, 0.92], v5 = (x) => 30 * x * x * (1 - x) ** 2;
  const legs = ({ k, step, moved }) => SIDES.map((s) => {
    const swings = (s === 'r') === (k === 0), base = { x: feet.x, yaw: feet.yaw, y: top };
    const { front, heel } = feet, z = body.z + front;
    if (!swings) return b.step(s, { ...base, z: z - D * moved, heel: heel * smooth((moved - 0.3) / 0.7) }); // опорная стоит на полосе и едет с ней
    if (step <= lift[0]) return b.step(s, { ...base, z: z - D * (1 + moved), heel: heel + 40 * moved });
    if (step >= lift[1]) return b.step(s, { ...base, z: z + D * (1 - moved) });
    const span = lift[1] - lift[0], q = (step - lift[0]) / span, [p, e] = lift.map((x) => s5(x));
    return b.step(s, { ...base, z: ease(q, z - D * (1 + p), -D * v5(lift[0]) * span, z + D * (1 - e), -D * v5(lift[1]) * span), y: top + feet.clear * 28.94 * q * q * (1 - q) ** 3 + feet.clear * 0.35 * 16 * (q * (1 - q)) ** 2, heel: ease(q, heel + 40 * p, 40 * v5(lift[0]) * span, 0, 0) + 15 * 16 * (q * (1 - q)) ** 2 });
  });
  // ---------- корпус ----------
  const trunk = ({ k, step, moved, u }) => {
    const way = k ? -1 : 1, w = way * (1 - 2 * moved), mid = Math.sin(Math.PI * step) ** 2; // w: 1 — впереди левая стопа, −1 — правая
    b.pitch = body.lean + (body.press ?? 0) * u; b.yaw = -body.turn * w; b.roll = 0;
    b.spine = { flexion: body.spine, rotation: body.turn * w / 5 }; b.neck = { flexion: body.neck };
    for (const s of SIDES) b.arm[s] = { ...b.arm[s], protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) };
    b.hipsAt(V(0, body.hip + body.bob * mid, body.z));
    b.shift.x += body.sway * way * mid - b.joint('spine_05').x; // плечи остаются посередине, поворот таза гасит он сам
  };
  // ---------- руки ----------
  const P0 = V(0, 0, 0), P1 = V(0, 0, 0), spot = (u) => P0.clone().lerp(P1, u);
  const arm = (u, iters = 60, { to = null, extra = [], more = () => [] } = {}) => b.reach('r', (h, e) => [at(h.hold, to ? to(e) : spot(u)), along(h.dir, axis(u)), elbowTo(h, pole[0].clone().lerp(pole[1], u), 140), more(h)], { extra, wrist, iters, lim: { hand: [-34, 34] } });
  const chest = { k: 0, step: 1, moved: 1, u: 0 }, out = { k: 0, step: 0, moved: 0, u: 1 };
  trunk(chest); legs(chest);
  const sh = b.joint('upper_arm_r').clone();
  P0.set(-x0, sh.y + up, sh.z + ahead);
  P1.set(-x1, P0.y, P0.z + 0.45);
  b.aim('r', begin);
  let r = arm(0, 200);
  const say = (name) => { const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')} (от плеча ${cm(h.hold.y - h.shoulder.y)} ${cm(h.hold.z - h.shoulder.z)}), локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(2)}, ${b.text()}`); };
  say('у груди');
  const mix = (v) => ({ k: 0, step: 1 - v, moved: 1 - v, u: v });
  for (let i = 1; i <= 12; i++) { trunk(mix(i / 13)); arm(i / 13); }
  trunk(out); legs(out);
  // руки вперёд, пока локоть не разогнётся до lockout: на столько и шагает тело
  for (let i = 0; i < 3; i++) { const p = P1.clone(); r = arm(1, 150, { to: ([d]) => p.clone().add(V(0, 0, d)), extra: [[0, -0.2, 0.2]], more: (h) => (h.a.elbow - lockout) * 3 }); P1.z += r.extra[0]; }
  D = round(P1.z - P0.z);
  P1.z = P0.z + D;
  trunk(out); r = arm(1, 100);
  say('руки прямые');
  const L = Math.hypot(reach, P1.y - eye[1], x1 - eye[0]), hook = (p) => p.z - Math.sqrt(L * L - (p.y - eye[1]) ** 2 - (Math.abs(p.x) - eye[0]) ** 2);
  log(`шаг и жим по ${cm(D)} см, стропа ${cm(L)} см, проушины от ${cm(hook(P0))} до ${cm(hook(P1))}, пятка задней стопы ${cm(body.z + feet.front - D - 0.07)}`);

  // правая сторона считается по всему кругу, левая — её отражение через полповтора
  const keep = [], worst = { e: 0, miss: 0, knee: [] };
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < n; i++) {
    const c = now(i / FPS);
    trunk(c);
    const [leg] = legs(c), e = arm(c.u);
    if (lap) { worst.e = Math.max(worst.e, e.error); worst.miss = Math.max(worst.miss, leg.miss); worst.knee.push(leg.knee); }
    keep[i] = { arm: b.arm.r, leg: b.leg.r, at: spot(c.u) };
  }
  const res = b.repeat(rhythm, (t, i) => {
    const c = now(t), p = keep[i], q = keep[(i + half) % n];
    trunk(c);
    b.arm.r = q.arm; b.leg.r = q.leg; b.mirror('r');
    b.arm.r = p.arm; b.leg.r = p.leg;
    const a = Math.PI * (c.k + c.moved);
    return { at: { r: p.at, l: flip(q.at) }, tracks: { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], sled: [round(hook(p.at))] } };
  }, { log, fps: FPS, grips: 'rl' });
  log(`колено правой: ${worst.knee.filter((_, i) => i % 3 === 0).map((k) => k.toFixed(0)).join(' ')}; ошибка рук до ${worst.e.toFixed(1)}${worst.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${worst.miss.toFixed(0)} мм` : ''}`);
  const { grip, gripL, ...tracks } = res.tracks;
  const G = gear({ D, L, hook: [hook(P0), hook(P1)] });
  near?.(res, { D, P0, P1 });
  return { frames: res.frames, tempo: rhythm, extra: { grip, gripL, tracks, levels, gear: G } };
}
