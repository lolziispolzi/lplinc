/**
 * Page behaviour: smooth scroll, the theme toggle, the mobile menu, scroll
 * reveals, the collage's parallax, the project tabs and the experience bar.
 */
import Lenis from "lenis";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ smoothWheel: true });
  const raf = (t: number) => {
    lenis!.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

// In-page links scroll smoothly and close the menu.
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href")!;
  const target = id === "#top" ? document.body : document.querySelector<HTMLElement>(id);
  if (!target) return;
  e.preventDefault();
  setMenu(false);
  if (lenis) lenis.scrollTo(target, { offset: id === "#top" ? 0 : -110, duration: 1.2 });
  else target.scrollIntoView();
});

// Theme toggle.
const themeButtons = document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]");
const syncTheme = () => {
  const dark = document.documentElement.dataset.theme === "dark";
  themeButtons.forEach((b) => b.setAttribute("aria-pressed", String(dark)));
};
themeButtons.forEach((b) =>
  b.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    syncTheme();
  }),
);
syncTheme();

// Mobile menu.
const menuBtn = document.querySelector<HTMLButtonElement>("[data-menu-btn]");
const menu = document.querySelector<HTMLElement>("[data-menu]");
function setMenu(open: boolean) {
  if (!menu || !menuBtn) return;
  menu.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
}
menuBtn?.addEventListener("click", () => setMenu(menu!.hidden));
document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
menu?.querySelectorAll("[data-menu-link]").forEach((l) => l.addEventListener("click", () => setMenu(false)));

// Scroll reveals.
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    }),
  { rootMargin: "0px 0px -8% 0px" },
);
document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

// Collage parallax: each tile drifts at its own rate around the viewport centre.
const drifting = [...document.querySelectorAll<HTMLElement>("[data-parallax]")];
if (drifting.length && !reduced) {
  let queued = false;
  const apply = () => {
    queued = false;
    if (innerWidth < 1024) return drifting.forEach((el) => (el.style.translate = ""));
    for (const el of drifting) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const off = r.top + r.height / 2 - innerHeight / 2;
      el.style.translate = `0 ${(-off * Number(el.dataset.parallax)).toFixed(1)}px`;
    }
  };
  addEventListener("scroll", () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(apply);
    }
  }, { passive: true });
  apply();
}

// Project tabs (arrow keys move between them, as a tablist should).
const tabs = [...document.querySelectorAll<HTMLButtonElement>("[data-tab]")];
const stage = document.querySelector<HTMLElement>("[data-stage]");
const select = (tab: HTMLButtonElement) => {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    const panel = document.querySelector<HTMLElement>(`[data-panel="${t.dataset.tab}"]`);
    if (panel) panel.hidden = !on;
  });
  if (stage && tab.dataset.bg) stage.style.background = tab.dataset.bg;
};
tabs.forEach((t, i) => {
  t.addEventListener("click", () => select(t));
  t.addEventListener("keydown", (e) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    next.focus();
    select(next);
  });
});

// Experience list: the gradient bar follows the active step.
document.querySelectorAll<HTMLElement>("[data-steps]").forEach((list) => {
  const bar = list.querySelector<HTMLElement>("[data-bar]");
  const steps = [...list.querySelectorAll<HTMLElement>(".step")];
  const activate = (s: HTMLElement) => {
    steps.forEach((x) => x.classList.toggle("active", x === s));
    if (bar) {
      bar.style.top = `${s.offsetTop}px`;
      bar.style.height = `${s.offsetHeight}px`;
    }
  };
  steps.forEach((s) => {
    s.addEventListener("mouseenter", () => activate(s));
    s.addEventListener("focus", () => activate(s));
  });
  const first = steps[0];
  if (first) {
    activate(first);
    addEventListener("resize", () => activate(list.querySelector<HTMLElement>(".step.active") ?? first));
  }
});
