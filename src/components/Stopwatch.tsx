import { useEffect, useRef } from 'react';
import { Icon } from '../nav';
import { useSettings, type TimerStyle } from '../data/settings';
import { passed, remaining, timer, useMode, useRest, useWatch } from '../data/timer';
import { click } from '../sound';
import { Wheel } from './Wheel';

export const pad = (n: number) => String(n).padStart(2, '0');
/** Отсчёт отдыха: 01:30 → 00:00. Секунда видна, пока не прошла вся. */
export function show(ms: number) {
  const t = Math.ceil(Math.max(0, ms) / 1000 - 0.05);
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}
/** Секундомер: с десятыми, после часа — и с часами. */
function showWatch(ms: number) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600);
  return h ? `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)},${Math.floor((ms % 1000) / 100)}`;
}

const MINS = Array.from({ length: 60 }, (_, i) => i);

export const TIMER_STYLES: { id: TimerStyle; name: string }[] = [
  { id: 'ring', name: 'Кольцо' },
  { id: 'digits', name: 'Цифры' },
  { id: 'bar', name: 'Полоса' },
  { id: 'fill', name: 'Заливка' },
];

/**
 * Таймер отдыха и секундомер. Счёт общий для всего приложения.
 * rest и onRest — в карточке упражнения: сколько отдыхать после него и что делать, когда человек это поменял.
 */
export function Stopwatch({ compact = false, rest, onRest }: { compact?: boolean; rest?: number; onRest?: (sec: number) => void }) {
  const s = useSettings(), r = useRest(), w = useWatch(), mode = useMode();
  const style = s.timerStyle, isTimer = mode === 'timer', t = isTimer ? r : w;
  const now = passed(t), left = remaining(r), total = Math.round(r.total / 1000);
  const text = isTimer ? show(left) : showWatch(now);
  const progress = isTimer ? Math.min(1, now / r.total) : (now % 60000) / 60000;
  const soon = isTimer && r.running && left <= s.soonSeconds * 1000, warm = soon ? 'var(--soon)' : undefined;

  // Отдых этого упражнения встаёт на таймер, пока он не запущен. Только что покрутили сами — ждём, пока новое число дойдёт до базы.
  const turned = useRef(0);
  useEffect(() => {
    if (rest && Date.now() - turned.current > 1000 && !r.running && r.elapsed === 0 && r.total !== rest * 1000) timer.setRest(rest);
  }, [rest, r.running, r.elapsed, r.total]);

  const setRest = (sec: number) => { const v = Math.max(5, sec); turned.current = Date.now(); timer.setRest(v); onRest?.(v); };
  const toggle = () => (click('tap'), t.running ? timer.pause(mode) : timer.start(mode));

  const face = (() => {
    switch (style) {
      case 'ring': {
        const c = 2 * Math.PI * 46;
        return (
          <div className="tm-ring" style={{ maxWidth: compact ? 195 : 240 }}>
            <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
              <circle cx="50" cy="50" r={46} fill="none" stroke="var(--dim)" strokeWidth="7.5" />
              <circle cx="50" cy="50" r={46} fill="none" stroke={warm ?? 'var(--accent)'} strokeWidth="7.5" strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={c * (isTimer ? progress : 1 - progress)} transform="rotate(-90 50 50)" style={{ transition: 'stroke-dashoffset .2s linear' }} />
            </svg>
            <div className="tm-center">
              <div className="timer-big" style={{ fontSize: isTimer ? '19cqw' : '14cqw' }}>{text}</div>
              <div className="faint" style={{ fontSize: '6.5cqw' }}>{isTimer ? 'отдых' : 'секундомер'}</div>
            </div>
          </div>
        );
      }
      case 'bar':
        return (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="timer-big" style={{ fontSize: compact ? 28 : 34, textAlign: 'center' }}>{text}</div>
            <div className="tm-bar"><div style={{ width: `${(isTimer ? 1 - progress : progress) * 100}%`, background: warm }} /></div>
          </div>
        );
      case 'fill':
        return (
          <div className="tm-fill" style={{ height: compact ? 110 : 140 }}>
            <div className="tm-fill-level" style={{ height: `${(isTimer ? 1 - progress : progress) * 100}%`, background: warm && `color-mix(in srgb, ${warm} 45%, transparent)` }} />
            <div className="timer-big" style={{ fontSize: compact ? 28 : 34, position: 'relative' }}>{text}</div>
          </div>
        );
      default:
        return <div className="timer-big" style={{ fontSize: compact ? 30 : 38, textAlign: 'center', color: warm }}>{text}</div>;
    }
  })();

  return (
    <div className="card tm" data-tour="card-timer" style={{ borderColor: t.running ? 'var(--accent)' : undefined }}>
      <div className="seg" style={{ alignSelf: 'stretch' }}>
        <button aria-pressed={isTimer} onClick={() => (click('tap'), timer.show('timer'))}>Отдых</button>
        <button aria-pressed={!isTimer} onClick={() => (click('tap'), timer.show('watch'))}>Секундомер</button>
      </div>
      <div className="tm-row">
        <div className="tm-face">{face}</div>
        <div className="tm-side">
          {isTimer && !r.running && (
            <div className="tm-pick">
              <div className="wheels">
                <Wheel label="Минуты" values={MINS} value={Math.floor(total / 60)} format={pad} width={50} onChange={(m) => setRest(m * 60 + (total % 60))} />
                <span className="x">:</span>
                <Wheel label="Секунды" values={MINS} value={total % 60} format={pad} width={50} onChange={(sec) => setRest(Math.floor(total / 60) * 60 + sec)} />
              </div>
              <div className="tm-pick-labels"><span>мин</span><span>сек</span></div>
            </div>
          )}
          <div className="tm-controls">
            <button className="icon-btn" onClick={() => (click('tap'), timer.reset(mode))} aria-label="Сбросить" disabled={!t.running && t.elapsed === 0}>
              <Icon name="reset" />
            </button>
            <button className="tm-main" onClick={toggle} aria-label={t.running ? 'Пауза' : 'Старт'}>
              <Icon name={t.running ? 'pause' : 'play'} size={28} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
