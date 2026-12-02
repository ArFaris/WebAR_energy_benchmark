(function () {
  const statusEl = document.getElementById("hud-status");

  if (window.__scriptErr) {
    statusEl.textContent = "Ошибка загрузки скрипта: " + window.__scriptErr;
    return;
  }

  if (!window.AFRAME) {
    statusEl.textContent = "Ошибка: A-Frame не инициализирован";
    return;
  }

  const config = window.parseBenchmarkConfig();
  const hudEl = document.getElementById("hud-metrics");
  const sceneEl = document.getElementById("ar-scene");
  const markerEl = document.getElementById("hiro-marker");
  const rootEl = document.getElementById("model-root");

  const telemetry = new window.WebARTelemetry("aframe_arjs", config, hudEl);
  const targetDpr = Math.min(window.devicePixelRatio || 1, config.dpr);
  let markerVisible = false;
  let loopStarted = false;

  rootEl.setAttribute(
    "animation",
    "property: rotation; to: 0 360 0; loop: true; dur: 4000; easing: linear"
  );

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < config.objects; i++) {
    const angle = (i / config.objects) * Math.PI * 2;
    const radius = 0.45 + (i % 3) * 0.22;
    const box = document.createElement("a-box");
    box.setAttribute(
      "position",
      `${(Math.cos(angle) * radius).toFixed(3)} ${(0.25 + (i % 4) * 0.15).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`
    );
    box.setAttribute("scale", "0.18 0.18 0.18");
    box.setAttribute("color", i % 2 === 0 ? "#2563eb" : "#10b981");
    fragment.appendChild(box);
  }
  rootEl.appendChild(fragment);

  markerEl.addEventListener("markerFound", () => {
    markerVisible = true;
    statusEl.textContent = "Маркер Hiro найден: активный рендеринг";
  });

  markerEl.addEventListener("markerLost", () => {
    markerVisible = false;
    statusEl.textContent = "Маркер потерян: ожидание Hiro";
  });

  window.addEventListener("camera-error", (e) => {
    const reason = e && e.detail && e.detail.error ? e.detail.error.message || e.detail.error.name : "нет доступа";
    statusEl.textContent = "Ошибка камеры AR.js: " + reason;
  });

  function applyPixelRatio(renderer) {
    if (renderer && Math.abs(renderer.getPixelRatio() - targetDpr) > 0.01) {
      renderer.setPixelRatio(targetDpr);
    }
  }

  function monitorLoop() {
    const t0 = performance.now();
    const renderer = sceneEl.renderer || null;
    applyPixelRatio(renderer);
    const jsDuration = performance.now() - t0;
    telemetry.recordFrame(jsDuration, renderer);
    requestAnimationFrame(monitorLoop);
  }

  function startLoop() {
    if (loopStarted) {
      return;
    }
    loopStarted = true;
    applyPixelRatio(sceneEl.renderer || null);
    if (sceneEl.canvas) {
      sceneEl.canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        statusEl.textContent = "Ошибка: потерян контекст WebGL";
      });
    }
    requestAnimationFrame(monitorLoop);
  }

  document.getElementById("btn-csv").addEventListener("click", () => telemetry.exportCSV());
  document.getElementById("btn-json").addEventListener("click", () => telemetry.exportJSON());

  if (sceneEl.hasLoaded) {
    startLoop();
  } else {
    sceneEl.addEventListener("loaded", startLoop);
  }
})();