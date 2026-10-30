/**
 * The work block's instrument-panel map: a halftone landmass, crawling dashed
 * axes, a hub with three rings and a slow ping, a filled circuit ribbon — and
 * a cyan trace that laps it once in six seconds when the block arrives,
 * braking through the corners and lighting a marker per project. After the
 * lap the cursor becomes a reticle over the lattice. The chequered seam at
 * the top of the block burns off as it scrolls in.
 */
import { loopInView, reducedMotion } from "./ticker";

const LAP_MS = 6000;
const LATTICE = 12;
const SEAM_CELL = 22;
const SEAM_ROWS = 7;

/** The circuit, in the map's unit square. Closed. */
const TRACK = [
  [0.12, 0.8], [0.34, 0.81], [0.58, 0.82], [0.8, 0.8], [0.9, 0.72], [0.88, 0.6],
  [0.76, 0.55], [0.72, 0.46], [0.82, 0.36], [0.86, 0.24], [0.78, 0.14], [0.62, 0.12],
  [0.52, 0.2], [0.5, 0.34], [0.4, 0.4], [0.26, 0.34], [0.14, 0.4], [0.08, 0.56], [0.07, 0.7],
];
/** Where along the lap (0–1) each marker sits: the flag, then the three projects. */
const MARKERS = [0, 0.3, 0.56, 0.8];

const color = (token: string) => {
  const p = document.createElement("span");
  p.style.cssText = `position:absolute;visibility:hidden;color:var(${token})`;
  document.body.appendChild(p);
  const c = getComputedStyle(p).color;
  p.remove();
  return c;
};

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number) =>
  vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;

const catmull = (pts: number[][], steps: number) => {
  const out: [number, number][] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
};

