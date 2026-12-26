import * as THREE from 'three';
import { creased, SIDES, type Kit } from './kit';

// Снаряды: ходьба и бег. Человек остаётся на месте, а под ним едет полотно дорожки или земля.
// Сколько проехали — в tracks.belt: [cos, sin] угла, полный оборот — весь повтор (scripts/moves/lib/gait.mjs).

/**
 * Беговая дорожка. deck — высота полотна над полом, loop — сколько метров проезжает полотно за весь повтор, marks — сколько за это время проходит
 * поперечных меток, speed — скорость на экране, км/ч.
 */
export interface Treadmill { kind: 'treadmill'; deck: number; loop: number; marks: number; speed: string }
/** Дорога под бегуном: полоса length × width толщиной top, на ней едут назад штрихи разметки; у концов они тают. loop и marks — как у дорожки. */
export interface Road { kind: 'road'; loop: number; marks: number; length: number; width: number; top: number }

/** Лента вдоль ломаной [y, z]: рисунок на ней повторяется каждые step метров, fade — непрозрачность через s метров от начала. */
function ribbon(path: [number, number][], width: number, step: number, fade: (s: number, all: number) => number) {
  const way = [0];
  for (let i = 1; i < path.length; i++) way.push(way[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], tone: number[] = [], idx: number[] = [];
  path.forEach(([y, z], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const s of SIDES) {
      pos.push(s * width / 2, y, z);
      nor.push(0, (a[1] - b[1]) / l, (b[0] - a[0]) / l); // лента идёт сверху назад и вокруг валика — наружу
      uv.push(s < 0 ? 1 : 0, -way[i] / step);
      tone.push(1, 1, 1, fade(way[i], way[way.length - 1]));
    }
    if (i) { const c = i * 2; idx.push(c - 2, c - 1, c, c - 1, c + 1, c); }
  });
  const g = new THREE.BufferGeometry().setIndex(idx);
  for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', tone, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return g;
}

/** Рисунок на ленте, который едет назад: loop метров за весь повтор. paint рисует одну клетку — step метров пути, начало клетки сверху. */
function rolling(k: Kit, path: [number, number][], width: number, { loop, marks }: { loop: number; marks: number }, fade: (s: number, all: number) => number, paint: (x: CanvasRenderingContext2D, metre: number, w: number, h: number) => void) {
  const step = loop / marks;
  let moved = 0;
  const o = k.badge(k.group, ribbon(path, width, step, fade), () => {
    const cv = document.createElement('canvas'), metre = 1024 / width;
    cv.width = 1024;
    cv.height = Math.round(step * metre);
    paint(cv.getContext('2d')!, metre, cv.width, cv.height);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.offset.y = moved;
    return t;
  }), m = o.material as THREE.MeshStandardMaterial;
  m.vertexColors = true; // прозрачность концов — в вершинах: рисунок едет, а тает всегда на одном месте
  k.poses.push(({ at: { belt } }) => {
    if (!belt) return;
    moved = (Math.atan2(belt[1], belt[0]) / (2 * Math.PI)) * marks;
    if (m.map) m.map.offset.y = moved;
  });
  return o;
}

