// Очередь на весь компьютер: сколько программ рисуют и считают одновременно, даже если они запущены из разных копий проекта.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Сколько мест: draw — браузеры, которые рисуют; count — расчёты движений и проверки столкновений; check — проверка готового приложения. */
const PLACES = { draw: 5, count: 7, check: 4 };
const OLD = 20 * 60e3; // дольше ни одна из этих программ не работает: место забыто
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

/** Дождаться своей очереди. Место освобождается само, когда программа закончится. */
export async function turn(kind) {
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* не страшно */ } // чтобы компьютер не тормозил у хозяина
  const dir = path.join(os.tmpdir(), 'fitnes-queue', kind), t0 = Date.now();
  let told = false;
  fs.mkdirSync(dir, { recursive: true });
  for (;;) {
    for (let i = 0; i < PLACES[kind]; i++) {
      const file = path.join(dir, String(i));
      try {
        fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
        process.on('exit', () => { try { if (fs.readFileSync(file, 'utf8') === String(process.pid)) fs.unlinkSync(file); } catch { /* уже свободно */ } });
        for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
        return;
      } catch (e) {
        if (!['EEXIST', 'EPERM', 'EBUSY'].includes(e.code)) throw e;
        try { // программа, занявшая место, уже закрылась
          const pid = Number(fs.readFileSync(file, 'utf8')), age = Date.now() - fs.statSync(file).mtimeMs;
          if ((pid && !alive(pid)) || age > OLD) fs.unlinkSync(file);
        } catch { /* успел кто-то другой */ }
      }
    }
    if (!told && Date.now() - t0 > 5000) { told = true; console.log('жду очереди: компьютер занят другими расчётами'); }
    await new Promise((ok) => setTimeout(ok, 300 + Math.random() * 400));
  }
}
