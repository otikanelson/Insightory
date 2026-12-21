import { useEffect, useRef, useState } from 'react';
import { stampText } from '../lib/dotfont';

/*
 * How Rotara runs a shelf, as three shelves side by side: the delivery as it arrived, the same
 * stock sorted by expiry, and the shelf after a sale. Every state is on screen at once, so nothing
 * depends on scrolling. When the strip comes into view, the middle shelf sorts itself and the
 * last one sells its front batch, once.
 */

type Batch = { id: string; name: string; qty: string; days: number };

const ARRIVED: Batch[] = [
  { id: 'milk', name: 'Evaporated milk', qty: '48 tins', days: 210 },
  { id: 'bread', name: 'Sliced bread', qty: '12 loaves', days: 3 },
  { id: 'noodles', name: 'Instant noodles', qty: '6 cartons', days: 95 },
  { id: 'yoghurt', name: 'Plain yoghurt', qty: '20 tubs', days: 6 },
];
const SORTED = [...ARRIVED].sort((a, b) => a.days - b.days);
const SOON = 7;

function left(days: number) {
  if (days <= 21) return `${days} days left`;
  if (days <= 60) return `${Math.round(days / 7)} weeks left`;
  return `${Math.round(days / 30)} months left`;
}

type Phase = 0 | 1 | 2; // 0: before, 1: sorted, 2: front batch sold

export default function ShelfStrip() {
  const root = useRef<HTMLDivElement>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [phase, setPhase] = useState<Phase>(0);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => setToday(new Date()), []);

  const play = () => {
    timers.current.forEach(clearTimeout);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase(2);
      return;
    }
    setPhase(0);
    timers.current = [window.setTimeout(() => setPhase(1), 500), window.setTimeout(() => setPhase(2), 2100)];
  };

  // Play once, the first time the middle shelf is on screen. (On phones the shelves are stacked,
  // so the strip as a whole is taller than the screen and can never be "mostly" visible.)
  useEffect(() => {
    const el = root.current?.querySelector('.panel:nth-child(2) .shelf');
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (run) play();
  }, [run]);

  const label = (b: Batch, opts: { soon?: boolean; tag?: 'first' | 'sold' } = {}) => (
    <>
      <span className="l-bar" />
      <span className="l-main">
        <span className="l-name">{b.name}</span>
        <span className="l-qty">{b.qty}</span>
      </span>
      <span className="l-exp">
        <span className="l-stamp">{today ? stampText(today, b.days) : 'EXP ·· ··· ··'}</span>
        <span className="l-days">{left(b.days)}</span>
      </span>
      {opts.tag === 'first' && <span className="l-tag first">Sell first</span>}
      {opts.tag === 'sold' && <span className="l-tag sold">Sold</span>}
    </>
  );

  return (
    <div className="strip" ref={root} style={{ visibility: today ? 'visible' : 'hidden' }}>
      <ol className="strip-panels">
        <li className="panel">
          <div className="panel-head">
            <span className="panel-n">1</span>
            <h3>Delivered</h3>
          </div>
          <p className="panel-text">Stock is scanned in as it comes off the van, each batch with its own expiry date.</p>
          <ul className="shelf" aria-label="Shelf in delivery order">
            {ARRIVED.map((b, i) => (
              <li key={b.id} className="lbl" style={{ ['--i' as string]: i }}>
                {label(b)}
              </li>
            ))}
          </ul>
        </li>

        <li className="panel">
          <div className="panel-head">
            <span className="panel-n">2</span>
            <h3>Sorted by date</h3>
          </div>
          <p className="panel-text">Rotara puts the batch that expires soonest at the front, and flags anything with a week or less left.</p>
          <ul className="shelf" aria-label="Shelf sorted by expiry, soonest first">
            {ARRIVED.map((b) => {
              const at = phase >= 1 ? SORTED.findIndex((s) => s.id === b.id) : ARRIVED.indexOf(b);
              const soon = phase >= 1 && b.days <= SOON;
              return (
                <li key={b.id} className="lbl" data-soon={soon} style={{ ['--i' as string]: at }}>
                  {label(b, { tag: phase >= 1 && at === 0 ? 'first' : undefined })}
                </li>
              );
            })}
          </ul>
        </li>

        <li className="panel">
          <div className="panel-head">
            <span className="panel-n">3</span>
            <h3>Sold from the front</h3>
          </div>
          <p className="panel-text">Every sale comes out of the front batch, so the bread goes before it goes stale.</p>
          <ul className="shelf" aria-label="Shelf after a sale: the bread is sold and the yoghurt is now at the front">
            {SORTED.map((b, i) => {
              const sold = b.id === 'bread';
              const at = phase === 2 ? (sold ? 0 : i - 1) : i;
              return (
                <li
                  key={b.id}
                  className={`lbl${sold && phase === 2 ? ' is-sold' : ''}`}
                  data-soon={b.days <= SOON}
                  style={{ ['--i' as string]: at }}
                >
                  {label(b, { tag: sold && phase === 2 ? 'sold' : undefined })}
                </li>
              );
            })}
            <li className="lbl-gap" data-show={phase === 2} style={{ ['--i' as string]: 3 }}>
              Space for the next delivery
            </li>
          </ul>
          <p className="receipt" data-show={phase === 2}>
            Sold: 1 loaf of sliced bread, from the front batch
          </p>
        </li>
      </ol>

      <div className="strip-foot">
        <div className="alert-card">
          <span className="alert-dot" aria-hidden="true" />
          <div>
            <p className="alert-title">Plain yoghurt: 6 days left</p>
            <p className="alert-text">20 tubs. Suggested discount: 20–30%.</p>
          </div>
        </div>
        <p className="strip-note">
          When a batch gets close to its date, Rotara also sends you an alert like this one, with a discount to help it sell.
        </p>
        <button type="button" className="replay" onClick={() => setRun((r) => r + 1)}>
          Play it again
        </button>
      </div>
    </div>
  );
}
