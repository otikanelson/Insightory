import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type Batch = { id: string; name: string; batch: string; qty: string; daysLeft: number };

// Listed in the order the stock arrived.
const ARRIVED: Batch[] = [
  { id: 'milk', name: 'Evaporated milk, 160g', batch: 'B-1187', qty: '48 tins', daysLeft: 210 },
  { id: 'bread', name: 'Sliced bread, 600g', batch: 'B-2291', qty: '12 loaves', daysLeft: 3 },
  { id: 'noodles', name: 'Instant noodles, 70g', batch: 'B-0934', qty: '6 cartons', daysLeft: 95 },
  { id: 'yoghurt', name: 'Plain yoghurt, 500ml', batch: 'B-3310', qty: '20 tubs', daysLeft: 6 },
  { id: 'paracetamol', name: 'Paracetamol 500mg', batch: 'B-0412', qty: '30 packs', daysLeft: 420 },
];
const BY_EXPIRY = [...ARRIVED].sort((a, b) => a.daysLeft - b.daysLeft);
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function stamp(today: Date, days: number) {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  const dd = String(d.getDate()).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `EXP ${dd} ${MONTHS[d.getMonth()]} ${yy}`;
}

function timeLeft(days: number) {
  if (days === 1) return '1 day left';
  if (days <= 14) return `${days} days left`;
  if (days <= 60) return `${Math.round(days / 7)} weeks left`;
  return `${Math.round(days / 30)} months left`;
}

export default function ShelfDemo() {
  const [sorted, setSorted] = useState(false);
  // Dates are worked out in the visitor's browser so they're always relative to today.
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);

  const items = sorted ? BY_EXPIRY : ARRIVED;
  const nodes = useRef(new Map<string, HTMLLIElement>());
  const before = useRef(new Map<string, number>());

  function toggle() {
    // Remember where each label is, so the move can be animated.
    nodes.current.forEach((el, id) => before.current.set(id, el.getBoundingClientRect().top));
    setSorted((s) => !s);
  }

  useLayoutEffect(() => {
    if (before.current.size === 0) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nodes.current.forEach((el, id) => {
      const prev = before.current.get(id);
      if (prev === undefined || reduce) return;
      const dy = prev - el.getBoundingClientRect().top;
      if (!dy) return;
      el.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }],
        { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
    });
    before.current.clear();
  }, [sorted]);

  return (
    <div className="shelf" aria-label="Example: five batches on a shelf">
      <div className="shelf-head">
        <p className="shelf-title">Front of the shelf</p>
        <button
          type="button"
          className="btn btn-quiet btn-small"
          aria-pressed={sorted}
          onClick={toggle}
        >
          {sorted ? 'Back to arrival order' : 'Sort by expiry'}
        </button>
      </div>

      <ul className="shelf-list" style={{ visibility: today ? 'visible' : 'hidden' }}>
        {items.map((b, i) => (
          <li
            key={b.id}
            className="label"
            data-soon={b.daysLeft <= 14}
            ref={(el) => {
              if (el) nodes.current.set(b.id, el);
              else nodes.current.delete(b.id);
            }}
          >
            <span className="label-bar" aria-hidden="true" />
            <div>
              <p className="label-name">{b.name}</p>
              <p className="label-meta">
                {b.batch}, {b.qty}
              </p>
            </div>
            <div className="label-exp">
              <p className="exp-stamp">{today ? stamp(today, b.daysLeft) : 'EXP 00 XXX 00'}</p>
              <p className="exp-days">{timeLeft(b.daysLeft)}</p>
            </div>
            {sorted && i === 0 && <span className="sell-first">Sell first</span>}
          </li>
        ))}
      </ul>

      <p className="shelf-caption" aria-live="polite">
        {sorted
          ? 'This is how Rotara lists your stock: soonest expiry at the front, so the bread and yoghurt go out before they spoil.'
          : 'This is the order the stock arrived in. The batch that expires first is buried second from the top.'}
      </p>
    </div>
  );
}