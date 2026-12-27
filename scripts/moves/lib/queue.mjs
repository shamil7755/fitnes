// Очередь на весь компьютер: сколько программ рисуют и считают одновременно, даже если они запущены из разных копий проекта.
// Процессор занят не больше чем на 85 %: программа ждёт, пока для неё не найдётся свободная часть.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Сколько мест: draw — браузеры, которые рисуют; count — расчёты движений и проверки столкновений; check — проверка готового приложения; gate — вход, по одному. */
const PLACES = { draw: 13, count: 12, check: 4, gate: 1 };
/** При какой занятости процессора ещё можно начинать: остальное до 85 % займёт сама программа. */
const ROOM = { draw: 0.72, count: 0.78, check: 0.68 };
/** Столько наших программ работает, даже когда процессор занят чужими; и сколько памяти должно оставаться, байт. */
const FEW = 8, MEMORY = 2.5e9;
const OLD = 20 * 60e3; // дольше ни одна из этих программ не работает: место забыто
const ROOT = path.join(os.tmpdir(), 'fitnes-queue'), LAST = path.join(ROOT, 'last');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Какая часть процессора занята, 0…1. */
export async function busy(ms = 1000) {
  const a = os.cpus();
  await sleep(ms);
  let idle = 0, all = 0;
  os.cpus().forEach(({ times }, i) => { for (const k in times) { const d = times[k] - a[i].times[k]; all += d; if (k === 'idle') idle += d; } });
  return all ? 1 - idle / all : 0;
}

/** Работает ли сторож нагрузки: тогда ворота открывает он, сам меряет и процессор, и диск, и второй раз проверять незачем. */
const guarded = () => { try { const f = path.join(ROOT, 'watch'); return Date.now() - fs.statSync(f).mtimeMs < 15e3 && alive(Number(fs.readFileSync(f, 'utf8'))); } catch { return false; } };

/** Сколько наших программ сейчас работает (считая эту). */
const running = () => Object.keys(PLACES).filter((k) => k !== 'gate').reduce((n, k) => { try { return n + fs.readdirSync(path.join(ROOT, k)).filter((f) => alive(Number(fs.readFileSync(path.join(ROOT, k, f), 'utf8')))).length; } catch { return n; } }, 0);

/** Занять место; возвращает функцию, которая его освобождает. */
async function place(kind) {
  const dir = path.join(ROOT, kind);
  fs.mkdirSync(dir, { recursive: true });
  for (;;) {
    for (let i = 0; i < PLACES[kind]; i++) {
      const file = path.join(dir, String(i));
      try {
        fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
        return () => { try { if (fs.readFileSync(file, 'utf8') === String(process.pid)) fs.unlinkSync(file); } catch { /* уже свободно */ } };
      } catch (e) {
        if (!['EEXIST', 'EPERM', 'EBUSY'].includes(e.code)) throw e;
        try { // программа, занявшая место, уже закрылась
          const pid = Number(fs.readFileSync(file, 'utf8')), age = Date.now() - fs.statSync(file).mtimeMs;
          if ((pid && !alive(pid)) || age > OLD) fs.unlinkSync(file);
        } catch { /* успел кто-то другой */ }
      }
    }
    await sleep(300 + Math.random() * 400);
  }
}

/** Дождаться своей очереди. Место освобождается само, когда программа закончится. */
export async function turn(kind) {
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* не страшно */ } // чтобы компьютер не тормозил у хозяина
  if (process.env.FITNES_NOW) return; // перепроверка перед выпуском идёт без очереди: сколько программ сразу, решает тот, кто её запустил
  const told = setTimeout(() => console.log('жду очереди: компьютер занят другими расчётами'), 8000);
  let free = () => {}, gate = () => {};
  process.on('exit', () => { gate(); free(); });
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
  free = await place(kind);
  gate = await place('gate');
  // Предыдущей программе — время разогнаться: сразу после запуска её нагрузку ещё не видно.
  // Процессор может быть занят чем-то совсем другим. Наши программы идут с пониженным приоритетом и уступают, поэтому немногие
  // (FEW) работают и тогда, остальные ждут свободного места, но не дольше шести минут: входят всё равно по одной.
  if (!guarded()) for (const t0 = Date.now(); Date.now() - t0 < 6 * 60e3;) {
    let since = Infinity;
    try { since = Date.now() - fs.statSync(LAST).mtimeMs; } catch { /* первая программа */ }
    if (since < 2500) await sleep(2500 - since);
    if (os.freemem() < MEMORY) { await sleep(3000); continue; } // памяти мало: ещё один браузер остановит всё
    if (await busy() < ROOM[kind] || running() <= FEW) break;
  }
  fs.writeFileSync(LAST, kind); // по нему сторож знает, сколько процессора займёт вошедшая
  gate();
  clearTimeout(told);
}
