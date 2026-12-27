// Пальцы на зацепках фингерборда: узкая и глубокая полка, скруглённый слопер. Кисть держит не рукоять, а кромку,
// поэтому подгонка находит и сгибы пальцев, и как вся кисть стоит относительно доски.
import * as THREE from 'three';
import { GRIP, V, deg, rad } from './kit.mjs';
import { minimize } from './solve.mjs';
import { FINGERS, axes, skin } from './grips-fingers.mjs';

const NAMES = FINGERS.flatMap((f) => [1, 2, 3].map((k) => `${f}_0${k}`));
const THUMB = ['thumb_01', 'thumb_02', 'thumb_03'];

/**
 * Разрез зацепки: z — вглубь доски от её лица, y — вверх от верха полки, м; кромка — в нуле. r — скругление кромки, depth — глубина полки до стенки (нет — стенки нет).
 * Возвращает расстояния до полки и до стенки (минус — внутри дерева).
 */
export const profile = ({ r, depth = Infinity }) => ({
  shelf(z, y) { const a = r - z, b = y + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; },
  wall: (z) => depth - z,
});

/**
 * Подогнать правую кисть к зацепке. want: pip — сгиб средних суставов, ° (как их видно, а не от позы покоя); tip — на сколько подушечки заходят за кромку, мм;
 * flat — наклон последних фаланг к полке, ° (плюс — кончик ниже); lean — наклон кисти к доске, °; round — это слопер: на него ложатся все фаланги.
 * slant — на сколько ° кромка идёт наискось через кисть: так запястье почти не заломлено. Возвращает { grip, offset, q, slant } для Body: offset — точка кромки между средним и безымянным пальцем в осях кисти, q — поворот кисти в мире (доска перед человеком).
 */
