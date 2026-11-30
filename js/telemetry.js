class WebARTelemetry {
  constructor(modeName, config, hudElement) {
    this.modeName = modeName;
    this.config = config;
    this.hudElement = hudElement;
    this.startTime = performance.now();
    this.lastFrameTime = performance.now();
    this.lastSampleTime = performance.now();
    this.frameCount = 0;
    this.jsTimeAccum = 0;
    this.fpsHistory = [];
    this.records = [];
    this.batteryLevel = null;
    this.batteryStart = null;
    this.batteryCharging = null;
    this.initBattery();
  }

  initBattery() {
    if (!navigator.getBattery) return;
    navigator.getBattery().then((battery) => {
      this.batteryLevel = Math.round(battery.level * 100);
      this.batteryStart = this.batteryLevel;
      this.batteryCharging = battery.charging;
      battery.addEventListener("levelchange", () => {
        this.batteryLevel = Math.round(battery.level * 100);
      });
      battery.addEventListener("chargingchange", () => {
        this.batteryCharging = battery.charging;
      });
    }).catch(() => {});
  }

  recordFrame(jsDurationMs, renderer) {
    const now = performance.now();
    const frameDelta = now - this.lastFrameTime;
    this.lastFrameTime = now;
    this.frameCount += 1;
    this.jsTimeAccum += jsDurationMs;

    if (now - this.lastSampleTime >= 1000) {
      const elapsedSec = (now - this.lastSampleTime) / 1000;
      const fps = Number((this.frameCount / elapsedSec).toFixed(1));
      const avgJsMs = Number((this.jsTimeAccum / Math.max(1, this.frameCount)).toFixed(2));
      const frameTimeMs = Number((1000 / Math.max(0.1, fps)).toFixed(1));
      const calls = renderer && renderer.info ? renderer.info.render.calls : 0;
      const triangles = renderer && renderer.info ? renderer.info.render.triangles : 0;
      const sessionSec = Math.round((now - this.startTime) / 1000);

      this.fpsHistory.push(fps);
      this.records.push({
        timestamp_s: sessionSec,
        mode: this.modeName,
        profile: this.config.profile,
        fps: fps,
        frame_time_ms: frameTimeMs,
        js_time_ms: avgJsMs,
        draw_calls: calls,
        triangles: triangles,
        battery_pct: this.batteryLevel !== null ? this.batteryLevel : "N/A",
        dpr: this.config.dpr
      });

      this.renderHud({
        sessionSec,
        fps,
        frameTimeMs,
        avgJsMs,
        calls,
        triangles
      });

      this.frameCount = 0;
      this.jsTimeAccum = 0;
      this.lastSampleTime = now;
    }
  }

  renderHud(m) {
    if (!this.hudElement) return;
    const batStr = this.batteryLevel !== null
      ? `${this.batteryLevel}% (расход: ${Math.max(0, this.batteryStart - this.batteryLevel)}%)`
      : "ручной замер";
    this.hudElement.innerHTML = [
      `Режим: ${this.modeName}`,
      `Время: ${m.sessionSec} с`,
      `FPS: ${m.fps} (${m.frameTimeMs} мс)`,
      `JS: ${m.avgJsMs} мс | DPR: ${this.config.dpr}`,
      `DrawCalls: ${m.calls} | Tris: ${m.triangles}`,
      `Батарея: ${batStr}`
    ].join("<br>");
  }

  exportCSV() {
    if (!this.records.length) return;
    const headers = Object.keys(this.records[0]);
    const rows = [headers.join(",")];
    this.records.forEach((r) => {
      rows.push(headers.map((h) => r[h]).join(","));
    });
    this.downloadFile(rows.join("\n"), `webar_${this.modeName}_${Date.now()}.csv`, "text/csv");
  }

  exportJSON() {
    const payload = {
      mode: this.modeName,
      config: this.config,
      userAgent: navigator.userAgent,
      records: this.records
    };
    this.downloadFile(JSON.stringify(payload, null, 2), `webar_${this.modeName}_${Date.now()}.json`, "application/json");
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

window.WebARTelemetry = WebARTelemetry;
