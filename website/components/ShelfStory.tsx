import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { stampText } from '../lib/dotfont';

gsap.registerPlugin(ScrollTrigger);

type Batch = { id: string; name: string; batch: string; qty: string; days: number };

// The order the delivery arrives in. `days` = days until expiry on the first day.
const ARRIVED: Batch[] = [
  { id: 'milk', name: 'Evaporated milk, 160g', batch: 'B-1187', qty: '48 tins', days: 210 },
  { id: 'bread', name: 'Sliced bread, 600g', batch: 'B-2291', qty: '12 loaves', days: 11 },
  { id: 'noodles', name: 'Instant noodles, 70g', batch: 'B-0934', qty: '6 cartons', days: 95 },
  { id: 'yoghurt', name: 'Plain yoghurt, 500ml', batch: 'B-3310', qty: '20 tubs', days: 14 },
  { id: 'paracetamol', name: 'Paracetamol 500mg', batch: 'B-0412', qty: '30 packs', days: 420 },
];
const SORTED = [...ARRIVED].sort((a, b) => a.days - b.days).map((b) => b.id);
const DAYS_PASS = 8; // how far the clock runs in step 4
const SOON = 7; // days left at which a batch is flagged

const STEPS = [
  { title: 'A delivery comes in', text: 'Stock is scanned in as it arrives, in whatever order it came off the van.' },
  { title: 'Every batch gets its date', text: 'Each delivery is its own batch with its own expiry date, even for the same product.' },
  { title: 'Rotara moves the soonest to the front', text: 'The queue is always sorted first expired, first out. Nobody checks dates by hand.' },
  { title: 'Days pass, and it keeps watch', text: 'When a batch gets within a week of its date, it’s flagged and you get an alert with a suggested discount.' },
  { title: 'Staff sell from the front', text: 'A sale always comes out of the oldest batch first, so the bread goes before it goes stale.' },
];

function left(days: number) {
  if (days <= 1) return `${Math.max(days, 0)} day left`;
  if (days <= 21) return `${days} days left`;
  if (days <= 60) return `${Math.round(days / 7)} weeks left`;
  return `${Math.round(days / 30)} months left`;
}

const DAY_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

