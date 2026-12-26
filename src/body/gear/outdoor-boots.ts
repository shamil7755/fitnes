import * as THREE from 'three';
import { SIDES, creased, type Kit } from './kit';

/**
 * Ботинки на обеих ногах: на роликах, на лезвии или простые (для лыж). Оболочка сделана по коже стопы и голени (scripts/moves/lib/outdoor-boot.mjs).
 * rings — сечения от носка вокруг пятки к голени: o и d — точка [y, z] и направление [y, z], вдоль которого отсчитывается второе число, k — насколько каждая точка едет вместе с голенью (0 — со стопой),
 * p — точки [вбок, вдоль d]. Начало осей — на подошве под голеностопом, z — к носку, x — как у правой ноги. gap и wall — зазор до кожи и толщина стенки уже учтены: внешняя сторона дальше внутренней на wall.
 * sole — контур подошвы [x, z], thick — её толщина, drop — от подошвы до дороги или льда. Где стопа и голень — tracks.footR, footL, shinR, shinL: точка и поворот.
 */
export interface Boots { kind: 'boots'; on: 'wheels' | 'blade' | 'ski'; rings: { o: [number, number]; d: [number, number]; k: number[]; p: [number, number][] }[]; wall: number; sole: [number, number][]; thick: number; drop: number; roll?: number }

type V3 = THREE.Vector3;

