# WebAR Energy Benchmark

Веб-приложение на базе HTML, CSS и JavaScript для сравнительного анализа производительности и энергопотребления WebAR на мобильных устройствах, а также Python-модуль `webar_analyzer` для автоматической обработки логов и построения графиков.

**Демо на GitHub Pages:** https://arfaris.github.io/WebAR_energy_benchmark/

## Структура проекта

- `index.html` — стартовая страница с диагностикой устройства, выбором профиля нагрузки, параметров рендеринга и режима AR.
- `css/styles.css` — адаптивные стили интерфейса и полупрозрачного HUD поверх AR-сцены.
- `js/benchmark-profiles.js` — пресеты нагрузки (Высокая, Сбалансированная, Энергосбережение) и разбор параметров URL.
- `js/launcher.js` — проверка поддержки WebXR и Battery Status API и переход в тестовые режимы.
- `js/telemetry.js` — сбор телеметрии (FPS, время кадра, JS-задержка, WebGL draw calls, треугольники, Battery Status API) и экспорт в CSV/JSON.
- `js/vendor/` — локальные копии библиотек `aframe.min.js` и `aframe-ar.js` для стабильной работы без зависимости от внешних CDN.
- `modes/aframe-ar.html`, `js/ar-aframe.js` — Режим 1: декларативный WebAR на A-Frame + AR.js (маркер Hiro).
- `modes/three-cv.html`, `js/ar-three-cv.js` — Режим 2: оптимизированный рендеринг на Three.js с контролем DPR, FPS, разрешения камеры и паузой при потере трекинга.
- `modes/three-webxr.html`, `js/ar-webxr.js` — Режим 3: безмаркерный AR через WebXR Device API (hit-test).
- `webar_analyzer/` — модуль обработки JSON-логов телеметрии на Python (`main.py`, пакет `analyzer/`, `requirements.txt`).

## Запуск веб-приложения на мобильном устройстве

Для доступа браузера к камере, WebXR и Battery Status API требуется защищенное соединение (HTTPS) или `localhost`.

1. Откройте опубликованную версию по ссылке GitHub Pages: https://arfaris.github.io/WebAR_energy_benchmark/ (Chrome на Android или Safari на iOS).
2. Либо запустите проект локально через HTTPS-сервер:
   ```bash
   npx http-server -p 8443 -S
   ```
   Также можно использовать локальный HTTP-сервер с туннелированием (например, `ngrok http 8080`).

## Модуль обработки данных (`webar_analyzer`)

### Назначение

Модуль `webar_analyzer` предназначен для автоматической обработки JSON-логов, выгруженных из веб-приложения `js/telemetry.js`. Он избавляет от ручных расчетов в таблицах и обеспечивает воспроизводимость анализа:
- считывает все JSON-файлы сессий из переданных директорий Android и/или iOS;
- рассчитывает сводные метрики производительности (средний FPS, стандартное отклонение SD, 5-й процентиль, просадку FPS к концу теста, среднее время кадра, время JS и число Draw Calls);
- вычисляет расход заряда батареи в процентах и пересчитывает его в емкость аккумулятора (мАч);
- формирует сводную таблицу CSV, текстовую аналитическую сводку и 6 графиков высокого разрешения (300 DPI) для отчета.

### Установка зависимостей

Требуется Python 3.10+. Перейдите в папку `webar_analyzer` и установите зависимости:

```bash
cd webar_analyzer
pip install -r requirements.txt
```

### Параметры запуска

Пути к папкам с JSON-логами передаются через аргументы командной строки (желательно абсолютные пути в кавычках):

| Параметр | Обязательность | Описание |
| :--- | :---: | :--- |
| `--android` | Необязательный | Путь к папке с JSON-логами Android |
| `--ios` | Необязательный | Путь к папке с JSON-логами iOS |
| `--out` | Необязательный | Папка для сохранения результатов (по умолчанию `./webar_analysis_output`) |

Поведение модуля:
- **Не передан ни `--android`, ни `--ios`** — обработка не выполняется, графики и отчеты не создаются.
- **Передан только один параметр (`--android` или `--ios`)** — анализируются данные и строятся графики только для выбранной ОС.
- **Переданы оба параметра** — выполняется сравнительный анализ Android и iOS.

> **Примечание для iOS:** поскольку Safari не поддерживает Battery Status API, для расчета расхода заряда необходимо вручную прописать начальный и конечный проценты батареи в поле `battery_pct` первой и последней записи массива `records`.

### Пример ввода (входной JSON-лог)

```json
{
  "mode": "three_cv_opt",
  "config": {
    "profile": "balanced",
    "dpr": 1.5,
    "fps": 30
  },
  "records": [
    {
      "timestamp_s": 1,
      "mode": "three_cv_opt",
      "profile": "balanced",
      "fps": 20.1,
      "frame_time_ms": 49.8,
      "js_time_ms": 0.98,
      "draw_calls": 20,
      "triangles": 240,
      "battery_pct": 88,
      "dpr": 1.5
    }
  ]
}
```

### Пример запуска и вывода

Команда запуска:

```bash
python main.py --android "C:\path\to\data_json\android" --ios "C:\path\to\data_json\ios"
```

Пример вывода в консоль:

```text
Sessions processed: 9
Results saved to: C:\path\to\webar_analyzer\webar_analysis_output
  - summary_table.csv
  - analytics_report.txt
  - chart_01_fps_comparison.png
  - chart_02_frame_time_ms.png
  - chart_03_fps_dynamics_throttling.png
  - chart_04_battery_drop_pct.png
  - chart_05_battery_drop_mah.png
  - chart_06_draw_calls.png
```

Фрагмент сгенерированного `analytics_report.txt`:

```text
Three.js + CV — Сбалансированный
--------------------------------
  Android (webar_three_cv_opt_1796121662201.json, 30.6 мин): FPS ср.=20.1 (SD=0.07, p5=20.0), просадка FPS=+0.1%, кадр=49.8 мс, JS=1.00 мс, DrawCalls=20, батарея=7.0% (315 мАч, JSON)
  iOS (webar_three_cv_opt_1796195263290.json, 31.2 мин): FPS ср.=21.8 (SD=0.79, p5=20.6), просадка FPS=-1.1%, кадр=45.9 мс, JS=0.27 мс, DrawCalls=18, батарея=11.0% (394 мАч, JSON)
```