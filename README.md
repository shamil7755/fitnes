# Дневник тренировок

Веб-приложение для iPhone и Android: подходы, программы, замеры тела, таймер отдыха, графики прогресса. Каталог — около 2700 упражнений с техникой на русском.

Открыть: https://shamil7755.github.io/fitnes/

**Установить на iPhone:** откройте ссылку в Safari → «Поделиться» → «На экран Домой». После первого открытия работает без интернета.

Все данные хранятся только на устройстве. Резервная копия — «Ещё» → «Резервная копия».

## Разработка

```
npm install
npm run dev      # http://localhost:5180
npm run build    # сборка в dist/
```

При отправке в ветку `main` приложение само собирается и публикуется на GitHub Pages.

## Источники

- Упражнения: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (общественное достояние) и [wger](https://wger.de) (CC BY-SA 4.0); описания переведены и дополнены.
- Фигура мышц: [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) (MIT).
- Шрифты: Unbounded и Manrope (SIL Open Font License).
