// Стоит ли тело на опоре: node scripts/moves/support.mjs <id …|пакет|--all> [--all-parts]
// Остальные проверки этого не видят: clash.mjs ищет тело ВНУТРИ снаряда, а здесь — стопа, колено, кисть или таз, которые неподвижны и почти касаются
// пола, коврика или подставки, но висят над ними, а ещё — что утоплено в пол. Поднятую нарочно ногу программа отличить не может: такие строки пропускайте.
// Печатает, что висит, на сколько миллиметров и какую долю времени. Читает готовые движения src/body/moves/<id>.json.
// В пол меньше чем на сантиметр уходят носки и мягкие части (внутренняя сторона бедра, локоть) — на экране этого не видно, поэтому печатаются только места глубже.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { loadFigure } from './lib/figure.mjs';
import { decode } from './lib/keys.mjs';
import { reader } from './lib/vite.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), dir = 'src/body/moves', packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8')), wide = args.includes('--all-parts');
const ids = (args.includes('--all') ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : args.filter((a) => !a.startsWith('--')).flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]))).filter((id) => fs.existsSync(path.join(dir, `${id}.json`)));
await turn('count');
const server = await reader();
const { buildGear } = await server.ssrLoadModule('/src/body/gear/index.ts');
await server.close();
const fig = await loadFigure(), rig = fig.rig, UP = new THREE.Vector3(0, 1, 0), SPOTS = 24;

