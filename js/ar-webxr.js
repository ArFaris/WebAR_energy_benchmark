(function () {
  const config = window.parseBenchmarkConfig();
  const canvas = document.getElementById("ar-canvas");
  const hudEl = document.getElementById("hud-metrics");
  const statusEl = document.getElementById("hud-status");
  const startBtn = document.getElementById("btn-start-xr");

  const telemetry = new window.WebARTelemetry("three_webxr", config, hudEl);

  const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(config.dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.01, 20);

  const light = new THREE.HemisphereLight(0xffffff, 0x444444, 1.2);
  scene.add(light);

  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.11, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  scene.add(reticle);

  const placedObjects = [];
  const boxGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x2563eb });

  let hitTestSource = null;
  let hitTestRequested = false;

  function spawnObjectAtMatrix(matrix) {
    const mesh = new THREE.Mesh(boxGeo, boxMat);
    mesh.position.setFromMatrixPosition(matrix);
    mesh.position.y += 0.06;
    scene.add(mesh);
    placedObjects.push(mesh);
  }

  async function startWebXR() {
    if (!navigator.xr) {
      statusEl.textContent = "WebXR недоступен на этом устройстве (например, iOS Safari)";
      return;
    }
    const supported = await navigator.xr.isSessionSupported("immersive-ar");
    if (!supported) {
      statusEl.textContent = "Режим immersive-ar не поддерживается браузером";
      return;
    }

    const session = await navigator.xr.requestSession("immersive-ar", {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["dom-overlay"],
      domOverlay: { root: document.body }
    });

    renderer.xr.setReferenceSpaceType("local");
    await renderer.xr.setSession(session);
    startBtn.style.display = "none";
    statusEl.textContent = "Наведите камеру на плоскость и коснитесь экрана";

    const controller = renderer.xr.getController(0);
    controller.addEventListener("select", () => {
      if (reticle.visible) {
        spawnObjectAtMatrix(reticle.matrix);
      }
    });
    scene.add(controller);

    session.addEventListener("end", () => {
      hitTestRequested = false;
      hitTestSource = null;
      startBtn.style.display = "block";
      statusEl.textContent = "Сессия WebXR завершена";
    });
  }

  renderer.setAnimationLoop((timestamp, frame) => {
    const t0 = performance.now();
    if (frame) {
      const refSpace = renderer.xr.getReferenceSpace();
      const session = renderer.xr.getSession();

      if (!hitTestRequested) {
        session.requestReferenceSpace("viewer").then((viewerSpace) => {
          session.requestHitTestSource({ space: viewerSpace }).then((source) => {
            hitTestSource = source;
          });
        });
        hitTestRequested = true;
      }

      if (hitTestSource) {
        const hits = frame.getHitTestResults(hitTestSource);
        if (hits.length > 0) {
          const pose = hits[0].getPose(refSpace);
          reticle.visible = true;
          reticle.matrix.fromArray(pose.transform.matrix);
        } else {
          reticle.visible = false;
        }
      }
    }

    for (let i = 0; i < placedObjects.length; i++) {
      placedObjects[i].rotation.y += 0.02;
    }

    renderer.render(scene, camera);
    const jsDuration = performance.now() - t0;
    telemetry.recordFrame(jsDuration, renderer);
  });

  startBtn.addEventListener("click", () => {
    startWebXR().catch(() => {
      statusEl.textContent = "Ошибка запуска сессии WebXR";
    });
  });

  document.getElementById("btn-csv").addEventListener("click", () => telemetry.exportCSV());
  document.getElementById("btn-json").addEventListener("click", () => telemetry.exportJSON());
})();
