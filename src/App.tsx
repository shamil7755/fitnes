import { Photos } from './screens/Photos';
import { Toasts } from './toast';
import { remaining, timer, useTimer } from './data/timer';
import { show } from './components/Stopwatch';
import { click } from './sound';
import { useMemo, useState } from 'react';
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
    case 'resultDay': return <ResultDay date={r.date} />;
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

  const pickTab = (t: Tab) => {
    if (t === tab) setStacks((s) => ({ ...s, [t]: [ROOTS[t]] }));
    setTab(t);
  };

  return (
    <NavContext.Provider value={nav}>
      <div className="app">
        <main key={`${tab}-${stack.length}-${JSON.stringify(top)}`} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {render(top)}
        </main>
        <MiniTimer hidden={top.s === 'exercise' || top.s === 'timer'} />
        <nav className="tabbar" aria-label="Разделы">
          {TABS.map((t) => (
            <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => (click('tick'), pickTab(t.id))}>
              <Icon name={t.icon} />
              {t.label}
            </button>
          ))}
        </nav>
      </div>
      <Toasts />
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
