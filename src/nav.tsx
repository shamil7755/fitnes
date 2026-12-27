import { createContext, useContext, useState, type ReactNode } from 'react';

export type Tab = 'home' | 'exercises' | 'programs' | 'results' | 'more';

export type Route =
  | { s: 'home' }
  | { s: 'groups' }
  | { s: 'group'; id: string }
  | { s: 'exercise'; id: number; /** Открыто из плана дня: какой день и какая строка в нём. */ dayId?: number; itemId?: number }
  | { s: 'exerciseEdit'; id?: number; group?: string }
  | { s: 'programs' }
  | { s: 'program'; id: number }
  | { s: 'plan'; id: string }
  | { s: 'build'; step: string }
  | { s: 'day'; id: number }
  | { s: 'pick'; dayId: number; /** Заменить эту строку плана; нет — добавить новую. */ itemId?: number }
  | { s: 'calendar' }
  | { s: 'resultDay'; date: string; muscle?: string }
  | { s: 'more' }
  | { s: 'measures' }
  | { s: 'measure'; kind: string }
  | { s: 'progress'; /** Упражнение, с которого открыть. */ id?: number }
  | { s: 'records' }
  | { s: 'timer' }
  | { s: 'notify' }
  | { s: 'settings' }
  | { s: 'backup' }
  | { s: 'photos' }
  | { s: 'photo'; id: number };

export interface Nav {
  push: (r: Route) => void;
  back: () => void;
  /** Открыть вместо этого экрана: «Назад» с нового ведёт туда же, куда вёл этот. */
  replace: (r: Route) => void;
  /** Закрыть все экраны раздела, кроме первого, и открыть этот. */
  reset: (r: Route) => void;
  canBack: boolean;
  /** Сколько раз нажали на вкладку уже открытого раздела: по этому нажатию раздел показывается с начала. */
  again: number;
}

export const NavContext = createContext<Nav>({ push: () => {}, back: () => {}, replace: () => {}, reset: () => {}, canBack: false, again: 0 });
export const useNav = () => useContext(NavContext);
/** Нажали на вкладку уже открытого раздела — его первый экран начинается сначала: reset стирает запрос, выбранный месяц. */
export function useAgain(reset: () => void) {
  const { again } = useNav(), [seen, see] = useState(again);
  if (seen !== again) { see(again); reset(); }
}

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const p: Record<string, ReactNode> = {
    home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    dumbbell: <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" />,
    list: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
    chart: <path d="M4 20V14M10 20V9M16 20V12M22 20V5" />,
    back: <path d="M15 5l-7 7 7 7" />,
    chev: <path d="M9 5l7 7-7 7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    star: <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" />,
    pencil: <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />,
    swap: <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
    trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
    calendar: <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />,
    ruler: <path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2" />,
    clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></>,
    bell: <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4" />,
    gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>,
    save: <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />,
    trend: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
    camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
    play: <path d="M7 5l12 7-12 7z" />,
    pause: <path d="M8 5v14M16 5v14" />,
    reset: <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />,
    share: <path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2" />,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H4.5V7A3.5 3.5 0 0 0 8 10.5M16 5.5h3.5V7a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20h7M12 17c-1.8 0-2.5 1-2.5 3M12 17c1.8 0 2.5 1 2.5 3" />,
    note: <path d="M5 4h14v10l-6 6H5zM19 14h-6v6M8.5 8.5h7M8.5 12h3.5" />,
    tune: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" /></>,
    plates: <path d="M2.5 12h19M6 8.5v7M9.5 5.5v13M14.5 5.5v13M18 8.5v7" />,
    copy: <path d="M9 9h11v11H9zM5.5 15H4V4h11v1.5" />,
    link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
    moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z" />,
    up: <path d="M5 15l7-7 7 7" />,
    down: <path d="M5 9l7 7 7-7" />,
  };
  if (name === 'dots')
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="2" />
        <circle cx="12" cy="12" r="2" />
        <circle cx="19" cy="12" r="2" />
      </svg>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {p[name]}
    </svg>
  );
}

/** Шапка экрана: стрелка «назад» слева (или свайп слева направо), заголовок по центру, действия справа; after — кнопка сразу за заголовком. */
export function Bar({ title, right, className, after }: { title?: string; right?: ReactNode; className?: string; after?: ReactNode }) {
  const nav = useNav();
  return (
    <header className={'bar' + (className ? ` ${className}` : '')}>
      <div className="side">
        {nav.canBack && (
          <button className="icon-btn back" aria-label="Назад" onClick={nav.back}>
            <Icon name="back" size={26} />
          </button>
        )}
      </div>
      {!title ? <div /> : after ? <div className="title-row"><h1 className="title">{title}</h1>{after}</div> : <h1 className="title">{title}</h1>}
      <div className="side right">{right}</div>
    </header>
  );
}