/** Беговая дорожка: дека с полотном, подножки по бокам, кожух двигателя, две стойки с поручнями и пульт с экраном. */
export function treadmill(k: Kit, g: Treadmill) {
  const { group, add, box, beam, bar, rod, tube, handle, feet, mat } = k, F = mat('frame'), P = mat('plate'), R = mat('rubber'), S = mat('steel');
  Object.assign(k.veil, { from: 0.9, to: 0.99, min: 0.16 });
  const top = g.deck, half = 0.25, r = 0.036, back = -0.78, lip = 0.64, front = lip + 0.385, zc = (back + lip) / 2;

  // полотно: дека, задний валик и лента с метками, которая уходит под него
  box(group, R, half * 2, 0.02, lip - back + 0.03, 0, top - 0.0105, zc + 0.015, 0.002);
  rod(group, R, r - 0.0005, half * 2, 0, top - r, back, 48);
  box(group, R, half * 2, 0.004, lip - back, 0, top - 2 * r + 0.0025, zc, 0.001);
  const path: [number, number][] = [[top + 0.0004, lip + 0.02], [top + 0.0004, back]];
  for (let i = 1; i <= 14; i++) { const t = (i / 14) * Math.PI; path.push([top - r + (r + 0.0004) * Math.cos(t), back - (r + 0.0004) * Math.sin(t)]); }
  rolling(k, path, half * 2 - 0.004, g, () => 1, (x, m, w, h) => {
    x.fillStyle = 'rgba(255,255,255,.3)';
    for (const e of [0.022, 0.027 + half * 2 - 0.058]) x.fillRect(e * m, 0, 0.005 * m, h);
    x.fillStyle = 'rgba(255,255,255,.5)';
    x.fillRect(0.045 * m, h / 2 - 0.007 * m, w - 0.09 * m, 0.014 * m);
  });

  for (const s of SIDES) {
    const x = s * (half + 0.066);
    // подножка с рифлёной резиной, под ней — борт рамы, сзади — заглушка у валика
    box(group, F, 0.108, 0.02, lip - back + 0.06, x, top + 0.002, zc + 0.01, 0.006);
    for (let i = 0; i < 5; i++) box(group, R, 0.01, 0.004, lip - back - 0.09, x + (i - 2) * 0.016, top + 0.0125, zc + 0.02, 0.0015);
    box(group, F, 0.05, top - 0.055, front - back - 0.04, s * (half + 0.09), (top + 0.045) / 2, (front + back) / 2, 0.01);
    box(group, R, 0.124, top - 0.03, 0.1, x + s * 0.002, (top + 0.05) / 2, back - 0.008, 0.024);
    feet(group, [[s * (half + 0.08), 0, back + 0.05], [s * (half + 0.08), 0, front - 0.13]], 0.062, 0.075);
    rod(group, R, 0.034, 0.026, s * (half + 0.045), 0.036, front - 0.03, 28); // колёсико для перевозки
  }

  // кожух двигателя: полого поднимается от полотна
  const hood = new THREE.Shape(), b = 0.014, wide = 0.7;
  hood.moveTo(lip + b, 0.06);
  hood.lineTo(lip + b, top - 0.006);
  hood.bezierCurveTo(lip + 0.05, top + 0.045, lip + 0.055, 0.252, lip + 0.16, 0.258);
  hood.bezierCurveTo(lip + 0.3, 0.264, front - b, 0.225, front - b, 0.13);
  hood.lineTo(front - b, 0.09);
  hood.quadraticCurveTo(front - b, 0.06, front - 0.045, 0.06);
  hood.closePath();
  const shell = new THREE.ExtrudeGeometry(hood, { depth: wide - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 20 });
  shell.rotateY(-Math.PI / 2);
  add(group, creased(shell), R, wide / 2 - b);
  box(group, F, 0.83, 0.05, 0.09, 0, 0.062, lip + 0.26); // поперечина, на которой стоят стойки

  // стойки чуть наклонены к человеку; пульт лежит на них
  const X = 0.392, foot = [0.05, lip + 0.268], head = [1.25, lip + 0.114], onPost = (y: number) => foot[1] + (head[1] - foot[1]) * (y - foot[0]) / (head[0] - foot[0]), rail = 1.055;
  for (const s of SIDES) {
    const f = mat('frame', s), x = s * X;
    beam(group, f, [x, foot[0], foot[1]], [x, head[0], head[1]], 0.045, 0.085, 0.014);
    // поручень: от стойки назад, конец опущен; под ним подкос
    tube(group, f, [[x, rail, onPost(rail)], [x, rail, lip - 0.24], [x, rail - 0.045, lip - 0.28]], 0.0165, 0.05, 20);
    tube(group, f, [[x, rail - 0.006, lip - 0.15], [x, rail - 0.2, onPost(rail - 0.2)]], 0.012, 0.03, 16);
    handle(group, [x, rail, lip - 0.23], [x, rail, lip - 0.025], 0.0195, s);
  }
  // перекладина перед пультом с датчиками пульса
  tube(group, F, [[-X, 1.04, onPost(1.04)], [-0.31, 1.03, lip + 0.005], [0.31, 1.03, lip + 0.005], [X, 1.04, onPost(1.04)]], 0.0155, 0.06, 20);
  for (const s of SIDES) rod(group, S, 0.018, 0.12, s * 0.16, 1.03, lip + 0.005);

  // пульт: наклонная панель, позади — корпус; u — вверх по панели, n — от неё к человеку
  const at = new THREE.Vector3(0, 1.29, lip + 0.115), u = new THREE.Vector3(0, 0.9046, 0.4264), n = new THREE.Vector3(0, 0.4264, -0.9046);
  const spot = (x: number, up: number, out: number) => at.clone().addScaledVector(u, up).addScaledVector(n, out).setX(x), p3 = (v: THREE.Vector3) => [v.x, v.y, v.z] as const;
  beam(group, R, p3(spot(0, -0.19, 0)), p3(spot(0, 0.19, 0)), 0.85, 0.052, 0.024);
  beam(group, P, p3(spot(0, -0.13, -0.04)), p3(spot(0, 0.14, -0.04)), 0.52, 0.05, 0.022);
  beam(group, P, p3(spot(0, -0.082, 0.026)), p3(spot(0, 0.168, 0.026)), 0.47, 0.006, 0.002);
  const screen = k.badge(group, new THREE.PlaneGeometry(0.45, 0.23), () => dial(g.speed)), face = spot(0, 0.043, 0.0298);
  screen.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u.clone().cross(n), u, n));
  screen.position.copy(face);
  for (let i = 0; i < 7; i++) { // кнопки, посередине — «стоп»
    const x = (i - 3) * 0.052, big = i === 3;
    bar(group, big ? S : P, spot(x, -0.13, 0.024), spot(x, -0.13, big ? 0.036 : 0.031), big ? 0.019 : 0.012, 24);
  }
  for (const s of SIDES) { // гнёзда для бутылок
    bar(group, P, spot(s * 0.33, 0.02, 0.022), spot(s * 0.33, 0.02, 0.031), 0.052, 36);
    bar(group, R, spot(s * 0.33, 0.02, 0.022), spot(s * 0.33, 0.02, 0.0322), 0.044, 36);
  }
}

