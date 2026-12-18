# Где продолжить Expedition

CURRENT: p_kishlak
STATUS: ready

**Сейчас** — [002 · Кишлак Мургаб](expedition-tasks/p_kishlak.md). Сверь HEAD и открытые PR для `p_kishlak`. Начни с раннего визита со Стоянки: проверь фактический восточный шов и возвращение с обычным набором способностей на этом этапе. Не переноси архивные условия Памира автоматически. Следом — [003 · Уступ](expedition-tasks/v_ledge.md).

## Закрытая карточка 001 · Обрыв

- В Expedition 53 авторские комнаты. Реальные проходы Водопад ↔ Обрыв и Обрыв ↔ Стоянка открыты. У старой решётки Камнепада сохраняется требование заслонки. Новый срез Обрыв ↔ Камнепад открывается только с ударом вниз и закреплённым настилом.
- Удар по левому устою после отвода воды натягивает трос; по скобе можно попасть до 162-го тика включительно. Защёлка сохраняется отдельно. Мерка ничего не открывает; стой рядом со стопором и нажми вверх, чтобы закрепить настил. Уход сбрасывает только незавершённое натяжение.
- Основные файлы: `src/world/expedition-cliff.ts`, соседние `expedition-falls.ts` и `expedition-gorge.ts`, `src/game/entities/cliff-brace.ts`, `src/world/validator.ts`.
- Проверки и команды: `npm run typecheck`, `npm run lint`, `npm run build`, `npx vitest run tests/expedition-placement.test.ts tests/expedition.test.ts tests/expedition-cliff.test.ts tests/preview-passages.test.ts`, `npx playwright test expedition-story.spec.ts expedition-cliff.spec.ts atlas.spec.ts`. Результаты см. в записи «Обрыв» в [журнале](EXPEDITION_REWORK_LOG.md).
- `d088/d092` остаются физически закрыты, пока нет Уступа. При подключении проверь выход в обе стороны с закреплённым настилом и без него. Сенсорный ввод проверялся в Chromium, не на физическом Android.

[Правила](../AGENTS.md) · [GitHub и запуск](EXPEDITION_GITHUB.md) · [Очередь](expedition-tasks/README.md)
