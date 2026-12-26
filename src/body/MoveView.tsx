import { useEffect, useRef, useState } from 'react';
import { Icon } from '../nav';
import { useSettings } from '../data/settings';
import { movePicture, type MoveInfo } from './moves';
import type { Stage } from './stage';

/** Показ упражнения: движение по кругу, пауза, замедление, ракурсы. Пока фигура грузится, видна картинка из списка. */
export function MoveView({ info }: { info: MoveInfo }) {
  const { theme } = useSettings();
  const box = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), bars = useRef<(HTMLDivElement | null)[]>([]);
  const [state, setState] = useState<'load' | 'ok' | 'fail'>('load');
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const [view, setView] = useState(0);

  useEffect(() => {
    let dead = false;
    // Трёхмерная часть большая, поэтому загружается только при открытии окна.
    Promise.all([info.load(), import('./stage')]).then(([move, { createStage }]) => {
      if (dead) return;
      // Какой отрезок времени закрывает каждая подпись под показом.
      const spans = info.beats.map((b) => {
        const own = move.phases.filter((p) => b.phases.includes(p.id));
        return [Math.min(...own.map((p) => p.from)), Math.max(...own.map((p) => p.to))];
      });
      const s = createStage(box.current!, move, {
        view: info.views[0].view,
        onTime: (t) => spans.forEach(([from, to], i) => {
          const el = bars.current[i];
          if (!el) return;
          el.style.setProperty('--k', String(Math.min(1, Math.max(0, (t - from) / (to - from)))));
          el.classList.toggle('on', t >= from && t < to);
        }),
      });
      stage.current = s;
      return s.ready.then(() => { if (!dead) { setState('ok'); s.play(); } });
    }).catch((e) => { console.error('Показ упражнения не загрузился', e); if (!dead) setState('fail'); });
    return () => { dead = true; stage.current?.dispose(); stage.current = null; };
  }, [info]);

  const toggle = () => { if (playing) stage.current?.pause(); else stage.current?.play(); setPlaying(!playing); };
  const pace = () => { stage.current?.speed(slow ? 1 : 0.4); setSlow(!slow); };
  const turn = (i: number) => { stage.current?.look(info.views[i].view); setView(i); };

  return (
    <div className={`move ${state}`}>
      <div className="move-stage">
        <img src={movePicture(info, theme)} alt={info.alt} />
        <div className="move-3d" ref={box} />
      </div>
      {/* Кнопки под кадром, а не поверх: иначе они закрывают низ тренажёра. */}
      <div className="move-bar">
        {state === 'load' && <div className="move-load" role="status">Загружаю анимацию…</div>}
        {state === 'ok' && (
          <div className="move-keys">
            <button aria-label={playing ? 'Пауза' : 'Продолжить'} onClick={toggle}><Icon name={playing ? 'pause' : 'play'} size={20} /></button>
            <button className="wide" aria-pressed={slow} onClick={pace}>Медленно</button>
          </div>
        )}
        <div className="move-works">
          <span className="main">{info.works[0]}</span>
          <span>{info.works[1]}</span>
        </div>
      </div>
      {state === 'fail' ? (
        <div className="muted" style={{ fontSize: 14 }}>Анимация не загрузилась. Проверьте интернет и откройте окно ещё раз.</div>
      ) : (
        <>
          <div className="move-beats">
            {info.beats.map((b, i) => <div key={b.text} ref={(el) => { bars.current[i] = el; }}>{b.text}</div>)}
          </div>
          <div className="seg">
            {info.views.map((v, i) => <button key={v.name} aria-pressed={i === view} disabled={state !== 'ok'} onClick={() => turn(i)}>{v.name}</button>)}
          </div>
        </>
      )}
    </div>
  );
}
