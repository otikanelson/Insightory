import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { expiryParts, textToDots } from '../lib/dotfont';

// The hero's expiry date, printed dot by dot as a print head sweeps across.
export default function DotStamp({ daysAhead = 3 }: { daysAhead?: number }) {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);

  const lines = useMemo(() => {
    if (!today) return ['EXP', '00 XXX', '0000'];
    const p = expiryParts(today, daysAhead);
    return ['EXP', `${p.day} ${p.month}`, `20${p.year}`];
  }, [today, daysAhead]);

  const { dots, width, height } = useMemo(() => textToDots(lines, 3), [lines]);
  // Every possible dot position, drawn faintly so the matrix shows through.
  const grid = useMemo(() => {
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < height; y++) {
      if (y % 10 >= 7) continue;
      for (let x = 0; x < width; x++) if (x % 6 !== 5) cells.push({ x, y });
    }
    return cells;
  }, [width, height]);

  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!today || !svg.current) return;
    const root = svg.current;
    const printed = root.querySelectorAll<SVGCircleElement>('.ink');
    const head = root.querySelector('.head');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const sweep = 1.6;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.35 });
      tl.fromTo(head, { x: -3, opacity: 1 }, { x: width + 2, duration: sweep, ease: 'none' }, 0);
      printed.forEach((dot) => {
        const x = Number(dot.dataset.x);
        tl.fromTo(
          dot,
          { opacity: 0, scale: 2.4, transformOrigin: 'center' },
          { opacity: 1, scale: 1, duration: 0.18, ease: 'power2.out' },
          ((x + 3) / (width + 5)) * sweep
        );
      });
      tl.to(head, { opacity: 0, duration: 0.25 });
    }, root);
    return () => ctx.revert();
  }, [today, width]);

  return (
    <figure className="dot-stamp" aria-label={lines.join(' ')}>
      <svg
        ref={svg}
        viewBox={`-1.5 -1.5 ${width + 3} ${height + 3}`}
        role="img"
        aria-hidden="true"
        style={{ visibility: today ? 'visible' : 'hidden' }}
      >
        {grid.map((c) => (
          <circle key={`g${c.x}-${c.y}`} cx={c.x} cy={c.y} r={0.36} className="cell" />
        ))}
        {dots.map((d) => (
          <circle key={`d${d.x}-${d.y}`} data-x={d.x} cx={d.x} cy={d.y} r={0.4} className="ink" />
        ))}
        <rect className="head" x={-0.6} y={-1.2} width={1.2} height={height + 2.4} rx={0.6} opacity={0} />
      </svg>
      <figcaption>Sliced bread, batch B-2291</figcaption>
    </figure>
  );
}
