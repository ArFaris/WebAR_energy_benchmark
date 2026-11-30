(function () {
  const config = window.parseBenchmarkConfig();
  const hudEl = document.getElementById("hud-metrics");
  const statusEl = document.getElementById("hud-status");
  const sceneEl = document.getElementById("ar-scene");
  const markerEl = document.getElementById("hiro-marker");
  const rootEl = document.getElementById("model-root");

  const telemetry = new window.WebARTelemetry("aframe_arjs", config, hudEl);
  let markerVisible = false;

  for (let i = 0; i < config.objects; i++) {
    const angle = (i / config.objects) * Math.PI * 2;
    const radius = 0.45 + (i % 3) * 0.22;
    const box = document.createElement("a-box");
    box.setAttribute("position", `${Math.cos(angle) * radius} ${0.25 + (i % 4) * 0.15} ${Math.sin(angle) * radius}`);
    box.setAttribute("scale", "0.18 0.18 0.18");
    box.setAttribute("color", i % 2 === 0 ? "#2563eb" : "#10b981");
    box.setAttribute("animation", "property: rotation; to: 0 360 0; loop: true; dur: 4000; easing: linear");
    rootEl.appendChild(box);
  }

  markerEl.addEventListener("markerFound", () => {
    markerVisible = true;
    statusEl.textContent = "Маркер Hiro найден: активный рендеринг";
  });

  markerEl.addEventListener("markerLost", () => {
    markerVisible = false;
    statusEl.textContent = "Маркер потерян: ожидание Hiro";
  });

  function monitorLoop() {
    const t0 = performance.now();
    const renderer = sceneEl.renderer || null;
    if (renderer && renderer.getPixelRatio() !== config.dpr) {
      renderer.setPixelRatio(config.dpr);
    }
    const jsDuration = performance.now() - t0;
    telemetry.recordFrame(jsDuration, renderer);
    requestAnimationFrame(monitorLoop);
  }

  document.getElementById("btn-csv").addEventListener("click", () => telemetry.exportCSV());
  document.getElementById("btn-json").addEventListener("click", () => telemetry.exportJSON());

  sceneEl.addEventListener("loaded", () => {
    requestAnimationFrame(monitorLoop);
  });
})();
