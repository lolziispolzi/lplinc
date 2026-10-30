/**
 * The sticky stack: each pinned layer recedes — scale 0.9, 55% shade — as the
 * next one comes over it. The transform lives on the inner wrapper, never on
 * the sticky element. Layers taller than the viewport stick by their bottom
 * edge, so nothing below the fold is covered before it is read.
 */
const RECEDE_SCALE = 0.9;
const RECEDE_SHADE = 0.55;

export const initStack = () => {
  const layers = [...document.querySelectorAll<HTMLElement>(".stack > .layer")];
  const pinned = layers
    .map((layer, i) => ({
      layer,
      inner: layer.querySelector<HTMLElement>(":scope > .inner")!,
      shade: layer.querySelector<HTMLElement>(":scope > .shade")!,
      next: layers[i + 1],
    }))
    .filter((p) => p.next && p.inner && p.shade);
  const phone = window.matchMedia("(max-width: 639px)");

  const pinTops = () => {
    for (const { layer } of pinned) {
      layer.style.top = `${Math.min(0, innerHeight - layer.offsetHeight)}px`;
    }
  };

  const apply = () => {
    const view = innerHeight || 1;
    const shrink = phone.matches ? 0 : 1 - RECEDE_SCALE;
    for (const { inner, shade, next } of pinned) {
      const p = Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / view));
      inner.style.transform = p > 0 && shrink > 0 ? `scale(${1 - shrink * p})` : "";
      inner.style.willChange = p > 0 && shrink > 0 ? "transform" : "";
      shade.style.opacity = `${RECEDE_SHADE * p}`;
      inner.style.visibility = p >= 1 ? "hidden" : "visible";
    }
  };

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      apply();
    });
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", () => {
    pinTops();
    schedule();
  });
  new ResizeObserver(() => {
    pinTops();
    schedule();
  }).observe(document.body);
  pinTops();
  apply();
};
