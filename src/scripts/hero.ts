import { HeroScene } from "./hero-scene";
import { CFG, Spring } from "./spring";
import { reducedMotion, subscribe } from "./ticker";
import { playHero } from "./reveal";

/**
 * The hero wrapper: sizes the scene to the section, feeds it the figure box,
 * the pointer and the frame budget, and runs the loading veil's three beats.
 */
export const initHero = (onHandover: () => void) => {
  const section = document.querySelector<HTMLElement>("[data-hero]");
  const canvas = document.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
  const box = document.querySelector<HTMLElement>("[data-hero-figure]");
  if (!section || !canvas || !box) return onHandover();

  const scene = new HeroScene(canvas);
  const veil = initVeil(() => {
    scene.beginRise();
    playHero();
    onHandover();
  });

  if (!scene.ok) {
    canvas.remove();
    veil.ready();
    return;
  }
  scene.onReady = () => veil.ready();

  const fit = () => {
    const s = section.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    scene.resize(section.clientWidth, section.clientHeight);
    scene.setBox(b.left - s.left, b.top - s.top, b.width, b.height);
    scene.bgRevealOpacity = window.matchMedia("(max-width: 1023px)").matches ? 0 : 1;
  };

  let lastWidth = 0;
  let pending = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const w = section.clientWidth;
      // Height-only changes on a coarse pointer are the iOS URL bar.
      if (w === lastWidth && scene.tier.coarsePointer) return;
      if (w !== lastWidth) bindPointer(scene.retune().pointerEnabled);
      lastWidth = w;
      fit();
    });
  });
  ro.observe(section);
  lastWidth = section.clientWidth;
  fit();

  const onMove = (e: PointerEvent) =>
    scene.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  let bound = false;
  const bindPointer = (on: boolean) => {
    if (on && !bound) window.addEventListener("pointermove", onMove, { passive: true });
    if (!on && bound) window.removeEventListener("pointermove", onMove);
    bound = on;
  };
  bindPointer(scene.tier.pointerEnabled);
  window.matchMedia("(hover: none) and (pointer: coarse)").addEventListener("change", () => {
    bindPointer(scene.retune().pointerEnabled);
    fit();
  });

  new MutationObserver(() => scene.recolor()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // The hero is sticky, so its rect never leaves; the scroll read is the gate.
  subscribe(
    (t) => {
      if (document.hidden || scrollY > innerHeight * 1.15) return;
      scene.update(t);
    },
    () => scene.tier.frameInterval,
  );
};

/** The loading veil. Progress is not measured: it creeps, then completes on ready. */
const initVeil = (handover: () => void) => {
  const veil = document.querySelector<HTMLElement>("[data-veil]");
  const fill = veil?.querySelector<HTMLElement>("[data-veil-fill]");
  const meter = veil?.querySelector<HTMLElement>("[data-veil-meter]");
  const content = veil?.querySelector<HTMLElement>("[data-veil-content]");
  const name = veil?.querySelector<HTMLElement>("[data-veil-name]");
  if (!veil || !fill || !meter || !content || !name) {
    return { ready: handover };
  }
  const progress = new Spring(0, CFG.WAITING, (v) => {
    fill.style.transform = `scaleY(${v})`;
    meter.style.transform = `scaleX(${v})`;
  });
  progress.to(0.7);
  new Spring(0, CFG.COPY, (v) => {
    name.style.opacity = `${v}`;
    name.style.transform = `translateY(${(1 - v) * 0.6}rem)`;
  }).to(1, 260);

  let done = false;
  return {
    ready() {
      if (done) return;
      done = true;
      veil.style.pointerEvents = "none";
      veil.setAttribute("aria-label", "Loaded");
      const fast = reducedMotion();
      progress.to(1, 0, CFG.READY);
      new Spring(1, CFG.CLEAR, (v) => {
        content.style.opacity = `${v}`;
        content.style.transform = `translateY(${(1 - v) * -0.75}rem)`;
        meter.parentElement!.style.opacity = `${v}`;
      }).to(0, fast ? 0 : 300);
      setTimeout(
        () => {
          handover();
          new Spring(1, CFG.VEIL, (v) => (veil.style.opacity = `${v}`)).to(0);
          const born = performance.now();
          const off = subscribe(() => {
            const rendered = Number(getComputedStyle(veil).opacity);
            if (rendered <= 0.004 || performance.now() - born > 3000) {
              off();
              veil.remove();
            }
          });
        },
        fast ? 0 : 300 + 430 + 240,
      );
    },
  };
};
