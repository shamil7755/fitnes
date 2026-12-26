// Сервер Vite для разовых программ. Обычный следит за всеми файлами папки, а в основной папке это ещё и копии проекта
// в .claude/worktrees: на слежку уходило в несколько раз больше процессора, чем на саму работу.
import path from 'node:path';
import { createServer } from 'vite';

/** Настройку watch: null Vite пропускает как пустую, поэтому её ставит маленькое дополнение. */
const quiet = { name: 'quiet', configResolved(c) { c.server.watch = null; } };

export const viteServer = (more) => createServer({ configFile: path.resolve('vite.config.ts'), plugins: [quiet], logLevel: 'error', ...more });

/** Только читать исходники приложения: (await reader()).ssrLoadModule('/src/…'). */
export const reader = () => viteServer({ server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
