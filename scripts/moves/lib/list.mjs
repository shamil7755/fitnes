// Где лежит расчёт упражнения: свой файл (жим лёжа и другие первые) или строка «'<id>': (fig, log) => …» в файле группы (export const moves).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function solver(name) {
  const load = (f) => import(pathToFileURL(path.join(DIR, f)).href);
  if (fs.existsSync(path.join(DIR, `${name}.mjs`))) { const m = await load(`${name}.mjs`); if (m.solveMove) return m.solveMove; }
  for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.mjs') && !f.startsWith('_'))) {
    const text = fs.readFileSync(path.join(DIR, f), 'utf8');
    if (!text.includes('export const moves') || !text.includes(`'${name}'`)) continue;
    const { moves } = await load(f);
    if (moves[name]) return moves[name];
  }
  throw new Error(`нет упражнения ${name}`);
}
