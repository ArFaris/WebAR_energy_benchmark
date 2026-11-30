# WebAR Energy Benchmark

Веб-приложение на базе HTML, CSS и JavaScript для сравнительного анализа производительности и энергопотребления WebAR на мобильных устройствах.

## Структура проекта

- `index.html` — стартовая страница с выбором профиля нагрузки, параметров рендеринга и режима AR.
- `css/styles.css` — адаптивные стили интерфейса и AR-оверлея.
- `js/benchmark-profiles.js` — пресеты нагрузки (Высокая, Сбалансированная, Энергосбережение) и парсер параметров URL.
- `js/telemetry.js` — сбор телеметрии (FPS, время кадра, JS-задержка, WebGL draw calls, треугольники, Battery Status API) и экспорт в CSV/JSON.
- `modes/aframe-ar.html`, `js/ar-aframe.js` — Режим 1: декларативный WebAR на A-Frame + AR.js.
- `modes/three-cv.html`, `js/ar-three-cv.js` — Режим 2: оптимизированный рендеринг на Three.js с контролем DPR, FPS, разрешения камеры и паузой при потере трекинга.
- `modes/three-webxr.html`, `js/ar-webxr.js` — Режим 3: безмаркерный AR через WebXR Device API (hit-test).

## Запуск на мобильном устройстве

Для доступа браузера к камере и WebXR требуется защищенное соединение (HTTPS) или `localhost`.

1. Перейдите в папку проекта.
2. Запустите локальный HTTPS-сервер:
   ```bash
   npx http-server -p 8443 -S
   ```
   Либо используйте локальный HTTP-сервер с туннелированием (например, `ngrok http 8080`).
3. Откройте полученный HTTPS-адрес на смартфоне (Chrome на Android или Safari на iOS).
