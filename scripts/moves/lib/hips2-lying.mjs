// Пакет hips2, лёжа: вращение верхнего бедра на боку (обратная «ракушка» и две «ракушки» подряд) и отведение прямой ноги на спине.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Y, cm, flip, xyz } from './body.mjs';
import { floorText, legDown, partOf, ray, shellLeg, stacked } from './sidelying.mjs';
import { leg as air, legDir } from './pilates-supine.mjs';
import { minimize } from './solve.mjs';

const THIGH = 0.4223, SHIN = 0.3995, sum = (g) => (g * 1000).toFixed(0);
/** Нижняя нога на боку: бёдра и колени согнуты, как в «ракушке». */
export const lowShell = (b) => legDown(b, { ahead: 3, bend: 88, foot: 0 });
/** Верхняя нога, пока тело ищет опору: примерно там же, где нижняя. */
export const overLow = (b) => { b.leg.r = structuredClone({ thigh: { flexion: 45 }, shin: { flexion: 88 }, foot: {}, toes: {} }); };
const legGap = (b) => Math.min(...[['бедро r', 'бедро l'], ['голень r', 'голень l'], ['бедро r', 'голень l'], ['голень r', 'бедро l']].map(([p, q]) => stacked(b, partOf(b, p), partOf(b, q))));

/**
 * Обратная «ракушка»: колени лежат одно на другом, верхняя голень поворачивается вокруг бедра, стопа поднимается.
 * press — насколько колени прижаты, м. Возвращает raise(°): 0 — стопы вместе.
 */
export function footUp(b, { press = 0.004 } = {}, log) {
  const shell = shellLeg(b);
  let lo = 0, hi = 30;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; shell(m); if (legGap(b) + press > 0) hi = m; else lo = m; }
  shell((lo + hi) / 2);
  const K = b.joint('shin_r'), h = b.joint('thigh_r'), A = b.joint('foot_r'), axis = K.clone().sub(h).normalize(), foot = b.leg.r.foot.quat.clone(), up = A.clone().sub(K).applyAxisAngle(axis, 0.1).y > A.y - K.y ? 1 : -1;
  log?.(`колени вместе при ${((lo + hi) / 2).toFixed(1)}°: ${xyz(K)} | ${xyz(b.joint('shin_l'))}, зазор ног ${sum(legGap(b))} мм, стоп ${sum(stacked(b, partOf(b, 'стопа r'), partOf(b, 'стопа l')))} мм`);
  return (v) => {
    const r = b.legTo('r', { p: A.clone().sub(K).applyAxisAngle(axis, up * rad(v)).add(K), q: new THREE.Quaternion(), pole: axis.clone() });
    b.leg.r.foot = { quat: foot.clone() }; b.leg.r.toes = {};
    return { ...r, gap: legGap(b) * 1000 };
  };
}

/**
 * Верхняя нога на весу, согнута: ahead — на сколько ° бедро вынесено вперёд от линии тела, up — на сколько поднято над полом;
 * turn — поворот голени вокруг бедра: 0 — вровень с коленом, плюс — стопа выше колена. foot — стопа относительно голени.
 */
export function openLeg(b, { ahead = 45, up, turn, bend = 88, foot }) {
  const d = ray(ahead, up), v = Y.clone().addScaledVector(d, -d.y).normalize(), w = d.clone().cross(v), k = rad(bend), a = rad(turn);
  const s = d.clone().multiplyScalar(Math.cos(k)).addScaledVector(w, Math.sin(k) * Math.cos(a)).addScaledVector(v, Math.sin(k) * Math.sin(a));
  const r = b.legTo('r', { p: b.joint('thigh_r').addScaledVector(d, THIGH).addScaledVector(s, SHIN), q: new THREE.Quaternion(), pole: d });
  b.leg.r.foot = foot; b.leg.r.toes = {};
  return r;
}
/** Зазоры верхней ноги с нижней, мм, и что лежит на коврике. */
export const shellText = (b) => `колени ${xyz(b.joint('shin_r'))} | ${xyz(b.joint('shin_l'))}, голеностоп ${xyz(b.joint('foot_r'))}; ноги ${sum(legGap(b))} мм, стопы ${sum(stacked(b, partOf(b, 'стопа r'), partOf(b, 'стопа l')))} мм; ${floorText(b)}`;

/** Расслабленная стопа лежащего человека: носок смотрит вверх и чуть вперёд. */
const SOFT = { foot: { dorsiflexion: -24 }, toes: { extension: 0 } };
/** Прямая нога лежит на полу: икра и пятка касаются коврика. out — на сколько ° отведена, turnout — носок наружу, °. Возвращает { angle, bend }. */
export function restLeg(b, s, { top, out = 4, turnout = 10 }) {
  const calf = b.patch('calf ' + s, new RegExp(`^shin(_ease\\d)?_${s}`)), heel = b.patch('foot ' + s, new RegExp(`^(foot|toes)_${s}`)), pole = V(-Math.sin(rad(turnout)), Math.cos(rad(turnout)), 0);
  const put = ([angle, bend]) => air(b, s, { dir: legDir(s, angle, -out), bend, pole: s === 'r' ? pole : flip(pole), ...SOFT });
  const r = minimize([-2, 5], (x) => { put(x); const w = b.world(); return [b.gap(calf, Y, top, w) * 1000 + 4, b.gap(heel, Y, top, w) * 1000 + 3]; }, [[-15, 5], [1, 20]], { h: 0.02, iters: 30 });
  put(r.x);
  return { angle: r.x[0], bend: r.x[1] };
}
/**
 * Прямая нога уходит в сторону над полом, как через низкое препятствие: 0 — лежит, 1 — отведена на out °.
 * over — на сколько ° она выше на полпути, end — насколько выше пола в конце. rest — от restLeg.
 */
export function aside(b, u, { rest, from = 4, out = 34, over = 5, end = 3, turnout = 10 }) {
  const pole = V(-Math.sin(rad(turnout)), Math.cos(rad(turnout)), 0), rise = Math.min(1, u / 0.25), k = rise * rise * (3 - 2 * rise);
  return air(b, 'r', { dir: legDir('r', rest.angle + end * k + over * 4 * u * (1 - u), -lerp(from, out, u)), bend: lerp(rest.bend, 3, k), pole, ...SOFT });
}
export { cm };
