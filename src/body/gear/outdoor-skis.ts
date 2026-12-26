import * as THREE from 'three';
import { SIDES, creased, type Kit } from './kit';
import { poles, type Poles } from './walks';

/**
 * Беговые лыжи. length — длина, ahead — сколько её впереди голеностопа, drop — от подошвы ботинка до снега, pin — скоба крепления впереди голеностопа.
 * Где они — tracks.skiR и skiL: точка подошвы под голеностопом и поворот, какими они были бы, если бы ботинок стоял на лыже всей подошвой.
 */
export interface Skis { kind: 'skis'; length: number; ahead: number; drop: number; pin: number }
/** Лыжные палки: те же, что для скандинавской ходьбы (walks.ts), но с кольцом-лапкой у наконечника. */
export interface SkiPoles extends Omit<Poles, 'kind'> { kind: 'skipoles' }

export function skis(k: Kit, g: Skis) {
  const { box, add, mat } = k, back = g.ahead - g.length, t = 0.011;
  for (const side of SIDES) {
    const o = new THREE.Group(), y0 = -g.drop;
    o.userData.moving = true;
    k.group.add(o);
    // лыжа: снизу ровная, под ботинком толще, носок загнут, пятка чуть приподнята; ширина 44 мм, к концам уже
    const n = 60, pos: number[] = [], idx: number[] = [], strip: number[] = [], mesh: number[] = []; // strip — тёмный рисунок по верху: без него лыжа теряется на снегу
    for (let i = 0; i <= n; i++) {
      const z = back + (g.length * i) / n, f = g.ahead - z, r = z - back;
      const curl = f < 0.2 ? 0.075 * ((0.2 - f) / 0.2) ** 2 : r < 0.05 ? 0.008 * ((0.05 - r) / 0.05) ** 2 : 0;
      const w = 0.022 * (f < 0.09 ? Math.sqrt(Math.max(0.02, 1 - ((0.09 - f) / 0.092) ** 2)) : r < 0.02 ? 0.8 : 1), h = t * (f < 0.25 ? 0.55 + 1.8 * f : r < 0.4 ? 0.65 + 0.9 * r : 1) + 0.006 * Math.exp(-(((z - 0.05) / 0.22) ** 2));
      for (const [a, b] of [[-w, 0], [w, 0], [w, h], [-w, h]]) pos.push(a, y0 + curl + b, z);
      strip.push(-w * 0.72, y0 + curl + h + 0.0008, z, w * 0.72, y0 + curl + h + 0.0008, z);
      if (i > 2 && i < n - 1) { const a = i * 2 - 2; mesh.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      if (i) for (let e = 0; e < 4; e++) { const a = (i - 1) * 4 + e, b = (i - 1) * 4 + ((e + 1) % 4), c = a + 4, d = b + 4; idx.push(a, b, c, b, d, c); }
    }
    idx.push(0, 2, 1, 0, 3, 2, n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
    const geo = new THREE.BufferGeometry().setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    add(o, creased(geo), mat('frame'));
    const mark = new THREE.BufferGeometry().setIndex(mesh);
    mark.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
    mark.computeVertexNormals();
    add(o, mark, mat('rubber'));
    const top = y0 + t + 0.0055, plate = Math.max(0.004, g.drop - t - 0.0055 - 0.013);
    box(o, mat('rubber'), 0.04, plate, 0.3, 0, top + plate / 2 - 0.001, 0.045, 0.0015); // накладка, на которой стоит ботинок
    box(o, mat('plate'), 0.05, 0.012, 0.05, 0, top + plate + 0.003, g.pin + 0.022, 0.003); // скоба крепления
    k.rod(o, mat('steel'), 0.0032, 0.052, 0, top + plate + 0.007, g.pin, 12);
    for (const z of [0.32, -0.28]) box(o, mat('plate'), 0.034, 0.0012, 0.22, 0, y0 + t + 0.0009 + (z > 0 ? 0.0012 : 0.0008), z, 0.0005);
    const name = side < 0 ? 'skiR' : 'skiL';
    k.poses.push(({ at }) => { const p = at[name]; if (!p) return; o.position.set(p[0], p[1], p[2]); o.quaternion.set(p[3], p[4], p[5], p[6]); });
    k.reach.push(() => [new THREE.Vector3(0, y0, back), new THREE.Vector3(0, y0 + 0.07, g.ahead)].map((p) => p.applyQuaternion(o.quaternion).add(o.position)));
  }
}

export function skipoles(k: Kit, g: SkiPoles) {
  poles(k, { ...g, kind: 'poles' });
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  for (const name of ['poleR', 'poleL']) {
    const o = new THREE.Group(), R = k.mat('rubber'), s = new THREE.Shape();
    o.userData.moving = true;
    k.group.add(o);
    // лапка: полукруг позади древка, в 5 см над остриём
    s.absarc(0, 0, 0.031, Math.PI * 0.06, Math.PI * 0.94, false);
    s.lineTo(-0.012, -0.012); s.lineTo(0.012, -0.012); s.closePath();
    const paw = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1, curveSegments: 16 });
    paw.rotateX(-Math.PI / 2); // дуга смотрит назад (−z)
    k.add(o, creased(paw), R, 0, 0.058, 0);
    k.bar(o, R, [0, 0.05, 0], [0, 0.085, 0], 0.011, 18, 0.0085);
    k.poses.push(({ at }) => { const p = at[name]; if (!p) return; o.position.set(p[3], p[4], p[5]); o.quaternion.setFromUnitVectors(up, d.set(p[0] - p[3], p[1] - p[4], p[2] - p[5]).normalize()); });
  }
}
