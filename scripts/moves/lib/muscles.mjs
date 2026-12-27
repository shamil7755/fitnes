// Мышцы, которые знает фигура: имя мышцы (src/body/muscles3d.ts) или часть тела целиком (hamstring, quadriceps, chest, …).
// Незнакомое имя приложение молча пропустит, и мышца не подсветится, поэтому при расчёте движения имена сверяются.
import fs from 'node:fs';
import path from 'node:path';

const text = fs.readFileSync(path.resolve(import.meta.dirname, '../../../src/body/muscles3d.ts'), 'utf8');
const from = text.indexOf('{', text.indexOf('MUSCLES_3D:'));
export const MUSCLES = JSON.parse(text.slice(from, text.indexOf('\n};', from) + 2)); // мышца → [название, часть тела]
export const PARTS = {};
for (const [m, [, part]] of Object.entries(MUSCLES)) (PARTS[part] ??= []).push(m);

const alike = (a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return n; };
/** Незнакомые имена в levels с подсказкой похожих; пусто — всё верно. */
export const strange = (levels = {}) => Object.keys(levels).map((key) => key.split('@')[0]).filter((k) => !MUSCLES[k] && !PARTS[k]).map((k) => {
  const near = [...Object.keys(PARTS), ...Object.keys(MUSCLES)].filter((m) => alike(m, k) >= 4).sort((a, b) => alike(b, k) - alike(a, k)).slice(0, 3);
  return `${k}${near.length ? ` (есть ${near.join(', ')})` : ''}`;
});
