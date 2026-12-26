import { Photos } from './screens/Photos';
import { Toasts } from './toast';
import { Tour } from './tour/Tour';
import { remaining, timer, useTimer } from './data/timer';
import { show } from './components/Stopwatch';
import { click } from './sound';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useSettings } from './data/settings';
import { Icon, NavContext, type Route, type Tab } from './nav';
import { Home } from './screens/Home';
import { ExerciseEdit, ExerciseLog, GroupList, Groups } from './screens/Exercises';
import { DayPlan, PickExercise, ProgramDays, Programs } from './screens/Programs';
import { Calendar, ResultDay } from './screens/Results';
import { BackupScreen, MeasureDetail, Measures, MoreMenu, NotifyScreen, Progress, SettingsScreen, TimerScreen } from './screens/More';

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
    case 'exercise': return <ExerciseLog id={r.id} />;
    case 'exerciseEdit': return <ExerciseEdit group={r.group} />;
    case 'programs': return <Programs />;
    case 'program': return <ProgramDays id={r.id} />;
    case 'day': return <DayPlan id={r.id} />;
    case 'pick': return <PickExercise dayId={r.dayId} />;
    case 'calendar': return <Calendar />;
    case 'resultDay': return <ResultDay date={r.date} muscle={r.muscle} />;
    case 'more': return <MoreMenu />;
    case 'measures': return <Measures />;
    case 'measure': return <MeasureDetail kind={r.kind} />;
    case 'progress': return <Progress />;
    case 'timer': return <TimerScreen />;
    case 'notify': return <NotifyScreen />;
    case 'settings': return <SettingsScreen />;
    case 'backup': return <BackupScreen />;
    case 'photos': return <Photos />;
  }
}

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>(() => ({
    home: [ROOTS.home], exercises: [ROOTS.exercises], programs: [ROOTS.programs], results: [ROOTS.results], more: [ROOTS.more],
  }));
  const stack = stacks[tab];
  const top = stack[stack.length - 1];

  const nav = useMemo(
    () => ({
      canBack: stack.length > 1,
      push: (r: Route) => setStacks((s) => ({ ...s, [tab]: [...s[tab], r] })),
      back: () => setStacks((s) => ({ ...s, [tab]: s[tab].length > 1 ? s[tab].slice(0, -1) : s[tab] })),
    }),
    [tab, stack.length],
  );

  const appRef = useRef<HTMLDivElement>(null);
  useSwipeBack(appRef, nav.canBack, nav.back);
  const s = useSettings();

  const pickTab = (t: Tab) => {
    if (t === tab) setStacks((s) => ({ ...s, [t]: [ROOTS[t]] }));
    setTab(t);
  };

  return (
    <NavContext.Provider value={nav}>
      <div className="app" ref={appRef}>
        <main key={`${tab}-${stack.length}-${JSON.stringify(top)}`} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {render(top)}
        </main>
        <MiniTimer hidden={top.s === 'timer' || (top.s === 'exercise' && s.exTimer)} />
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
      <Tour go={(t) => (setStacks((s) => ({ ...s, [t]: [ROOTS[t]] })), setTab(t))} />
    </NavContext.Provider>
  );
}

/** Плашка над вкладками, пока идёт отдых — видно время на любом экране. */
function MiniTimer({ hidden }: { hidden: boolean }) {
  const t = useTimer();
  if (hidden || !t.running || t.mode !== 'timer') return null;
  return (
    <div className="mini-timer" role="timer">
      <span className="faint">Отдых</span>
      <b className="num">{show(remaining(t))}</b>
      <button className="link" onClick={() => timer.reset()}>Пропустить</button>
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
      const { el, t } = g;
      g = null;
      const go = dx > innerWidth * 0.3 || (dx > 40 && dx / (Date.now() - t) > 0.5);
      if (!go) return style(el, 0, true);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return latest.current.back();
      style(el, innerWidth, true);
      setTimeout(() => latest.current.back(), 170);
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
