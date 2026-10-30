/** Entry for the journal pages: theme toggle, menu, smooth scroll, reveals — no hero. */
import Lenis from "lenis";
import { subscribe, reducedMotion } from "./ticker";
import { initViewReveals } from "./reveal";
import { initContours } from "./contours";
import { initTheme, initSheet } from "./chrome";

const chrome = { lenis: null as Lenis | null, closeSheet: null as (() => void) | null };
if (!reducedMotion()) {
  chrome.lenis = new Lenis({ smoothWheel: true });
  subscribe((t) => chrome.lenis!.raf(t), () => 0);
}
initTheme();
initSheet(chrome);
initViewReveals();
initContours();