export const initWorkMap = () => {
  const section = document.querySelector<HTMLElement>("[data-work]");
  const canvas = section?.querySelector<HTMLCanvasElement>("[data-work-canvas]");
  if (!section || !canvas) return;
  const ctx = canvas.getContext("2d")!;
  const still = reducedMotion();

  let W = 1, H = 1, dpr = 1;
  let rect = { x: 0, y: 0, w: 1, h: 1 };
  let pts: [number, number][] = [];
  let times: number[] = [];
  let staticLayer: HTMLCanvasElement | null = null;
  let palette: Record<string, string> = {};
  let lapStart: number | null = null;
  let pointer: { x: number; y: number } | null = null;
  let reticle = 0;
  let highlight = -1;

  const build = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = section.clientWidth;
    H = section.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const wide = W >= 1024;
    rect = wide
      ? { x: W * 0.36, y: H * 0.1, w: W * 0.6, h: H * 0.82 }
      : { x: W * 0.04, y: H * 0.06, w: W * 0.92, h: Math.min(H * 0.5, W * 0.8) };
    palette = {
      dot: color("--map-dot"),
      grid: color("--map-grid"),
      ghost: color("--map-grid-ghost"),
      mark: color("--map-mark"),
      accent: color("--accent"),
      seam: color("--background"),
      ribbon: color("--raw-color-ink-800"),
    };

    // The lap: sampled spline, then a per-sample speed that brakes into corners.
    pts = catmull(TRACK, 40).map(([x, y]) => [rect.x + x * rect.w, rect.y + y * rect.h]);
    const n = pts.length;
    const base = pts.map((_, i) => {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      const h1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const h2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
      let d = Math.abs(h2 - h1);
      if (d > Math.PI) d = Math.PI * 2 - d;
      return 1 - 0.7 * Math.min(1, d * 14);
    });
    // Braking: the speed at a sample is capped by the slowest corner just ahead.
    const speed = base.map((_, i) => {
      let s = 1;
      for (let k = 0; k < 18; k++) s = Math.min(s, base[(i + k) % n] + k * 0.03);
      return Math.max(0.25, s);
    });
    times = [0];
    for (let i = 1; i <= n; i++) {
      const a = pts[i - 1], b = pts[i % n];
      times.push(times[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]) / speed[i - 1]);
    }
    const total = times[n];
    times = times.map((t) => (t / total) * LAP_MS);

    // Everything that does not move, painted once.
    staticLayer = document.createElement("canvas");
    staticLayer.width = canvas.width;
    staticLayer.height = canvas.height;
    const s = staticLayer.getContext("2d")!;
    s.scale(dpr, dpr);
    s.fillStyle = palette.dot;
    for (let y = LATTICE / 2; y < H; y += LATTICE) {
      for (let x = LATTICE / 2; x < W; x += LATTICE) {
        const f = fbm(x * 0.0042 + 3.1, y * 0.0042 + 7.7);
        const inMap = x > rect.x - 40 && x < rect.x + rect.w + 40 && y > rect.y - 40 && y < rect.y + rect.h + 40;
        if (f < 0.44 || !inMap) continue;
        const r = Math.min(LATTICE * 0.2, (f - 0.44) * LATTICE * 0.7 + 0.6);
        s.globalAlpha = 0.55;
        s.beginPath();
        s.arc(x, y, r, 0, Math.PI * 2);
        s.fill();
      }
    }
    s.globalAlpha = 1;
    // The ribbon: the track's own filled band, under the trace.
    s.lineJoin = "round";
    s.lineCap = "round";
    s.strokeStyle = palette.ribbon;
    s.lineWidth = 14;
    s.beginPath();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    s.stroke();
    s.strokeStyle = palette.grid;
    s.lineWidth = 1;
    s.setLineDash([2, 5]);
    s.stroke();
    s.setLineDash([]);
  };

  const hub = () => [rect.x + rect.w * 0.5, rect.y + rect.h * 0.5] as const;

  const indexAt = (ms: number) => {
    let lo = 0, hi = times.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (times[mid] < ms) lo = mid + 1;
      else hi = mid;
    }
    return Math.min(lo, pts.length);
  };

  const drawSeam = () => {
    const r = section.getBoundingClientRect();
    // 0 while the block's top is at the viewport's foot, 1 once it reaches the top.
    const p = Math.min(1, Math.max(0, 1 - r.top / innerHeight));
    if (p >= 1) return;
    ctx.fillStyle = palette.seam;
    const cols = Math.ceil(W / SEAM_CELL);
    for (let row = 0; row < SEAM_ROWS; row++) {
      for (let c = 0; c < cols; c++) {
        const solid = row < 2;
        const chequer = (row + c) % 2 === 0;
        const sparse = row >= 5 ? hash(row, c) > 0.55 : true;
        if (!solid && !(chequer && sparse)) continue;
        const th = (1 - row / SEAM_ROWS) * 0.75 + hash(c, row) * 0.25;
        if (p * 1.15 > th) continue;
        ctx.fillRect(c * SEAM_CELL, row * SEAM_CELL, SEAM_CELL, SEAM_CELL);
      }
    }
  };

  const draw = (time: number) => {
    if (!staticLayer || !staticLayer.width || !staticLayer.height) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(staticLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = still ? 0 : time;
    const [hx, hy] = hub();

    // Dashed axes that crawl.
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.lineDashOffset = -t * 0.012;
    ctx.beginPath();
    ctx.moveTo(rect.x - 20, hy);
    ctx.lineTo(rect.x + rect.w + 20, hy);
    ctx.moveTo(hx, rect.y - 20);
    ctx.lineTo(hx, rect.y + rect.h + 20);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hub: three rings and a slow ping.
    [
      [rect.h * 0.08, palette.grid],
      [rect.h * 0.18, palette.ghost],
      [rect.h * 0.3, palette.ghost],
    ].forEach(([r, c]) => {
      ctx.strokeStyle = c as string;
      ctx.beginPath();
      ctx.arc(hx, hy, r as number, 0, Math.PI * 2);
      ctx.stroke();
    });
    const ping = ((t / 3200) % 1 + 1) % 1;
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = (1 - ping) * 0.35;
    ctx.beginPath();
    ctx.arc(hx, hy, rect.h * (0.04 + ping * 0.28), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.mark;
    ctx.fillRect(hx - 2, hy - 2, 4, 4);

    // The trace.
    const elapsed = lapStart === null ? 0 : still ? LAP_MS : time - lapStart;
    const lapDone = elapsed >= LAP_MS;
    const head = lapStart === null ? 0 : lapDone ? pts.length : indexAt(elapsed);
    if (head > 1) {
      const path = () => {
        ctx.beginPath();
        for (let i = 0; i < head; i++) {
          const [x, y] = pts[i % pts.length];
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        if (lapDone) ctx.closePath();
      };
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = palette.accent;
      if (!lapDone) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.shadowColor = palette.accent;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.6;
        path();
        ctx.stroke();
        ctx.restore();
      }
      ctx.lineWidth = 2.5;
      path();
      ctx.stroke();
      if (!lapDone) {
        // The white filament at the hot head.
        const tail = Math.max(0, head - 14);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = tail; i < head; i++) {
          const [x, y] = pts[i];
          i === tail ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
        const [x, y] = pts[head - 1];
        ctx.fillStyle = "#fff";
        ctx.shadowColor = palette.accent;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Markers: the chequered flag, then one per project.
    MARKERS.forEach((m, k) => {
      const i = Math.floor(m * pts.length);
      const [x, y] = pts[i];
      const lit = lapStart !== null && (lapDone || head > i);
      if (k === 0) {
        const s = 4;
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 3; c++) {
            ctx.fillStyle = (r + c) % 2 ? palette.dot : palette.mark;
            ctx.fillRect(x - 6 + c * s, y - 16 + r * s, s, s);
          }
        ctx.fillStyle = palette.mark;
        ctx.fillRect(x - 6, y - 16, 1, 18);
        return;
      }
      const hot = highlight === k - 1;
      ctx.strokeStyle = lit ? palette.accent : palette.grid;
      ctx.fillStyle = lit ? palette.accent : palette.ribbon;
      ctx.lineWidth = 1;
      const size = hot ? 9 : 6;
      ctx.beginPath();
      ctx.rect(x - size, y - size, size * 2, size * 2);
      ctx.fill();
      ctx.stroke();
      if (hot) {
        ctx.strokeStyle = palette.accent;
        ctx.strokeRect(x - size - 5, y - size - 5, size * 2 + 10, size * 2 + 10);
      }
      ctx.fillStyle = lit ? palette.mark : palette.dot;
      ctx.font = '500 11px "Space Grotesk", sans-serif';
      ctx.fillText(`0${k}`, x + size + 6, y - size - 2);
    });

    // Reticle: arms along the cursor's own lattice row and column.
    const want = lapDone && pointer ? 1 : 0;
    reticle += (want - reticle) * 0.15;
    if (reticle > 0.01 && pointer) {
      const cx = Math.floor(pointer.x / LATTICE) * LATTICE + LATTICE / 2;
      const cy = Math.floor(pointer.y / LATTICE) * LATTICE + LATTICE / 2;
      const arm = 14 * reticle;
      ctx.fillStyle = palette.mark;
      for (let k = -Math.ceil(arm); k <= Math.ceil(arm); k++) {
        const fade = Math.max(0, 1 - Math.abs(k) / (arm + 1));
        ctx.globalAlpha = fade * reticle * 0.9;
        ctx.beginPath();
        ctx.arc(cx + k * LATTICE, cy, 1.4, 0, Math.PI * 2);
        ctx.arc(cx, cy + k * LATTICE, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = reticle;
      for (let r = -2; r <= 2; r++)
        for (let c = -2; c <= 2; c++) {
          if ((r + c) % 2) continue;
          ctx.fillStyle = r === 0 && c === 0 ? palette.accent : palette.mark;
          ctx.fillRect(cx + c * LATTICE - 3, cy + r * LATTICE - 3, 6, 6);
        }
      ctx.globalAlpha = 1;
    }

    drawSeam();
  };

  build();
  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(build);
  }).observe(section);
  new MutationObserver(build).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting && lapStart === null) {
        lapStart = performance.now();
        io.disconnect();
      }
    },
    { threshold: 0.35 },
  );
  io.observe(section);

  section.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = section.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  section.addEventListener("pointerleave", () => (pointer = null));
  section.querySelectorAll<HTMLElement>("[data-project]").forEach((card, i) => {
    card.addEventListener("pointerenter", () => (highlight = i));
    card.addEventListener("pointerleave", () => (highlight = -1));
  });

  loopInView(section, draw);
};
