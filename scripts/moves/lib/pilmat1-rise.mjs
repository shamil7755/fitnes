// Пилатес: корпус поднимается от коврика до равновесия на копчике (тизеры) и катится по круглой спине, не меняя формы.
// Голова — к −z, верх коврика — F.
import { V, lerp } from './kit.mjs';
import { SIDES, Y, cm } from './body.mjs';
import { evenly } from './pilates-roll.mjs';
import { cushion, glide, rolling } from './pilates2-mat.mjs';
import { F } from './situps-floor.mjs';
import { root } from './solve.mjs';

/** Чем тело лежит на коврике: таз, спина, затылок. */
export const BACK = [/^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6];
/** Мягкая опора под спиной. */
export const softBack = (b, volume = 1e-5) => cushion(b, { part: b.patch('спина на коврике', ...BACK), top: F, volume });

/**
 * Подъём до равновесия на копчике: голова, лопатки, поясница — и таз. Каждый сустав идёт от лёжа (flat) через самый круглый изгиб (curl) к верхнему (high), ° снизу вверх; neck — [[доля пути, ° на сустав], …];
 * mid — наклон таза по дороге; start — с чего искать его лёжа и наверху: там центр тяжести стоит точно над опорой (at — на сколько м впереди неё, [лёжа, наверху]).
 * legs(u) и arms(u) ставят ноги и руки. Возвращает { pose(u), way(доля времени) → u, low, top, bed }: спина катится по коврику без скольжения, way ведёт корпус и руки с ровной скоростью (ease — доля разгона).
 */
export function upToV(b, { legs, arms, flat = [4, 4, 3, 1, 0], curl = [15, 17, 17, 16, 14], high = [8, 7, 5, 3, 2], neck = [[0, 0], [0.22, 10], [0.6, 9], [1, 3]], mid = [[0.2, -98], [0.36, -101], [0.5, -96], [0.68, -70], [0.84, -48]], start = [-97, -41], at = [0, 0], ease = 0.4 }, log) {
  const bed = softBack(b), spine = flat.map((v, i) => glide([[0, v], [0.32 - 0.07 * i, v], [0.64 - 0.075 * i, curl[i]], [1, high[i]]])), nod = glide(neck);
  const set = (u, p) => { b.spine = { flexion: spine.map((f) => f(u)) }; b.neck = { flexion: nod(u) }; b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); legs(u); };
  const even = (u, p0, off) => root((p) => { set(u, p); arms(u); return (b.com().z - bed.press().z - off) * 100; }, p0, p0 + 1, 0.02), low = even(0, start[0], at[0]), top = even(1, start[1], at[1]);
  const pelvis = glide([[0, low], ...mid, [1, top]]);
  set(0, low); arms(0);
  const z = rolling(b, bed, (k) => set(k, pelvis(k)));
  const pose = (u) => { set(u, pelvis(u)); b.shift.z = z(u); const r = bed.settle(); arms(u); return r; };
  log?.(`таз: лёжа ${low.toFixed(1)}°, в равновесии ${top.toFixed(1)}°, прокатился на ${cm(z(1))} см; коврик вдавлен на ${[0, 0.25, 0.5, 0.75, 1].map((u) => (pose(u).deep * 1000).toFixed(0)).join(', ')} мм`);
  const way = evenly((u) => { pose(u); const w = b.world(); return [[1, b.joint('upper_arm_r', w)], [0.6, b.joint('hand_r', w)], [0.4, b.joint('root', w)]]; }, { n: 90, ease });
  return { pose, way, low, top, bed };
}

/**
 * Перекат по круглой спине: тело не меняет формы (её ставит put()), наклон таза идёт от равновесия до back°. start — с чего искать равновесие.
 * Возвращает { pose(u), sit, bed }: u = 1 — равновесие, 0 — на лопатках; pose ставит и форму, и место.
 */
export function rocking(b, { put, start = -50, back = -160, volume = 1e-5 }, log) {
  const bed = softBack(b, volume), lean = (p) => { b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); put(); };
  const sit = root((p) => { lean(p); return (b.com().z - bed.press().z) * 100; }, start, start + 3, 0.01), z = rolling(b, bed, (k) => lean(lerp(sit, back, k)), 160);
  const pose = (u) => { lean(lerp(back, sit, u)); b.shift.z = z(1 - u); return bed.settle(); };
  const head = b.patch('голова целиком', /^(neck|head)/), text = [1, 0.75, 0.5, 0.25, 0].map((u) => { const { deep } = pose(u); return `${(deep * 1000).toFixed(0)}/${cm(b.gap(head, Y, F))}`; });
  log?.(`в равновесии таз ${sit.toFixed(1)}°, прокатился на ${cm(-z(1))} см; коврик вдавлен, мм / голова над ним, см: ${text.join(', ')}`);
  return { pose, sit, bed };
}
/** Ход маятника: из равновесия срывается медленно, у лопаток разворачивается без остановки. */
export const ride = (k) => 1.5 * k ** 2 + k ** 3 - 1.5 * k ** 4;
export { F, SIDES, V };
