import * as THREE from 'three';
import { PLATES, loaded } from './free';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: трапеция. Дорожка пригодится любой ходьбе на месте.

/**
 * Дорожка для ходьбы на месте: полоса на полу, метки поперёк неё едут назад вместе с опорной стопой, у концов полосы они тают.
 * length и width — размеры, step — расстояние между метками, top — верх полосы над полом, z — её середина.
 * Насколько уехали метки — tracks.way: поворот вокруг x, полный оборот — одна метка (scripts/moves/lib/traps-walk.mjs, wayTrack).
 */
export interface Walkway { kind: 'walkway'; length: number; width: number; step: number; top: number; z: number }
/**
 * Рычажный тренажёр для шрагов: человек стоит на площадке (top — её верх, z — середина) между двумя рычагами, их ось — впереди.
 * axle — ось рычагов [высота, z], arm — от неё до середины рукояти, half — рукоять от середины тела, r — её радиус, plates — блины на каждом рычаге.
 * Угол рычагов — lever, радианы: плюс — рукояти выше оси; from — угол, при котором рычаги лежат на упорах.
 */
export interface LeverShrug { kind: 'levershrug'; top: number; z: number; axle: [number, number]; arm: number; half: number; r: number; from: number; plates: number[] }

export function walkway(k: Kit, g: Walkway) {
  const { group, box, mat } = k, l = g.length / 2;
  box(group, mat('pad'), g.width, g.top, g.length, 0, g.top / 2, g.z, 0.005);
  // метки — рисунок на полосе: одна клетка узора — один шаг меток; у концов рисунок прозрачный
  const n = 24, geo = new THREE.PlaneGeometry(g.width - 0.05, g.length - 0.03, 1, n).rotateX(-Math.PI / 2), z = geo.attributes.position, tone = new Float32Array(z.count * 4).fill(1);
  for (let i = 0; i < z.count; i++) tone[i * 4 + 3] = Math.min(1, Math.max(0, (l - 0.02 - Math.abs(z.getZ(i))) / 0.3));
  geo.setAttribute('color', new THREE.BufferAttribute(tone, 4));
  let moved = 0;
  const lines = k.badge(group, geo, () => { const t = marks(g.width - 0.05, g.step); t.repeat.set(1, (g.length - 0.03) / g.step); t.offset.y = -moved; return t; }), own = lines.material as THREE.MeshStandardMaterial;
  own.vertexColors = true;
  lines.position.set(0, g.top + 0.0006, g.z);
  k.poses.push(({ at }) => {
    if (!at.way) return;
    moved = Math.atan2(at.way[3], at.way[6]) / Math.PI; // полный оборот — одна метка
    if (own.map) own.map.offset.y = -moved;
  });
}

