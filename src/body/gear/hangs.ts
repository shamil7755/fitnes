import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLATES, plateGeometry, SHAFT } from './free';
import { SIDES, type Kit, type P3 } from './kit';
import { pullup } from './pull';

// Снаряды: турник. Широкая перекладина, параллельные рукояти, пояс с блином на цепи, петля ленты на перекладине.

/** Та же стойка с перекладиной, что и pullup, только шире в wide раз: для широкого хвата. */
export interface WideBar { kind: 'widebar'; height: number; r: number; ahead?: boolean; wide: number }
/**
 * Перекладина с двумя параллельными рукоятями: сама она впереди человека на z = ahead, рукояти приварены к ней и идут к нему, ±half от середины.
 * Середина ладони — z = 0, long — сколько рукояти за ней. height — ось, r — радиус рукоятей.
 */
export interface NeutralBar { kind: 'neutralbar'; height: number; r: number; ahead: number; half: number; long: number }
/**
 * Пояс для отягощения: skin — от середины до кожи, мм (строки — снизу вверх через step, углы — от z к x), track belt — его место и поворот.
 * Блин kg висит на цепи: rings — кольца на поясе [от середины, перед осью колец], drop — от них до цепи в отверстии блина; track hang — точка между кольцами и поворот.
 */
export interface DipBelt { kind: 'dipbelt'; kg: number; skin: number[][]; step: number; thick: number; half: number; drop: number }
/** Лента, захлёстнутая на перекладине: x — где, height и r — перекладина, width и thick — сама лента, tail — на сколько ниже оси узел. */
export interface Hitch { kind: 'hitch'; x: number; height: number; r: number; width: number; thick: number; tail: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function widebar(k: Kit, g: WideBar) {
  pullup(k, { ...g, kind: 'pullup' });
  k.group.children[k.group.children.length - 1].scale.x = g.wide;
}

export function neutralbar(k: Kit, g: NeutralBar) {
  pullup(k, { kind: 'pullup', height: g.height, r: g.r, ahead: true });
  const { bar, handle, mat } = k, o = k.group.children[k.group.children.length - 1], S = mat('steel');
  o.position.z = g.ahead;
  for (const s of SIDES) {
    const x = s * g.half, own = new THREE.Group();
    k.group.add(own);
    // муфта на перекладине, от неё труба с рукоятью и заглушкой
    bar(own, mat('frame'), [x - 0.032, g.height, g.ahead], [x + 0.032, g.height, g.ahead], g.r + 0.007, 28);
    bar(own, S, [x, g.height, g.ahead], [x, g.height, -g.long + 0.01], g.r - 0.0014, 24);
    handle(own, [x, g.height, 0.062], [x, g.height, -g.long], g.r);
  }
}

export function dipbelt(k: Kit, g: DipBelt) {
  const { mat } = k, belt = new THREE.Group(), hang = new THREE.Group(), steel = mat('steel');
  for (const [o, name] of [[belt, 'belt'], [hang, 'hang']] as const) {
    o.userData.moving = true;
    k.group.add(o);
    k.poses.push(({ at }) => { const b = at[name]; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); });
  }
  k.add(belt, beltGeometry(g), mat('pad'));
  // кольца на поясе: скоба в ткани и карабин
  const [r, w] = PLATES[g.kg], wire = 0.0028, hole = SHAFT.sleeveR, face = w / 2 + 0.006, parts: THREE.BufferGeometry[] = [];
  for (const s of SIDES) {
    const eye = new THREE.TorusGeometry(0.0135, 0.0032, 10, 28);
    parts.push(eye.translate(s * g.half, -0.002, 0));
    // цепь идёт от кольца к краю блина, дальше вдоль него к отверстию: одна ветвь спереди, другая сзади
    const top = V(s * 0.026, -g.drop + r - hole + 0.012, -s * face);
    links(parts, V(s * g.half, -0.014, 0), top, wire);
    links(parts, top, V(0, -g.drop, -s * face), wire);
  }
  links(parts, V(0, -g.drop, -face), V(0, -g.drop, face), wire);
  k.add(hang, mergeGeometries(parts.map((p) => p.toNonIndexed()))!, steel);
  parts.forEach((p) => p.dispose());
  const mid = -g.drop - hole + wire * 2.2, disc = k.add(hang, plateGeometry(r, w).rotateY(-Math.PI / 2), mat('plate'), 0, mid, -w / 2);
  disc.castShadow = true;
  for (const s of SIDES) {
    const label = k.badge(hang, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => weight(g.kg));
    label.position.set(0, mid, s * (w * 0.3 + 0.0008));
    if (s < 0) label.rotation.y = Math.PI;
  }
}

