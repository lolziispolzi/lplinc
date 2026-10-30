import { CFG, Spring, type SpringConfig } from "./spring";
import { reducedMotion } from "./ticker";

/**
 * The text engine and the rise entrance. Markup carries the instructions:
 *
 *   data-rise="1.25rem"  a block that rises that far while fading in
 *   .split.words / .split.letters  pre-split units, each its own spring
 *   data-delay  ms before it starts (units add `i * data-stagger`)
 *   data-cfg    a spring name from CFG
 *   data-play   "hero" — waits for the loader's handover; "view" — plays on entering the viewport
 */
const cfgOf = (el: HTMLElement, fallback: SpringConfig): SpringConfig =>
  (CFG as Record<string, SpringConfig>)[el.dataset.cfg ?? ""] ?? fallback;

const num = (v: string | undefined, d = 0) => (v ? Number(v) : d);

export const rise = (el: HTMLElement, delayOffset = 0) => {
  const distance = el.dataset.rise || "0.75rem";
  const apply = (v: number) => {
    el.style.opacity = `${v}`;
    el.style.transform = v >= 1 ? "" : `translateY(calc(${distance} * ${1 - v}))`;
  };
  if (reducedMotion()) return apply(1);
  apply(0);
  new Spring(0, cfgOf(el, CFG.REVEAL), apply).to(1, num(el.dataset.delay) + delayOffset);
};

export const playSplit = (el: HTMLElement, delayOffset = 0, onSettled?: () => void) => {
  const units = [...el.querySelectorAll<HTMLElement>(".u")];
  const letters = el.classList.contains("letters");
  const y = letters ? 0.3 : 0.35;
  const stagger = num(el.dataset.stagger, letters ? 26 : 110);
  const delay = num(el.dataset.delay) + delayOffset;
  units.forEach((u, i) => {
    const apply = (v: number) => {
      u.style.opacity = `${v}`;
      u.style.transform = v >= 1 ? "" : `translateY(${(1 - v) * y}em)`;
    };
    if (reducedMotion()) return apply(1);
    apply(0);
    const s = new Spring(0, cfgOf(el, letters ? CFG.FIGURE : CFG.REVEAL), (v) => {
      apply(v);
      if (i === units.length - 1 && v >= 1) onSettled?.();
    });
    s.to(1, delay + i * stagger);
  });
  if (reducedMotion()) onSettled?.();
};

export const play = (el: HTMLElement, delayOffset = 0) =>
  el.classList.contains("split") ? playSplit(el, delayOffset) : rise(el, delayOffset);

export const onceInView = (el: Element, cb: () => void, rootMargin = "0% 0% -10% 0%") => {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      cb();
    },
    { rootMargin },
  );
  io.observe(el);
};

/** Wires every `data-play="view"` element on the page. */
export const initViewReveals = (root: ParentNode = document) => {
  root.querySelectorAll<HTMLElement>('[data-play="view"]').forEach((el) => {
    if (el.dataset.custom !== undefined) return;
    onceInView(el, () => play(el), el.dataset.margin ?? "0% 0% -10% 0%");
  });
};

export const playHero = (root: ParentNode = document) => {
  root.querySelectorAll<HTMLElement>('[data-play="hero"]').forEach((el) => play(el));
};
