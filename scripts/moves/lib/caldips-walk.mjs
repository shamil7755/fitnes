// Ходьба на прямых руках по длинным брусьям: человек остаётся в кадре, а мимо него ровно едут брусья.
import { calmArms } from './climb-rope.mjs';
import { openHand } from './hands.mjs';
import { wayTrack } from './traps-walk.mjs';
import { ALONG, SIDES, V, along, at, clamp, cm, elbowTo, lerp, mixed, onBars, part, play, posture, rad, round, tell, timeline } from './caldips.mjs';

/** Вес задерживается то над одной рукой, то над другой: волна с плоскими вершинами от −1 до 1, полный круг — два шага. */
const sideways = (x) => (9 * Math.cos(Math.PI * x) - Math.cos(3 * Math.PI * x)) / 8;

/**
 * Шаги руками: way — 1 вперёд, −1 назад; step — на сколько продвигается тело за шаг (кисть переставляется на два), count — шагов в повторе (между стойками брусьев столько же),
 * beat — длительность шага, с (целое число кадров); sway — на сколько вес уходит вбок, к стоящей руке; off, on — доли шага, когда свободная кисть отрывается и встаёт; mid — когда тело проходит над стоящей кистью, lead — когда вес дальше всего вбок.
 * body — осанка для posture(); lift — на сколько поднимается кисть; bend — сгиб локтя у стоящей руки и в середине переноса, °; first — с какой доли какого шага начинается показ.
 * Высота тела, наклон плеч и лопатки находятся сами: обе руки остаются почти прямыми, пока кисти на жердях.
 */