/** Пояс: полоса по коже — изнутри, снаружи и кромки. */
function beltGeometry({ skin, step, thick }: DipBelt) {
  const rows = skin.length, n = skin[0].length, pos: number[] = [], idx: number[] = [];
  const at = (i: number, j: number, out: number) => { const a = (j / n) * Math.PI * 2, r = skin[i][j % n] / 1000 + out; return [Math.sin(a) * r, (i - (rows - 1) / 2) * step, Math.cos(a) * r]; };
  const sheet = (rowsAt: number[][][]) => { // полоса между соседними рядами точек
    const from = pos.length / 3, wide = n + 1;
    for (const row of rowsAt) for (const p of row) pos.push(...p);
    for (let i = 0; i + 1 < rowsAt.length; i++) for (let j = 0; j < n; j++) { const a = from + i * wide + j, b = a + wide; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const ring = (i: number, out: number) => Array.from({ length: n + 1 }, (_, j) => at(i, j, out)), all = skin.map((_, i) => i);
  sheet(all.map((i) => ring(i, thick)));
  sheet([...all].reverse().map((i) => ring(i, 0.0002)));
  sheet([ring(0, 0.0002), ring(0, thick)]);
  sheet([ring(rows - 1, thick), ring(rows - 1, 0.0002)]);
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Звенья цепи от a до b: овал из проволоки, через одно повёрнуты на четверть оборота. */
function links(to: THREE.BufferGeometry[], a: THREE.Vector3, b: THREE.Vector3, wire: number) {
  const d = b.clone().sub(a), n = Math.max(1, Math.round(d.length() / 0.024)), step = d.length() / n, turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), R = 0.0088;
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(R, wire, 8, 20), p = g.attributes.position, half = Math.max(0, step / 2 + wire - R);
    for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) + Math.sign(Math.round(p.getY(v) * 1e6)) * half);
    if (i % 2) g.rotateY(Math.PI / 2);
    to.push(g.applyQuaternion(turn).translate(...a.clone().addScaledVector(d, (i + 0.5) * step).toArray()));
  }
}

/** Вес на блине — сверху и снизу, как на блинах штанги. */
function weight(kg: number) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d')!;
  cv.width = cv.height = 512;
  x.translate(256, 256);
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 67px Unbounded, Manrope, sans-serif';
  for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(`${kg} КГ`, 0, -184); x.restore(); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function hitch(k: Kit, g: Hitch) {
  const o = new THREE.Group(), C = k.mat('cord'), w = g.width, R = g.r + g.thick;
  o.position.set(g.x, g.height, 0);
  k.group.add(o);
  // лента обёрнута вокруг перекладины двумя витками, поперёк них — перехват, из-под него лента уходит вниз
  for (const s of SIDES) k.bar(o, C, [s * (w * 0.56) - w / 2, 0, 0], [s * (w * 0.56) + w / 2, 0, 0], R, 36);
  const lip: P3[] = [[-w * 0.98, -R * 0.35, R * 0.9], [-w * 0.5, -g.tail * 0.82, R * 0.78], [w * 0.5, -g.tail * 0.82, R * 0.78], [w * 0.98, -R * 0.35, R * 0.9]];
  k.tube(o, C, lip, g.thick * 1.15, 0.02, 14);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type HangsGear = WideBar | NeutralBar | DipBelt | Hitch;
export const HANGS = { widebar, neutralbar, dipbelt, hitch };
