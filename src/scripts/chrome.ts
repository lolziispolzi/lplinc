/** Shared page chrome: the theme toggle and the full-screen nav sheet. */
import type Lenis from "lenis";
import { CFG, Spring } from "./spring";

export const initTheme = () => {
  const buttons = document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]");
  const sync = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    buttons.forEach((b) => {
      b.setAttribute("aria-pressed", String(dark));
      const label = b.querySelector("[data-theme-label]");
      if (label) label.textContent = dark ? "light" : "dark";
    });
  };
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {}
      sync();
    }),
  );
  sync();
};


/** The full-screen nav sheet below xl — appended to <body>, never inside the masthead. */
export const initSheet = (chrome: { lenis: Lenis | null; closeSheet: (() => void) | null }) => {
  const burger = document.querySelector<HTMLButtonElement>("[data-burger]");
  const tpl = document.querySelector<HTMLTemplateElement>("#sheet-template");
  if (!burger || !tpl) return;
  let sheet: HTMLElement | null = null;
  let springs: Spring[] = [];

  const close = () => {
    if (!sheet) return;
    const el = sheet;
    sheet = null;
    burger.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("locked");
    chrome.lenis?.start();
    springs.forEach((s) => s.set(s.value));
    new Spring(1, CFG.SHEET, (v) => {
      el.style.opacity = `${v}`;
      if (v <= 0.01) el.remove();
    }).to(0);
    burger.focus();
  };
  chrome.closeSheet = close;

  const open = () => {
    if (sheet) return;
    sheet = (tpl.content.firstElementChild as HTMLElement).cloneNode(true) as HTMLElement;
    document.body.appendChild(sheet);
    burger.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("locked");
    chrome.lenis?.stop();
    const el = sheet;
    new Spring(0, CFG.SHEET, (v) => (el.style.opacity = `${v}`)).to(1);
    springs = [...el.querySelectorAll<HTMLElement>("[data-sheet-item]")].map((item, i) => {
      const s = new Spring(0, CFG.ITEM, (v) => {
        item.style.opacity = `${v}`;
        item.style.transform = `translateY(${(1 - v) * 0.75}rem)`;
      });
      return s.to(1, 120 + i * 55);
    });
    el.querySelectorAll("[data-sheet-close]").forEach((c) => c.addEventListener("click", close));
    el.querySelectorAll("[data-theme-toggle]").forEach((b) => b.remove());
    el.querySelector<HTMLElement>("[data-sheet-x]")?.focus();
  };

  burger.addEventListener("click", open);
  document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  window.matchMedia("(min-width: 1280px)").addEventListener("change", (m) => m.matches && close());
};