export function handWalk(fig, log, { bars, way, step = 0.13, count = 8, beat = 13 / 15, sway = 0.066, off = 0.3, on = 0.86, mid = 0.58, lead = 0.58, lift = 0.044, bend = [9, 36], body, slant = 4, down = -8, first = 1.6, levels }) {
  const { b, P } = onBars(fig, log, { bars, slant }), grip = b.fingers.r, open = openHand(fig, { spread: 2, curl: [16, 24, 14] }).fingers, FPS = 15, N = Math.round(beat * FPS), T = round(count * beat), every = round(count * step), base = P.y;
  const sideOf = (k) => (((k % 2) + 2) % 2 === 0 ? 'r' : 'l'), wob = (f) => (-0.5 * step * Math.sin(2 * Math.PI * (f - mid))) / (2 * Math.PI), pole = { r: V(-0.4, 0, -1), l: V(0.4, 0, -1) };
  /** Где в этот миг кисть: место на жерди, раскрыты ли пальцы, сгиб локтя, стоит ли. */
  const hand = (s, tau) => {
    const k = Math.floor(tau + 1e-9), f = tau - k, cam = tau - mid, put = (z, up, more) => ({ p: V(((s === 'r' ? -1 : 1) * bars.width) / 2, base + up, way * step * (z - cam)), up, bend: bend[0], stands: true, ...more });
    if (sideOf(k) === s) return put(k, 0, { open: 1 - part(f, on - 1 - 0.05, on - 1 + 0.32) });
    const x = clamp((f - off) / (on - off)), stands = x <= 0 || x >= 1;
    return put(lerp(k - 1, k + 1, part(x, 0.03, 0.97)), lift * (part(x, 0, 0.5) - part(x, 0.5, 1)), { open: f < on - 0.06 ? part(f, off - 0.32, off + 0.05) : 1 - part(f, on - 0.05, on + 0.32), bend: lerp(...bend, Math.sin(Math.PI * x) ** 2), stands });
  };
  const points = (tau) => ({ r: hand('r', tau), l: hand('l', tau) });
  // тело: y — высота, roll — наклон плеч, up — лопатки; плечи опускаются на a м от градуса наклона и на e м от градуса лопатки
  const own = { y: b.shift.y, roll: 0, r: 0, l: 0 }, a = 0.191 * rad(1), e = 0.0017, SR = 3 ** 2, SE = 5 ** 2;
  const put = (tau, H, iters) => {
    posture(b, { spread: 0.5, turn: 0, pro: 3, up: 0, ...body });
    b.roll = own.roll; b.shift.y = own.y;
    for (const s of SIDES) { Object.assign(b.arm[s], { elevation: down + own[s], protraction: 3 + 45 * H[s].p.z }); b.fingers[s] = mixed(grip, open, H[s].open); }
    const c = b.com();
    b.shift.x += -sway * sideways(tau - lead) - c.x; b.shift.z += way * wob(tau - Math.floor(tau + 1e-9)) - c.z;
    return Math.max(...SIDES.map((s) => b.reach(s, (h) => [at(h.hold, H[s].p, 2000), along(h.dir, ALONG), elbowTo(h, pole[s], 130)], { wrist: -32, iters, lim: { hand: [-75, 30], deviation: [-28, 34] } }).error));
  };
  // от плеча до запястья при сгибе локтя 0, 1, 2… °: в этом скелете рука и при нуле чуть согнута
  const was = b.arm.r.elbow, reach = Array.from({ length: 80 }, (_, k) => { b.arm.r.elbow = k; const h = b.hand('r'); return h.shoulder.distanceTo(h.wrist); }), span = (k) => lerp(reach[Math.floor(k)], reach[Math.floor(k) + 1], k % 1);
  b.arm.r.elbow = was;
  /** На сколько должно подняться плечо, чтобы локоть согнулся ровно на столько, сколько нужно. */
  const spare = (s, { p, bend: k }) => { const h = b.hand(s), w = h.wrist.clone().sub(h.hold).add(p); return w.y + Math.sqrt(span(k) ** 2 - (w.x - h.shoulder.x) ** 2 - (w.z - h.shoulder.z) ** 2) - h.shoulder.y; };
  const table = [];
  for (let i = -6; i < 2 * N; i++) {
    const tau = (i + 2 * N) / N, H = points(tau);
    for (let lap = 0; lap < (i === -6 ? 30 : 9); lap++) {
      put(tau, H, 14);
      const R = spare('r', H.r), L = spare('l', H.l), k = (R - L + 2 * a * own.roll + e * (own.r - own.l)) / (4 * a * a * SR + 2 * e * e * SE), was = { ...own };
      own.roll = 2 * a * SR * k; own.r = e * SE * k; own.l = -own.r;
      own.y += (R + L) / 2 - (e * (own.r - was.r + own.l - was.l)) / 2;
    }
    const error = put(tau, H, 60);
    if (i < 0) continue;
    table.push({ H, ...own, shift: b.shift.clone(), arm: Object.fromEntries(SIDES.map((s) => { const q = b.rebase(s); return [s, { ...q, quat: q.quat.clone() }]; })) });
    if (i <= N) log(`${(i / N).toFixed(2)} шага: ошибка ${error.toFixed(1)}; локти ${b.arm.r.elbow.toFixed(0)} и ${b.arm.l.elbow.toFixed(0)}, плечи наклонены на ${own.roll.toFixed(1)}°, лопатки ${(down + own.r).toFixed(0)} и ${(down + own.l).toFixed(0)}, тяжесть x ${cm(b.com().x)}; кисти z ${cm(H.r.p.z)} и ${cm(H.l.p.z)}, подняты ${cm(H.r.up)} и ${cm(H.l.up)}; ${tell(b, P)}`);
  }
  const from = first * beat, time = timeline([['walk', T]], 0), row = (t) => Math.round((t + from) * FPS);
  const raw = (t) => {
    const w = table[row(t) % table.length];
    posture(b, { spread: 0.5, turn: 0, pro: 3, up: 0, ...body });
    b.roll = w.roll; b.shift.copy(w.shift);
    for (const s of SIDES) { Object.assign(b.arm[s], w.arm[s], { quat: w.arm[s].quat.clone(), fixed: undefined }); b.fingers[s] = mixed(grip, open, w.H[s].open); }
    return w.H;
  };
  const calm = calmArms(b, T, raw, { fps: FPS, width: 0.8 });
  return play(b, log, {
    time, levels, gear: [{ kind: 'longbars', height: bars.height, width: bars.width, r: bars.r, every, close: round((way * step) / 2) }],
    pose: (t) => { const H = raw(t); calm(t, { r: H.r.p, l: H.l.p }); return { at: Object.fromEntries(SIDES.filter((s) => H[s].stands).map((s) => [s, H[s].p])), tracks: { rail: wayTrack(way * step * (row(t) / N - mid), every) } }; },
  });
}
