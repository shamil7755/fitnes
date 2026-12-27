// Карточка упражнения во время тренировки: которое по счёту, сколько подходов сделано и что дальше.
import { useNav } from '../nav';
import { click } from '../sound';
import { finishWorkout, nextTask, roundOf, roundStep, type Place, type Task } from '../data/workout';

/** Кружки подходов: закрашенные — сделаны. */
export function Dots({ done, need }: Pick<Task, 'done' | 'need'>) {
  const all = Math.max(done, need);
  return (
    <span className="set-dots" role="img" aria-label={`Сделано подходов: ${done} из ${need}`}>
      {all <= 8 && Array.from({ length: all }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}
      <span aria-hidden="true">{done >= need ? (done > need ? `${done} подх.` : 'готово') : `${done} из ${need}`}</span>
    </span>
  );
}

export function WorkoutStrip({ place: { live, tasks, i, me, dayId } }: { place: Place }) {
  const nav = useNav();
  if (!live || !me) return null;
  const ready = me.done >= me.need, [a, b] = roundOf(tasks, i), step = roundStep(tasks, i);
  // В суперсете кнопка ведёт к соседнему упражнению связки, а когда связка сделана — дальше по дню.
  const next = me.done > 0 && step ? step.t : a < b && !ready ? undefined : nextTask(tasks, i), now = ready || (me.done > 0 && !!step);
  const finish = async () => { const date = await finishWorkout(); if (date) nav.replace({ s: 'resultDay', date }); else nav.back(); };
  return (
    <section className={'card work-strip' + (ready ? ' ready' : '')} aria-label="Ход тренировки">
      <div className="row-between">
        <span className="muted" style={{ fontSize: 13 }}>Упражнение {i + 1} из {tasks.length}{a < b ? `, ${b - a > 1 ? 'круг' : 'суперсет'}` : ''}</span>
        <Dots done={me.done} need={me.need} />
      </div>
      {me.it.plan && <div style={{ fontSize: 14 }}>{me.it.plan}</div>}
      {a < b && !step && !ready && <div className="muted" style={{ fontSize: 13 }}>Сделайте подход и без отдыха переходите к следующему упражнению связки.</div>}
      {next?.ex ? (
        <button className={'btn' + (now ? '' : ' ghost')} onClick={() => (click('tap'), nav.replace({ s: 'exercise', id: next.ex!.id, dayId, itemId: next.it.id }))}>
          <span className="cut">{step && !step.rest && me.done > 0 ? 'Без отдыха' : 'Дальше'}: {next.ex.name}</span>
        </button>
      ) : ready ? (
        <button className="btn" onClick={finish}>Завершить тренировку</button>
      ) : a < b ? null : (
        <div className="muted" style={{ fontSize: 13 }}>Это последнее упражнение.</div>
      )}
    </section>
  );
}
