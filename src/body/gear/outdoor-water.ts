import * as THREE from 'three';
import type { Kit } from './kit';
import { cssColor, lum } from '../sculpt';

/**
 * Вода в бассейне: спокойная прозрачная поверхность на высоте level и под ней дно с тёмной линией дорожки. length × width — размер, z — где середина.
 * Рябь и плитка едут навстречу пловцу: loop — сколько метров за повтор (tracks.belt), back — он плывёт в сторону −z.
 */
export interface Water { kind: 'water'; level: number; length: number; width: number; loop: number; z?: number; back?: boolean }

const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function water(k: Kit, g: Water) {
  const dir = g.back ? -1 : 1, step = g.loop / Math.max(1, Math.round(g.loop / 1.4)), turns = Math.round(g.loop / step);
  /** Лист на высоте y с рисунком, который едет вместе с водой; к краям тает. */
  const sheet = (y: number, w: number, l: number, soft: number, draw: (x: CanvasRenderingContext2D, W: number, H: number, m: number, light: boolean) => void) => {
    const nx = 14, nz = 24, pos: number[] = [], uv: number[] = [], tone: number[] = [], idx: number[] = [], ease = (d: number) => { const u = Math.min(1, Math.max(0, d / soft)); return u * u * (3 - 2 * u); };
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
      const x = (j / nx - 0.5) * w, z = (0.5 - i / nz) * l;
      pos.push(x, y, dir * z + (g.z ?? 0));
      uv.push(1 - j / nx, -(i / nz) * (l / step));
      tone.push(1, 1, 1, ease(l / 2 - Math.abs(z)) * ease(w / 2 - Math.abs(x)));
      if (i && j) { const c = i * (nx + 1) + j, u = c - nx - 1; idx.push(...(dir > 0 ? [u - 1, u, c - 1, u, c, c - 1] : [u - 1, c - 1, u, u, c - 1, c])); }
    }
    const geo = new THREE.BufferGeometry().setIndex(idx);
    for (const [name, list, n] of [['position', pos, 3], ['uv', uv, 2], ['color', tone, 4]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    geo.computeVertexNormals();
    let moved = 0;
    const o = k.badge(k.group, geo, () => {
      const cv = document.createElement('canvas'), W = 1024, m = W / w, H = Math.min(2048, Math.round(step * m));
      cv.width = W; cv.height = H;
      draw(cv.getContext('2d')!, W, H, m, lum(cssColor('--bg')) > 0.5);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.offset.y = moved;
      return t;
    }), mat = o.material as THREE.MeshStandardMaterial;
    mat.vertexColors = true;
    mat.depthWrite = false;
    k.poses.push(({ at: { belt } }) => { if (!belt) return; moved = (Math.atan2(belt[1], belt[0]) / (2 * Math.PI)) * turns; if (mat.map) mat.map.offset.y = moved; });
    return { o, mat };
  };
  // дно: плитка и линия дорожки
  sheet(0.004, g.width, g.length, 0.35, (x, W, H, m, light) => {
    x.fillStyle = light ? 'rgba(150,196,222,.55)' : 'rgba(70,128,170,.34)';
    x.fillRect(0, 0, W, H);
    x.fillStyle = light ? 'rgba(20,60,100,.5)' : 'rgba(6,20,40,.6)';
    x.fillRect(W / 2 - 0.12 * m, 0, 0.24 * m, H);
    x.fillStyle = 'rgba(255,255,255,.16)';
    const n = Math.round(H / (0.2 * m));
    for (let i = 0; i < n; i++) x.fillRect(0, (i * H) / n, W, 2.5);
    for (let c = W / 2; c < W; c += 0.2 * m) for (const e of [c, W - c]) x.fillRect(e, 0, 2.5, H);
  });
  // поверхность: лёгкая заливка и светлые прожилки ряби
  const top = sheet(g.level, g.width, g.length, 0.35, (x, W, H, m, light) => {
    x.fillStyle = light ? 'rgba(84,160,206,.34)' : 'rgba(96,176,226,.2)';
    x.fillRect(0, 0, W, H);
    const r = dice(37);
    x.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const a = r() * W, y = r() * H, l = (0.05 + r() * 0.13) * m, b = (r() - 0.5) * 0.05 * m, w = 1.5 + r() * 3, c = `rgba(255,255,255,${(0.1 + r() * 0.26).toFixed(2)})`;
      for (const dy of [-H, 0, H]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a - l, y + dy); x.quadraticCurveTo(a, y + dy + b * 2, a + l, y + dy + b * 0.4); x.stroke(); }
    }
  });
  top.mat.roughness = 0.12;
  top.o.receiveShadow = false;
  top.o.renderOrder = 2;
}
