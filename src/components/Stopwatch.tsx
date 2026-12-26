import { useEffect } from 'react';
import { Icon } from '../nav';
import { setSettings, useSettings, type TimerStyle } from '../data/settings';
import { nowMs, timer, useTimer } from '../data/timer';
import { click } from '../sound';
import { Wheel } from './Wheel';

export const pad = (n: number) => String(n).padStart(2, '0');
export function show(ms: number, tenths = false) {
  const t = Math.max(0, ms);
  const m = Math.floor(t / 60000);
  const sec = Math.floor((t % 60000) / 1000);
  return tenths ? `${pad(m)}:${pad(sec)},${Math.floor((t % 1000) / 100)}` : `${pad(m)}:${pad(Math.ceil((t % 60000) / 1000) === 60 ? 59 : sec)}`;
}

const MINS = Array.from({ length: 60 }, (_, i) => i);

export const TIMER_STYLES: { id: TimerStyle; name: string }[] = [
  { id: 'ring', name: 'Кольцо' },
  { id: 'digits', name: 'Цифры' },
  { id: 'bar', name: 'Полоса' },
  { id: 'fill', name: 'Заливка' },
];

/** Таймер отдыха и секундомер. Состояние общее для всего приложения. */
export function Stopwatch({ compact = false, style: forced }: { compact?: boolean; style?: TimerStyle }) {
  const s = useSettings();
  const t = useTimer();
  const style = forced ?? s.timerStyle;
  const now = nowMs(t);
  const isTimer = t.mode === 'timer';
  const left = t.total - now;
  const text = isTimer ? show(left) : show(now, true);
  const progress = isTimer ? Math.min(1, now / t.total) : (now % 60000) / 60000;
  const soon = isTimer && t.running && left <= s.soonSeconds * 1000;
  const touched = t.running || t.elapsed > 0;

  // Длительность отдыха из настроек, пока таймер не запущен.
  useEffect(() => {
    if (!t.running && t.elapsed === 0 && t.total !== s.restSeconds * 1000) timer.setRest(s.restSeconds);
  }, [s.restSeconds, t.running, t.elapsed, t.total]);

  const setRest = (sec: number) => {
    const v = Math.max(5, sec);
    setSettings({ restSeconds: v });
    timer.setRest(v);
  };
  const toggle = () => (click('tap'), t.running ? timer.pause() : timer.start());
  const size = compact ? 195 : 240;

  const face = (() => {
    switch (style) {
      case 'ring': {
        const r = 46, c = 2 * Math.PI * r;
        return (
          <div className="tm-ring" style={{ maxWidth: size }}>
            <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
              <circle cx="50" cy="50" r={r} fill="none" stroke="var(--dim)" strokeWidth="7.5" />
              <circle cx="50" cy="50" r={r} fill="none" stroke={soon ? '#ffd166' : 'var(--accent)'} strokeWidth="7.5" strokeLinecap="round"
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
            <div className="tm-bar"><div style={{ width: `${(isTimer ? 1 - progress : progress) * 100}%`, background: soon ? '#ffd166' : undefined }} /></div>
          </div>
        );
      case 'fill':
        return (
          <div className="tm-fill" style={{ height: compact ? 110 : 140 }}>
            <div className="tm-fill-level" style={{ height: `${(isTimer ? 1 - progress : progress) * 100}%`, background: soon ? '#ffd166' : undefined }} />
            <div className="timer-big" style={{ fontSize: compact ? 28 : 34, position: 'relative' }}>{text}</div>
          </div>
        );
      default:
        return <div className="timer-big" style={{ fontSize: compact ? 30 : 38, textAlign: 'center', color: soon ? '#ffd166' : undefined }}>{text}</div>;
    }
  })();

  return (
    <div className="card tm" data-tour="card-timer" style={{ borderColor: t.running ? 'var(--accent)' : undefined }}>
      <div className="seg" style={{ alignSelf: 'stretch' }}>
        <button aria-pressed={isTimer} onClick={() => (click('tap'), timer.mode('timer'))}>Отдых</button>
        <button aria-pressed={!isTimer} onClick={() => (click('tap'), timer.mode('watch'))}>Секундомер</button>
      </div>
      <div className="tm-row">
        <div className="tm-face">{face}</div>
        <div className="tm-side">
          {isTimer && !t.running && (
            <div className="tm-pick">
              <div className="wheels">
                <Wheel label="Минуты" values={MINS} value={Math.floor(s.restSeconds / 60)} format={pad} width={50}
                  onChange={(m) => setRest(m * 60 + (s.restSeconds % 60))} />
                <span className="x">:</span>
                <Wheel label="Секунды" values={MINS} value={s.restSeconds % 60} format={pad} width={50}
                  onChange={(sec) => setRest(Math.floor(s.restSeconds / 60) * 60 + sec)} />
              </div>
              <div className="tm-pick-labels"><span>мин</span><span>сек</span></div>
            </div>
          )}
          <div className="tm-controls">
            <button className="icon-btn" onClick={() => (click('tap'), timer.reset())} aria-label="Сбросить" disabled={!touched}>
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
