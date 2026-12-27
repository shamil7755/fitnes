import * as THREE from 'three';
import type { Kit } from './kit';

// Снаряды: лёгкие гантели, утяжелители, без снаряда.

/**
 * Утяжелители на лодыжках: мягкий матерчатый пояс, в нём по кругу мешочки с песком, поверх — стропа с пряжкой и хвостом на липучке.
 * cuffs — по одному на ногу: side и skin — радиусы кожи под поясом, м: строки снизу вверх, в строке — по кругу от переда к наружной стороне
 * (их снимает cuffOn из scripts/moves/lib/kick-cuff.mjs); high — высота пояса, thick — толщина мешочков, м, kg — вес на бирке.
 * Где пояс — в tracks.weightR и weightL: середина и поворот (y — вверх по голени, z — вперёд).
 */
export interface AnkleWeights { kind: 'ankleweights'; cuffs: { side: 'r' | 'l'; skin: number[][] }[]; high: number; thick: number; kg: number }

/** Точка пояса: угол по кругу, высота, расстояние от кожи. */
type Spot = [angle: number, height: number, over: number];
const POUCHES = 8, RIM = 0.0036, CLOTH = 0.003, WEB = 0.03, ROUND = 72, TAU = Math.PI * 2;
const BUCKLE = 0.1, TAIL = 1.12; // где по кругу пряжка и сколько от неё идёт хвост стропы, радианы

export function ankleweights(k: Kit, { cuffs, high, thick, kg }: AnkleWeights) {
  const half = high / 2, list = cuffs.map(({ side, skin }) => {
    const o = new THREE.Group(), out = side === 'r' ? -1 : 1, rows = skin.length, cols = skin[0].length;
    o.userData.moving = true;
    k.group.add(o);
    /** Кожа под поясом: плавно между измеренными точками. */
    const under = (a: number, y: number) => {
      const v = Math.min(rows - 1, Math.max(0, (y / high + 0.5) * (rows - 1))), i = Math.min(rows - 2, Math.floor(v)), x = ((((a / TAU) % 1) + 1) % 1) * cols, j = Math.floor(x), t = x - j;
      const ring = (row: number[]) => { const [p, q, r, s] = [-1, 0, 1, 2].map((e) => row[(j + e + cols) % cols]); return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); };
      return ring(skin[i]) * (1 - v + i) + ring(skin[i + 1]) * (v - i);
    };
    const at = ([a, y, over]: Spot) => { const r = under(a, y) + over; return new THREE.Vector3(out * r * Math.sin(a), y, r * Math.cos(a)); };
    /** Поверхность из точек f(доля по кругу, доля поперёк); closed — круг замкнут, шва не видно. */
    const sheet = (n: number, m: number, f: (u: number, v: number) => Spot, closed = false) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [], w = n + 1;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        pos.push(...at(f(i / n, j / m)).toArray());
        uv.push(out > 0 ? i / n : 1 - i / n, j / m);
        if (i < n && j < m) { const p = j * w + i, q = p + w; idx.push(...(out > 0 ? [p, p + 1, q, p + 1, q + 1, q] : [p, q, p + 1, p + 1, q, q + 1])); }
      }
      const geo = new THREE.BufferGeometry().setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      if (closed) {
        const N = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
        for (let j = 0; j <= m; j++) { a.fromBufferAttribute(N, j * w).add(b.fromBufferAttribute(N, j * w + n)).normalize(); N.setXYZ(j * w, a.x, a.y, a.z); N.setXYZ(j * w + n, a.x, a.y, a.z); }
      }
      return geo;
    };
    const cloth = k.mat('plate'), R = k.mat('rubber'), S = k.mat('steel');
    // ткань вплотную к ноге и окантовка по краям
    k.add(o, sheet(ROUND, 2, (u, v) => [u * TAU, (2 * v - 1) * (half - RIM), CLOTH], true), cloth);
    for (const e of [-1, 1]) k.add(o, sheet(ROUND, 10, (u, v) => { const f = v * TAU; return [u * TAU, e * (half - RIM) - RIM * Math.sin(f), RIM - RIM * Math.cos(f)]; }, true), R);
    // мешочки с песком: выпуклые, между ними прострочка
    const step = TAU / POUCHES, wide = step / 2 - 0.022, tall = half - RIM * 1.7, dense = (x: number) => Math.sin((x - 0.5) * Math.PI), puff = (x: number, p: number) => Math.sqrt(Math.max(0, 1 - Math.abs(x) ** p));
    for (let i = 0; i < POUCHES; i++) k.add(o, sheet(14, 16, (u, v) => { const x = dense(u), y = dense(v); return [(i + 0.5) * step + BUCKLE + x * wide, y * tall, CLOTH + (thick - CLOTH) * puff(x, 3.2) * puff(y, 5)]; }), cloth);
    // стропа туго лежит на мешочках; хвост идёт поверх неё от пряжки
    const strap = (h: number, from: number, to: number): [number, number][] => [[-h, from], [-h, to - 0.0006], [-h + 0.0006, to], [h - 0.0006, to], [h, to - 0.0006], [h, from]];
    const web = strap(WEB / 2, thick - 0.003, thick + 0.0014), tail = strap(WEB / 2 - 0.0015, 0, 0.0021), top = thick + 0.0014;
    k.add(o, sheet(ROUND, web.length - 1, (u, v) => { const [y, over] = web[Math.round(v * (web.length - 1))]; return [u * TAU, y, over]; }, true), R);
    k.add(o, sheet(26, tail.length - 1, (u, v) => { const [y, over] = tail[Math.round(v * (tail.length - 1))]; return [BUCKLE + u * TAIL, y, top - 0.0006 + over * Math.min(1, (1 - u) * 26, u * 26)]; }), R);
    // пряжка: рамка из проволоки, через которую продет хвост
    const ring = (da: number, y: number) => at([BUCKLE + da, y, thick + 0.0042]).toArray() as [number, number, number], w = 0.13, h = WEB / 2 + 0.0035;
    k.tube(o, S, [ring(-w, 0), ring(-w, h), ring(w, h), ring(w, -h), ring(-w, -h), ring(-w, 0)], 0.0017, 0.004, 10);
    // бирка с весом на хвосте стропы
    const tag = k.badge(o, sheet(16, 2, (u, v) => [BUCKLE + 0.34 + u * 0.56, (v - 0.5) * 0.02, top + 0.0019]), () => weightText(kg));
    tag.receiveShadow = true;
    return { o, name: side === 'r' ? 'weightR' : 'weightL' };
  });
  k.poses.push(({ at }) => { for (const { o, name } of list) { const p = at[name]; if (!p) continue; o.position.set(p[0], p[1], p[2]); o.quaternion.set(p[3], p[4], p[5], p[6]); } });
  k.reach.push(({ at }) => list.flatMap(({ name }) => (at[name] ? [new THREE.Vector3(at[name][0], at[name][1], at[name][2])] : [])));
}

/** Вес на бирке. */
function weightText(kg: number) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.82)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 84px Unbounded, Manrope, sans-serif';
  x.fillText(`${String(kg).replace('.', ',')} КГ`, 128, 68, 244);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type WomfreeGear = AnkleWeights;
export const WOMFREE = { ankleweights };
