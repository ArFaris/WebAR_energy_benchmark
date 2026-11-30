(function () {
  const els = {
    platform: document.getElementById("info-platform"),
    screen: document.getElementById("info-screen"),
    webxr: document.getElementById("info-webxr"),
    battery: document.getElementById("info-battery"),
    dpr: document.getElementById("cfg-dpr"),
    fps: document.getElementById("cfg-fps"),
    cam: document.getElementById("cfg-cam"),
    objects: document.getElementById("cfg-objects"),
    shadows: document.getElementById("cfg-shadows"),
    pauseIdle: document.getElementById("cfg-pause-idle")
  };

  let currentProfile = "balanced";

  els.platform.textContent = navigator.userAgent.includes("iPhone") || navigator.userAgent.includes("iPad")
    ? "iOS"
    : navigator.userAgent.includes("Android")
      ? "Android"
      : "Desktop";

  els.screen.textContent = `${window.screen.width}x${window.screen.height} (DPR ${window.devicePixelRatio || 1})`;

  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr.isSessionSupported("immersive-ar")
      .then((supported) => {
        els.webxr.textContent = supported ? "Поддерживается" : "Не поддерживается";
      })
      .catch(() => {
        els.webxr.textContent = "Недоступен";
      });
  } else {
    els.webxr.textContent = "Нет API";
  }

  if (navigator.getBattery) {
    navigator.getBattery().then((battery) => {
      const pct = Math.round(battery.level * 100);
      els.battery.textContent = `${pct}% (${battery.charging ? "зарядка" : "разряд"})`;
    }).catch(() => {
      els.battery.textContent = "Ограничен";
    });
  } else {
    els.battery.textContent = "Не поддерживается (Safari/iOS)";
  }

  function applyProfile(key) {
    const p = window.BENCHMARK_PROFILES[key];
    if (!p) return;
    currentProfile = key;
    els.dpr.value = String(p.dpr);
    els.fps.value = String(p.fps);
    els.cam.value = p.cam;
    els.objects.value = String(p.objects);
    els.shadows.checked = p.shadows;
    els.pauseIdle.checked = p.pauseIdle;

    document.querySelectorAll(".btn-profile").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.profile === key);
    });
  }

  document.querySelectorAll(".btn-profile").forEach((btn) => {
    btn.addEventListener("click", () => applyProfile(btn.dataset.profile));
  });

  document.querySelectorAll(".btn-launch").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qs = new URLSearchParams({
        profile: currentProfile,
        dpr: els.dpr.value,
        fps: els.fps.value,
        cam: els.cam.value,
        objects: els.objects.value,
        shadows: els.shadows.checked ? "1" : "0",
        pauseIdle: els.pauseIdle.checked ? "1" : "0"
      });
      window.location.href = `${btn.dataset.mode}?${qs.toString()}`;
    });
  });

  applyProfile("balanced");
})();
