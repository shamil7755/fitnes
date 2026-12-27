// Весь ли показ в кадре всё время: node scripts/moves/frame.mjs <id …|пакет|--all> . Кадр подбирается по телу и по снарядам в фазе up; если снаряд
// уходит дальше в другое время, его обрежет край. Печатает, на сколько процентов кадра и когда. Лечится полем fit: [секунды] в extra (см. n162).
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { loadFigure } from './lib/figure.mjs';
import { reader } from './lib/vite.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), dir = 'src/body/moves', packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8'));
const ids = (args.includes('--all') ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : args.flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]))).filter((id) => fs.existsSync(path.join(dir, `${id}.json`)));
await turn('count');
const server = await reader();
const [{ buildGear }, { FOV, fitView, hullOf, spotsOf }, { MOVES }] = await Promise.all(['gear/index', 'frame', 'moves/index'].map((f) => server.ssrLoadModule(`/src/body/${f}.ts`)));
await server.close();
const fig = await loadFigure(), rig = fig.rig;
const info = new Map(Object.values(MOVES).map((m) => [m.id, m])), ASPECT = 10 / 9, MARGIN = 0.04, half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
let bad = 0;
for (const id of ids) {
  const move = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')), gear = buildGear(move.gear, null);
  const held = (g, i) => g && { p: new THREE.Vector3(...g[i]), q: new THREE.Quaternion(...g[i].slice(3)) };
  const sample = (i) => ({ bar: move.bar?.[i], lever: move.lever?.[i], grip: held(move.grip, i), gripL: held(move.gripL, i), at: Object.fromEntries(Object.entries(move.tracks ?? {}).map(([k, v]) => [k, v[i]])) });
  const keys = new Int16Array(Uint8Array.from(Buffer.from(move.keys, 'base64')).buffer), n = move.joints.length;
  const body = (i) => {
    const q = rig.joints.map(() => new THREE.Quaternion()), put = (j, v) => { q[rig.index.get(j)].copy(v); if (j.endsWith('_r')) q[rig.index.get(`${j.slice(0, -1)}l`)].set(v.x, -v.y, -v.z, v.w); };
    for (const [j, a] of Object.entries(move.still)) put(j, new THREE.Quaternion(...a).normalize());
    move.joints.forEach((j, k) => { const o = (i * n + k) * 4; put(j, new THREE.Quaternion(keys[o], keys[o + 1], keys[o + 2], keys[o + 3]).normalize()); });
    for (const j of rig.joints) if (j.ease) q[j.i].slerpQuaternions(new THREE.Quaternion(), q[j.ease.of], j.ease.share);
    return fig.surface(rig.world(q, new THREE.Vector3(...(move.path?.[i] ?? move.root)))).P;
  };
  const points = [...hullOf(move), ...gear.extent(spotsOf(move).map(sample))], views = (info.get(id)?.views ?? []).filter((v) => !v.view.dist); // крупный план обрезает нарочно
  const eyes = views.map(({ name, view }) => {
    const { target, position } = fitView(points, view, ASPECT, MARGIN), back = position.clone().sub(target), d = back.length(); back.normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right);
    const over = (x, y, z) => { x -= target.x; y -= target.y; z -= target.z; const far = (d - x * back.x - y * back.y - z * back.z) * half; return Math.max(Math.abs(x * right.x + y * right.y + z * right.z) / ASPECT, Math.abs(x * up.x + y * up.y + z * up.z)) / far - 1; };
    return { name: name ?? 'первый вид', over, gear: { far: 0, i: 0 }, body: { far: 0, i: 0 } };
  });
  for (const i of [...new Set(Array.from({ length: 24 }, (_, k) => Math.floor((k * move.count) / 24)))]) {
    const l = gear.extent([sample(i)]), P = body(i);
    for (const e of eyes) {
      for (const p of l) { const far = e.over(p.x, p.y, p.z); if (far > e.gear.far) e.gear = { far, i }; }
      for (let v = 0; v < P.length; v += 3) { const far = e.over(P[v], P[v + 1], P[v + 2]); if (far > e.body.far) e.body = { far, i }; }
    }
  }
  const out = eyes.flatMap((e) => ['gear', 'body'].filter((k) => e[k].far > 0.004).map((k) => `${e.name}: ${k === 'gear' ? 'снаряд' : 'тело'} на ${(e[k].far * 50).toFixed(1)} % в ${(e[k].i / move.fps).toFixed(1)} с`));
  if (out.length) { bad++; console.log(`${id}: ${out.join('; ')}`); }
}
console.log(bad ? `ОБРЕЗАЕТСЯ: ${bad} из ${ids.length}` : `ВСЁ В КАДРЕ: ${ids.length}`);
process.exit(bad ? 1 : 0);
