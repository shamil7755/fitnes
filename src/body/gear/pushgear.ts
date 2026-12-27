import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: отжимания с опорой и снарядами.

/** Параллетсы — две низкие параллельные рукояти: x — от середины до рукояти, z — середина, y — ось рукояти над полом, floor — на чём стоят (верх коврика), turn — передние концы внутрь, °. */
export interface Parallettes { kind: 'parallettes'; x: number; z: number; y: number; length: number; r: number; floor?: number; turn?: number }
/** Пара низких блоков под ладони: x и z — середина, height — над floor (верх коврика), turn — передние края наружу, °. */
export interface PushBlocks { kind: 'pushblocks'; x: number; z: number; width: number; depth: number; height: number; floor?: number; turn?: number }

const DEG = Math.PI / 180;

export function parallettes(k: Kit, g: Parallettes) {
  const { bar, tube, mat } = k, y0 = g.floor ?? 0, pipe = 0.0125, half = g.length / 2, wide = 0.075;
  for (const s of SIDES) {
    const o = k.group.clone(false);
    k.group.add(o);
    o.position.set(s * g.x, 0, g.z);
    o.rotation.y = -s * (g.turn ?? 0) * DEG;
    // рукоять: труба с нескользящей накладкой, накладка чуть короче трубы
    bar(o, mat('steel'), [0, g.y, -half], [0, g.y, half], g.r * 0.9, 28);
    bar(o, mat('rubber'), [0, g.y, -half + 0.028], [0, g.y, half - 0.028], g.r, 32);
    for (const e of SIDES) {
      // стойка — гнутая труба домиком: рукоять приварена к её верху, на полу — резиновые пробки
      const z = e * (half - 0.012), foot = (t: number): P3 => [t * wide, y0 + pipe + 0.004, z];
      tube(o, mat('frame'), [foot(-1), [-0.03, g.y - g.r * 0.4, z], [0.03, g.y - g.r * 0.4, z], foot(1)], pipe, 0.03, 20);
      for (const t of SIDES) bar(o, mat('rubber'), [t * wide, y0, z], [t * (wide - 0.006), y0 + 0.03, z], pipe * 1.35, 24);
    }
  }
}

export function pushblocks(k: Kit, g: PushBlocks) {
  const { box, mat } = k, y0 = g.floor ?? 0, skin = 0.008, w = g.width, d = g.depth, h = g.height;
  for (const s of SIDES) {
    const o = k.group.clone(false);
    k.group.add(o);
    o.position.set(s * g.x, y0, g.z);
    o.rotation.y = s * (g.turn ?? 0) * DEG;
    box(o, mat('plate'), w, h - skin - 0.006, d, 0, 0.006 + (h - skin - 0.006) / 2, 0, 0.012);
    box(o, mat('rubber'), w - 0.012, skin + 0.006, d - 0.012, 0, h - (skin + 0.006) / 2, 0, 0.005);
    // резиновые ножки по углам
    for (const a of SIDES) for (const e of SIDES) box(o, mat('rubber'), 0.04, 0.014, 0.04, a * (w / 2 - 0.035), 0.007, e * (d / 2 - 0.035), 0.005);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PushgearGear = Parallettes | PushBlocks;
export const PUSHGEAR = { parallettes, pushblocks };
