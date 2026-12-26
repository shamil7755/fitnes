// Где лежит расчёт упражнения: свой файл (жим лёжа и другие первые) или строка в файле группы мышц.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GROUPS = ['biceps', 'triceps', 'shoulders', 'back', 'abs', 'glutes', 'legs'];

export async function solver(name) {
  const load = (f) => import(pathToFileURL(path.join(DIR, f)).href);
  if (fs.existsSync(path.join(DIR, `${name}.mjs`))) { const m = await load(`${name}.mjs`); if (m.solveMove) return m.solveMove; }
  for (const g of GROUPS) {
    if (!fs.existsSync(path.join(DIR, `${g}.mjs`))) continue;
    const { moves } = await load(`${g}.mjs`);
    if (moves[name]) return moves[name];
  }
  throw new Error(`нет упражнения ${name}`);
}
