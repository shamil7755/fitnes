import { PhotoView, Photos } from './screens/Photos';
import { Toasts } from './toast';
import { Tour } from './tour/Tour';
import { remaining, timer, useMode, useRest } from './data/timer';
import { show } from './components/Stopwatch';
import { setBack } from './back';
import { click } from './sound';
import { Activity, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { useSettings } from './data/settings';
import { Bar, Icon, NavContext, type Nav, type Route, type Tab } from './nav';
import { Broken, Guard } from './components/Guard';
import { Home } from './screens/Home';
import { ExerciseEdit, GroupList, Groups } from './screens/Exercises';
import { ExerciseLog } from './screens/Card';
import { Progress, Records } from './screens/Progress';
import { DayPlan, PickExercise, PlanView, ProgramDays, Programs } from './screens/Programs';
import { BuildStep } from './screens/Build';
import { Calendar, ResultDay } from './screens/Results';
import { BackupScreen, MeasureDetail, Measures, MoreMenu, NotifyScreen, SettingsScreen, TimerScreen } from './screens/More';

const ROOTS: Record<Tab, Route> = {
  home: { s: 'home' },
  exercises: { s: 'groups' },
  programs: { s: 'programs' },
  results: { s: 'calendar' },
  more: { s: 'more' },
};

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'home', icon: 'home', label: 'Главная' },
  { id: 'exercises', icon: 'dumbbell', label: 'Упражнения' },
  { id: 'programs', icon: 'list', label: 'Тренировки' },
  { id: 'results', icon: 'chart', label: 'Результаты' },
  { id: 'more', icon: 'dots', label: 'Ещё' },
];

function render(r: Route) {
  switch (r.s) {
    case 'home': return <Home />;
    case 'groups': return <Groups />;
    case 'group': return <GroupList id={r.id} />;
    case 'exercise': return <ExerciseLog id={r.id} dayId={r.dayId} itemId={r.itemId} />;
    case 'exerciseEdit': return <ExerciseEdit id={r.id} group={r.group} />;
    case 'programs': return <Programs />;
    case 'program': return <ProgramDays id={r.id} />;
    case 'plan': return <PlanView id={r.id} />;
    case 'build': return <BuildStep step={r.step} />;
    case 'day': return <DayPlan id={r.id} />;
    case 'pick': return <PickExercise dayId={r.dayId} itemId={r.itemId} />;
    case 'calendar': return <Calendar />;
    case 'resultDay': return <ResultDay date={r.date} muscle={r.muscle} />;
    case 'more': return <MoreMenu />;
    case 'measures': return <Measures />;
    case 'measure': return <MeasureDetail kind={r.kind} />;
    case 'progress': return <Progress id={r.id} />;
    case 'records': return <Records />;
    case 'timer': return <TimerScreen />;
    case 'notify': return <NotifyScreen />;
    case 'settings': return <SettingsScreen />;
    case 'backup': return <BackupScreen />;
    case 'photos': return <Photos />;
    case 'photo': return <PhotoView id={r.id} />;
  }
}

/** Открытый экран: key — свой у каждого открытия, place — где остановилась прокрутка, again — см. Nav. */
interface Entry { key: number; route: Route; place: { top: number }; again: number }
/** Экраны каждого раздела, сверху — последний. Раздел, который ещё не открывали, пуст. */
type Stacks = Record<Tab, Entry[]>;

let opened = 0;
const enter = (route: Route): Entry => ({ key: ++opened, route, place: { top: 0 }, again: 0 });
/** Уходя с экрана, закончить ввод: клавиатура прячется, а поля, которые сохраняются при выходе из них, сохраняются. */
function leave() {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.blur();
}
/** Переходы с экрана. «Назад» закрывает именно его: если он уже закрыт (стрелка и свайп разом, запись в базу закончилась позже), ничего не меняется. */
const navOf = (tab: Tab, { key, again }: Entry, root: boolean, setStacks: Dispatch<SetStateAction<Stacks>>): Nav => ({
  canBack: !root,
  again,
  push: (r) => { leave(); const next = enter(r); setStacks((s) => ({ ...s, [tab]: [...s[tab], next] })); },
  replace: (r) => { leave(); const next = enter(r); setStacks((s) => (s[tab].at(-1)?.key === key ? { ...s, [tab]: [...s[tab].slice(0, -1), next] } : s)); },
  reset: (r) => { leave(); const next = enter(r); setStacks((s) => ({ ...s, [tab]: [s[tab][0], next] })); },
  back: () => { leave(); setStacks((s) => (s[tab].length > 1 && s[tab].at(-1)!.key === key ? { ...s, [tab]: s[tab].slice(0, -1) } : s)); },
});

