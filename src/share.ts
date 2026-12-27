// Итог тренировки, чтобы отправить другу: картинкой в цветах темы или текстом.
import { PAIR_ASPECT } from './body/groupShots';
import { groupLink } from './body/MusclePicture';
import { moveOf, movePicture } from './body/shows';
import { stillOf, stillPicture } from './body/stills';
import { rpeText } from './components/Sets';
import { iconGroup } from './data/catalog';
import { fullDate, weekday } from './data/dates';
import type { Exercise, WorkSet } from './data/db';
import { liftedText, lineOf, setsText, setText, some } from './data/say';
import type { Settings } from './data/settings';
import { toast } from './toast';

export interface Shared {
  date: string;
  /** День программы. */
  name?: string;
  minutes?: number;
  /** Сколько подходов без разминочных. */
  count: number;
  kg: number;
  /** work — подходы без разминочных. */
  rows: { name: string; ex?: Exercise; sets: WorkSet[]; work: WorkSet[] }[];
  feats: { name: string; text: string }[];
  /** Мышцы дня — части фигуры. */
  parts: string[];
}

/** Число и слова к нему отдельно: «4 128» и «кг». */
export function halves(text: string) { const at = text.lastIndexOf(' '); return [text.slice(0, at), text.slice(at + 1)] as const; }

// ── Текст ──

export function textOf(d: Shared, s: Settings): string {
  const sum = [d.minutes && `${d.minutes} мин`, setsText(d.count), d.kg >= 1 && `поднято ${liftedText(d.kg, s)}`].filter(Boolean).join(', ');
  const lines = [`Тренировка ${fullDate(d.date)}${d.name ? `, ${d.name}` : ''}`, sum];
  for (const { name, ex, sets } of d.rows)
    lines.push('', name, ...sets.map((x, i) => `#${i + 1}. ${setText(x, ex, s)}${x.warm ? ', разминка' : ''}${x.rpe !== undefined && !x.warm ? `, RPE ${rpeText(x.rpe)}` : ''}${x.comment ? ` — ${x.comment}` : ''}`));
  return lines.join('\n');
}

// ── Картинка ──

const W = 1080, MAX = 1920, PAD = 60, GAP = 32, IN = W - PAD * 2;
const BIG = 'Unbounded, sans-serif', PLAIN = 'Manrope, system-ui, sans-serif';
/** Сколько упражнений и рекордов помещается. */
const ROWS = 8, FEATS = 4;
const CUP = 'M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H4.5V7A3.5 3.5 0 0 0 8 10.5M16 5.5h3.5V7a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20h7M12 17c-1.8 0-2.5 1-2.5 3M12 17c1.8 0 2.5 1 2.5 3';

/** Сети нет или она еле жива — рисуем без того, что не пришло за шесть секунд. */
const late = () => new Promise<null>((ok) => { setTimeout(() => ok(null), 6000); });
const load = (src: string) => Promise.race([late(), new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; })]);
function pictureOf(ex: Exercise | undefined, theme: string) {
  const move = ex && moveOf(ex), still = ex && stillOf(ex);
  return move ? movePicture(move, theme) : still ? stillPicture(still, theme) : groupLink(ex ? iconGroup(ex.groups) : 'all', theme);
}