/** Одна клетка узора дорожки: поперечная черта. */
function marks(width: number, step: number) {
  const cv = document.createElement('canvas'), W = 1024, H = Math.round(W * step / width);
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!, px = W / width;
  x.fillStyle = 'rgba(255,255,255,.34)';
  x.fillRect(0, H / 2 - 0.004 * px, W, 0.008 * px);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const POST = 0.07;

/** Рычаги для шрагов: спереди две стойки с вилками, от них назад по бокам от человека идут рычаги с рукоятями и блинами. */
export function levershrug(k: Kit, g: LeverShrug) {
  const { group, box, bar, beam, tube, handle, feet, mat } = k, [ya, za] = g.axle, x = g.half + 0.112, zt = za + 0.1, floor = 0.034;
  Object.assign(k.veil, { from: 0.8, to: 0.97, min: 0.22 });
  const back = g.z - 0.4, front = zt + 0.16, stop = 0.36, disc = 0.5, low = ya - stop * Math.sin(-g.from) - 0.03; // stop и disc — упор и блины: сколько от оси
  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s), X = s * x;
    // полоз, стойка с вилкой, упор под рычагом и подкос между ними
    box(group, F, POST, 0.055, front - back, X, floor, (front + back) / 2);
    feet(group, [[X, 0, back + 0.005], [X, 0, front - 0.005]], 0.082, 0.05, s);
    box(group, F, POST, ya + 0.08, POST, X, (ya + 0.08) / 2, zt);
    box(group, R, POST + 0.006, 0.02, POST + 0.006, X, ya + 0.086, zt, 0.008);
    for (const e of SIDES) box(group, F, 0.01, 0.1, 0.17, X + e * 0.0405, ya, za + 0.045, 0.004);
    bar(group, S, [X - 0.056, ya, za], [X + 0.056, ya, za], 0.0135, 20);
    for (const e of SIDES) bar(group, S, [X + e * 0.046, ya, za], [X + e * 0.054, ya, za], 0.023, 6);
    box(group, F, 0.06, low - 0.03, 0.06, X, (low - 0.03) / 2, za - stop);
    box(group, R, 0.062, 0.03, 0.075, X, low - 0.015, za - stop, 0.01);
    beam(group, F, [X, 0.38, za - stop + 0.02], [X, 0.64, zt - POST / 2 + 0.005], 0.045, 0.05);
    // рычаг: втулка на оси, балка вдоль бока, колпачок сзади
    const end = -(g.arm + 0.105);
    bar(o, F, [X - 0.034, 0, 0], [X + 0.034, 0, 0], 0.037, 32);
    box(o, F, 0.045, 0.06, 0.02 - end, X, 0, (0.02 + end) / 2);
    box(o, R, 0.05, 0.065, 0.016, X, 0, end - 0.004, 0.006);
    // рукоять-скоба с внутренней стороны рычага
    const on = (dx: number, dz: number): P3 => [s * (g.half + dx), 0, -g.arm + dz];
    tube(o, S, [on(0.095, 0.082), on(0, 0.082), on(0, -0.082), on(0.095, -0.082)], g.r * 0.82, 0.026, 18);
    handle(o, on(0, 0.062), on(0, -0.062), g.r);
  }
  // поперечины: спереди на полу и на высоте голени, сзади под площадкой
  const F = mat('frame'), R = mat('rubber'), wide = x * 2 - POST;
  for (const z of [zt, back + 0.05]) box(group, F, wide, 0.05, 0.06, 0, floor, z);
  box(group, F, wide, 0.06, 0.05, 0, 0.44, zt);
  // площадка: настил и резиновые рёбра, чтобы стопа не скользила
  const deck = 0.66, n = 15;
  box(group, F, wide, g.top - 0.004 - 0.02, deck, 0, (g.top - 0.004 + 0.02) / 2, g.z, 0.005);
  for (let i = 0; i < n; i++) box(group, R, wide - 0.07, 0.008, 0.016, 0, g.top - 0.004, g.z + (i - (n - 1) / 2) * (deck - 0.07) / (n - 1), 0.003);
  // блины на втулках снаружи рычагов
  const load = new THREE.Group(), inner = x + 0.0225, r = PLATES[g.plates[0]][0];
  load.position.z = -disc;
  o.add(load);
  loaded(k, load, g.plates, inner, 0.2);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = a; });
  k.reach.push(({ lever: a = g.from }) => SIDES.flatMap((s) => {
    const y = ya + disc * Math.sin(a), z = za - disc * Math.cos(a);
    return [new THREE.Vector3(s * (inner + 0.222), y, z), new THREE.Vector3(s * x, ya + g.arm * Math.sin(a) + 0.03, za - g.arm - 0.12), ...Array.from({ length: 12 }, (_, i) => new THREE.Vector3(s * (inner + 0.03), y + r * Math.cos(i * Math.PI / 6), z + r * Math.sin(i * Math.PI / 6)))];
  }));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type TrapsGear = Walkway | LeverShrug;
export const TRAPS = { walkway, levershrug };