export function onHold(fig, hold, { pip, tip, flat = 0, lean = 6, mcp = 12, round = false, slant = 12, thumb = [-6, 6, 4, 10, 14], away = 4 }, log) {
  const parts = skin(fig, 2), A = axes(fig, slant), S = profile(hold), id = fig.rig.index.get('hand_r'), like = Object.fromEntries(NAMES.map((n) => [n, { spread: GRIP[n].spread ?? 0 }]));
  let t = thumb;
  const fingers = (x) => ({ ...Object.fromEntries(NAMES.map((n, i) => [n, { ...like[n], flexion: x[i] }])), thumb_01: { flexion: t[0], abduction: t[1], rotation: t[2] }, thumb_02: { flexion: t[3] }, thumb_03: { flexion: t[4] } });
  const look = (x) => {
    const { world } = fig.pose(fingers(x)), inv = world[id].clone().invert(), c = Math.cos(rad(x[12])), s = Math.sin(rad(x[12])), v = V(0, 0, 0);
    // из осей кисти — в разрез доски
    const to = (p) => { const o = p.dot(A.out) - x[13] / 1000, t = p.dot(A.tip) - x[14] / 1000; return [o * c + t * s, t * c - o * s, p.dot(A.along)]; };
    const joint = (n) => to(fig.joint(world, n + '_r').applyMatrix4(inv)), out = {};
    for (const [k, part] of Object.entries(parts)) {
      const { P } = fig.surface(world, part);
      let near = Infinity, wall = Infinity, far = -Infinity, low = Infinity;
      for (let i = 0; i < P.length; i += 3) { const [z, y] = to(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv)); near = Math.min(near, S.shelf(z, y)); wall = Math.min(wall, S.wall(z)); far = Math.max(far, z); low = Math.min(low, y); }
      out[k] = { near: near * 1000, wall: wall * 1000, far: far * 1000, low: low * 1000 };
    }
    const line = {};
    for (const f of FINGERS) {
      const j = [1, 2, 3].map((k) => joint(`${f}_0${k}`)), end = tipOf(fig, f), T = to(end.clone().applyMatrix4(world[fig.rig.index.get(`${f}_03_r`)]).applyMatrix4(inv));
      const dir = (a, b) => V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [dir(j[0], j[1]), dir(j[1], j[2]), dir(j[2], T)];
      line[f] = { mcp: deg(Math.atan2(d[0].x, d[0].y)), pip: deg(d[0].angleTo(d[1])), dip: deg(d[1].angleTo(d[2])), down: deg(Math.atan2(-d[2].y, d[2].x)), at: T };
    }
    return { out, line };
  };
  const base = round ? [18, 34, 14] : [20, 62, 6], x0 = [...FINGERS.flatMap(() => base), lean, 30, 60];
  const s = minimize(x0, (x) => {
    const { out, line } = look(x), e = [];
    FINGERS.forEach((f, i) => {
      const [a, b, c] = [1, 2, 3].map((k) => out[`${f}_0${k}`]), l = line[f];
      if (round) e.push(c.near + 2.2, b.near + 1.8, (a.near + 1) * 0.5, (c.far - tip) * 0.25);
      else e.push(c.near + 2.4, (c.far - tip) * 1, (l.down - flat) * 0.3, Math.min(0, b.near + 1.5) * 1.2, Math.min(0, a.near + 1) * 1.2);
      e.push(Math.min(0, c.wall + 1) * 1.5, (l.pip - pip[i]) * (round ? 0.04 : 0.09));
      if (i) e.push((line[f].mcp - line[FINGERS[i - 1]].mcp) * 0.1, round ? (x[i * 3 + 1] - x[i * 3 - 2]) * 0.06 : 0);
      e.push((l.mcp - mcp) * 0.05);
    });
    e.push(Math.min(0, out.hand.near - (round ? -1.5 : 2)) * 1.2, (x[12] - lean) * 0.25);
    return e;
  }, [...FINGERS.flatMap(() => [[-35, 90], [-25, 110], [-20, 60]]), [-30, 40], [-60, 160], [-60, 200]], { h: 0.1, iters: 80 });
  // большой палец не держит: лежит сбоку от указательного и не достаёт до доски
  const near = (P, Q) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) for (let j = 0; j < Q.length; j += 3) m = Math.min(m, (P[i] - Q[j]) ** 2 + (P[i + 1] - Q[j + 1]) ** 2 + (P[i + 2] - Q[j + 2]) ** 2); return Math.sqrt(m) * 1000; };
  t = minimize(thumb, (y) => {
    t = y;
    const { out } = look(s.x), { world } = fig.pose(fingers(s.x)), P = Object.fromEntries(['thumb_02', 'thumb_03', 'index_01', 'index_02'].map((k) => [k, fig.surface(world, parts[k]).P])), e = THUMB.map((k) => Math.min(0, out[k].near - away));
    for (const [a, b] of [['thumb_03', 'index_01'], ['thumb_03', 'index_02'], ['thumb_02', 'index_01']]) e.push(Math.min(0, near(P[a], P[b]) - 3) * 1.5);
    return [...e, ...y.map((v, i) => (v - thumb[i]) * 0.06)];
  }, [[-30, 45], [-20, 58], [-30, 42], [-12, 60], [-15, 60]], { h: 0.2, iters: 40 }).x;
  const { out, line } = look(s.x), g = s.x[12], c = Math.cos(rad(g)), sn = Math.sin(rad(g));
  const world = new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, -sn, c), V(0, c, sn)), own = new THREE.Matrix4().makeBasis(A.along, A.out, A.tip);
  const mid = (line.middle.at[2] + line.ring.at[2]) / 2, offset = A.along.clone().multiplyScalar(mid).addScaledVector(A.out, s.x[13] / 1000).addScaledVector(A.tip, s.x[14] / 1000);
  log?.(`зацепка: ошибка ${Math.sqrt(s.cost).toFixed(1)}, наклон кисти ${g.toFixed(0)}°, кромка от ладони ${s.x[13].toFixed(0)}, к пальцам ${s.x[14].toFixed(0)} мм`);
  for (const f of FINGERS) log?.(`  ${f}: сгибы ${line[f].mcp.toFixed(0)}/${line[f].pip.toFixed(0)}/${line[f].dip.toFixed(0)}, кончик вниз ${line[f].down.toFixed(0)}°, за кромкой ${out[f + '_03'].far.toFixed(1)} мм; до дерева ${[1, 2, 3].map((k) => out[`${f}_0${k}`].near.toFixed(1)).join(' ')}, до стенки ${out[f + '_03'].wall.toFixed(1)}`);
  log?.(`  ладонь ${out.hand.near.toFixed(1)}, большой ${t.map((v) => v.toFixed(0)).join('/')}: ${THUMB.map((k) => out[k].near.toFixed(1)).join(' ')}`);
  return { grip: fingers(s.x), offset: offset.toArray(), slant, q: new THREE.Quaternion().setFromRotationMatrix(world.multiply(own.transpose())), lean: g };
}

/** Кончик пальца в осях его последней фаланги. */
function tipOf(fig, f) {
  const own = (fig._tips ??= {});
  if (own[f]) return own[f];
  const { world } = fig.pose({}), w = world[fig.rig.index.get(`${f}_03_r`)], inv = w.clone().invert(), { P } = fig.surface(world, skin(fig, 1)[`${f}_03`]), all = [];
  for (let i = 0; i < P.length; i += 3) all.push(V(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv));
  all.sort((a, b) => b.length() - a.length());
  const c = V(0, 0, 0), n = Math.max(4, Math.round(all.length * 0.15));
  for (const p of all.slice(0, n)) c.addScaledVector(p, 1 / n);
  return (own[f] = c);
}
