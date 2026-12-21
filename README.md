<div align="center">

<img src="docs/preview.jpg" alt="SILENE — Streaming LOD Engine, демо-лендинг" width="100%" />

# SILENE — Streaming LOD Engine

**Движок для собственных сайтов: очень высокая визуальная плотность (анимации, 3D, частицы) — и при этом кадровый бюджет слабого устройства и загрузка < 1 с до первого contentful paint.**

[![Live Demo](https://img.shields.io/badge/Демо-bansheee46.github.io%2Fsilene-a3e635?style=for-the-badge&logo=githubpages&logoColor=black)](https://bansheee46.github.io/silene/)
[![Spec](https://img.shields.io/badge/spec-v1.0-9dff36?style=flat-square)](SILENE.md)
[![Engine](https://img.shields.io/badge/%40silene%2Fengine-v0.1.0_·_ESM_·_zero_deps-111111?style=flat-square)](engine/package.json)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)](test_site/package.json)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](test_site/package.json)
[![License](https://img.shields.io/badge/license-Apache_2.0-2ea44f?style=flat-square)](LICENSE)

</div>

---

## Идея

Конкуренты (Needle gltf-progressive, Cesium 3D Tiles, PlayCanvas Streamed SOG, Spline) оптимизируют отдельную модель/тайл/сплат. Silene оптимизирует **всю страницу**: у неё один глобальный бюджет, а все слои — участники планировщика.

Ключевые механизмы:

- **Stateless identity**: сущность — это `f(id, time, seed)`, а не объект в памяти; поэтому число адресуемых частиц не ограничено VRAM/heap.
- **Perceptual accumulation**: при нехватке бюджета кадр не «теряет» детали, а накапливает их во времени (меньше штрихов/фигур за кадр, но сохранение прежних).
- **Screen-space budget**: решения принимаются по вкладу в пиксель, а не по числу объектов.

<table>
<tr>
<td width="50%"><img src="docs/preview-2.jpg" alt="Перегруженная стресс-фикстура Silene" /></td>
<td align="center" valign="middle"><sub><b>test_site</b> — намеренно перегруженный лендинг-фикстура: частицы, DOM-стресс, плазма, <code>OverloadEngine</code> и F9-сканер. Демо на GitHub Pages — это и есть стресс-фикстура.</sub></td>
</tr>
</table>

## Структура

```
engine/        — ядро: тиры, FrameBudget, Scheduler, runtime, поле частиц, package.json
test_site/     — стресс-фикстура: намеренно перегруженный лендинг + F9-сканер
bench/         — измерительные харнессы и отчёты
docs/          — превью для README
```

Ядро — самостоятельный пакет `@silene/engine`; `createRuntime()` даёт один `FrameBudget`, один `Scheduler` и один RAF-цикл на всю страницу. Слои регистрируются задачами вместо собственных независимых циклов.

## Текущее состояние

- `bench/micro.mjs`: детерминированные замеры по 13 категориям overload.
- `bench/spike-run.mjs`: доказательство закона масштабирования — при фиксированном draw-бюджете 100k точек номинальное число частиц 1e6 → 8e9 не меняет время кадра (~8.3 мс в software WebGL).
- Глобальный бюджет подключён к `ParticleNetwork`, `StressDom`, `PlasmaCanvas`, `OverloadEngine`, `StressCanvas`; общий цикл управляется `createRuntime()`.
- Проверен перцептивный эквивалент накопления: 64 кадра дают 18.6× покрытия экрана при 6.4M уникальных траекторий и неизменных ~8–9 мс/кадр.
- Есть T0-фолбэк (CSS-gradient + 120 stateless частиц) и отложенный монтаж тяжёлых слоёв ради LCP < 1 с.
- Тир `high` отключает самый дорогой raster (shadowBlur): 87 кадр/с против 41 на тире `max` с полным blur — на том же встроенном GPU.

Подробные цифры и оговорки — `bench/reports/README.md`.

## Запуск

Демо-лендинг (`test_site`):

```bash
cd test_site
npm install
npm run dev
```

Сборка под GitHub Pages:

```bash
cd test_site
npm run build
npx vite build --base=/silene/   # ассеты будут ссылаться на /silene/assets/...
```

Бенчмарки (из корня репозитория):

```bash
node bench/micro.mjs
node bench/load.mjs
node bench/soak.mjs
node bench/serve.mjs & node bench/spike-run.mjs
node bench/verify.mjs            # regression assertions over the reports
node bench/nokia.mjs             # 1 core / 0.5GB / no WebGL / CPU x12 acceptance
node bench/portability-run.mjs   # engine package on a bare, framework-free page
```

> Для бенчмарков нужны Node 20+ и установленный Chromium/Playwright (см. `bench/cdp.mjs`). Демо-сайт работает в любом современном браузере.

## Документация

- [SILENE.md](SILENE.md) — продуктовая спецификация и релиз-заметки
- [ARCHITECTURE.md](ARCHITECTURE.md) — архитектура ядра и планировщика
- [INTEGRATION.md](INTEGRATION.md) — как встроить движок в свой сайт
- [FINDINGS.md](FINDINGS.md) — результаты исследований и замеров
- [engine/README.md](engine/README.md) — API пакета `@silene/engine`
- [test_site/README.md](test_site/README.md) — описание стресс-фикстуры

## Лицензия

Apache License 2.0 — см. [LICENSE](LICENSE) и [NOTICE](NOTICE).

---

Сделано в [**Bansheebbyy**](https://bansheee46.github.io/Bansheebbyy/) — digital-студия уютных интерфейсов · 2026  
[GitHub](https://github.com/Bansheee46) · [Все проекты](https://github.com/Bansheee46?tab=repositories)
