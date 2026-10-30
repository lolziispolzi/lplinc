/**
 * Rolling contour lines on a 2D canvas, by marching squares — the same
 * four-sine field the hero's shader slices, drawn here for the journal and
 * the sign-off. `data-contours` names the colour token.
 */
import { loopInView, reducedMotion } from "./ticker";

const CELL = 16;
const LEVELS = [0.2, 0.35, 0.5, 0.65, 0.8];

const field = (x: number, y: number, t: number) => {
  let f = Math.sin(x * 1.0 + t * 0.6) * 0.5;
  f += Math.sin(y * 0.85 - t * 0.45) * 0.45;
  f += Math.sin((x + y) * 0.65 + t * 0.35) * 0.35;
  f += Math.sin((x - y) * 0.95 - t * 0.55) * 0.25;
  return f * 0.5 + 0.5;
};

const tokenColor = (token: string) => {
  const p = document.createElement("span");
  p.style.cssText = `position:absolute;visibility:hidden;color:var(${token})`;
  document.body.appendChild(p);
  const c = getComputedStyle(p).color;
  p.remove();
  return c;
};

export const initContours = () => {
  document.querySelectorAll<HTMLCanvasElement>("canvas[data-contours]").forEach((canvas) => {
    const host = canvas.parentElement!;
    const ctx = canvas.getContext("2d")!;
    const token = canvas.dataset.contours!;
    let stroke = tokenColor(token);
    let W = 1, H = 1, cols = 0, rows = 0, dpr = 1;
    let values = new Float32Array(0);

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = host.clientWidth;
      H = host.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      cols = Math.ceil(W / CELL) + 1;
      rows = Math.ceil(H / CELL) + 1;
      values = new Float32Array(cols * rows);
    };

    const draw = (time: number) => {
      const t = reducedMotion() ? 0 : time / 1000 * 0.35;
      const scale = 3.2 / Math.max(W, 1);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = i * CELL * scale * 1.6, y = j * CELL * scale * 1.6;
          const qx = x + Math.sin(y * 0.8 + t * 0.7) * 0.37;
          const qy = y + Math.cos(x * 0.7 - t * 0.6) * 0.37;
          values[j * cols + i] = field(qx * 2.4, qy * 2.4, t);
        }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const L of LEVELS) {
        for (let j = 0; j < rows - 1; j++)
          for (let i = 0; i < cols - 1; i++) {
            const a = values[j * cols + i], b = values[j * cols + i + 1];
            const c = values[(j + 1) * cols + i + 1], d = values[(j + 1) * cols + i];
            const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            const x = i * CELL, y = j * CELL;
            const lerp = (p: number, q: number) => (L - p) / (q - p || 1e-6);
            const top: [number, number] = [x + lerp(a, b) * CELL, y];
            const right: [number, number] = [x + CELL, y + lerp(b, c) * CELL];
            const bottom: [number, number] = [x + lerp(d, c) * CELL, y + CELL];
            const left: [number, number] = [x, y + lerp(a, d) * CELL];
            const seg = (p: [number, number], q: [number, number]) => {
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(q[0], q[1]);
            };
            switch (idx) {
              case 1: case 14: seg(left, bottom); break;
              case 2: case 13: seg(bottom, right); break;
              case 3: case 12: seg(left, right); break;
              case 4: case 11: seg(top, right); break;
              case 6: case 9: seg(top, bottom); break;
              case 7: case 8: seg(left, top); break;
              case 5: seg(left, top); seg(bottom, right); break;
              case 10: seg(top, right); seg(left, bottom); break;
            }
          }
      }
      ctx.stroke();
    };

    size();
    new ResizeObserver(size).observe(host);
    new MutationObserver(() => (stroke = tokenColor(token))).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    loopInView(host, draw, () => 1000 / 30 - 2);
  });
};
