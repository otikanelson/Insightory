import { Ref, RefObject, useEffect, useRef } from "react";

/*
 * Where the tour points. Instead of fixed coordinates (which were only right on one phone), screens
 * tag the things the tour talks about, and the tour measures them where they actually are.
 *
 *   const target = useTourTarget("home.hero");
 *   <View {...target} style={...}>
 *
 * Tab bar buttons are pointed at with "tab:<index>" instead; see tabRect.
 */

export type Rect = { x: number; y: number; width: number; height: number };

/** Any native view: they can all report where they are on screen. */
type Measurable = { measureInWindow: (cb: (x: number, y: number, width: number, height: number) => void) => void };

type Scroller = { ref: RefObject<any>; y: { current: number } };
type Target = { ref: RefObject<Measurable | null>; scroller?: string };

const targets = new Map<string, Target>();
const scrollers = new Map<string, Scroller>();

/**
 * Spread on a ScrollView so the tour can scroll it to a target that's below the fold:
 *   <ScrollView {...useTourScroll("home")} ...>   (keep any onScroll of your own by calling it too)
 */
export function useTourScroll(id: string) {
  const ref = useRef<any>(null);
  const y = useRef(0);
  useEffect(() => {
    const entry = { ref, y };
    scrollers.set(id, entry);
    return () => {
      if (scrollers.get(id) === entry) scrollers.delete(id);
    };
  }, [id]);
  return {
    ref,
    scrollEventThrottle: 32,
    onScroll: (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      y.current = e.nativeEvent.contentOffset.y;
    },
  };
}

/** `scroller` is the useTourScroll id of the ScrollView the target sits in, if any. */
export function useTourTarget(id?: string, scroller?: string): { ref?: Ref<any>; collapsable?: boolean } {
  const ref = useRef<Measurable>(null);
  useEffect(() => {
    if (!id) return;
    const entry = { ref, scroller };
    targets.set(id, entry);
    return () => {
      if (targets.get(id) === entry) targets.delete(id);
    };
  }, [id, scroller]);
  // collapsable={false} keeps Android from flattening the view away, so it can be measured.
  return id ? { ref, collapsable: false } : {};
}

function measure(view: Measurable): Promise<Rect | null> {
  return new Promise((resolve) => {
    try {
      view.measureInWindow((x, y, width, height) =>
        resolve(width > 0 && height > 0 ? { x, y, width, height } : null)
      );
    } catch {
      resolve(null);
    }
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * The target's position on screen, or null if it isn't showing. If it's in a scrolling list and
 * out of view, the list is scrolled so it sits in the top part of the screen, then measured again.
 */
export async function measureTarget(id: string, screen: { height: number }): Promise<Rect | null> {
  const t = targets.get(id);
  const view = t?.ref.current;
  if (!view) return null;
  const r = await measure(view);
  if (!r) return null;
  const s = t?.scroller ? scrollers.get(t.scroller) : undefined;
  if (!s?.ref.current?.scrollTo) return r;
  // The list's own visible area (it usually starts below a header).
  const box = (await measure(s.ref.current)) ?? { x: 0, y: 0, width: 0, height: screen.height };
  const viewTop = box.y;
  const viewBottom = Math.min(box.y + box.height, screen.height - 90);
  if (r.y >= viewTop + 8 && r.y + r.height <= viewBottom) return r;
  s.ref.current.scrollTo({ y: Math.max(0, s.y.current + r.y - viewTop - 24), animated: true });
  await wait(450);
  return measure(view);
}

/**
 * A tab bar button's position. Both tab bars have 5 visible tabs of equal width and are
 * 68 points tall plus the bottom safe area (see the two _layout files).
 */
export function tabRect(index: number, screen: { width: number; height: number }, bottomInset: number, count = 5): Rect {
  const barHeight = 68 + bottomInset;
  const w = screen.width / count;
  return { x: index * w + 4, y: screen.height - barHeight + 4, width: w - 8, height: 60 };
}