export async function picture(d: Shared, s: Settings): Promise<File> {
  const css = getComputedStyle(document.documentElement), c = (name: string) => css.getPropertyValue(`--${name}`).trim();
  const list = d.rows.slice(0, ROWS), more = d.rows.length - list.length;
  const [body, pics] = await Promise.all([
    Promise.all((d.parts.length ? ['body', ...d.parts] : []).map((m) => load(`${import.meta.env.BASE_URL}pair/${m}-${s.theme}.webp`))),
    Promise.all(list.map((r) => load(pictureOf(r.ex, s.theme)))),
    Promise.race([late(), Promise.all([`700 80px ${BIG}`, `400 30px ${PLAIN}`, `700 34px ${PLAIN}`].map((f) => document.fonts.load(f, 'Итог 0123 ×−≈,…')))]).catch(() => null),
  ]);
  const figure = body.length > 0 && body.every(Boolean), cv = document.createElement('canvas'), g = cv.getContext('2d')!;
  cv.width = W;

  const wide = (t: string, font: string) => { g.font = font; return g.measureText(t).width; };
  /** Строка, обрезанная по ширине. */
  const cut = (t: string, font: string, width: number) => {
    if (wide(t, font) <= width) return t;
    let n = t.length;
    while (n > 1 && wide(`${t.slice(0, n)}…`, font) > width) n--;
    return `${t.slice(0, n).replace(/[\s,.;:×(—-]+$/, '')}…`;
  };
  /** Самый крупный размер, с которым строка помещается. */
  const fit = (t: string, face: string, from: number, to: number, width: number) => { let n = from; while (n > to && wide(t, `700 ${n}px ${face}`) > width) n -= 2; return n; };
  const say = (t: string, x: number, y: number, font: string, color: string, width = Infinity, align: CanvasTextAlign = 'left') => { const line = cut(t, font, width); g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(line, x, y); };
  const card = (y: number, h: number, tint?: string) => {
    g.beginPath(); g.roundRect(PAD, y, IN, h, 36);
    g.fillStyle = c('card'); g.fill();
    if (tint) { g.globalAlpha = 0.1; g.fillStyle = tint; g.fill(); g.globalAlpha = 0.45; }
    g.strokeStyle = tint ?? c('line'); g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
  };

  // Сначала считаем высоту: верх — дата, название, числа и фигура — получает то, что осталось от остального.
  const title = d.name ?? 'Тренировка', nums = [d.minutes ? halves(some(d.minutes, 'минута', 'минуты', 'минут')) : null, halves(setsText(d.count)), d.kg >= 1 ? halves(liftedText(d.kg, s)) : null].flatMap((x, i) => (x ? [{ n: x[0], label: i === 2 ? `${x[1]} поднято` : x[1] }] : []));
  const row = list.length > 6 ? 98 : list.length > 5 ? 104 : 124, rows = list.length * row + 24 + (more ? 58 : 0), foot = 34;
  // «и ещё 1» занимает столько же места, сколько сам рекорд, поэтому прячем не меньше двух.
  let feats = d.feats.slice(0, d.feats.length === FEATS + 1 ? FEATS + 1 : FEATS);
  const hidden = () => d.feats.length - feats.length, best = () => (feats.length ? 84 + (feats.length + (hidden() ? 0.9 : 0)) * 50 + 18 + GAP : 0), room = () => MAX - (PAD + GAP + rows + best() + GAP + foot + PAD - 16);
  while (figure && feats.length > 2 && room() < 520) feats = feats.slice(0, hidden() ? -1 : -2);
  // Короткое название встаёт слева от фигуры, длинное — над ней.
  const tall = Math.max(440, Math.min(590, room())), lane = IN - tall * PAIR_ASPECT, short = fit(title, BIG, 76, 54, lane), beside = figure && wide(title, `700 ${short}px ${BIG}`) <= lane;
  const size = beside ? short : fit(title, BIG, 76, 46, IN), head = 68 + size;
  const top = !figure ? 168 : beside ? tall - head - GAP : Math.max(320, Math.min(480, room() - head - GAP));
  cv.height = Math.min(MAX, Math.round(MAX - room() + head + GAP + top));
  g.textBaseline = 'alphabetic';

  g.fillStyle = c('bg'); g.fillRect(0, 0, W, cv.height);
  let y = PAD;
  if (figure) {
    // Фигура справа, со слабым светом за ней.
    const high = beside ? tall : top, from = beside ? y : y + head + GAP, w = high * PAIR_ASPECT, x = W - PAD - w + 14, cx = x + w / 2, cy = from + high * 0.45, glow = g.createRadialGradient(cx, cy, 0, cx, cy, high * 0.7);
    glow.addColorStop(0, c('accent')); glow.addColorStop(1, `${c('accent')}00`);
    g.globalAlpha = 0.16; g.fillStyle = glow; g.fillRect(0, 0, W, from + high * 1.2); g.globalAlpha = 1;
    for (const i of body) g.drawImage(i!, x, from, w, high);
  }
  say(`${fullDate(d.date)}, ${weekday(d.date)}`, PAD, y + 32, `400 34px ${PLAIN}`, c('muted'));
  say(title, PAD, y + 68 + size * 0.78, `700 ${size}px ${BIG}`, c('text'), IN);
  y += head + GAP;

  if (figure) {
    // Числа слева, друг под другом.
    const step = top / nums.length, left = beside ? lane : IN - top * PAIR_ASPECT, small = step < 118 ? 28 : 34;
    nums.forEach(({ n, label }, i) => {
      const px = fit(n, BIG, Math.min(84, Math.round(step * 0.54)), 36, left), cap = px * 0.72, at = y + step * i + (step - cap - small - 18) / 2 + cap;
      say(n, PAD, at, `700 ${px}px ${BIG}`, c('text'));
      say(label, PAD + 2, at + small + 12, `400 ${small}px ${PLAIN}`, c('muted'), left);
    });
  } else {
    const w = (IN - 20 * (nums.length - 1)) / nums.length;
    nums.forEach(({ n, label }, i) => {
      const x = PAD + i * (w + 20), px = fit(n, BIG, 60, 32, w - 56);
      g.beginPath(); g.roundRect(x, y, w, top, 32); g.fillStyle = c('card'); g.fill(); g.strokeStyle = c('line'); g.lineWidth = 2; g.stroke();
      say(n, x + 30, y + 84, `700 ${px}px ${BIG}`, c('text'));
      say(label, x + 30, y + 130, `400 30px ${PLAIN}`, c('muted'), w - 50);
    });
  }
  y += top + GAP;

  card(y, rows);
  list.forEach((r, i) => {
    const at = y + 12 + i * row, pic = pics[i], side = row - 8, x = PAD + 20 + side + 22, width = W - PAD - 32 - x, mid = at + row / 2;
    if (i) { g.fillStyle = c('line'); g.fillRect(PAD + 2, at - 1, IN - 4, 2); }
    if (pic) g.drawImage(pic, PAD + 20, at + 4, side, side);
    say(r.name, x, mid - 6, `700 34px ${PLAIN}`, c('text'), width);
    say(lineOf(r.work, r.ex, s), x, mid + 36, `400 30px ${PLAIN}`, c('muted'), width);
  });
  if (more) { const at = y + 12 + list.length * row; g.fillStyle = c('line'); g.fillRect(PAD + 2, at - 1, IN - 4, 2); say(`и ещё ${more}`, W / 2, at + 46, `400 30px ${PLAIN}`, c('muted'), IN, 'center'); }
  y += rows + GAP;

  if (feats.length) {
    card(y, best() - GAP, c('gold'));
    g.save(); g.translate(PAD + 28, y + 24); g.scale(1.8, 1.8); g.strokeStyle = c('gold'); g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(CUP)); g.restore();
    say(d.feats.length > 1 ? some(d.feats.length, 'рекорд', 'рекорда', 'рекордов') : 'Рекорд', PAD + 86, y + 58, `700 34px ${PLAIN}`, c('gold'));
    feats.forEach((f, i) => {
      const at = y + 84 + i * 50 + 32, font = `400 30px ${PLAIN}`, value = Math.min(wide(f.text, font), IN * 0.58);
      say(f.text, W - PAD - 30, at, font, c('muted'), value + 1, 'right');
      say(f.name, PAD + 30, at, `700 30px ${PLAIN}`, c('text'), IN - 60 - 24 - value);
    });
    if (hidden()) say(`и ещё ${hidden()}`, PAD + 30, y + 84 + feats.length * 50 + 32, `400 30px ${PLAIN}`, c('muted'));
    y += best();
  }
  say('Дневник тренировок', W / 2, y + 26, `400 28px ${PLAIN}`, c('faint'), IN, 'center');

  const blob = await new Promise<Blob | null>((ok) => { cv.toBlob(ok, 'image/png'); });
  if (!blob) throw new Error('Картинка не сохранилась');
  return new File([blob], `trenirovka-${fullDate(d.date)}.png`, { type: 'image/png' });
}

// ── Отправка. true — отправлено или сохранено; окно телефона закрыли — не ошибка, а «передумал» ──

const changed = (e: unknown) => /Abort|InvalidState/.test((e as Error).name);

/** Звать прямо в нажатии: iPhone открывает своё окно только тогда. */
export async function sendPicture(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (changed(e)) return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast('Картинка сохранена', `Файл ${file.name} — в загрузках.`, 'info', 5000, false);
  return true;
}

export async function sendText(text: string): Promise<boolean> {
  if (navigator.share) {
    try { await navigator.share({ text }); return true; } catch (e) { if (changed(e)) return false; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Итог скопирован', 'Вставьте его в сообщение.', 'info', 4000, false);
    return true;
  } catch {
    toast('Не получилось скопировать', 'Телефон не дал доступ к буферу обмена. Попробуйте отправить картинку.', 'info', 6000, false);
    return false;
  }
}
