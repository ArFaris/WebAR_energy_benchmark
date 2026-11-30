window.BENCHMARK_PROFILES = {
  high: {
    name: "high",
    dpr: 2,
    fps: 60,
    cam: "1920x1080",
    objects: 60,
    shadows: true,
    pauseIdle: false
  },
  balanced: {
    name: "balanced",
    dpr: 1.5,
    fps: 30,
    cam: "1280x720",
    objects: 20,
    shadows: false,
    pauseIdle: true
  },
  eco: {
    name: "eco",
    dpr: 1,
    fps: 24,
    cam: "640x480",
    objects: 5,
    shadows: false,
    pauseIdle: true
  }
};

window.parseBenchmarkConfig = function () {
  const params = new URLSearchParams(window.location.search);
  const camStr = params.get("cam") || "640x480";
  const parts = camStr.split("x").map(Number);
  return {
    profile: params.get("profile") || "balanced",
    dpr: Math.min(Number(params.get("dpr") || 1.5), window.devicePixelRatio || 1),
    fps: Number(params.get("fps") || 30),
    camWidth: parts[0] || 640,
    camHeight: parts[1] || 480,
    objects: Number(params.get("objects") || 20),
    shadows: params.get("shadows") === "1",
    pauseIdle: params.get("pauseIdle") !== "0"
  };
};
