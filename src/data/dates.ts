export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const today = () => iso(new Date());

export const parseIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s: string, n: number) => {
  const d = parseIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const longDate = (s: string) =>
  parseIso(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

export const shortDate = (s: string) => parseIso(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

export const dayMonth = (s: string) => parseIso(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export const weekday = (s: string) => parseIso(s).toLocaleDateString('ru-RU', { weekday: 'long' });

/** Понедельник недели, в которую попадает дата. */
export const weekStart = (s: string) => {
  const d = parseIso(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};
