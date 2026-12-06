import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';

export interface ChartPoint {
  label: string;
  value: number;
  timestamp?: string;
}

export interface MetricLineChartProps {
  title: string;
  unit?: string;
  data: ChartPoint[];
  color?: string;
  height?: number;
  loading?: boolean;
  emptyMessage?: string;
}

export const MetricLineChart: React.FC<MetricLineChartProps> = ({
  title,
  unit = '',
  data,
  color = 'var(--nc-primary)',
  height = 170,
  loading = false,
  emptyMessage = 'No telemetry samples recorded for this interval.',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const stats = useMemo(() => {
    if (data.length === 0) return { min: 0, max: 100, latest: 0, avg: 0 };
    const values = data.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const sum = values.reduce((a, b) => a + b, 0);
    return {
      min,
      max: max === min ? min + 1 : max,
      latest: values[values.length - 1],
      avg: sum / values.length,
    };
  }, [data]);

  const w = 520;
  const h = height;
  const padL = 36;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const coords = useMemo(() => {
    if (data.length === 0) return [];
    return data.map((d, i) => {
      const x =
        data.length === 1
          ? padL + innerW / 2
          : padL + (i / (data.length - 1)) * innerW;
      const ratio = (d.value - stats.min) / (stats.max - stats.min || 1);
      const y = padT + innerH - ratio * innerH;
      return { x, y, point: d };
    });
  }, [data, innerW, innerH, stats.min, stats.max]);

  const pathD = useMemo(() => {
    if (coords.length === 0) return '';
    return coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  }, [coords]);

  const areaD = useMemo(() => {
    if (coords.length < 2) return '';
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${pathD} L ${last.x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${first.x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
  }, [coords, pathD, innerH]);

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="p-4 rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
          <span className="text-[13px] font-semibold text-[var(--nc-text-primary)] truncate">
            {title}
          </span>
        </div>
        {data.length > 0 && (
          <div className="text-[12px] font-mono text-[var(--nc-text-secondary)] nc-tabular flex items-center gap-3 flex-shrink-0">
            <span>
              Now: <strong className="text-[var(--nc-text-primary)]">{stats.latest.toFixed(1)}{unit}</strong>
            </span>
            <span className="text-[var(--nc-text-muted)]">
              Avg: {stats.avg.toFixed(1)}{unit}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div
          style={{ height }}
          className="animate-pulse rounded-[6px] bg-[var(--nc-bg-secondary)]"
        />
      ) : data.length === 0 ? (
        <div
          style={{ height }}
          className="rounded-[6px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] flex items-center justify-center text-[12px] text-[var(--nc-text-muted)] px-4 text-center"
        >
          {emptyMessage}
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label={`${title} time series chart`}
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((t) => {
              const y = padT + t * innerH;
              const val = stats.max - t * (stats.max - stats.min);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    x2={w - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--nc-border-subtle)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--nc-text-muted)"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {areaD && <path d={areaD} fill={color} fillOpacity={0.12} />}
            <path d={pathD} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />

            {coords.map((c, idx) => (
              <g key={idx}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={hoverIdx === idx ? 4.5 : 2}
                  fill={color}
                  className="transition-all"
                />
                <rect
                  x={c.x - 10}
                  y={padT}
                  width={20}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              </g>
            ))}

            {/* X-axis endpoints */}
            <text
              x={padL}
              y={h - 4}
              fontSize="10"
              fill="var(--nc-text-muted)"
              fontFamily="JetBrains Mono, monospace"
            >
              {data[0]?.label}
            </text>
            <text
              x={w - padR}
              y={h - 4}
              textAnchor="end"
              fontSize="10"
              fill="var(--nc-text-muted)"
              fontFamily="JetBrains Mono, monospace"
            >
              {data[data.length - 1]?.label}
            </text>
          </svg>

          {hovered && (
            <div
              className="pointer-events-none absolute top-2 right-2 px-2.5 py-1.5 rounded-[6px] bg-[var(--nc-bg-elevated)] border border-[var(--nc-border)] text-[11px] font-mono text-[var(--nc-text-primary)] nc-tabular"
              style={{ boxShadow: 'var(--nc-shadow-dropdown)' }}
            >
              <div>{hovered.point.timestamp || hovered.point.label}</div>
              <div className="font-semibold" style={{ color }}>
                {hovered.point.value.toFixed(2)} {unit}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export interface StackedStateSegment {
  label: string;
  count: number;
  color: string;
}

export const StackedStateBar: React.FC<{
  title: string;
  segments: StackedStateSegment[];
}> = ({ title, segments }) => {
  const total = segments.reduce((acc, s) => acc + s.count, 0);

  return (
    <div className="p-4 rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] space-y-3">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-semibold text-[var(--nc-text-primary)]">{title}</span>
        <span className="font-mono text-[12px] text-[var(--nc-text-muted)] nc-tabular">
          Total: {total}
        </span>
      </div>

      <div className="h-3 w-full rounded-full bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] overflow-hidden flex">
        {total === 0 ? (
          <div className="w-full h-full bg-[var(--nc-bg-secondary)]" />
        ) : (
          segments.map((seg) =>
            seg.count > 0 ? (
              <div
                key={seg.label}
                title={`${seg.label}: ${seg.count}`}
                style={{
                  width: `${(seg.count / total) * 100}%`,
                  backgroundColor: seg.color,
                }}
                className="h-full transition-all"
              />
            ) : null
          )
        )}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] nc-tabular">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-[var(--nc-text-secondary)]">{seg.label}:</span>
            <span className="font-mono font-semibold text-[var(--nc-text-primary)]">
              {seg.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface CorrelatedEntityStep {
  label: string;
  value: string;
  onClick?: () => void;
}

export const CorrelatedTraceBar: React.FC<{
  title?: string;
  steps: CorrelatedEntityStep[];
}> = ({ title = 'Correlated Troubleshooting Path', steps }) => (
  <div className="p-3.5 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] flex flex-wrap items-center gap-2 text-[12px]">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nc-text-muted)] mr-1">
      {title}:
    </span>
    {steps.map((s, idx) => (
      <React.Fragment key={`${s.label}-${idx}`}>
        {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[var(--nc-text-muted)]" />}
        {s.onClick ? (
          <button
            type="button"
            onClick={s.onClick}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] hover:border-[var(--nc-primary)] text-[var(--nc-text-primary)] transition-colors cursor-pointer"
          >
            <span className="text-[var(--nc-text-muted)]">{s.label}:</span>
            <span className="font-mono font-medium text-[var(--nc-primary)]">{s.value}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border-subtle)] text-[var(--nc-text-primary)]">
            <span className="text-[var(--nc-text-muted)]">{s.label}:</span>
            <span className="font-mono">{s.value}</span>
          </span>
        )}
      </React.Fragment>
    ))}
  </div>
);
