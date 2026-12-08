import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";

// Chart tokens: text inks, hairline grid, brand red for the single series
export const INK = { strong: "#111111", muted: "#6b6b6b", faint: "#a3a3a3" };
export const GRID = "#ececec";
export const BRAND = "#C40D2E";
export const STATUS = { good: "#0aac23", warning: "#fbb315", critical: "#dc3c3d" };

export const compactMoney = (v) => {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1)}M`;
  if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(n % 1e3 === 0 ? 0 : 1)}k`;
  return `$${Math.round(n)}`;
};

const niceMax = (max) => {
  if (max <= 0) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow * 4 >= max) * pow;
  return step * 4;
};

const shortDate = (iso, long = false) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, long
    ? { weekday: "short", day: "numeric", month: "long", year: "numeric" }
    : { day: "numeric", month: "short" });

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/**
 * Area chart over time for ONE measure, with crosshair + tooltip on hover and
 * arrow-key navigation on focus.
 */
export function TimeAreaChart({ data, valueKey, format, height = 280, label }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { top: 16, right: 12, bottom: 28, left: 52 };
  const w = Math.max(width - pad.left - pad.right, 10);
  const h = height - pad.top - pad.bottom;

  const values = data.map((d) => Number(d[valueKey]) || 0);
  const yMax = niceMax(Math.max(...values, 0));
  const x = (i) => (data.length <= 1 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v) => h - (v / yMax) * h;

  const linePath = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  const areaPath = `${linePath}L${x(values.length - 1)},${h}L${x(0)},${h}Z`;
  const ticks = [0, 1, 2, 3, 4].map((t) => (yMax / 4) * t);
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 90))));

  const pick = (clientX) => {
    const rect = ref.current.getBoundingClientRect();
    const px = clientX - rect.left - pad.left;
    const i = Math.round((px / w) * (data.length - 1));
    setHover(Math.min(Math.max(i, 0), data.length - 1));
  };

  const onKey = (e) => {
    if (e.key === "ArrowRight") setHover((i) => Math.min((i ?? -1) + 1, data.length - 1));
    if (e.key === "ArrowLeft") setHover((i) => Math.max((i ?? data.length) - 1, 0));
    if (e.key === "Escape") setHover(null);
  };

  const active = hover != null ? data[hover] : null;
  const tipLeft = hover != null ? pad.left + x(hover) : 0;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={label}
          tabIndex={0}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          onPointerMove={(e) => pick(e.clientX)}
          onPointerLeave={() => setHover(null)}
          className="outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20"
        >
          <defs>
            <linearGradient id={`fill-${valueKey}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={BRAND} stopOpacity="0.16" />
              <stop offset="100%" stopColor={BRAND} stopOpacity="0" />
            </linearGradient>
          </defs>
          <g transform={`translate(${pad.left},${pad.top})`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={0} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
                <text x={-10} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={INK.faint}>
                  {format(t, true)}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              i % labelEvery === 0 ? (
                <text key={d.date} x={x(i)} y={h + 20} textAnchor="middle" fontSize={11} fill={INK.faint}>
                  {shortDate(d.date)}
                </text>
              ) : null
            )}
            <motion.path
              key={`a-${valueKey}-${data.length}`}
              d={areaPath}
              fill={`url(#fill-${valueKey})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
            />
            <motion.path
              key={`l-${valueKey}-${data.length}`}
              d={linePath}
              fill="none"
              stroke={BRAND}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
            />
            {active && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={0} y2={h} stroke={INK.strong} strokeOpacity={0.25} strokeWidth={1} />
                <circle cx={x(hover)} cy={y(values[hover])} r={5} fill={BRAND} stroke="#fff" strokeWidth={2} />
              </g>
            )}
          </g>
        </svg>
      )}
      {active && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-[140px] bg-neutral-900 px-3 py-2 text-white shadow-xl"
          style={{
            left: tipLeft,
            transform: `translateX(${tipLeft > width - 160 ? "calc(-100% - 12px)" : "12px"})`,
          }}
        >
          <p className="text-base font-semibold tabular-nums">{format(values[hover])}</p>
          <p className="mt-0.5 flex items-center gap-2 text-[11px] text-white/60">
            <span className="inline-block h-0.5 w-3" style={{ background: BRAND }} />
            {label} · {shortDate(active.date, true)}
          </p>
        </div>
      )}
    </div>
  );
}

/** Tiny trend line for a KPI tile (no axes, no interaction). */
export function Sparkline({ values, color = BRAND, height = 36 }) {
  const [ref, width] = useWidth();
  const max = Math.max(...values, 0) || 1;
  const x = (i) => (values.length <= 1 ? width / 2 : (i / (values.length - 1)) * width);
  const y = (v) => height - 3 - (v / max) * (height - 6);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");

  return (
    <div ref={ref} className="w-full" style={{ height }} aria-hidden>
      {width > 0 && (
        <svg width={width} height={height}>
          <path d={`${d}L${width},${height}L0,${height}Z`} fill={color} fillOpacity={0.07} />
          <path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

/** Horizontal bar rows: label left, value right, bar below. Hover shows the exact value. */
export function BarList({ rows, format = (v) => v, color = INK.strong, empty = "No data yet." }) {
  const max = useMemo(() => Math.max(...rows.map((r) => r.value), 0) || 1, [rows]);
  if (!rows.length) return <p className="py-10 text-center text-sm text-neutral-400">{empty}</p>;

  return (
    <ul className="space-y-4">
      {rows.map((row, i) => (
        <li key={row.key} className="group" title={`${row.label}: ${format(row.value)}`}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2.5 text-neutral-700">
              {row.prefix}
              <span className="truncate">{row.label}</span>
            </span>
            <span className="shrink-0 tabular-nums text-neutral-900">{format(row.value)}</span>
          </div>
          <div className="h-1.5 w-full bg-neutral-100">
            <motion.div
              className="h-full rounded-r-[4px] transition-opacity group-hover:opacity-80"
              style={{ background: row.color ?? color }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 2 : 0)}%` }}
              transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** One bar split into parts with 2px gaps, plus a legend that names every part. */
export function SegmentedBar({ parts, format = (v) => v }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const [hover, setHover] = useState(null);

  return (
    <div>
      <div className="flex h-3 w-full gap-[2px]">
        {total === 0 ? (
          <div className="h-full w-full bg-neutral-100" />
        ) : (
          parts.filter((p) => p.value > 0).map((p, i, arr) => (
            <motion.div
              key={p.key}
              className={`h-full cursor-default ${i === 0 ? "rounded-l-[4px]" : ""} ${i === arr.length - 1 ? "rounded-r-[4px]" : ""}`}
              style={{ background: p.color, opacity: hover && hover !== p.key ? 0.35 : 1 }}
              initial={{ flexGrow: 0 }}
              animate={{ flexGrow: p.value }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              onPointerEnter={() => setHover(p.key)}
              onPointerLeave={() => setHover(null)}
              title={`${p.label}: ${format(p.value)}`}
            />
          ))
        )}
      </div>
      <ul className="mt-4 space-y-2.5">
        {parts.map((p) => (
          <li
            key={p.key}
            className="flex items-center justify-between text-sm"
            onPointerEnter={() => setHover(p.key)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="flex items-center gap-2.5 text-neutral-600">
              <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: p.color }} />
              {p.icon && <span aria-hidden className="text-xs">{p.icon}</span>}
              {p.label}
            </span>
            <span className="tabular-nums text-neutral-900">
              {format(p.value)}
              {total > 0 && <span className="ml-2 text-xs text-neutral-400">{Math.round((p.value / total) * 100)}%</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
