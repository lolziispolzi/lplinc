import Lenis from "lenis";
import { subscribe, reducedMotion, loopInView } from "./ticker";
import { CFG, Spring } from "./spring";
import { initViewReveals } from "./reveal";
import { initHero } from "./hero";
import { initStack } from "./stack";
import { initWorkMap } from "./work-map";
import { initContours } from "./contours";
import { initJourney } from "./journey";
import { initTheme, initSheet } from "./chrome";

let lenis: Lenis | null = null;
const chrome = { lenis: null as Lenis | null, closeSheet: null as (() => void) | null };

const initScroll = () => {
  if (reducedMotion()) return;
  lenis = new Lenis({ smoothWheel: true });
  subscribe((time) => lenis!.raf(time), () => 0);
  chrome.lenis = lenis;
};

/**
 * Where an element sits in the document flow. A stuck sticky layer reports
 * the viewport's top as its own, so inside the stack the answer is the sum of
 * the layers before it — sticky never changes how much room a layer takes.
 */
const flowTop = (el: HTMLElement) => {
  if (el === document.body) return 0;
  const layer = el.closest<HTMLElement>(".stack > .layer");
  if (!layer) return el.getBoundingClientRect().top + scrollY;
  const stack = layer.parentElement!;
  let y = 0;
  for (const l of stack.children) {
    if (l === layer) break;
    y += (l as HTMLElement).offsetHeight;
  }
  let above = 0;
  for (let n: Element | null = stack.previousElementSibling; n; n = n.previousElementSibling) above += (n as HTMLElement).offsetHeight;
  return y + above;
};

/** In-page links go through Lenis so the jump is smooth and lands on the block. */
const initAnchors = () => {
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href")!;
    const target = id === "#top" ? document.body : document.querySelector<HTMLElement>(id);
    if (!target) return;
    e.preventDefault();
    chrome.closeSheet?.();
    const y = flowTop(target);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo(0, y);
    history.replaceState(null, "", id === "#top" ? location.pathname : id);
  });
};

/** The off-the-clock strip's dashed connectors crawl; the live item pulses. */
const initStrip = () => {
  const strip = document.querySelector<HTMLElement>("[data-strip]");
  if (!strip) return;
  const dashes = [...strip.querySelectorAll<SVGLineElement>("[data-dash]")];
  const pulse = strip.querySelector<HTMLElement>("[data-pulse]");
  if (reducedMotion()) return;
  loopInView(strip, (t) => {
    dashes.forEach((d) => d.setAttribute("stroke-dashoffset", `${-(t * 0.02) % 10}`));
    if (pulse) {
      const k = (t / 1600) % 1;
      pulse.style.transform = `scale(${1 + k * 1.6})`;
      pulse.style.opacity = `${(1 - k) * 0.6}`;
    }
  });
};

/** The sign-off monogram rides back into place as the page bottoms out. */
const initFooterFigure = () => {
  const fig = document.querySelector<HTMLElement>("[data-footer-figure]");
  if (!fig || reducedMotion()) return;
  let queued = false;
  const apply = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const left = Math.max(0, max - scrollY);
    const p = 1 - Math.min(1, left / (innerHeight * 0.8));
    fig.style.transform = `translateY(${(1 - p) * 40}%)`;
  };
  window.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(apply);
  }, { passive: true });
  apply();
};

const boot = () => {
  initTheme();
  initScroll();
  initAnchors();
  initSheet(chrome);
  initStack();
  initHero(() => {
    initViewReveals();
  });
  initWorkMap();
  initContours();
  initJourney();
  initStrip();
  initFooterFigure();
};

boot();
