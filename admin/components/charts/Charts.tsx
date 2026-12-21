import { useEffect, useMemo, useRef, useState } from "react";

/** The element's width in CSS pixels, so charts draw at their real size and text never scales. */
function useWidth(fallback = 760) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/*
 * Small SVG charts, drawn to one spec: thin marks with 4px rounded data-ends on the baseline,
 * a recessive grid, one hue for magnitude, a hover tooltip on every mark, and a screen-reader
 * table with the same numbers.
 */

type Point = { label: string; value: number; sub?: string };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * pow;
}

/** Columns over time (e.g. revenue per day). `format` renders values for axis and tooltip. */
export function ColumnChart({
  data,
  format,
  axisFormat,
  height = 220,
  highlightLast = true,
  ariaLabel,
  secondary,
}: {
  data: Point[];
  format: (n: number) => string;
  axisFormat?: (n: number) => string;
  height?: number;
  highlightLast?: boolean;
  ariaLabel: string;
  /** Indexes drawn in the lighter "expected" step instead of the main colour. */
  secondary?: Set<number>;
}) {
  const [wrap, W] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const H = height;
  const pad = { top: 12, right: 8, bottom: 26, left: 52 };
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const slot = innerW / Math.max(data.length, 1);
  const barW = Math.max(4, Math.min(28, slot * 0.6));
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const every = Math.ceil(data.length / Math.max(2, Math.floor(innerW / 64)));
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;

  const bar = (i: number, v: number) => {
    const x = pad.left + slot * i + (slot - barW) / 2;
    const top = y(v);
    const h = Math.max(pad.top + innerH - top, v > 0 ? 3 : 0);
    const r = Math.min(4, barW / 2, h);
    // Rounded top, square on the baseline.
    const yTop = pad.top + innerH - h;
    return `M${x},${pad.top + innerH} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + barW - r} Q${x + barW},${yTop} ${x + barW},${yTop + r} V${pad.top + innerH} Z`;
  };

  const tip = hover !== null ? data[hover] : null;
  // In px from the .chart box (which has 20px side and 8px top padding).
  const tipX = hover !== null ? 20 + pad.left + slot * hover + slot / 2 : 0;
  const tipY = hover !== null ? 8 + y(data[hover].value) : 0;

  return (
    <div className="chart" ref={wrap}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} onMouseLeave={() => setHover(null)}>
        <g className="axis">
          {ticks.map((t, i) => (
            <g key={i}>
              {i > 0 ? <line className="gridline" x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} /> : null}
              <text x={pad.left - 10} y={y(t) + 4} textAnchor="end">
                {(axisFormat || format)(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) =>
            (i % every === 0 && data.length - 1 - i >= Math.max(1, every * 0.75)) || i === data.length - 1 ? (
              <text key={i} x={pad.left + slot * i + slot / 2} y={H - 6} textAnchor="middle">
                {d.label}
              </text>
            ) : null
          )}
        </g>
        <line className="baseline" x1={pad.left} x2={W - pad.right} y1={pad.top + innerH} y2={pad.top + innerH} />
        {data.map((d, i) => {
          const isLast = highlightLast && i === data.length - 1;
          const isSecondary = secondary?.has(i);
          const fill = isSecondary ? "var(--series-2)" : "var(--series-1)";
          const dim = hover !== null && hover !== i;
          return (
            <g key={i}>
              <path d={bar(i, d.value)} fill={fill} opacity={dim ? 0.45 : isLast || !highlightLast || isSecondary ? 1 : 0.78} />
              {/* Hit target: the whole column, taller and wider than the mark. */}
              <rect
                x={pad.left + slot * i}
                y={pad.top}
                width={slot}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${d.label}: ${format(d.value)}`}
              />
            </g>
          );
        })}
      </svg>
      {tip ? (
        <div className="tooltip" style={{ left: tipX, top: tipY }}>
          <div className="tt-label">{tip.sub || tip.label}</div>
          <div className="tt-value">{format(tip.value)}</div>
        </div>
      ) : null}
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th>{d.sub || d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Ranked horizontal bars with the value at the end (e.g. sales by category). */
export function BarList({
  data,
  format,
  ariaLabel,
  max: maxRows = 8,
}: {
  data: Point[];
  format: (n: number) => string;
  ariaLabel: string;
  max?: number;
}) {
  const rows = useMemo(() => [...data].sort((a, b) => b.value - a.value), [data]);
  // Folding a single row into "1 more" hides it for nothing, so show it instead.
  const limit = rows.length === maxRows + 1 ? rows.length : maxRows;
  const shown = rows.slice(0, limit);
  const rest = rows.slice(limit);
  const restTotal = rest.reduce((s, r) => s + r.value, 0);
  const all = rest.length ? [...shown, { label: `${rest.length} more`, value: restTotal }] : shown;
  const top = Math.max(...all.map((r) => r.value), 1);
  return (
    <div className="barlist" role="list" aria-label={ariaLabel}>
      {all.map((r) => (
        <div className="barlist-row" role="listitem" key={r.label} title={r.sub}>
          <span className="name">{r.label}</span>
          <span className="track" aria-hidden="true">
            <span className="fill" style={{ width: `${(r.value / top) * 100}%`, display: "block" }} />
          </span>
          <span className="val">{format(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

/** A tiny trend line for table rows and tiles. */
export function Sparkline({ values, width = 96, height = 28 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const step = width / (values.length - 1);
  const d = values.map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)},${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`).join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={d} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
