import { subscribe } from "./ticker";

/**
 * react-spring's damped spring, reproduced: 1ms substeps up to a 64ms frame
 * cap, mass 1. A `{ duration }` config is a plain tween instead.
 */
export type SpringConfig =
  | { tension: number; friction: number }
  | { duration: number; easing?: (t: number) => number };

export const CFG = {
  REVEAL: { tension: 90, friction: 26 },
  ITEM: { tension: 170, friction: 24 },
  SHEET: { tension: 190, friction: 26 },
  FIGURE: { tension: 200, friction: 24 },
  TYPE: { tension: 210, friction: 24 },
  YEAR: { tension: 190, friction: 24 },
  COPY: { tension: 110, friction: 26 },
  NAME: { tension: 190, friction: 24 },
  VEIL: { tension: 70, friction: 24 },
  CLEAR: { tension: 140, friction: 26 },
  LABEL: { tension: 110, friction: 26 },
  WAITING: { tension: 10, friction: 30 },
  READY: { tension: 170, friction: 26 },
  YEAR_SETTLE: { tension: 32, friction: 26 },
} as const;

const active = new Set<Spring>();
let off: (() => void) | null = null;
let lastTime = 0;

const tick = (time: number) => {
  const dt = Math.min(64, lastTime ? time - lastTime : 16);
  lastTime = time;
  for (const s of [...active]) s.step(dt, time);
  if (!active.size && off) {
    off();
    off = null;
    lastTime = 0;
  }
};

export class Spring {
  value: number;
  velocity = 0;
  target: number;
  private startAt = 0;
  private tweenFrom = 0;
  private tweenElapsed = 0;

  constructor(
    value: number,
    public config: SpringConfig,
    public onChange: (v: number) => void,
    public precision = 0.001,
  ) {
    this.value = value;
    this.target = value;
  }

  to(target: number, delay = 0, config?: SpringConfig) {
    if (config) this.config = config;
    this.target = target;
    this.startAt = performance.now() + delay;
    this.tweenFrom = this.value;
    this.tweenElapsed = 0;
    active.add(this);
    if (!off) off = subscribe(tick);
    return this;
  }

  set(value: number) {
    this.value = this.target = value;
    this.velocity = 0;
    active.delete(this);
    this.onChange(value);
  }

  step(dt: number, now: number) {
    if (now < this.startAt) return;
    const c = this.config;
    if ("duration" in c) {
      this.tweenElapsed += dt;
      const t = Math.min(1, this.tweenElapsed / Math.max(c.duration, 1));
      const e = c.easing ? c.easing(t) : t;
      this.value = this.tweenFrom + (this.target - this.tweenFrom) * e;
      this.onChange(this.value);
      if (t >= 1) active.delete(this);
      return;
    }
    for (let i = 0; i < dt; i++) {
      const spring = -c.tension * 0.000001 * (this.value - this.target);
      const damping = -c.friction * 0.001 * this.velocity;
      this.velocity += spring + damping;
      this.value += this.velocity;
    }
    const resting =
      Math.abs(this.velocity) < this.precision / 10 &&
      Math.abs(this.target - this.value) < this.precision;
    if (resting) {
      this.value = this.target;
      this.velocity = 0;
      active.delete(this);
    }
    this.onChange(this.value);
  }
}
