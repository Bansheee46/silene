# Подключение SILENE к новому сайту

Ядро не зависит от React, Vite или `test_site`. Минимальный пример —
`bench/portability/index.html`: обычная HTML-страница, которая импортирует
`engine/index.mjs` через `<script type="module">`.

```js
import {
  createRuntime,
  readCapabilities,
  tierFromCapabilities,
} from '@silene/engine';

const caps = readCapabilities();
const runtime = createRuntime({ initialTier: tierFromCapabilities(caps) });
runtime.start();

runtime.register('hero-particles', {
  layer: 'particles',
  price: 0.3,      // ожидаемая стоимость в мс
  priority: 2,     // важность на единицу времени
  periodMs: 0,
  run: () => { /* один кадр слоя */ },
});
```

## Что движок решает сам

- стартовый тир по `hardwareConcurrency`, `deviceMemory`, `saveData`, WebGL;
- понижение тира при дорогом кадре и осторожное повышение после 12 дешёвых;
- сортировку задач по `priority / price` и выгрузку в очередь `deferred` с лимитом 64;
- фиксацию тира через `?tier=N` для измерений.

## Что остаётся за сайтом

- политика тира: сколько частиц/links/слоёв/рефлов разрешено (`runtime.budget.tier`);
- накопление вместо очистки кадра, если слой дорогой;
- разметка тяжёлых FX как отложенных до первой отрисовки.

## Приёмка перед релизом

```bash
node bench/verify.mjs
node bench/nokia.mjs          # 1 ядро, 0.5 ГБ, без WebGL, CPU x12
node bench/portability-run.mjs # движок без фреймворка
```

Если все три проходят, сайт не ограничен железом: он деградирует до тира 0,
но не ломается и не теряет контент.
