import { useState } from 'react';
import { fullDate, today } from '../data/dates';
import { workDate } from '../data/workout';
import { Icon } from '../nav';

/** Дата новой записи: сегодня (или день, когда началась идущая тренировка), пока не выбрали другую. Выбранная действует до конца дня — экран может простоять открытым и до завтра. */
export function useDay() {
  const [picked, pick] = useState({ day: '', on: '' });
  return [() => (picked.day && picked.on === today() ? picked.day : workDate()), (day: string) => pick({ day, on: today() })] as const;
}

/**
 * Поле даты в виде 21.12.2026. Системное поле iPhone пишет «21 дек. 2026 г.», и поменять это нельзя,
 * поэтому дату показываем сами, а прозрачное системное поле лежит сверху: касание открывает обычный выбор.
 */
export function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <span className="input date-input" data-tour="card-date">
      {fullDate(value)}
      <Icon name="calendar" size={17} />
      <input type="date" aria-label="Дата" value={value} max={today()} onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // На компьютере выбор открывает только значок внутри поля, а его не видно. Телефон откроет сам.
          if (!matchMedia('(hover: hover)').matches) return;
          try { e.currentTarget.showPicker(); } catch { /* браузер не умеет — дату можно набрать */ }
        }} />
    </span>
  );
}
