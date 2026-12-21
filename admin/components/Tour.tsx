import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TOUR_STEPS, useTour } from "@/lib/tour";

type Box = { top: number; left: number; width: number; height: number };

const PAD = 6;
const GAP = 14;
const CARD_W = 340;

/** The tour's overlay: the page dimmed except for what's being explained, and a card beside it. */
export function Tour() {
  const { active, index, next, back, finish } = useTour();
  const step = active ? TOUR_STEPS[index] : null;
  const [box, setBox] = useState<Box | null>(null);
  const [cardH, setCardH] = useState(200);
  const [view, setView] = useState({ w: 1280, h: 800 });
  const card = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  // Find the target, bring it into view, and follow it while the page scrolls or resizes.
  useEffect(() => {
    if (!step) return;
    let frame = 0;
    const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (el) el.scrollIntoView({ block: "center", inline: "center", behavior: reduce ? "auto" : "smooth" });
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setView({ w: window.innerWidth, h: window.innerHeight });
        if (!el || !el.isConnected) return setBox(null);
        const r = el.getBoundingClientRect();
        setBox(r.width && r.height ? { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 } : null);
      });
    };
    measure();
    const late = setTimeout(measure, 450); // after a smooth scroll settles
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(late);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useLayoutEffect(() => {
    if (card.current) setCardH(card.current.offsetHeight);
  }, [step, box]);

  // Keyboard: Esc ends the tour, arrows and Enter move through it.
  useEffect(() => {
    if (!step) return;
    nextBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, next, back, finish]);

  if (!step) return null;

  const last = index === TOUR_STEPS.length - 1;
  const width = Math.min(CARD_W, view.w - 32);

  // Beside the sidebar links (on wide screens), otherwise below the target, otherwise above, otherwise centred.
  let top = (view.h - cardH) / 2;
  let left = (view.w - width) / 2;
  let arrow: "up" | "down" | "left" | null = null;
  let arrowAt = 0;
  if (box) {
    const inSidebar = view.w > 900 && box.left + box.width < 270;
    if (inSidebar) {
      left = box.left + box.width + GAP;
      top = Math.max(64, Math.min(box.top + box.height / 2 - 40, view.h - cardH - 16));
      arrow = "left";
      arrowAt = box.top + box.height / 2 - top - 8;
    } else {
      const centre = box.left + box.width / 2;
      left = Math.max(16, Math.min(centre - width / 2, view.w - width - 16));
      if (box.top + box.height + GAP + cardH <= view.h - 12) {
        top = box.top + box.height + GAP;
        arrow = "up";
      } else if (box.top - GAP - cardH >= 12) {
        top = box.top - GAP - cardH;
        arrow = "down";
      }
      arrowAt = Math.max(18, Math.min(centre - left - 8, width - 34));
    }
  }

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
      {/* Clicks outside the card do nothing, so the page can't change under the tour. */}
      <div className={`tour-backdrop${box ? "" : " is-full"}`} />
      {box ? <div className="tour-hole" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} /> : null}
      <div className="tour-card" ref={card} style={{ top, left, width }} key={index}>
        {arrow ? (
          <span
            className={`tour-arrow ${arrow}`}
            style={arrow === "left" ? { top: Math.max(14, Math.min(arrowAt, cardH - 30)) } : { left: arrowAt }}
            aria-hidden="true"
          />
        ) : null}
        <div className="tour-count">
          {index + 1} of {TOUR_STEPS.length}
        </div>
        <h2 id="tour-title" className="tour-title">
          {step.title}
        </h2>
        <p id="tour-body" className="tour-body">
          {step.body}
        </p>
        <div className="tour-foot">
          {!last ? (
            <button className="tour-skip" onClick={finish}>
              Skip tour
            </button>
          ) : (
            <span />
          )}
          <div className="tour-buttons">
            {index > 0 ? (
              <button className="btn small" onClick={back}>
                Back
              </button>
            ) : null}
            <button className="btn small primary" ref={nextBtn} onClick={last ? finish : next}>
              {last ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
