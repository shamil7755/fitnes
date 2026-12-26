// Где на экране то, о чём рассказывает обучение, и где рядом с ним поместится карточка.

export interface Box { x: number; y: number; w: number; h: number; r: number }

/** В телефоне включено «Уменьшение движения»: без езды и полётов. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Элемент правда виден: прошлые экраны могут оставаться в странице скрытыми. */
export function shown(el: HTMLElement) {
  const b = el.getBoundingClientRect();
  if (!b.width || !b.height || b.right <= 0 || b.left >= innerWidth || getComputedStyle(el).visibility === 'hidden') return false;
  return el.checkVisibility?.({ opacityProperty: true }) ?? true;
}

/** Открыто какое-нибудь окно: обучение подождёт. */
export const busy = () => [...document.querySelectorAll<HTMLElement>('.popup-back')].some(shown);

/** Элементы с пометкой data-tour. Если их несколько на одном экране, вырез охватывает все; из экранов берём верхний. */
export function target(name: string) {
  const all = [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].filter(shown), screen = all.at(-1)?.closest('.screen');
  return all.filter((e) => e.closest('.screen') === screen);
}

/** Кнопка дважды отзывается: вот она. */
export function pulse(el?: HTMLElement | null) {
  if (!el) return;
  el.classList.add('tour-pulse');
  el.addEventListener('animationend', () => el.classList.remove('tour-pulse'), { once: true });
}

/** Поля выреза вокруг элемента, просвет до карточки и отступ карточки от краёв. */
const PAD = 7, GAP = 12, EDGE = 10;

/** Вырез вокруг элементов: со скруглением, как у них самих. */
export function boxOf(els: HTMLElement[]): Box {
  const all = els.map((e) => e.getBoundingClientRect());
  const x = Math.min(...all.map((b) => b.left)) - PAD, y = Math.min(...all.map((b) => b.top)) - PAD;
  const w = Math.max(...all.map((b) => b.right)) + PAD - x, h = Math.max(...all.map((b) => b.bottom)) + PAD - y;
  const css = getComputedStyle(els[0]).borderTopLeftRadius, own = css.endsWith('%') ? (parseFloat(css) / 100) * Math.min(w, h) : parseFloat(css) || 0;
  return { x, y, w, h, r: Math.max(own, 6) + PAD };
}

/** Обрезать вырез: не под карточку, не под шапку и чтобы рамку было видно у краёв экрана. */
export function crop(b: Box, [from, to]: [number, number], { w: W, h: H }: Room): Box {
  const x0 = Math.max(b.x, 2), x1 = Math.min(b.x + b.w, W - 2), y0 = Math.max(b.y, from, 2), y1 = Math.min(b.y + b.h, to, H - 2);
  const w = Math.max(0, x1 - x0), h = Math.max(0, y1 - y0);
  return { x: x0, y: y0, w, h, r: Math.min(b.r, w / 2, h / 2) };
}

/** Что прокручивается вместе с элементом; у шапки и вкладок — ничего. */
export function scrollerOf(el: HTMLElement) {
  for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
    const css = getComputedStyle(p);
    if (css.position === 'sticky' || css.position === 'fixed') return null;
    if (p !== el && /auto|scroll/.test(css.overflowY)) return p;
  }
  return null;
}
/** Низ полос, закреплённых у верхнего края экрана: под ними элемент не виден. */
function headOf(scroller: HTMLElement) {
  const top = scroller.getBoundingClientRect().top;
  return Math.max(top, ...[...scroller.querySelectorAll<HTMLElement>(':scope > *, :scope > .body > *')].map((e) => {
    const css = getComputedStyle(e);
    return css.position === 'sticky' ? top + (parseFloat(css.top) || 0) + e.offsetHeight : 0;
  }));
}

/** Слой обучения: размеры и между чем может стоять карточка — под вырезом экрана телефона и над вкладками. */
export interface Room { w: number; h: number; lo: number; hi: number }
export function room(root: HTMLElement): Room {
  const bars = [...document.querySelectorAll<HTMLElement>('.tabbar, .mini-timer')].filter(shown).map((e) => e.getBoundingClientRect().top);
  const css = getComputedStyle(root), { offsetWidth: w, offsetHeight: h } = root;
  return { w, h, lo: (parseFloat(css.paddingTop) || 0) + EDGE, hi: Math.min(h - (parseFloat(css.paddingBottom) || 0), ...bars) - EDGE };
}

export interface Plan {
  /** Верх карточки. low — карточка держится за низ: от другого текста растёт вверх. */
  y: number; low: boolean;
  /** Прокрутка экрана: откуда и куда. */
  from: number; to: number;
  crop: [number, number];
}

/** Куда прокрутить экран и где поставить карточку высотой c, чтобы вырез и карточка были видны целиком. */
export function planFor(box: Box | null, scroller: HTMLElement | null, c: number, { lo, hi }: Room): Plan {
  const free: [number, number] = [-Infinity, Infinity], still = { from: 0, to: 0, crop: free };
  if (!box) return { ...still, y: lo + Math.max(0, (hi - lo - c) * 0.45), low: false };
  const { y, h } = box;
  if (!scroller) {
    const below = y + h + GAP;
    return below + c <= hi ? { ...still, y: below, low: false } : { ...still, y: Math.max(lo, Math.min(y - GAP, hi) - c), low: true };
  }
  // Выше шапки элемент не ставим, если только он не стоит там сам, пока экран не прокручен.
  const from = scroller.scrollTop, max = scroller.scrollHeight - scroller.clientHeight, head = Math.min(headOf(scroller) + 4, from + y);
  /** Прокрутка, при которой верх выреза встанет как можно ближе к v. */
  const at = (v: number) => Math.min(max, Math.max(0, from + y - v));
  const need = h + GAP + c;
  // Карточка под элементом, а если экран не прокрутить так далеко — над ним.
  for (const [a, b, under] of [[head, hi - need, true], [Math.max(head, lo + c + GAP), hi - h, false]] as const) {
    if (a > b) continue;
    const to = y >= a && y <= b ? from : at((a + b) / 2), top = from + y - to;
    if (top >= a - 0.5 && top <= b + 0.5) return { from, to, crop: free, y: under ? top + h + GAP : top - GAP - c, low: !under };
  }
  // Элемент выше экрана: карточка внизу, а в вырезе — сколько помещается над ней.
  return { from, to: at(head), crop: [head, hi - c - GAP], y: hi - c, low: true };
}