/** Дорога: ровная полоса, по краям — прерывистая разметка. */
export function road(k: Kit, g: Road) {
  const l = g.length / 2, y = g.top + 0.0005, n = 24, w = g.width - 0.06, soft = 0.32;
  k.box(k.group, k.mat('rubber'), g.width, g.top, g.length, 0, g.top / 2, 0, 0.005);
  rolling(k, Array.from({ length: n + 1 }, (_, i): [number, number] => [y, (l - 0.012) * (1 - (2 * i) / n)]), w, g, (s, all) => Math.min(1, Math.min(s, all - s) / soft), (x, m, W, h) => {
    x.fillStyle = 'rgba(255,255,255,.62)';
    for (const e of [0.03, w - 0.08]) x.fillRect(e * m, h * 0.18, 0.05 * m, h * 0.64);
    x.fillStyle = 'rgba(255,255,255,.12)';
    x.fillRect(0.14 * m, h / 2 - 0.004 * m, W - 0.28 * m, 0.008 * m);
  });
}

/** Экран пульта: скорость крупно, рядом — время и круг. */
function dial(speed: string) {
  const cv = document.createElement('canvas'), W = 900, H = 460;
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgb(10,14,20)';
  x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic';
  x.fillStyle = 'rgba(255,255,255,.94)';
  x.font = '700 190px Unbounded, Manrope, sans-serif';
  x.fillText(speed, 54, 262);
  x.fillStyle = 'rgba(255,255,255,.6)';
  x.font = '700 56px Manrope, sans-serif';
  x.fillText('км/ч', 62, 356);
  // круг стадиона с точкой: сколько пройдено
  x.lineWidth = 16;
  x.strokeStyle = 'rgba(255,255,255,.22)';
  x.beginPath(); x.roundRect(560, 118, 276, 160, 80); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.85)';
  x.beginPath(); x.moveTo(640, 118); x.lineTo(756, 118); x.arc(756, 198, 80, -Math.PI / 2, Math.PI / 2); x.lineTo(700, 278); x.stroke();
  x.textAlign = 'center';
  x.fillStyle = 'rgba(255,255,255,.6)';
  x.fillText('12:30', 698, 366);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Cardio2Gear = Treadmill | Road;
export const CARDIO2 = { treadmill, road };
