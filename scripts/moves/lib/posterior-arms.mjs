// Руки, скрещённые на груди: ладони лежат у противоположных плеч, одно предплечье у груди, другое поверх него.
import { V } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, other, sign } from './body.mjs';
import { openHand } from './hands.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Расслабленная кисть: пальцы вместе и чуть согнуты, большой лежит вдоль ладони. */
export const LOOSE = { spread: -8, curl: [18, 24, 14], thumb: { thumb_01: { flexion: -10, abduction: -10, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 10 } } };

/** Каждая n-я точка участка: для подбора хватает редкой сетки. */
function thin(part, n) {
  const at = part.ids.map((_, i) => i).filter((i) => i % n === 0), take = (a, k, C) => { const o = new C(at.length * k); at.forEach((i, j) => { for (let e = 0; e < k; e++) o[j * k + e] = a[i * k + e]; }); return o; };
  return { ids: at.map((i) => part.ids[i]), P: take(part.P, 3, Float32Array), N: take(part.N, 3, Float32Array), J: take(part.J, 4, Uint8Array), W: take(part.W, 4, Float32Array) };
}

/** Насколько точки Q стоят над поверхностью S = { P, N }, м (минус — внутри неё). */
export function above(Q, S) {
  const out = [];
  for (let i = 0; i < Q.length; i += 3) {
    let best = Infinity, k = 0;
    for (let j = 0; j < S.P.length; j += 3) { const d = (Q[i] - S.P[j]) ** 2 + (Q[i + 1] - S.P[j + 1]) ** 2 + (Q[i + 2] - S.P[j + 2]) ** 2; if (d < best) { best = d; k = j; } }
    out.push((Q[i] - S.P[k]) * S.N[k] + (Q[i + 1] - S.P[k + 1]) * S.N[k + 1] + (Q[i + 2] - S.P[k + 2]) * S.N[k + 2]);
  }
  return out;
}

/**
 * Скрестить руки. under — чья рука ближе к груди; hands.under и hands.over: wrist — сустав кисти в позе покоя, palm — куда смотрит ладонь, pole — куда смотрит локоть
 * (числа для правой руки: она идёт влево, к x > 0). Рука сама отодвигается, если задевает тело. Считается стоя, а дальше руки едут вместе с корпусом.
 */
export function crossArms(fig, b, { under = 'l', girdle, hands, touch = 0.002 }, log) {
  const H = openHand(fig, LOOSE), keep = { pitch: b.pitch, shift: b.shift.clone() };
  b.pitch = 0; b.shift.set(0, 0, 0);
  for (const s of SIDES) { b.fingers[s] = structuredClone(H.fingers); Object.assign(b.arm[s], girdle); b.setArm(s, { flexion: 40, abduction: 0, rotation: 0, elbow: 100 }); }
  const trunk = {}, limb = {}, own = {}, tips = {};
  for (const s of SIDES) {
    const o = other(s);
    trunk[s] = thin(fig.select(new RegExp(`^(spine_0[1-5]|clavicle_[rl]|scapula_[rl]|pelvis|neck_0[12]|upper_arm(_ease\\d)?_${o})$`), (p, n) => n[2] > -0.5 && p[1] > 0.95), 9);
    limb[s] = thin(fig.select(new RegExp(`^(forearm|radius|hand)(_ease\\d)?_${o}$`)), 9);
    own[s] = thin(fig.select(new RegExp(`^(forearm|radius|hand)(_ease\\d)?_${s}$`)), 60);
    tips[s] = FINGERS.map((f) => fig.select(new RegExp(`^${f}_0[123]_${s}$`)));
  }
  const solve = (s, both) => {
    const k = -sign(s), { wrist, palm, pole } = hands[both ? 'over' : 'under'], p = V(k * wrist[0], wrist[1], wrist[2]), n = V(k * palm[0], palm[1], palm[2]).normalize(), side = V(k * pole[0], pole[1], pole[2]);
    const hits = (h) => { const Q = b.surface(own[s], h.world); return [above(Q, fig.surface(h.world, trunk[s])), both ? above(Q, fig.surface(h.world, limb[s])) : []]; };
    b.aimAt(s, p, side, 20);
    const r = b.reach(s, (h) => [at(h.wrist, p, 150), along(h.palm, n, 14), elbowTo(h, side, 60), hits(h).map((d) => d.map((v) => (v > -0.05 ? Math.min(0, v + touch) * 400 : 0)))], { stiff: 1.5, iters: 40, lim: { hand: [-30, 38], elbow: [2, 146], deviation: [-15, 20] } });
    const h = b.hand(s), [d, e] = hits(h), deep = (l) => (-Math.min(0, ...l.filter((v) => v > -0.05)) * 1000).toFixed(0);
    log?.(`рука ${s}: локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')} (от цели ${cm(h.wrist.distanceTo(p))} см), в туловище до ${deep(d)} мм${both ? `, в другую руку до ${deep(e)} мм` : ''}, ошибка ${r.error.toFixed(1)}, ${b.text(s)}`);
  };
  solve(under, false); solve(other(under), true);
  // пальцы ложатся на плечо: каждый сгибается, пока не коснётся его, но соседние не расходятся больше чем на 6°
  for (const s of SIDES) {
    const set = (i, c) => [0.7, 1, 0.6].forEach((w, j) => { const nm = `${FINGERS[i]}_0${j + 1}`; b.fingers[s][nm] = { ...H.fingers[nm], flexion: H.fingers[nm].flexion + c * w }; });
    const off = (i) => { const w = b.world(); return Math.min(...above(b.surface(tips[s][i], w), fig.surface(w, trunk[s]))); };
    const own = FINGERS.map((_, i) => { let lo = -16, hi = 14; for (let n = 0; n < 8; n++) { const c = (lo + hi) / 2; set(i, c); if (off(i) > -0.0015) lo = c; else hi = c; } return lo; }), mid = own.reduce((a, v) => a + v, 0) / own.length;
    own.forEach((c, i) => set(i, Math.min(mid + 6, Math.max(mid - 6, c))));
    log?.(`   пальцы ${s}: согнуты ещё на ${own.map((c) => c.toFixed(0)).join(', ')}°, от тела ${FINGERS.map((_, i) => (off(i) * 1000).toFixed(0)).join(', ')} мм`);
  }
  b.pitch = keep.pitch; b.shift.copy(keep.shift);
  return b;
}