/**
 * Экран раздела. Когда поверх него открыли следующий или ушли в другой раздел, он не закрывается, а прячется, поэтому
 * «Назад» возвращает его точно таким, каким он был: то же место, тот же запрос в поиске, столько же строк.
 * Спрятанный экран ничего не делает: React снимает его таймеры, запросы к базе и 3D (всё, что в useEffect), а при показе
 * запускает заново — поэтому данные свежие, а память телефона не занята фигурой.
 */
const Screen = memo(function Screen({ tab, entry, root, shown, setStacks }: {
  tab: Tab; entry: Entry; root: boolean; shown: boolean; setStacks: Dispatch<SetStateAction<Stacks>>;
}) {
  const nav = useMemo(() => navOf(tab, entry, root, setStacks), [tab, entry, root, setStacks]);
  return (
    <Activity mode={shown ? 'visible' : 'hidden'}>
      <NavContext.Provider value={nav}>
        <Main place={entry.place} again={entry.again}>
          <Guard fallback={(e, again) => <div className="screen"><Bar /><div className="body"><Broken error={e} again={again} /></div></div>}><Content route={entry.route} shown={shown} /></Guard>
        </Main>
      </NavContext.Provider>
    </Activity>
  );
});

/** Место прокрутки запоминается, когда экран прячут, и возвращается раньше, чем он появится, — начало списка не мелькает. */
function Main({ place, again, children }: { place: Entry['place']; again: number; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null), seen = useRef(again);
  useLayoutEffect(() => {
    const main = ref.current!, screen = () => main.querySelector('.screen'), el = screen();
    main.style.transform = main.style.opacity = ''; // если экран увезли свайпом, а потом он понадобился снова
    if (el) el.scrollTop = place.top;
    return () => { place.top = screen()?.scrollTop ?? 0; };
  }, [place]);
  // Нажали на вкладку открытого раздела — плавно наверх. Уже после того, как стёрся запрос: Safari бросает прокрутку, если список под ней укоротился.
  useEffect(() => {
    if (seen.current === again) return;
    seen.current = again;
    ref.current!.querySelector('.screen')?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [again]);
  return <main ref={ref} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>{children}</main>;
}

/** Перерисовывается, только когда экран показывают: спрятанному новое ни к чему. */
const Content = memo(function Content({ route }: { route: Route; shown: boolean }) { return render(route); }, (_, next) => !next.shown);

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [stacks, setStacks] = useState<Stacks>(() => ({ home: [enter(ROOTS.home)], exercises: [], programs: [], results: [], more: [] }));
  const stack = stacks[tab];
  const top = stack[stack.length - 1], { s: where } = top.route;
  const nav = useMemo(() => navOf(tab, top, stack.length === 1, setStacks), [tab, top, stack.length]);

  const appRef = useRef<HTMLDivElement>(null);
  useSwipeBack(appRef, nav.canBack, nav.back);
  const deep = stack.length - 1, home = stacks.home.length - 1;
  useEffect(() => setBack(tab === 'home' ? home : deep + 1 + home, deep ? nav.back : () => setTab('home')), [tab, home, deep, nav]);
  const s = useSettings();

  /** Открыть вкладку на том месте, где её оставили, а с start — с её начала. */
  const pickTab = (t: Tab, start = t === tab) => {
    leave();
    const root = stacks[t][0] ?? enter(ROOTS[t]);
    if (start) {
      // Нажали на вкладку открытого раздела или её открывает обучение — к началу.
      root.place.top = 0;
      setStacks((s) => ({ ...s, [t]: [{ ...root, again: root.again + 1 }] }));
    } else if (!stacks[t].length) setStacks((s) => ({ ...s, [t]: [root] }));
    setTab(t);
  };

  return (
    <NavContext.Provider value={nav}>
      <div className="app" ref={appRef}>
        {/* Видимый экран — первый в разметке, спрятанные — за ним: querySelector('.screen') находит его, а не их. */}
        {[tab, ...TABS.map((t) => t.id).filter((t) => t !== tab)].flatMap((t) =>
          stacks[t].map((e, i) => <Screen key={e.key} tab={t} entry={e} root={i === 0} shown={e === top} setStacks={setStacks} />).reverse())}
        <MiniTimer hidden={where === 'timer' || (where === 'exercise' && s.exTimer)} />
        <nav className="tabbar" aria-label="Разделы">
          {TABS.map((t) => (
            <button key={t.id} data-tour={`tab-${t.id}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => (click('tick'), pickTab(t.id))}>
              <Icon name={t.icon} />
              {t.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="top-edge" aria-hidden="true" />
      <Toasts />
      <Tour go={(t) => pickTab(t, true)} />
    </NavContext.Provider>
  );
}

/** Плашка над вкладками, пока идёт отдых — видно время на любом экране. */
function MiniTimer({ hidden }: { hidden: boolean }) {
  const t = useRest(), mode = useMode();
  if (!t.running || (hidden && mode === 'timer')) return null;
  return (
    <div className="mini-timer" role="timer">
      <span className="faint">Отдых</span>
      <b className="num">{show(remaining(t))}</b>
      <button className="link" onClick={() => timer.reset('timer')}>Пропустить</button>
    </div>
  );
}

/** Элементы, на которых горизонтальное движение пальца — не «назад». */
const NO_SWIPE = '.wheel, input, textarea, select, .tabbar, .mini-timer, .popup-back, .tour, [data-noswipe]';

/** Свайп слева направо — назад, как в приложениях iPhone: экран едет за пальцем. */
function useSwipeBack(ref: RefObject<HTMLDivElement | null>, canBack: boolean, back: () => void) {
  const latest = useRef({ canBack, back });
  latest.current = { canBack, back };
  useEffect(() => {
    const app = ref.current;
    if (!app) return;
    let g: { x: number; y: number; t: number; dir: '' | 'h'; el: HTMLElement } | null = null;
    let dx = 0;
    const style = (el: HTMLElement, x: number, anim: boolean) => {
      el.style.transition = anim ? 'transform .2s ease-out, opacity .2s ease-out' : 'none';
      el.style.transform = x ? `translateX(${x}px)` : '';
      el.style.opacity = x ? String(1 - Math.min(x / innerWidth, 1) * 0.6) : '';
    };
    const start = (e: TouchEvent) => {
      g = null;
      if (!latest.current.canBack || e.touches.length !== 1) return;
      if ((e.target as Element).closest?.(NO_SWIPE)) return;
      const el = app.querySelector('main');
      if (!el) return;
      g = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), dir: '', el };
      dx = 0;
    };
    const move = (e: TouchEvent) => {
      if (!g) return;
      const mx = e.touches[0].clientX - g.x;
      const my = e.touches[0].clientY - g.y;
      if (!g.dir) {
        if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
        // Только явное движение вправо; вертикальное — обычная прокрутка.
        if (!(mx > 0 && mx > Math.abs(my) * 1.5)) return void (g = null);
        g.dir = 'h';
      }
      if (e.cancelable) e.preventDefault();
      dx = Math.max(0, mx);
      style(g.el, dx, false);
    };
    const end = () => {
      if (!g?.dir) return void (g = null);
      const { el, t } = g, { back } = latest.current; // закроется именно этот экран, даже если успели нажать на другую вкладку
      g = null;
      const go = dx > innerWidth * 0.3 || (dx > 40 && dx / (Date.now() - t) > 0.5);
      if (!go) return style(el, 0, true);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return back();
      style(el, innerWidth, true);
      setTimeout(back, 170);
    };
    app.addEventListener('touchstart', start, { passive: true });
    app.addEventListener('touchmove', move, { passive: false });
    app.addEventListener('touchend', end);
    app.addEventListener('touchcancel', end);
    return () => {
      app.removeEventListener('touchstart', start);
      app.removeEventListener('touchmove', move);
      app.removeEventListener('touchend', end);
      app.removeEventListener('touchcancel', end);
    };
  }, [ref]);
}
