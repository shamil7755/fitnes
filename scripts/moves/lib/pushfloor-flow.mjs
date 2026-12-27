// Отжимания, в которых тело складывается и прогибается: ладони и подушечки стоп стоят на месте, поза задаётся тремя углами — изломом в тазу, сгибом коленей и сгибом локтей.
// Каждый кадр считается точно, а углы между ключевыми позами меняются плавно (без остановок там, где поза проходная).
import { curve } from './jumps-air.mjs';
import { bones, legBy } from './flow-limbs.mjs';
import { deg } from './kit.mjs';
import { elbow as elbowAt, film, newton, rad, spin, V, xyz, cm } from './pushfloor.mjs';

const X = V(1, 0, 0), SIDES = ['r', 'l'];

/**
 * Поставить тело: line — излом в тазу (0 — прямая линия, плюс — таз выше, минус — прогиб), knee — сгиб коленей, elbow — сгиб локтей, phi — угол подошв к полу.
 * spot — место правой ладони, how — куда смотрят локти; если опора — предплечье (lib/matplank.mjs), в spot есть локоть E и длина плеча long, сгиб локтей тогда не нужен.
 * Начинает с того, как тело стоит сейчас.
 */
export function fold(b, { line, knee = 3, elbow, phi }, spot, how) {
  const { fig } = b, L = bones(fig, 'leg', 'r').span(knee), D = spot.E ? spot.long : bones(fig, 'arm', 'r').span(elbow), far = spot.E ?? spot.p, A = {};
  for (const s of SIDES) { b.phi[s] = phi; A[s] = b.sole(s, b.feet[s], phi, 0); }
  Object.assign(b, { yaw: 0, twist: 0 });
  const f = ([pitch, y, z]) => {
    b.pitch = pitch; b.shift.set(0, y, z);
    const W = b.world(), H = b.joint('thigh_r', W), g = V(0, H.y - A.r.p.y, H.z - A.r.p.z).applyQuaternion(spin(X, -pitch)), S = b.prop('r', spot, how).S;
    return [(H.distanceTo(A.r.p) - L) * 200, (deg(Math.atan2(g.z, g.y)) + line) * 0.5, (S.distanceTo(far) - D) * 200];
  };
  const r = newton([b.pitch, b.shift.y, b.shift.z], f, [0.01, 1e-4, 1e-4], 1e-5), W = b.world(), hip = W[b.id('pelvis')];
  b.info = { off: r.size, legs: {} };
  for (const s of SIDES) b.info.legs[s] = legBy(b, s, { ...A[s], axis: X }, hip);
  b.props(spot, how);
  return b;
}

const LISTS = ['spine', 'neck'];
/** Кривые всех величин по ключам [{ t, line, elbow, spine: [5], … }]: ключ может задавать не всё. period — повтор по кругу. */
export function tracksOf(keys, period) {
  const names = [...new Set(keys.flatMap((k) => Object.keys(k)))].filter((n) => n !== 't' && n !== 'id'), one = {};
  for (const n of names) {
    const own = keys.filter((k) => k[n] !== undefined);
    one[n] = LISTS.includes(n) ? own[0][n].map((_, i) => curve(own.map((k) => [k.t, k[n][i]]), period)) : curve(own.map((k) => [k.t, k[n]]), period);
  }
  return (t) => Object.fromEntries(names.map((n) => [n, LISTS.includes(n) ? one[n].map((c) => c(t)) : one[n](t)]));
}

/** Встать в позу k: кроме углов — позвоночник, шея и лопатки. tuck — куда смотрят локти именно в этой позе (° наружу от «прямо назад»), иначе — как в how. */
export function stand(b, k, spot, how) {
  if (k.spine) b.spine = { flexion: k.spine };
  if (k.neck) b.neck = { flexion: k.neck };
  b.blades(k.blades ?? 0, k.lift);
  if (k.tuck !== undefined) { const pole = elbowAt(k.tuck); how = { straight: pole, bent: pole }; }
  return fold(b, k, spot, how);
}

/** Поза на доле k пути от a к c. */
export const between = (a, c, k) => Object.fromEntries(Object.keys(c).map((n) => { const from = a[n] ?? c[n]; return [n, Array.isArray(c[n]) ? c[n].map((v, i) => from[i] + (v - from[i]) * k) : from + (c[n] - from) * k]; }));
/** Дойти до позы key из прямого упора — постепенно: сразу в далёкую позу решение может не сойтись. b.origin — если начинать надо не с упора: функция ставит тело и возвращает эту позу. */
export function near(b, key, spot, how, n = 24) {
  if (!b.origin) b.lay({ at: V(0, 0.5, 1.27) });
  const from = b.origin ? b.origin() : { line: 1.5, knee: 3, elbow: 20, phi: b.phi.r, spine: b.spine.flexion, neck: [-4, -4, -4], blades: 8 };
  for (let i = 1; i <= n; i++) stand(b, between(from, key, i / n), spot, how);
  return b;
}

/**
 * Весь повтор: keys — позы по времени, phases — [[имя, длительность], …]. Печатает, где плечи, таз и колени в каждом ключе.
 * watch — что ещё печатать: (b) → строка.
 */
export function wave(b, log, { spot, how, keys, phases, watch = () => '', gear, ...rest }) {
  let sum = 0, was = 0;
  const spans = phases.map(([id, d]) => { sum += d; const to = Math.round(sum * 15) / 15, dur = to - was; was = to; return { id, dur }; }), dur = was, at = tracksOf(keys, dur), start = { ...at(0) };
  near(b, start, spot, how);
  const go = (a, c, n) => { for (let i = 1; i <= n; i++) stand(b, between(a, c, i / n), spot, how); };
  const say = (name) => { const W = b.world(), H = b.joint('thigh_r', W), K = b.joint('shin_r', W); log(`${name}: ${b.text().split('\n').slice(0, 2).join('')} | таз ${xyz(H)} колено ${xyz(K)} ${watch(b)}`); };
  let last = 0;
  for (const k of keys) { const n = Math.max(1, Math.round((k.t - last) * 15)); for (let i = 1; i <= n; i++) stand(b, at(last + ((k.t - last) * i) / n), spot, how); last = k.t; say(k.id ?? k.t); }
  go(at(last), start, 60);
  return film(b, log, { dur, pose: (t) => stand(b, at(t), spot, how), phases: spans, gear: () => gear(b), ...rest });
}
/** Подобрать величины ключа names так, чтобы miss(b) стало нулём: miss возвращает столько же чисел. key уже близок к нужному. */
export function tune(b, key, names, miss, spot, how) {
  near(b, key, spot, how);
  const out = { ...key }, r = newton(names.map((n) => key[n]), (x) => { names.forEach((n, i) => { out[n] = x[i]; }); stand(b, out, spot, how); return miss(b); }, names.map(() => 0.05), 1e-4);
  if (r.size > 0.01) throw new Error(`поза «${key.id}» не подобралась: ${r.size.toFixed(3)}, ${names.map((n) => `${n} ${out[n].toFixed(1)}`).join(', ')}`);
  return out;
}
export { cm, deg, rad };
