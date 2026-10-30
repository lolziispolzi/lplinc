/**
 * The journey timeline: a white progress thread down the rail, a square
 * marker that turns five times over the block, three parallax layers per
 * row, and years that assemble letter by letter then settle back to 40%.
 */
import { CFG, Spring } from "./spring";
import { onceInView, playSplit } from "./reveal";
import { reducedMotion } from "./ticker";

export const initJourney = () => {
  const section = document.querySelector<HTMLElement>("[data-journey]");
  if (!section) return;
  const thread = section.querySelector<HTMLElement>("[data-thread]");
  const marker = section.querySelector<HTMLElement>("[data-marker]");
  const rail = section.querySelector<HTMLElement>("[data-rail]");
  const rows = [...section.querySelectorAll<HTMLElement>("[data-row]")];
  const still = reducedMotion();

  rows.forEach((row) => {
    const year = row.querySelector<HTMLElement>("[data-year]");
    const plate = row.querySelector<HTMLElement>("[data-plate]");
    const copy = row.querySelector<HTMLElement>("[data-copy]");
    onceInView(
      row,
      () => {
        row.classList.add("in");
        if (copy) {
          const apply = (v: number) => {
            copy.style.opacity = `${v}`;
            copy.style.transform = v >= 1 ? "" : `translateY(${(1 - v) * 1.25}rem)`;
          };
          if (still) apply(1);
          else new Spring(0, CFG.COPY, apply).to(1, 160);
        }
        if (year)
          playSplit(year, 0, () => {
            if (still) return void (year.style.opacity = "0.4");
            new Spring(1, CFG.YEAR_SETTLE, (v) => (year.style.opacity = `${v}`)).to(0.4, 600);
          });
        plate?.classList.add("in");
      },
      "0% 0% -25% 0%",
    );
  });

  if (still) return;
  let queued = false;
  const apply = () => {
    queued = false;
    const r = (rail ?? section).getBoundingClientRect();
    const vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.5 - r.top) / Math.max(r.height, 1)));
    if (thread) thread.style.transform = `scaleY(${p})`;
    if (marker) marker.style.transform = `translate(-50%, -50%) translateY(${p * r.height}px) rotate(${p * 5 * 360}deg)`;
    for (const row of rows) {
      const b = row.getBoundingClientRect();
      if (b.bottom < -200 || b.top > vh + 200) continue;
      const off = (b.top + b.height / 2 - vh / 2) / vh; // -1…1 around the centre
      row.style.setProperty("--px", `${off}`);
    }
  };
  window.addEventListener(
    "scroll",
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(apply);
    },
    { passive: true },
  );
  apply();
};
