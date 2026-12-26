import * as THREE from 'three';
import { SIDES, corners, type Kit, type P3, type Sample } from './kit';

// Снаряды: игры с мячом.

/**
 * Мяч для игры: рисунок — как у настоящего, цвета нейтральные. Путь ball — точка и поворот (семь чисел).
 * seen — крайние места полёта, которые должны поместиться в кадр.
 */
export interface GameBall { kind: 'gameball'; style: 'football' | 'basketball' | 'volleyball' | 'tennis'; r: number; seen?: P3[] }

type Dir = [number, number, number];
const unit = ([x, y, z]: Dir): Dir => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, dot = (a: Dir, b: Dir) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const F = (1 + Math.sqrt(5)) / 2;
/** Середины пятиугольников и шестиугольников футбольного мяча. */
const PENTA = SIDES.flatMap((a) => SIDES.flatMap((b) => [[0, a, b * F], [a, b * F, 0], [b * F, 0, a]] as Dir[])).map(unit);
const HEXA = SIDES.flatMap((a) => SIDES.flatMap((b) => [[0, a / F, b * F], [a / F, b * F, 0], [b * F, 0, a / F]] as Dir[]).concat(SIDES.flatMap((b) => SIDES.map((c): Dir => [a, b, c])))).map(unit);
const step = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Насколько светла точка d на мяче, 0…1: рисунок считается по направлению от середины, поэтому нигде не тянется. */
const TONE: Record<GameBall['style'], (d: Dir) => number> = {
  football(d) {
    // граница пятиугольника и шестиугольника ближе к пятиугольнику: их плоскости стоят на разной высоте
    let p1 = -1, p2 = -1, h1 = -1, h2 = -1;
    for (const c of PENTA) { const k = dot(d, c); if (k > p1) { p2 = p1; p1 = k; } else if (k > p2) p2 = k; }
    for (const c of HEXA) { const k = dot(d, c); if (k > h1) { h2 = h1; h1 = k; } else if (k > h2) h2 = k; }
    const edge = p1 / 0.9393 - h1 / 0.915;
    if (edge > 0) return 0.13;
    return 0.95 - 0.55 * (1 - step(Math.min(-edge, (h1 - h2) / 0.915), 0.006, 0.02));
  },
  basketball(d) {
    // два больших круга накрест и две дуги по бокам
    const arc = Math.min(Math.abs(d[0]), Math.abs(d[1]), Math.abs(Math.acos(Math.min(1, Math.abs(dot(d, [0, 0, 1])))) - 0.86 - 0.12 * Math.cos(2 * Math.atan2(d[1], d[0]))));
    return 0.6 - 0.52 * (1 - step(arc, 0.022, 0.04));
  },
  volleyball(d) {
    // шесть граней, на каждой три полосы; соседние грани повёрнуты поперёк
    const a = d.map(Math.abs), k = a.indexOf(Math.max(...a)), u = Math.atan(d[(k + 1) % 3] / a[k]) / (Math.PI / 4), v = Math.atan(d[(k + 2) % 3] / a[k]) / (Math.PI / 4);
    const seam = Math.min(1 - Math.abs(u), 1 - Math.abs(v), Math.abs(Math.abs(u) - 1 / 3));
    return (Math.abs(u) < 1 / 3 ? 0.62 : 0.93) - 0.45 * (1 - step(seam, 0.022, 0.05));
  },
  tennis(d) {
    // одна извилистая линия вокруг мяча
    const t = Math.atan2(d[1], d[0]), bend = 0.62 * Math.cos(2 * t);
    return 0.82 + 0.18 * (1 - step(Math.abs(Math.asin(d[2]) - bend), 0.06, 0.1)) - 0.4 * (1 - step(Math.abs(Math.abs(Math.asin(d[2]) - bend) - 0.12), 0.01, 0.035));
  },
};

