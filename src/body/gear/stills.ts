import { extend } from './index';

// Снаряды только для неподвижных картинок: каждый файл в gear/stills отдаёт GEAR = { вид: сборка }. Приложение этот файл не подключает.
for (const m of Object.values(import.meta.glob<{ GEAR: Record<string, unknown> }>('./stills/*.ts', { eager: true }))) extend(m.GEAR);
