import { useMemo, useState } from 'react';
import { ChartLineUp } from '@phosphor-icons/react';

export interface ChartShortPoint {
  id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  publishedAt: string;
}

interface PerformanceTrendChartProps {
  shorts: ChartShortPoint[];
}

/**
 * Accessible SVG dual-series performance chart (Views solid + Engagement % dashed)
 * rendered when >= 4 data points are available, with keyboard-focusable points.
 */
export default function PerformanceTrendChart({ shorts }: PerformanceTrendChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const points = useMemo(() => {
    const ordered = [...shorts].slice(0, 10).reverse();
    return ordered.map((s) => ({
      id: s.id,
      title: s.title,
      views: s.views || 0,
      engagement: s.views ? ((s.likes + s.comments) / s.views) * 100 : 0,
      date: s.publishedAt
        ? new Date(s.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : '',
    }));
  }, [shorts]);

  if (points.length < 4) return null;

  const width = 760;
  const height = 210;
  const padX = 48;
  const padY = 26;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const maxViews = Math.max(...points.map((p) => p.views), 1);
  const maxEng = Math.max(...points.map((p) => p.engagement), 1);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / Math.max(points.length - 1, 1)) * plotW;
    const yViews = padY + plotH - (p.views / maxViews) * plotH;
    const yEng = padY + plotH - (p.engagement / maxEng) * plotH;
    return { ...p, x, yViews, yEng };
  });

  const viewsPath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yViews.toFixed(1)}`)
    .join(' ');

  const areaPath = `${viewsPath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

  const engPath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yEng.toFixed(1)}`)
    .join(' ');

  const highlighted = activeIndex !== null ? coords[activeIndex] : coords[coords.length - 1];

  return (
    <section className="glass-panel p-6 flex flex-col gap-4" aria-label="Shorts views and engagement trend chart">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ChartLineUp size={20} weight="regular" className="text-emerald-400" aria-hidden="true" />
          <h3 className="text-base font-bold text-slate-50">Performance Trend (Recent {points.length} Shorts)</h3>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-2">
            <span className="w-5 h-0.5 bg-emerald-400 inline-block" aria-hidden="true" />
            Views (Solid)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-5 h-0.5 border-t-2 border-dashed border-sky-400 inline-block" aria-hidden="true" />
            Engagement % (Dashed)
          </span>
        </div>
      </div>

      {/* Live readout bar for hovered or keyboard-focused point */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 text-xs">
        <span className="font-semibold text-slate-100 truncate max-w-md" title={highlighted.title}>
          {highlighted.date ? `${highlighted.date} · ` : ''}{highlighted.title}
        </span>
        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span className="text-emerald-300 font-semibold">
            {highlighted.views.toLocaleString()} views
          </span>
          <span className="text-sky-300 font-semibold">
            {highlighted.engagement.toFixed(1)}% engagement
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[560px] h-52 select-none"
          role="img"
          aria-label={`Line chart comparing views and engagement percentage across ${points.length} Shorts`}
        >
          <defs>
            <linearGradient id="viewsAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22C55E" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#22C55E" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
            const y = padY + plotH * (1 - t);
            return (
              <g key={i}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="1"
                />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="10"
                  fontFamily="Fira Code, monospace"
                >
                  {Math.round(maxViews * t) >= 1000
                    ? `${((maxViews * t) / 1000).toFixed(0)}k`
                    : Math.round(maxViews * t)}
                </text>
              </g>
            );
          })}

          {/* Views Area + Solid Line */}
          <path d={areaPath} fill="url(#viewsAreaFill)" />
          <path d={viewsPath} fill="none" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Engagement Dashed Line */}
          <path
            d={engPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Data Nodes (Mouse + Keyboard Focusable) */}
          {coords.map((c, idx) => {
            const isActive = activeIndex === idx;
            return (
              <g
                key={c.id}
                tabIndex={0}
                role="button"
                aria-label={`${c.title}: ${c.views.toLocaleString()} views, ${c.engagement.toFixed(1)} percent engagement`}
                className="cursor-pointer outline-none focus:outline-none"
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
              >
                <line
                  x1={c.x}
                  y1={padY}
                  x2={c.x}
                  y2={padY + plotH}
                  stroke={isActive ? 'rgba(248, 250, 252, 0.3)' : 'transparent'}
                  strokeWidth="1"
                />
                <circle
                  cx={c.x}
                  cy={c.yViews}
                  r={isActive ? 6 : 4}
                  fill="#22C55E"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <circle
                  cx={c.x}
                  cy={c.yEng}
                  r={isActive ? 5 : 3.5}
                  fill="#38BDF8"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <text
                  x={c.x}
                  y={height - 4}
                  textAnchor="middle"
                  fill={isActive ? '#F8FAFC' : '#94A3B8'}
                  fontSize="10"
                  fontFamily="Fira Code, monospace"
                >
                  {c.date || `#${idx + 1}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