export function boots(k: Kit, g: Boots) {
  const n = g.rings[0].p.length, m = g.rings.length;
  for (const side of SIDES) {
    const name = side < 0 ? 'R' : 'L', x = (v: number) => (side < 0 ? v : -v), turn = side < 0 ? 1 : -1; // левый ботинок — отражение правого
    const at = (i: number, j: number, out: number): V3 => {
      const r = g.rings[i], c = r.p[((j % n) + n) % n], a = r.p[(((j + 1) % n) + n) % n], b = r.p[(((j - 1) % n) + n) % n], t = [a[0] - b[0], a[1] - b[1]], l = Math.hypot(t[0], t[1]) || 1, e = out / l;
      const u = c[0] + t[1] * e, w = c[1] - t[0] * e;
      return new THREE.Vector3(x(u), r.o[0] + r.d[0] * w, r.o[1] + r.d[1] * w);
    };
    const foot = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, shin = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    /** Кусок оболочки: точки в осях подошвы, у каждой — доля голени; каждый кадр они ставятся заново. */
    const skins: { g: THREE.BufferGeometry; rest: V3[]; normal: V3[]; k: number[] }[] = [];
    const skin = (mat: THREE.Material, verts: V3[], share: number[], idx: number[]) => {
      const geo = new THREE.BufferGeometry().setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts.flatMap((v) => v.toArray()), 3));
      geo.computeVertexNormals();
      const nor = geo.attributes.normal, o = k.add(k.group, geo, mat);
      o.userData.live = o.userData.moving = true;
      o.frustumCulled = false;
      skins.push({ g: geo, rest: verts, normal: verts.map((_, i) => new THREE.Vector3().fromBufferAttribute(nor, i)), k: share });
    };
    // ---------- оболочка: снаружи, изнутри, край голенища; у носка — донышки ----------
    {
      const verts: V3[] = [], share: number[] = [], idx: number[] = [], tri = (a: number, b: number, c: number) => idx.push(...(turn > 0 ? [a, b, c] : [a, c, b]));
      for (const out of [g.wall, 0]) {
        const from = verts.length;
        for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { verts.push(at(i, j, out)); share.push(g.rings[i].k[j]); }
        const flip = out ? 0 : 1, quad = (a: number, b: number, c: number, d: number) => { if (flip) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } };
        for (let i = 0; i + 1 < m; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; quad(from + i * n + j, from + i * n + e, from + (i + 1) * n + j, from + (i + 1) * n + e); }
        const c = verts.slice(from, from + n).reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(n);
        c.z += out ? 0.004 : 0.002;
        verts.push(c); share.push(0);
        for (let j = 0; j < n; j++) { const e = (j + 1) % n; if (flip) tri(verts.length - 1, from + j, from + e); else tri(verts.length - 1, from + e, from + j); }
      }
      const a = (m - 1) * n, b = m * n + 1 + a;
      for (let j = 0; j < n; j++) { const e = (j + 1) % n; tri(a + j, a + e, b + j); tri(a + e, b + e, b + j); }
      skin(k.mat(g.on === 'ski' ? 'rubber' : 'plate'), verts, share, idx);
    }
    /** Полоса поверх ботинка: между сечениями r0 и r1, по точкам от j0 до j1. */
    const strip = (mat: THREE.Material, r0: number, r1: number, j0: number, j1: number, high: number) => {
      const verts: V3[] = [], share: number[] = [], idx: number[] = [], cuts = [r0, r1], cols = j1 - j0 + 1;
      const on = (r: number, j: number, out: number) => { const i = Math.min(m - 2, Math.floor(r)), f = r - i; const e = ((j % n) + n) % n; share.push(g.rings[i].k[e] * (1 - f) + g.rings[i + 1].k[e] * f); verts.push(at(i, j, out).lerp(at(i + 1, j, out), f)); };
      for (let j = j0; j <= j1; j++) { on(cuts[0], j, g.wall - 0.001); on(cuts[0], j, g.wall + high); on(cuts[1], j, g.wall + high); on(cuts[1], j, g.wall - 0.001); }
      const tri = (a: number, b: number, c: number) => idx.push(...(turn > 0 ? [a, b, c] : [a, c, b]));
      for (let j = 0; j + 1 < cols; j++) for (let e = 0; e < 4; e++) { const a = j * 4 + e, b = j * 4 + ((e + 1) % 4), c = a + 4, d = b + 4; tri(a, c, b); tri(b, c, d); }
      tri(0, 1, 2); tri(0, 2, 3);
      const z = (cols - 1) * 4;
      tri(z, z + 2, z + 1); tri(z, z + 3, z + 2);
      skin(mat, verts, share, idx);
    };
    // верх стопы и перед голени — у начала направления d; точки с наименьшим расстоянием
    const front = g.rings[m - 1].p.reduce((b, p, j) => (p[1] < g.rings[m - 1].p[b][1] ? j : b), 0), half = Math.round(n * 0.17);
    if (g.on === 'wheels') { // две липучки и пряжка на голенище
      strip(k.mat('rubber'), m - 2.9, m - 1.9, front - n / 2, front + n / 2, 0.0035);
      strip(k.mat('frame'), m * 0.4, m * 0.4 + 1.3, front - half * 1.6 | 0, front + half * 1.6 | 0, 0.0035);
      strip(k.mat('steel'), m - 2.8, m - 2, front - 1, front + 1, 0.007);
    } else for (let i = 0, from = m * (g.on === 'ski' ? 0.28 : 0.24), to = m - 1.6, c = g.on === 'ski' ? 5 : 8; i < c; i++) { const r = from + ((to - from) * i) / (c - 1); strip(k.mat('cord'), r - 0.13, r + 0.13, front - half + 1, front + half - 1, 0.0025); } // шнуровка
    strip(k.mat(g.on === 'ski' ? 'frame' : 'rubber'), m - 1.35, m - 1.02, front - n / 2, front + n / 2, 0.0028);

    // ---------- подошва и то, что под ней ----------
    const o = new THREE.Group(), shape = new THREE.Shape(g.sole.map(([a, z]) => new THREE.Vector2(x(a), -z)));
    o.userData.moving = true;
    k.group.add(o);
    const slab = new THREE.ExtrudeGeometry(shape, { depth: g.thick - 0.004, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 4 });
    slab.rotateX(-Math.PI / 2);
    slab.translate(0, -g.thick - 0.002 + 0.002, 0);
    k.add(o, creased(slab), k.mat('rubber'));
    const wheels: THREE.Group[] = [], under = -g.thick;
    if (g.on === 'wheels') {
      const r = 0.04, y = -g.drop + r, zs = [-0.107, -0.024, 0.059, 0.142], F = k.mat('steel');
      for (const s of SIDES) {
        k.beam(o, F, [s * 0.0165, y + 0.006, zs[0] - 0.012], [s * 0.0165, y + 0.006, zs[3] + 0.012], 0.0035, 0.024, 0.0015);
        for (const [a, b] of [[-0.09, -0.066], [-0.066, -0.024], [0.075, 0.059], [0.12, 0.142]]) k.beam(o, F, [s * 0.0165, under, a], [s * 0.0165, y + 0.01, b], 0.0035, 0.022, 0.0015);
        for (const z of zs) k.rod(o, k.mat('frame'), 0.0068, 0.004, s * 0.02, y, z, 14);
      }
      for (const z of [-0.075, 0.098]) k.box(o, F, 0.046, 0.007, 0.06, 0, under - 0.003, z, 0.002);
      for (const z of zs) {
        const w = new THREE.Group();
        w.position.set(0, y, z);
        o.add(w);
        w.userData.moving = true;
        const tyre = new THREE.LatheGeometry([[0.022, -0.0115], [0.0335, -0.0115], [0.038, -0.007], [r, 0], [0.038, 0.007], [0.0335, 0.0115], [0.022, 0.0115], [0.022, -0.0115]].map(([a, b]) => new THREE.Vector2(a, b)), 40);
        tyre.rotateZ(Math.PI / 2);
        k.add(w, creased(tyre), k.mat('rubber'));
        k.rod(w, k.mat('steel'), 0.0085, 0.023, 0, 0, 0, 20);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.beam(w, k.mat('frame'), [0, Math.cos(a) * 0.008, Math.sin(a) * 0.008], [0, Math.cos(a) * 0.0225, Math.sin(a) * 0.0225], 0.018, 0.006, 0.001); }
        wheels.push(w);
      }
      if (side < 0) k.box(o, k.mat('rubber'), 0.03, 0.028, 0.03, 0, y + 0.004, zs[0] - 0.05, 0.007); // тормоз — на правом коньке
      if (side < 0) k.beam(o, F, [0, y + 0.014, zs[0] - 0.05], [0, under - 0.002, -0.085], 0.024, 0.008, 0.002);
    } else if (g.on === 'blade') {
      // стакан: две стойки из пластика и планка, в ней стальное лезвие со скруглёнными концами
      const P = k.mat('frame'), rail = -g.drop + 0.024;
      for (const [z, l] of [[-0.062, 0.062], [0.092, 0.075]]) {
        k.box(o, P, 0.05, 0.006, l + 0.03, 0, under - 0.0028, z, 0.002);
        k.beam(o, P, [0, under - 0.003, z], [0, rail, z], l, 0.016, 0.004).rotation.y += 0;
        const post = k.box(o, P, 0.014, under - rail, l, 0, (under + rail) / 2, z, 0.004);
        post.name = 'post';
      }
      k.box(o, P, 0.0125, 0.012, 0.268, 0, rail + 0.002, 0.018, 0.004);
      const b = new THREE.Shape(), z0 = -0.128, z1 = 0.172, y0 = -g.drop, y1 = rail;
      b.moveTo(z0 + 0.012, y0 + 0.0004); b.lineTo(z1 - 0.03, y0); b.quadraticCurveTo(z1, y0 + 0.001, z1 + 0.004, y0 + 0.022); b.lineTo(z1 - 0.012, y1); b.lineTo(z0 + 0.004, y1); b.lineTo(z0, y0 + 0.012); b.quadraticCurveTo(z0, y0 + 0.001, z0 + 0.012, y0 + 0.0004);
      const blade = new THREE.ExtrudeGeometry(b, { depth: 0.0038, bevelEnabled: false, curveSegments: 10 });
      blade.translate(0, 0, -0.0019);
      blade.rotateY(-Math.PI / 2);
      k.add(o, creased(blade), k.mat('steel'));
    }
    const pose = (a: number[] | undefined, to: { p: V3; q: THREE.Quaternion }) => { if (a) { to.p.set(a[0], a[1], a[2]); to.q.set(a[3], a[4], a[5], a[6]); } };
    const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
    k.poses.push(({ at: t }) => {
      pose(t['foot' + name], foot); pose(t['shin' + name], shin);
      o.position.copy(foot.p); o.quaternion.copy(foot.q);
      if (t.belt && g.roll) for (const c of wheels) c.rotation.x = Math.atan2(t.belt[1], t.belt[0]) * g.roll;
      for (const s of skins) {
        const P = s.g.attributes.position as THREE.BufferAttribute, N = s.g.attributes.normal as THREE.BufferAttribute;
        s.rest.forEach((r, i) => {
          const f = s.k[i];
          v.copy(r).applyQuaternion(foot.q).add(foot.p);
          if (f > 0) v.lerp(w.copy(r).applyQuaternion(shin.q).add(shin.p), f);
          P.setXYZ(i, v.x, v.y, v.z);
          q.copy(foot.q).slerp(shin.q, f);
          v.copy(s.normal[i]).applyQuaternion(q);
          N.setXYZ(i, v.x, v.y, v.z);
        });
        P.needsUpdate = N.needsUpdate = true;
        s.g.computeBoundingSphere(); s.g.computeBoundingBox();
      }
    });
    k.reach.push(() => [new THREE.Vector3(0, -g.drop, 0.2), new THREE.Vector3(0, -g.drop, -0.15)].map((p) => p.applyQuaternion(foot.q).add(foot.p)));
  }
}
