// «−» значение «+»: отдых, подходы и повторения в плане.
import { click } from '../sound';

export function Stepper({ label, value, less, more, first, last }: { label: string; value: string; less: () => void; more: () => void; /** Меньше или больше уже некуда. */ first?: boolean; last?: boolean }) {
  return (
    <div className="step" role="group" aria-label={label}>
      <button aria-label={`${label}: меньше`} disabled={first} onClick={() => (click('tick'), less())}>−</button>
      <span aria-live="polite">{value}</span>
      <button aria-label={`${label}: больше`} disabled={last} onClick={() => (click('tick'), more())}>+</button>
    </div>
  );
}