export default function ShelfStory() {
  const root = useRef<HTMLElement>(null);
  const [start, setStart] = useState<Date | null>(null);
  useEffect(() => setStart(new Date()), []);

  useEffect(() => {
    if (!start || !root.current) return;
    const el = root.current;
    const q = gsap.utils.selector(el);
    const labels = q('.s-label') as HTMLElement[];
    const byId = (id: string) => labels.find((l) => l.dataset.id === id)!;
    const steps = q('.story-step') as HTMLElement[];
    const todayEl = q('.today-date')[0] as HTMLElement;
    const daysEls = labels.map((l) => l.querySelector('.s-days') as HTMLElement);

    const setActive = (i: number) =>
      steps.forEach((s, k) => {
        s.classList.toggle('is-active', k === i);
        s.classList.toggle('is-done', k < i);
      });
    const setDay = (d: number) => {
      const now = new Date(start);
      now.setDate(now.getDate() + Math.round(d));
      todayEl.textContent = DAY_FMT.format(now);
      ARRIVED.forEach((b, i) => {
        const n = b.days - Math.round(d);
        daysEls[i].textContent = left(n);
        labels[i].dataset.soon = String(n <= SOON);
      });
    };

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const STEP_LABELS = ['s1', 's2', 's3', 's4', 's5'];
      const row = labels[0].offsetHeight + 10;
      const shelf = q('.s-shelf')[0] as HTMLElement;
      shelf.style.height = `${row * ARRIVED.length}px`;
      setDay(0);

      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        // Runs on every frame the animation moves, so the captions never lag behind it.
        onUpdate: () => {
          const t = tl.time();
          let i = 0;
          STEP_LABELS.forEach((name, k) => {
            if (t >= tl.labels[name] - 0.05) i = k;
          });
          setActive(i);
        },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: '+=3600',
          scrub: 0.6,
          pin: q('.story-pin')[0],
          anticipatePin: 1,
        },
      });

      // 1. Delivery: labels drop onto the shelf in arrival order
      tl.addLabel('s1');
      labels.forEach((l, i) => gsap.set(l, { y: i * row }));
      tl.from(labels, { y: -140, opacity: 0, rotate: () => gsap.utils.random(-6, 6), stagger: 0.12, duration: 0.6, ease: 'back.out(1.4)' });
      tl.to({}, { duration: 0.3 });

      // 2. Dates print onto every label
      tl.addLabel('s2');
      tl.fromTo(q('.s-ink'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', stagger: 0.12, duration: 0.5, ease: 'none' });
      tl.from(q('.s-days'), { opacity: 0, duration: 0.3, stagger: 0.08 }, '<0.3');
      tl.to({}, { duration: 0.3 });

      // 3. Sort: soonest expiry to the front
      tl.addLabel('s3');
      SORTED.forEach((id, i) => tl.to(byId(id), { y: i * row, duration: 0.9 }, 's3'));
      tl.fromTo(q('.front-tag'), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.3 }, 's3+=0.7');
      tl.to({}, { duration: 0.3 });

      // 4. Days pass; bread and yoghurt get flagged; an alert arrives
      tl.addLabel('s4');
      const clock = { d: 0 };
      tl.to(clock, { d: DAYS_PASS, duration: 1.4, ease: 'none', onUpdate: () => setDay(clock.d) });
      tl.fromTo(q('.s-alert'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(1.6)' }, '-=0.2');
      tl.to({}, { duration: 0.35 });

      // 5. Sell first: stamp lands, the front batch is sold, the rest move up
      tl.addLabel('s5');
      tl.fromTo(q('.s-sellfirst'), { opacity: 0, scale: 1.8, rotate: -14 }, { opacity: 1, scale: 1, rotate: -5, duration: 0.3, ease: 'back.out(2)' });
      tl.to(q('.s-alert'), { opacity: 0, y: 12, duration: 0.3 }, '<');
      tl.to({}, { duration: 0.25 });
      tl.fromTo(q('.s-sold'), { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.25 });
      tl.to(q('.s-sellfirst'), { opacity: 0, duration: 0.2 }, '<');
      tl.to(byId('bread'), { x: '-115%', opacity: 0, rotate: -4, duration: 0.6, ease: 'power2.in' }, '+=0.15');
      SORTED.slice(1).forEach((id, i) => tl.to(byId(id), { y: i * row, duration: 0.6 }, '>-0.45'));
      gsap.set(q('.s-gap'), { y: (ARRIVED.length - 1) * row });
      tl.fromTo(q('.s-gap'), { opacity: 0 }, { opacity: 1, duration: 0.3 });
      tl.to({}, { duration: 0.4 });

      return () => setDay(0);
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      // No scroll animation: show the sorted, flagged shelf and every step.
      const row = labels[0].offsetHeight + 10;
      (q('.s-shelf')[0] as HTMLElement).style.height = `${row * ARRIVED.length}px`;
      SORTED.forEach((id, i) => gsap.set(byId(id), { y: i * row }));
      setDay(DAYS_PASS);
      gsap.set([q('.front-tag'), q('.s-alert')], { opacity: 1 });
      steps.forEach((s) => s.classList.add('is-active'));
    });

    return () => mm.revert();
  }, [start]);

  return (
    <section className="story" ref={root} id="how-it-works" aria-labelledby="story-title">
      <div className="story-pin">
        <div className="wrap story-grid">
          <div className="story-copy">
            <h2 id="story-title">How Rotara runs a shelf</h2>
            <ol className="story-steps">
              {STEPS.map((s, i) => (
                <li className="story-step" key={s.title}>
                  <h3>
                    <span className="step-n">{i + 1}</span>
                    {s.title}
                  </h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="story-stage" aria-hidden="true" style={{ visibility: start ? 'visible' : 'hidden' }}>
            <div className="stage-bar">
              <span className="front-tag">Front of the queue</span>
              <span className="today">
                Today <b className="today-date">{start ? DAY_FMT.format(start) : ''}</b>
              </span>
            </div>
            <ul className="s-shelf">
              {ARRIVED.map((b) => (
                <li key={b.id} className="s-label" data-id={b.id} data-soon="false">
                  <span className="s-bar" />
                  <div className="s-main">
                    <p className="s-name">{b.name}</p>
                    <p className="s-meta">
                      {b.batch}, {b.qty}
                    </p>
                  </div>
                  <div className="s-exp">
                    <p className="s-stamp">
                      <span className="s-blank">EXP ·· ··· ··</span>
                      <span className="s-ink">{start ? stampText(start, b.days) : ''}</span>
                    </p>
                    <p className="s-days">{left(b.days)}</p>
                  </div>
                  {b.id === 'bread' && (
                    <>
                      <span className="s-sellfirst">Sell first</span>
                      <span className="s-sold">Sold</span>
                    </>
                  )}
                </li>
              ))}
              <li className="s-gap">Space for the next delivery</li>
            </ul>
            <div className="s-edge" />
            <div className="s-alert">
              <span className="s-alert-dot" />
              <div>
                <p className="s-alert-title">Sliced bread: 3 days left</p>
                <p className="s-alert-text">12 loaves in batch B-2291. Suggested discount: 30–50%.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
