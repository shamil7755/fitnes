// Страница для снимков (page.html): тот же показ, что в приложении, но кадр и ракурс задаются снаружи.
// Упражнение — из адреса (?id=…&theme=…&card=0&margin=…&dir=…) или через window.show, без перезагрузки: так во много раз быстрее.
import { createStage } from '../../src/body/stage.ts';

const box = document.getElementById('box'), page = document.documentElement;
let stage = null;
window.show = async ({ id, theme = '', card = '1', margin = '0.04', dir = 'src/body/moves' }) => {
  window.ready = false;
  window.failed = null;
  try {
    stage?.dispose();
    stage = null;
    if (/^s\d+$/.test(id)) await import('../../src/body/gear/stills.ts'); // снаряды картинок — только картинкам (s1062): у анимаций бывают свои с тем же именем
    if (theme) page.dataset.theme = theme; else delete page.dataset.theme;
    box.className = card === '0' ? '' : 'card';
    await Promise.all(['700 40px Unbounded', '700 20px Manrope'].map((f) => document.fonts.load(f, '20 КГ')));
    const answer = await fetch(`/${dir}/${id}.json`, { cache: 'no-store' });
    if (!answer.ok) throw new Error(`нет файла ${dir}/${id}.json`);
    window.move = await answer.json();
    window.stage = stage = createStage(box, window.move, { view: { az: 30, el: 25 }, still: true, pixelRatio: devicePixelRatio, margin: Number(margin) });
    await stage.ready;
    window.ready = true;
  } catch (e) { window.failed = String(e); }
};
window.shot = (az, el, t, at, dist) => { stage.look({ az, el, at, dist }, false); stage.seek(t); };
const asked = Object.fromEntries(new URLSearchParams(location.search));
if (asked.id) window.show(asked);