/** Рисунок мяча, развёрнутый на прямоугольник, как его кладёт SphereGeometry. */
function skin(style: GameBall['style']) {
  const w = style === 'tennis' ? 256 : 640, h = w / 2, cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d')!, img = x.createImageData(w, h), tone = TONE[style];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = ((i + 0.5) / w) * Math.PI * 2, b = ((j + 0.5) / h) * Math.PI, s = Math.sin(b), v = tone([-Math.cos(a) * s, Math.cos(b), Math.sin(a) * s]) * 235, o = (j * w + i) * 4;
    img.data[o] = v; img.data[o + 1] = v; img.data[o + 2] = v * 1.02 + 3; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function gameball(k: Kit, g: GameBall) {
  const o = k.badge(k.group, new THREE.SphereGeometry(g.r, 64, 40), () => skin(g.style)), m = o.material as THREE.MeshStandardMaterial;
  m.transparent = false;
  m.polygonOffset = false;
  o.castShadow = true;
  o.userData.moving = true;
  k.poses.push(({ at: { ball } }: Sample) => { if (!ball) return; o.position.set(ball[0], ball[1], ball[2]); o.quaternion.set(ball[3], ball[4], ball[5], ball[6]); });
  const far = g.seen?.map((p) => new THREE.Vector3(...p));
  k.reach.push(() => far ?? corners(o));
}

/**
 * Полоса площадки, которая едет под человеком, пока он бежит: axis — вдоль чего он движется, length и width — видимый кусок, top — толщина.
 * На ней стоят фишки cones и лежат поперечные линии lines — [вдоль, поперёк] и [вдоль], м от места, где человек был в начале, — и штрихи по краям через каждые dash метров.
 * ladder — координационная лестница: cell — длина ячейки, width — ширина. У концов полосы всё тает.
 * Путь way: если есть loop — [cos, sin] угла, полный оборот — loop метров (рисунок повторяется по кругу); без loop — [сколько метров пройдено].
 */
export interface GameField { kind: 'gamefield'; axis: 'x' | 'z'; length: number; width: number; top: number; loop?: number; dash?: number; cones?: [number, number][]; lines?: number[]; ladder?: { cell: number; width: number } }

/** Сплошной цвет для надписей и меток: материал метки умеет таять. */
function flat(tone: number, solid = 1, bands = false) {
  const cv = document.createElement('canvas');
  cv.width = 4;
  cv.height = 64;
  const x = cv.getContext('2d')!;
  x.fillStyle = `rgba(${tone},${tone},${Math.min(255, tone + 4)},${solid})`;
  x.fillRect(0, 0, 4, 64);
  if (bands) { x.fillStyle = 'rgb(92,96,104)'; x.fillRect(0, 22, 4, 13); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Конус-фишка: подставка и конус с полосой, одним куском. */
const CONE = [[0.0001, 0.2], [0.012, 0.2], [0.016, 0.194], [0.05, 0.02], [0.082, 0.014], [0.086, 0.008], [0.086, 0]].map(([r, y]) => new THREE.Vector2(r, y));

export function gamefield(k: Kit, g: GameField) {
  const along = g.axis === 'z', L = g.length / 2, items: { o: THREE.Mesh; at: number; every: number }[] = [], span = g.loop ?? 0;
  const spot = (o: THREE.Object3D, p: number, q: number, y: number) => { if (along) o.position.set(q, y, p); else o.position.set(p, y, q); };
  k.box(k.group, k.mat('rubber'), along ? g.width : g.length, g.top, along ? g.length : g.width, 0, g.top / 2, 0, 0.005);
  /** Вещь на полосе: at — где она стоит, every — через сколько метров повторяется (0 — одна). */
  const put = (geo: THREE.BufferGeometry, draw: () => THREE.Texture, at: number, side: number, y: number, every: number, shadow = false) => {
    const o = k.badge(k.group, geo, draw);
    o.userData.moving = true;
    o.userData.side = side;
    o.castShadow = shadow;
    spot(o, at, side, y);
    items.push({ o, at, every });
  };
  /** Повторяющаяся вещь: столько копий, чтобы полоса никогда не пустовала. */
  const row = (geo: () => THREE.BufferGeometry, draw: () => THREE.Texture, at: number, side: number, y: number, every: number, shadow = false) => {
    const n = every ? Math.ceil(g.length / every) + 1 : 1;
    for (let i = 0; i < n; i++) put(geo(), draw, at + i * every, side, y, every ? n * every : 0, shadow);
  };
  const plane = (w: number, d: number) => () => { const p = new THREE.PlaneGeometry(along ? w : d, along ? d : w); p.rotateX(-Math.PI / 2); return p; }, up = g.top + 0.0008;
  if (g.dash) for (const s of SIDES) row(plane(0.045, g.dash * 0.55), () => flat(255, 0.5), 0, s * (g.width / 2 - 0.05), up, g.dash);
  for (const at of g.lines ?? []) row(plane(g.width - 0.16, 0.05), () => flat(255, 0.85), at, 0, up + 0.0004, span);
  for (const [at, side] of g.cones ?? []) row(() => new THREE.LatheGeometry(CONE, 36), () => flat(224, 1, true), at, side, g.top, span, true);
  if (g.ladder) {
    const { cell, width } = g.ladder;
    // две стропы вдоль и плоские планки поперёк
    for (const s of SIDES) k.box(k.group, k.mat('pad'), along ? 0.03 : g.length - 0.05, 0.003, along ? g.length - 0.05 : 0.03, along ? s * width / 2 : 0, g.top + 0.0015, along ? 0 : s * width / 2, 0.001);
    row(() => new THREE.BoxGeometry(along ? width + 0.03 : 0.034, 0.004, along ? 0.034 : width + 0.03), () => flat(232), 0, 0, g.top + 0.005, cell);
  }
  k.poses.push(({ at: { way } }) => {
    if (!way) return;
    const gone = g.loop ? (Math.atan2(way[1], way[0]) / (2 * Math.PI)) * g.loop : way[0];
    for (const { o, at, every } of items) {
      let p = at - gone;
      if (every) p = ((((p + every / 2) % every) + every) % every) - every / 2;
      const m = o.material as THREE.MeshStandardMaterial;
      m.opacity = Math.min(1, Math.max(0, (L - 0.03 - Math.abs(p)) / 0.22));
      o.visible = m.opacity > 0.01;
      spot(o, p, o.userData.side as number, o.position.y);
    }
  });
}

/**
 * Баскетбольное кольцо на стойке: ring — где середина кольца по z, height — его высота (настоящая — 3,05 м). Щит — за кольцом, стойка — за щитом.
 */
export interface GameHoop { kind: 'gamehoop'; ring: number; height: number }
export function gamehoop(k: Kit, g: GameHoop) {
  const { group, bar, box, tube, mat } = k, S = mat('steel'), M = mat('frame'), R = 0.2286, y = g.height, z = g.ring, face = z + 0.38, W = 1.2, H = 0.9, low = y - 0.15;
  // щит: прозрачная плита в рамке с квадратом над кольцом
  const glass = k.badge(group, new THREE.BoxGeometry(W - 0.03, H - 0.03, 0.018), () => flat(200, 0.2));
  glass.position.set(0, low + H / 2, face + 0.012);
  const frame = (w: number, h: number, cy: number, t: number, d: number, at: number) => {
    for (const s of SIDES) { box(group, M, t, h, d, s * (w - t) / 2, cy, at, 0.003); box(group, M, w, t, d, 0, cy + s * (h - t) / 2, at, 0.003); }
  };
  frame(W, H, low + H / 2, 0.035, 0.03, face + 0.012);
  frame(0.59, 0.45, y + 0.225, 0.03, 0.006, face + 0.0005);
  // кольцо с крючками и кронштейн
  const hoop = k.add(group, new THREE.TorusGeometry(R + 0.009, 0.009, 14, 64), S, 0, y, z);
  hoop.rotation.x = Math.PI / 2;
  box(group, S, 0.14, 0.012, 0.16, 0, y - 0.002, z + R + 0.08, 0.004);
  box(group, S, 0.16, 0.12, 0.014, 0, y - 0.045, face - 0.006, 0.004);
  for (const s of SIDES) bar(group, S, [s * 0.055, y - 0.01, z + R + 0.03], [s * 0.055, y - 0.09, face - 0.008], 0.007, 12);
  // сетка: двенадцать петель, к низу уже
  const N = 12, rows: [number, number][] = [[0, R], [0.1, R * 0.88], [0.2, R * 0.74], [0.3, R * 0.64], [0.41, R * 0.6]], at = (i: number, j: number) => { const a = ((i + (j % 2) / 2) / N) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * rows[j][1], y - 0.008 - rows[j][0], z + Math.sin(a) * rows[j][1]); };
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) for (const d of [0, 1]) bar(group, mat('cord'), at(i, j - 1), at(i + (j % 2 ? -d : d), j), 0.0028, 6);
  // стойка с вылетом и основание
  const back = face + 0.95;
  tube(group, M, [[0, 0.05, back], [0, y - 0.35, back], [0, y + 0.18, face + 0.1]], 0.052, 0.3, 24);
  bar(group, M, [0, y - 0.55, back], [0, y + 0.02, face + 0.09], 0.024, 18);
  box(group, M, 0.36, 0.34, 0.07, 0, y + 0.16, face + 0.06, 0.01);
  box(group, mat('rubber'), 0.8, 0.14, 0.9, 0, 0.07, back + 0.12, 0.03);
}

/**
 * Теннисная ракетка в правой руке. Начало — там, где её держит ладонь; ручка идёт вдоль x (к мизинцу — торец, к большому пальцу — голова),
 * плоскость струн — поперёк y, то есть смотрит туда же, куда ладонь. head — от ладони до середины головы, м; r — радиус ручки.
 */
export interface GameRacket { kind: 'gameracket'; head: number; r: number }
export function gameracket(k: Kit, g: GameRacket) {
  const o = new THREE.Group(), A = 0.168, B = 0.128, { bar, tube, mat } = k, c = -g.head, neck = c + A;
  o.userData.moving = true;
  k.group.add(o);
  const oval = (t: number, a = A, b = B): P3 => [c + a * Math.cos(t), 0, b * Math.sin(t)];
  // обод, вилка и ручка с обмоткой
  tube(o, mat('steel'), Array.from({ length: 49 }, (_, i) => oval((i / 48) * Math.PI * 2)), 0.0085, 0.02, 14);
  for (const s of SIDES) tube(o, mat('steel'), [oval(s * 0.86), [neck + 0.075, 0, s * 0.03], [-0.115, 0, s * 0.008]], 0.0085, 0.05, 14);
  bar(o, mat('rubber'), [-0.125, 0, 0], [0.085, 0, 0], g.r, 28);
  bar(o, mat('rubber'), [0.085, 0, 0], [0.097, 0, 0], g.r * 1.18, 28);
  bar(o, mat('plate'), [-0.135, 0, 0], [-0.122, 0, 0], g.r * 1.08, 28);
  // струны не доходят до обода на его толщину
  for (let i = -7; i <= 7; i++) { const x = i * 0.0205, h = B * Math.sqrt(1 - (x / A) ** 2); bar(o, mat('cord'), [c + x, 0, -h], [c + x, 0, h], 0.0009, 5); }
  for (let i = -5; i <= 5; i++) { const z = i * 0.0215, h = A * Math.sqrt(1 - (z / B) ** 2); bar(o, mat('cord'), [c - h, 0, z], [c + h, 0, z], 0.0009, 5); }
  const put = ({ grip }: Sample) => { if (grip) { o.position.copy(grip.p); o.quaternion.copy(grip.q); } };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BallsGear = GameBall | GameField | GameHoop | GameRacket;
export const BALLS = { gameball, gamefield, gamehoop, gameracket };