/** Участки тела, которые опираются: far — на какой высоте ещё подозрительно, flat — подошва или ладонь должна смотреть вниз. */
const near = (joint, r) => { const c = fig.joint(rig.world(rig.joints.map(() => new THREE.Quaternion())), joint); return (p) => Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) < r; };
const PARTS = [['r', 'правая', 'правое'], ['l', 'левая', 'левое']].flatMap(([s, her, it]) => [
  { name: `${her} стопа`, joint: `foot_${s}`, far: 0.15, flat: true, part: fig.select(new RegExp(`^(foot|toes)_${s}$`)) },
  { name: `${it} колено`, joint: `shin_${s}`, far: 0.05, knee: s, part: fig.select(new RegExp(`^(shin|thigh).*_${s}$`), near(`shin_${s}`, 0.2)) },
  { name: `${her} кисть`, joint: `hand_${s}`, far: 0.05, flat: true, part: fig.select(new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}$`)) },
  { name: `${it === 'правое' ? 'правый' : 'левый'} локоть`, joint: `forearm_${s}`, far: 0.03, part: fig.select(new RegExp(`^(forearm|upper_arm).*_${s}$`), near(`forearm_${s}`, 0.06)) },
]).concat([
  { name: 'таз', joint: 'pelvis', far: 0.04, part: fig.select(/^(root|pelvis|thigh)/, near('pelvis', 0.2)) },
  { name: 'голова', joint: 'head', far: 0.03, part: fig.select(/^head$/) },
]);
// подошва и ладонь: точки, которые в позе покоя смотрят вниз (подошва) или внутрь (ладонь) — по ним видно, плашмя ли лежит
for (const p of PARTS) if (p.flat) {
  const n = p.part.ids.map((v) => new THREE.Vector3().fromArray(fig.rest.N, v * 3)), foot = p.joint.startsWith('foot');
  p.sole = n.flatMap((v, i) => ((foot ? v.y < -0.8 : Math.abs(v.x) > 0.8 && Math.sign(v.x) === (p.joint.endsWith('_r') ? 1 : -1)) ? [i] : []));
}

let bad = 0;
for (const id of ids) {
  const move = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')), { poses, shifts } = decode(rig, move), gear = buildGear(move.gear, null);
  const held = (g, i) => g && { p: new THREE.Vector3(...g[i]), q: new THREE.Quaternion(...g[i].slice(3)) };
  const pose = (i) => { gear.pose({ bar: move.bar?.[i], lever: move.lever?.[i], grip: held(move.grip, i), gripL: held(move.gripL, i), at: Object.fromEntries(Object.entries(move.tracks ?? {}).map(([k, v]) => [k, v[i]])) }); gear.group.updateMatrixWorld(true); };
  const spots = [...new Set(Array.from({ length: SPOTS }, (_, k) => Math.round((k / SPOTS) * move.count)))].filter((i) => i < move.count);
  const seen = spots.map((i) => { const w = rig.world(poses[i], shifts[i]); return PARTS.map((p) => { const S = fig.surface(w, p.part); let low = Infinity; for (let v = 1; v < S.P.length; v += 3) if (S.P[v] < low) low = S.P[v]; const c = fig.joint(w, p.joint), hip = p.knee && fig.joint(w, `thigh_${p.knee}`), foot = p.knee && fig.joint(w, `foot_${p.knee}`);
    // на колене стоят, когда бедро поднимается от него вверх, а голень лежит: у вытянутой ноги под коленом и должен быть просвет
    return { P: S.P, N: S.N, low, c, kneel: !p.knee || (hip.y - c.y > 0.2 && Math.abs(foot.y - c.y) < 0.12) }; }); });
  const lines = [], ray = new THREE.Raycaster();
  PARTS.forEach((p, k) => {
    const S = seen.map((s) => s[k]), still = S.map((s, i) => { const b = S[(i + 1) % S.length].c, a = S[(i + S.length - 1) % S.length].c; return s.c.distanceTo(b) < 0.006 || s.c.distanceTo(a) < 0.006; });
    const deep = Math.min(...S.map((s) => s.low));
    if (deep < -0.01) lines.push(`в пол ушло на ${(-deep * 1000).toFixed(0)} мм: ${p.name} (${((spots[S.findIndex((s) => s.low === deep)]) / move.fps).toFixed(1)} с)`);
    if (!wide && !/стопа|колено/.test(p.name)) return;
    const gaps = [];
    S.forEach((s, i) => {
      if (!still[i] || !s.kneel || s.low < 0.008) return;
      if (p.sole) { let y = 0; for (const v of p.sole) y += s.N[v * 3 + 1]; if (y / p.sole.length > -0.75) return; }
      // что под точками: пол или верх снаряда не ниже чем на far
      pose(spots[i]);
      let gap = Infinity;
      const at = Array.from({ length: s.P.length / 3 }, (_, v) => v * 3).sort((a, b) => s.P[a + 1] - s.P[b + 1]);
      for (const v of at.slice(0, 60).filter((_, n) => n % 5 === 0).concat(at.filter((_, n) => n % Math.ceil(at.length / 24) === 0))) {
        const y = s.P[v + 1]; let top = 0;
        ray.set(new THREE.Vector3(s.P[v], y + 0.03, s.P[v + 2]), UP.clone().negate()); ray.far = p.far + 0.04;
        for (const h of ray.intersectObject(gear.group, true)) if (h.object.isMesh && h.object.visible) { top = Math.max(top, h.point.y); break; }
        gap = Math.min(gap, y - top);
        if (gap < 0.006) break;
      }
      if (gap > 0.008 && gap < p.far) gaps.push([gap, spots[i]]);
    });
    if (gaps.length >= S.length * 0.3) { const g = gaps.map((x) => x[0]).sort((a, b) => a - b); lines.push(`${p.name} висит над опорой на ${(g[Math.floor(g.length / 2)] * 1000).toFixed(0)} мм (${Math.round((gaps.length / S.length) * 100)} % времени, с ${(gaps[0][1] / move.fps).toFixed(1)} с)`); }
  });
  gear.dispose();
  if (lines.length) { bad++; console.log(`${id}: ${lines.join('; ')}`); }
}
console.log(bad ? `посмотреть: ${bad} из ${ids.length}` : `ВСЁ НА ОПОРЕ: ${ids.length}`);
