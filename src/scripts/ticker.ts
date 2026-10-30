/**
 * One rAF loop for the whole page. Subscribers run only when
 * `time - last > framerate()`, so 0 runs every tick and `1000/60 - 2` gives
 * 60 on a 60Hz screen and every second tick at 120.
 */
type Sub = { cb: (time: number) => void; rate: () => number; last: number };

const subs = new Set<Sub>();
let raf = 0;

const loop = (time: number) => {
  for (const s of [...subs]) {
    if (time - s.last > s.rate()) {
      s.last = time;
      s.cb(time);
    }
  }
  raf = subs.size ? requestAnimationFrame(loop) : 0;
};

export const subscribe = (cb: (time: number) => void, rate: () => number = () => 0) => {
  const s: Sub = { cb, rate, last: -Infinity };
  subs.add(s);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    subs.delete(s);
    if (!subs.size && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
};

export const CAP_60 = 1000 / 60 - 2;

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Runs `cb` on the ticker only while `el` is in view — plus ten more frames
 * after it leaves, so whatever it draws can settle off-screen.
 */
export const loopInView = (el: Element, cb: (time: number) => void, rate?: () => number) => {
  let visible = false;
  let tail = 0;
  let off: (() => void) | null = null;
  const tick = (t: number) => {
    cb(t);
    if (!visible && --tail <= 0 && off) {
      off();
      off = null;
    }
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !off) off = subscribe(tick, rate);
    if (!visible) tail = 10;
  });
  io.observe(el);
  return () => {
    io.disconnect();
    off?.();
  };
};
