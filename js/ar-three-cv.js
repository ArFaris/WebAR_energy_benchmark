(function () {
  const config = window.parseBenchmarkConfig();
  const video = document.getElementById("camera-video");
  const canvas = document.getElementById("ar-canvas");
  const hudEl = document.getElementById("hud-metrics");
  const statusEl = document.getElementById("hud-status");
  const toggleBtn = document.getElementById("btn-toggle-track");

  const telemetry = new window.WebARTelemetry("three_cv_opt", config, hudEl);

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: config.profile === "high",
    powerPreference: config.profile === "eco" ? "low-power" : "default"
  });
  renderer.setPixelRatio(config.dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = config.shadows;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 1.2, 3.2);

  const ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(2, 4, 3);
  dirLight.castShadow = config.shadows;
  scene.add(dirLight);

  const group = new THREE.Group();
  scene.add(group);

  const sharedGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const sharedMat = config.profile === "eco"
    ? new THREE.MeshLambertMaterial({ color: 0x3b82f6 })
    : new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4, metalness: 0.2 });

  const meshes = [];
  for (let i = 0; i < config.objects; i++) {
    const mesh = new THREE.Mesh(sharedGeo, sharedMat);
    const angle = (i / config.objects) * Math.PI * 2;
    const radius = 0.7 + (i % 3) * 0.35;
    mesh.position.set(Math.cos(angle) * radius, (i % 4) * 0.22 - 0.3, Math.sin(angle) * radius);
    mesh.castShadow = config.shadows;
    mesh.receiveShadow = config.shadows;
    group.add(mesh);
    meshes.push(mesh);
  }

  let trackingActive = true;
  const frameInterval = 1000 / config.fps;
  let lastRender = 0;

  toggleBtn.addEventListener("click", () => {
    trackingActive = !trackingActive;
    group.visible = trackingActive;
    statusEl.textContent = trackingActive
      ? "Трекинг активен: рендеринг выполняется"
      : (config.pauseIdle ? "Трекинг потерян: рендер приостановлен (экономия)" : "Трекинг потерян: рендер продолжается");
  });

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusEl.textContent = "Камера недоступна: работа на темном фоне";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: config.camWidth },
          height: { ideal: config.camHeight }
        },
        audio: false
      });
      video.srcObject = stream;
      statusEl.textContent = `Камера ${config.camWidth}x${config.camHeight} | Цель: ${config.fps} FPS`;
    } catch (e) {
      statusEl.textContent = "Нет доступа к камере: режим симуляции";
    }
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (now - lastRender < frameInterval) return;
    lastRender = now;

    const t0 = performance.now();
    if (trackingActive || !config.pauseIdle) {
      group.rotation.y += 0.015;
      for (let i = 0; i < meshes.length; i++) {
        meshes[i].rotation.x += 0.02;
      }
      renderer.render(scene, camera);
    }
    const jsDuration = performance.now() - t0;
    telemetry.recordFrame(jsDuration, renderer);
  }

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  document.getElementById("btn-csv").addEventListener("click", () => telemetry.exportCSV());
  document.getElementById("btn-json").addEventListener("click", () => telemetry.exportJSON());

  startCamera();
  requestAnimationFrame(animate);
})();
