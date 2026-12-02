(function () {
  if (document.body.classList.contains("ar-body")) return;
  if (window.matchMedia("(pointer: coarse)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.id = "cursor-trail-canvas";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  const points = [];
  const maxAge = 420;
  let width = 0;
  let height = 0;
  let pointerX = -100;
  let pointerY = -100;
  let active = false;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  resize();

  window.addEventListener("mousemove", (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    active = true;
    points.push({ x: pointerX, y: pointerY, time: performance.now() });
  });

  window.addEventListener("mouseleave", () => {
    active = false;
  });

  function render(now) {
    ctx.clearRect(0, 0, width, height);

    while (points.length && now - points[0].time > maxAge) {
      points.shift();
    }

    if (points.length > 1) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(255, 255, 255, 0.65)";
      ctx.shadowBlur = 8;

      for (let i = 1; i < points.length; i++) {
        const p0 = points[i - 1];
        const p1 = points[i];
        const life = 1 - (now - p1.time) / maxAge;
        if (life <= 0) continue;

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(life * 0.85).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.6, life * 2.4);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    if (active) {
      ctx.beginPath();
      ctx.arc(pointerX, pointerY, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.fill();
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();