/**
 * Page behaviour: smooth scroll, the theme toggle, the mobile menu and scroll reveals.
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
  if (lenis) lenis.scrollTo(target, { offset: id === "#top" ? 0 : -(document.querySelector<HTMLElement>(".head")?.offsetHeight ?? 96), duration: 1 });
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
