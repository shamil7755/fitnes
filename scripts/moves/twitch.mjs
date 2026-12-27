// Нет ли рывков в один кадр: node scripts/moves/twitch.mjs <id …|пакет|--all> [--mm=6] [--deg=3] [--times=2]
// Сустав сдвинулся или повернулся между двумя кадрами намного сильнее, чем до и после, — на экране это дрожь, хотя на листах и киноленте её не видно.
// Чаще всего так бывает, когда меняется сторона или опора: колено, пятка или кисть перескакивает в новое положение. У ударов и бросков быстрый кадр бывает
// и по делу. Печатает сустав, время и сколько было в соседних кадрах. Читает готовые движения src/body/moves/<id>.json.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { loadFigure } from './lib/figure.mjs';
import { turn } from './lib/queue.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), dir = 'src/body/moves', packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8'));
const MM = Number(opt.mm ?? 6), DEG = Number(opt.deg ?? 3), TIMES = Number(opt.times ?? 2);
const ids = ('all' in opt ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : args.filter((a) => !a.startsWith('--')).flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]))).filter((id) => fs.existsSync(path.join(dir, `${id}.json`)));
await turn('count');
const { rig } = await loadFigure(), one = new THREE.Quaternion();
let bad = 0;
for (const id of ids) {
  const move = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')), n = move.joints.length, count = move.count, out = [];
  const keys = new Int16Array(Uint8Array.from(Buffer.from(move.keys, 'base64')).buffer);
  const P = [], Q = [];
  for (let i = 0; i < count; i++) {
    const q = rig.joints.map(() => new THREE.Quaternion()), put = (j, v) => { q[rig.index.get(j)].copy(v); if (j.endsWith('_r')) q[rig.index.get(`${j.slice(0, -1)}l`)].set(v.x, -v.y, -v.z, v.w); };
    for (const [j, a] of Object.entries(move.still)) put(j, new THREE.Quaternion(...a).normalize());
    move.joints.forEach((j, k) => { const o = (i * n + k) * 4; put(j, new THREE.Quaternion(keys[o], keys[o + 1], keys[o + 2], keys[o + 3]).normalize()); });
    for (const j of rig.joints) if (j.ease) q[j.i].slerpQuaternions(one, q[j.ease.of], j.ease.share);
    const world = rig.world(q, new THREE.Vector3(...(move.path?.[i] ?? move.root)));
    P.push(world.map((m) => new THREE.Vector3().setFromMatrixPosition(m)));
    Q.push(world.map((m) => new THREE.Quaternion().setFromRotationMatrix(m)));
  }
  const spikes = (d, least, unit, name) => d.forEach((v, i) => { const a = d[(i + count - 1) % count], b = d[(i + 1) % count]; if (v > least && v > TIMES * Math.max(a, b)) out.push({ i, size: v / least, text: `${name} ${(i / move.fps).toFixed(2)} с — ${v.toFixed(unit === 'мм' ? 0 : 1)} ${unit} (рядом ${a.toFixed(1)} и ${b.toFixed(1)})` }); });
  rig.joints.forEach((j, k) => {
    if (j.ease) return;
    spikes(P.map((p, i) => p[k].distanceTo(P[(i + 1) % count][k]) * 1000), MM, 'мм', j.name);
    spikes(Q.map((q, i) => THREE.MathUtils.radToDeg(q[k].angleTo(Q[(i + 1) % count][k]))), DEG, '°', j.name);
  });
  if (!out.length) continue;
  bad++;
  out.sort((a, b) => b.size - a.size);
  const seen = new Set(), first = out.filter((o) => !seen.has(o.i) && seen.add(o.i)); // одна строка на кадр: дальше по цепочке прыгает всё, что держится на этом суставе
  console.log(`${id}: ${first.slice(0, 4).map((o) => o.text).join('; ')}`);
}
console.log(bad ? `РЫВКИ: ${bad} из ${ids.length}` : `БЕЗ РЫВКОВ: ${ids.length}`);
process.exit(bad ? 1 : 0);
