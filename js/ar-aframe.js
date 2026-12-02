(function () {
  const statusEl = document.getElementById("hud-status");
  const sceneEl = document.querySelector("a-scene");
  const markerEl = document.querySelector("a-marker");

  function setStatus(text) {
    if (statusEl) {
      statusEl.textContent = text;
    }
  }

  window.addEventListener("error", (e) => {
    setStatus("Ошибка: " + e.message);
  });

  const config =
    window.WebARProfiles && typeof window.WebARProfiles.getConfigFromUrl === "function"
      ? window.WebARProfiles.getConfigFromUrl()
      : { profile: "balanced", dpr: 1.5, fps: 30, objects: 20, shadows: false };

  const telemetry =
    typeof window.TelemetryLogger === "function"
      ? new window.TelemetryLogger("aframe_arjs", config)
      : window.WebARTelemetry && typeof window.WebARTelemetry.create === "function"
        ? window.WebARTelemetry.create("aframe_arjs", config)
        : null;

  let markerVisible = false;

  function populateScene() {
    if (!markerEl) {
      return;
    }

    const oldGroup = document.getElementById("benchmark-group");
    if (oldGroup) {
      oldGroup.remove();
    }

    const group = document.createElement("a-entity");
    group.setAttribute("id", "benchmark-group");
    group.setAttribute(
      "animation",
      "property: rotation; to: 0 360 0; loop: true; dur: 6000; easing: linear"
    );

    const count = Number(config.objects) || 20;
    for (let i = 0; i < count; i++) {
      const box = document.createElement("a-box");
      const angle = (i / count) * Math.PI * 2;
      const radius = 0.35 + (i % 4) * 0.18;
      const x = (Math.cos(angle) * radius).toFixed(2);
      const y = (0.15 + (i % 3) * 0.2).toFixed(2);
      const z = (Math.sin(angle) * radius).toFixed(2);

      box.setAttribute("position", `${x} ${y} ${z}`);
      box.setAttribute("scale", "0.14 0.14 0.14");
      box.setAttribute("color", i % 2 === 0 ? "#2563eb" : "#10b981");
      box.setAttribute("segments-width", "1");
      box.setAttribute("segments-height", "1");
      box.setAttribute("segments-depth", "1");
      group.appendChild(box);
    }

    markerEl.appendChild(group);
  }

  if (markerEl) {
    markerEl.addEventListener("markerFound", () => {
      markerVisible = true;
      setStatus("Маркер Hiro найден: активный рендеринг");
    });

    markerEl.addEventListener("markerLost", () => {
      markerVisible = false;
      setStatus("Наведите камеру на маркер Hiro");
    });
  }

  function applyRendererSettings() {
    if (!sceneEl) {
      return;
    }

    if (sceneEl.renderer) {
      const targetDpr = Math.min(window.devicePixelRatio || 1, Number(config.dpr) || 1.5);
      sceneEl.renderer.setPixelRatio(targetDpr);
    }

    if (sceneEl.canvas) {
      sceneEl.canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        setStatus("Ошибка: потерян контекст WebGL");
      });
    }
  }

  function monitorLoop(now) {
    requestAnimationFrame(monitorLoop);

    const jsStart = performance.now();
    let drawCalls = 0;
    let triangles = 0;

    if (sceneEl && sceneEl.renderer && sceneEl.renderer.info) {
      drawCalls = sceneEl.renderer.info.render.calls || 0;
      triangles = sceneEl.renderer.info.render.triangles || 0;
    }

    const jsTime = performance.now() - jsStart;

    if (telemetry && typeof telemetry.tick === "function") {
      telemetry.tick({
        now,
        jsTimeMs: jsTime,
        drawCalls,
        triangles,
        active: markerVisible
      });
    }
  }

  function start() {
    applyRendererSettings();
    populateScene();
    setStatus("Наведите камеру на маркер Hiro");
    requestAnimationFrame(monitorLoop);
  }

  if (sceneEl) {
    if (sceneEl.hasLoaded) {
      start();
    } else {
      sceneEl.addEventListener("loaded", start);
    }
  }
})();