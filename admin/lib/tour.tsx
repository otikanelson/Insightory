import { useRouter } from "next/router";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "./auth";

/*
 * The dashboard's guided tour. Elements it points at carry data-tour="<id>". It runs on the
 * overview page, starts by itself the first time an owner signs in, and can be taken again
 * from the menu under the owner's initials.
 */

export type TourStep = {
  /** The data-tour value of what to point at. Leave out for a card in the middle of the screen. */
  target?: string;
  title: string;
  body: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to your dashboard",
    body: "Everything your staff do in the Rotara app shows up here, as it happens. Here’s a quick look round. It takes about a minute.",
  },
  {
    target: "sold-today",
    title: "Today’s sales",
    body: "What the shop has taken today. Next to it: the last 7 days, this month, and what the stock on your shelves is worth.",
  },
  {
    target: "sales-chart",
    title: "Sales, day by day",
    body: "Point at a day to see its total. Analytics has the same chart for 7, 30 or 90 days.",
  },
  {
    target: "attention",
    title: "What needs you",
    body: "Batches past or close to their date, empty shelves, low stock and people waiting to join. Each line takes you straight there.",
  },
  {
    target: "nav-analytics",
    title: "Analytics",
    body: "Sales, best sellers, categories, the week ahead and expiry risk. Inside, this menu turns into that page’s sections and follows you as you scroll.",
  },
  {
    target: "nav-stock",
    title: "Stock",
    body: "Every product and batch. There, the menu filters the list: expiring, running low, out of stock, or one category.",
  },
  {
    target: "nav-team",
    title: "Your team",
    body: "Let people in when they use your shop code, add staff yourself, and choose what each person can do. Open someone to see what they’ve sold.",
  },
  {
    target: "nav-activity",
    title: "Activity",
    body: "Every sale, delivery, price change and sign-in, with who did it. Filter it by person or by kind of change.",
  },
  {
    target: "shop-code",
    title: "Your shop code",
    body: "New staff type this into the Rotara app to ask to join. You decide who gets in, under Team.",
  },
  {
    target: "user-menu",
    title: "That’s the tour",
    body: "You can take it again any time from this menu, which is also where you sign out.",
  },
];

const DONE_KEY = "rotara_admin_tour_done";

type TourState = { active: boolean; index: number; start: () => void; next: () => void; back: () => void; finish: () => void };
const TourContext = createContext<TourState>({ active: false, index: 0, start: () => {}, next: () => {}, back: () => {}, finish: () => {} });
export const useTour = () => useContext(TourContext);

export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user } = useAuth();
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);

  const start = useCallback(() => {
    setIndex(0);
    setActive(true);
    if (router.pathname !== "/") router.push("/");
  }, [router]);

  const finish = useCallback(() => {
    setActive(false);
    try {
      localStorage.setItem(DONE_KEY, "1");
    } catch {
      /* private browsing: it may show again next time */
    }
  }, []);

  const next = useCallback(() => {
    setIndex((i) => {
      if (i >= TOUR_STEPS.length - 1) {
        finish();
        return i;
      }
      return i + 1;
    });
  }, [finish]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // The first time an owner reaches the overview, start by itself.
  useEffect(() => {
    if (!user || router.pathname !== "/" || active) return;
    let seen = false;
    try {
      seen = !!localStorage.getItem(DONE_KEY);
    } catch {
      seen = true;
    }
    if (seen) return;
    const t = setTimeout(start, 1200);
    return () => clearTimeout(t);
  }, [user, router.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Leaving the overview mid-tour (e.g. by a sidebar link) ends it, without marking it done.
  useEffect(() => {
    if (active && router.pathname !== "/") setActive(false);
  }, [router.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return <TourContext.Provider value={{ active, index, start, next, back, finish }}>{children}</TourContext.Provider>;
}
