import * as THREE from 'three';
import { SHAFT } from './free';
import { strip } from './deads3';
import { SIDES, type Kit } from './kit';

// Снаряды: жим штанги лёжа — рама со страховочными упорами и доски на груди.

/**
 * Рама для жима со страховочными упорами: width — между стойками, z — их место, hook — на какой высоте гриф лежит на крюках,
 * pin — верх упора (на него ложится гриф), reach — длина упоров от стойки к ногам, м.
 */
export interface PinRack { kind: 'pinrack'; width: number; z: number; hook: number; pin: number; reach: number }
/**
 * Доски на груди для жима: at — [низ нижней доски, её середина z, наклон, радианы], size — ширина и толщина одной доски, planks — [от, до] вдоль тела от этой середины, снизу вверх.
 * ribs — широкая резинка вокруг корпуса, которая их держит (поперечины, как у ленты strip), thick — её толщина, м.
 */
export interface PressBoards { kind: 'pressboards'; at: [number, number, number]; size: number[]; planks: [number, number][]; ribs: number[][]; thick: number }

export function pinrack(k: Kit, g: PinRack) {
  const { group, box, beam, bar, knob, feet, mat } = k, W = 0.07, w = g.width / 2, tall = Math.max(g.hook, g.pin) + 0.32, back = g.z - 0.4, front = g.z + g.reach + 0.06, near = g.z + W / 2;
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), S = mat('steel', s), x = s * w;
    // стойка с отверстиями, полоз на полу и подкос сзади
    box(group, F, W, tall - 0.04, W, x, tall / 2 + 0.02, g.z);
    box(group, R, W + 0.006, 0.03, W + 0.006, x, tall, g.z, 0.012);
    box(group, F, W, 0.055, front - back, x, 0.034, (front + back) / 2);
    feet(group, [[x, 0, back + 0.012], [x, 0, front - 0.012]], 0.084, 0.05, s);
    beam(group, F, [x, 0.06, back + 0.07], [x, 0.6, g.z - 0.03], 0.045, 0.05);
    for (let y = 0.3; y < tall - 0.05; y += 0.075) {
      bar(group, R, [x + s * (W / 2 - 0.002), y, g.z], [x + s * (W / 2 + 0.0012), y, g.z], 0.0105, 16);
      if (Math.abs(y - g.pin + 0.05) > 0.09 && Math.abs(y - g.hook) > 0.09) bar(group, R, [x, y, near - 0.002], [x, y, near + 0.0012], 0.0105, 16);
    }
    // крюк для грифа: муфта, полка и бортик
    box(group, F, W + 0.016, 0.11, W + 0.016, x, g.hook - 0.012, g.z, 0.01);
    box(group, R, 0.05, 0.022, 0.07, x, g.hook - SHAFT.r - 0.011, near + 0.036, 0.006);
    box(group, F, 0.05, 0.062, 0.016, x, g.hook - 0.002, near + 0.078, 0.006);
    // упор: муфта на стойке с фиксатором, стальная балка с резиновой накладкой, раскос и бортик на конце
    box(group, F, W + 0.018, 0.15, W + 0.018, x, g.pin - 0.062, g.z, 0.01);
    knob(group, [x + s * (W / 2 + 0.008), g.pin - 0.062, g.z], [x + s * (W / 2 + 0.036), g.pin - 0.062, g.z], 0.018, s);
    box(group, S, 0.042, 0.05, g.reach, x, g.pin - 0.035, near + g.reach / 2, 0.006);
    box(group, R, 0.046, 0.011, g.reach - 0.03, x, g.pin - 0.0055, near + g.reach / 2, 0.004);
    box(group, F, 0.05, 0.1, 0.016, x, g.pin - 0.012, near + g.reach - 0.004, 0.006);
    beam(group, F, [x, g.pin - 0.2, near - 0.006], [x, g.pin - 0.055, near + g.reach * 0.42], 0.03, 0.034, 0.006);
    box(group, F, W + 0.012, 0.05, W + 0.012, x, g.pin - 0.2, g.z, 0.01);
  }
  // стойки связаны внизу и под скамьёй у головы
  box(group, mat('frame'), g.width, 0.055, W, 0, 0.034, back + 0.075);
  box(group, mat('frame'), g.width - W, 0.05, 0.05, 0, 0.2, g.z);
}

