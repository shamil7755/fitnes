// Лист кадров: node scripts/moves/sheet.mjs <папка со снимками> <файл.png> [колонок] [ширина кадра] — склеивает PNG через ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const [dir, out, cols = 3, w = 640] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const args = files.flatMap((f) => ['-i', path.join(dir, f)]), rows = Math.ceil(files.length / cols);
const scale = files.map((_, i) => `[${i}]scale=${w}:-2,setsar=1[s${i}]`).join(';');
const layout = files.map((_, i) => `${i % cols ? Array.from({ length: i % cols }, () => 'w0').join('+') : '0'}_${Math.floor(i / cols) ? Array.from({ length: Math.floor(i / cols) }, () => 'h0').join('+') : '0'}`).join('|');
const filter = files.length > 1 ? `${scale};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=black` : `[0]scale=${w}:-2`;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...args, '-filter_complex', filter, '-frames:v', '1', out]);
console.log(files.length, 'кадров,', rows, 'рядов:', files.join(' '));
