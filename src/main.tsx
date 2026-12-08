import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/unbounded/cyrillic-700.css';
import '@fontsource/unbounded/latin-700.css';
import './styles.css';
import { unlockAudio } from './sound';
import { App } from './App';
import { ensureCatalog, ensureExtra } from './data/db';
import { getSettings, subscribeSettings, THEMES } from './data/settings';

const applyTheme = () => {
  const t = THEMES.find((x) => x.id === getSettings().theme) ?? THEMES[0];
  document.documentElement.dataset.theme = t.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
};
applyTheme();
unlockAudio();

/**
 * Ошибка WebKit: в приложении с экрана «Домой» (строка состояния black-translucent) страница считается
 * ниже экрана на высоту строки состояния, и внизу остаётся пустая полоса. Если так — растягиваем на весь экран.
 */
function fitStandalone() {
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const portrait = window.innerHeight > window.innerWidth;
  const short = screen.height - window.innerHeight;
  document.documentElement.style.height = standalone && portrait && short > 0 && short < 150 ? `${screen.height}px` : '';
}
fitStandalone();
window.addEventListener('resize', fitStandalone);
subscribeSettings(applyTheme);

createRoot(document.getElementById('root')!).render(<App />);
ensureCatalog()
  .then(ensureExtra)
  .catch((e) => console.error('Каталог упражнений не загрузился', e));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