export function pressboards(k: Kit, g: PressBoards) {
  const { box, bar, mat, badge } = k, o = new THREE.Group(), [w, h] = g.size, [y, z, tilt] = g.at;
  o.position.set(0, y, z);
  o.rotation.x = -tilt;
  k.group.add(o);
  g.planks.forEach(([a, b], i) => {
    const long = b - a, mid = (a + b) / 2, top = h * (i + 1);
    box(o, mat('frame'), w, h - 0.0012, long, 0, top - h / 2, mid, 0.004);
    // волокна дерева: сверху, по бокам и на торцах
    const over = g.planks[i + 1], open = over ? [[a, over[0]], [over[1], b]].filter(([p, q]) => q - p > 0.01) : [[a, b]];
    for (const [p, q] of open) { const f = badge(o, new THREE.PlaneGeometry(w - 0.008, q - p - 0.006), () => grain(i * 7 + 1, (q - p) / w)); f.rotation.x = -Math.PI / 2; f.position.set(0, top + 0.0002, (p + q) / 2); }
    for (const s of SIDES) {
      const f = badge(o, new THREE.PlaneGeometry(long - 0.008, h - 0.008), () => grain(i * 7 + 3 + s, h / long, true));
      f.rotation.y = (s * Math.PI) / 2; f.position.set(s * (w / 2 + 0.0004), top - h / 2, mid);
      const e = badge(o, new THREE.PlaneGeometry(w - 0.008, h - 0.008), () => rings(i * 5 + s));
      if (s < 0) e.rotation.y = Math.PI;
      e.position.set(0, top - h / 2, mid + s * (long / 2 + 0.0004));
    }
  });
  // шурупы, которыми скреплены доски
  const [a, b] = g.planks[g.planks.length - 1], top = h * g.planks.length;
  for (const s of SIDES) for (const e of [a + 0.03, b - 0.03]) bar(o, mat('steel'), [s * (w / 2 - 0.03), top - 0.002, e], [s * (w / 2 - 0.03), top + 0.0014, e], 0.0055, 16);
  strip({ ...k, poses: [] }, { kind: 'strip', track: '', ribs: g.ribs, thick: g.thick });
}

const paper = (w: number, h: number) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return { cv, x: cv.getContext('2d')! }; };
const wood = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Случайные, но всегда одинаковые числа 0…1. */
const dice = (seed: number) => { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

/** Волокна вдоль доски: long — длина к ширине (или ширина к длине, если lying — волокна идут вдоль ширины картинки). */
function grain(seed: number, long: number, lying = false) {
  const W = lying ? 768 : 256, H = lying ? Math.max(48, Math.round(768 * long)) : Math.max(64, Math.round(256 * long)), { cv, x } = paper(W, H), r = dice(seed), along = lying ? W : H, wide = lying ? H : W;
  x.lineCap = 'round';
  for (let i = 0, p = 4 + r() * 8; p < wide; i++, p += 6 + r() * 15) {
    const sway = 3 + r() * 7, turn = r() * 6;
    x.strokeStyle = `rgba(20,20,24,${(0.16 + r() * 0.3).toFixed(2)})`;
    x.lineWidth = 1.2 + r() * 2.6;
    x.beginPath();
    for (let t = -4; t <= along + 12; t += 12) { const q = p + sway * Math.sin((t / along) * 4 + turn); if (lying) x.lineTo(t, q); else x.lineTo(q, t); }
    x.stroke();
  }
  return wood(cv);
}
/** Торец доски: годовые кольца. */
function rings(seed: number) {
  const { cv, x } = paper(256, 70), r = dice(seed + 11), cx = 60 + r() * 130;
  for (let q = 14; q < 260; q += 8 + r() * 7) { x.strokeStyle = `rgba(20,20,24,${(0.22 + r() * 0.28).toFixed(2)})`; x.lineWidth = 1.6 + r() * 2; x.beginPath(); x.arc(cx, 96, q, Math.PI, Math.PI * 2); x.stroke(); }
  return wood(cv);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarbenchGear = PinRack | PressBoards;
export const BARBENCH = { pinrack, pressboards };
