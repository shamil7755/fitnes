import * as THREE from 'three';
import type { Kit } from './kit';
import { cssColor, lum } from '../sculpt';

/**
 * Лёд или снег под человеком: полоса length × width толщиной top, рисунок едет назад на loop метров за повтор (tracks.belt), у краёв всё тает.
 * step — длина рисунка, м: loop должен делиться на него нацело. grooves — где на снегу идут колеи классической лыжни, м от середины.
 */
export interface Field { kind: 'field'; of: 'ice' | 'snow'; loop: number; step: number; length: number; width: number; top: number; z?: number; grooves?: number[] }

/** Одинаковые «случайные» числа при каждом рисовании. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function field(k: Kit, g: Field) {
  const nx = 12, nz = 24, soft = 0.3, pos: number[] = [], uv: number[] = [], tone: number[] = [], idx: number[] = [], z0 = g.z ?? 0, turns = Math.round(g.loop / g.step);
  const ease = (d: number) => { const u = Math.min(1, Math.max(0, d / soft)); return u * u * (3 - 2 * u); };
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
    const x = (j / nx - 0.5) * g.width, z = (0.5 - i / nz) * g.length;
    pos.push(x, g.top, z + z0);
    uv.push(1 - j / nx, -(i / nz) * (g.length / g.step));
    tone.push(1, 1, 1, ease(g.length / 2 - Math.abs(z)) * ease((g.width / 2 - Math.abs(x)) * 1.6));
    if (i && j) { const c = i * (nx + 1) + j, u = c - nx - 1; idx.push(u - 1, u, c - 1, u, c, c - 1); }
  }
  const geo = new THREE.BufferGeometry().setIndex(idx);
  for (const [name, list, n] of [['position', pos, 3], ['uv', uv, 2], ['color', tone, 4]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  geo.computeVertexNormals();
  let moved = 0;
  const o = k.badge(k.group, geo, () => {
    const cv = document.createElement('canvas'), W = 1024, m = W / g.width, H = Math.min(2048, Math.round(g.step * m)), light = lum(cssColor('--bg')) > 0.5;
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d')!, r = dice(g.of === 'ice' ? 71 : 113), my = H / g.step;
    // рисунок замкнут по длине: всё, что выходит за край, повторяется с другого
    const twice = (draw: (dy: number) => void) => { for (const dy of [-H, 0, H]) draw(dy); };
    if (g.of === 'ice') {
      x.fillStyle = light ? 'rgba(160,190,214,.72)' : 'rgba(150,186,214,.42)';
      x.fillRect(0, 0, W, H);
      x.lineCap = 'round';
      for (let i = 0; i < 46; i++) { // следы коньков: длинные дуги под небольшим углом к пути
        const a = r() * W, y = r() * H, l = (0.35 + r()) * my, s = (r() - 0.5) * 0.6 * l, w = 1 + r() * 1.8, c = `rgba(255,255,255,${(0.18 + r() * 0.4).toFixed(2)})`;
        twice((dy) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a, y + dy); x.quadraticCurveTo(a + s * 0.2, y + dy + l * 0.5, a + s, y + dy + l); x.stroke(); });
      }
    } else {
      x.fillStyle = light ? 'rgba(196,208,222,.95)' : 'rgba(190,205,224,.46)';
      x.fillRect(0, 0, W, H);
      // вельвет: продольные бороздки от ратрака и редкие неровности
      for (let i = 0; i < W; i += 0.028 * m) { x.fillStyle = 'rgba(70,96,128,.16)'; x.fillRect(i, 0, 0.011 * m, H); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(i + 0.013 * m, 0, 0.007 * m, H); }
      for (let i = 0; i < 90; i++) { const a = r() * W, y = r() * H, w = (0.01 + r() * 0.03) * m, h = w * (0.4 + r() * 0.5), c = r() < 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(70,96,128,.22)'; twice((dy) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, y + dy, w, h, 0, 0, 7); x.fill(); }); }
      for (const e of g.grooves ?? []) { const c = (0.5 - e / g.width) * W, w = 0.036 * m; x.fillStyle = 'rgba(52,76,108,.62)'; x.fillRect(c - w, 0, w * 2, H); x.fillStyle = 'rgba(255,255,255,.55)'; for (const s of [-1, 1]) x.fillRect(c + s * (w + 3) - 3, 0, 6, H); x.fillStyle = 'rgba(255,255,255,.16)'; for (let y = 0; y < H; y += H / 16) x.fillRect(c - w, y, w * 2, H / 40); }
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.offset.y = moved;
    return t;
  }), mat = o.material as THREE.MeshStandardMaterial;
  mat.vertexColors = true;
  mat.depthWrite = false;
  if (g.of === 'ice') { mat.roughness = 0.22; mat.metalness = 0.05; }
  k.poses.push(({ at: { belt } }) => { if (!belt) return; moved = (Math.atan2(belt[1], belt[0]) / (2 * Math.PI)) * turns; if (mat.map) mat.map.offset.y = moved; });
}
