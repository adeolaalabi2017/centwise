import { useEffect, useRef } from 'preact/hooks';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';

export interface LineSeries {
  label: string;
  values: number[];
  color?: string;
  fill?: string;
}

function getThemeColors() {
  if (typeof document === 'undefined') {
    return {
      text: 'rgba(12, 36, 29, 0.72)',
      grid: 'rgba(12, 36, 29, 0.12)',
      accent: '#007a20',
      accent2: '#0C241D',
      accent3: '#88E34B',
      isDark: false,
    };
  }
  const s = getComputedStyle(document.documentElement);
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text: s.getPropertyValue('--ink-muted').trim() || 'rgba(12, 36, 29, 0.72)',
    grid: s.getPropertyValue('--border').trim() || 'rgba(12, 36, 29, 0.12)',
    accent: s.getPropertyValue('--accent').trim() || '#007a20',
    accent2: s.getPropertyValue('--accent-2').trim() || '#0C241D',
    accent3: s.getPropertyValue('--accent-3').trim() || '#88E34B',
    isDark,
  };
}

function fmtCompactDollar(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return `$${Math.round(v)}`;
}

export function LineChart({
  title,
  xLabels,
  series,
  height = 240,
  yFormat = fmtCompactDollar,
}: {
  title: string;
  xLabels: number[];
  series: LineSeries[];
  height?: number;
  yFormat?: (v: number) => string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || xLabels.length < 2 || series.length === 0) return;

    const palette = getThemeColors();
    const defaultColors = [palette.accent, palette.accent2, palette.accent3];

    const width = Math.max(240, Math.floor(el.getBoundingClientRect().width || 560));

    const data: uPlot.AlignedData = [xLabels, ...series.map((s) => s.values)];

    const opts: uPlot.Options = {
      width,
      height,
      scales: {
        x: { time: false },
      },
      axes: [
        {
          stroke: palette.text,
          grid: { stroke: palette.grid, width: 1 },
          ticks: { stroke: palette.grid, width: 1 },
          font: '600 12px Nunito, sans-serif',
        },
        {
          stroke: palette.text,
          grid: { stroke: palette.grid, width: 1 },
          ticks: { stroke: palette.grid, width: 1 },
          font: '600 12px Nunito, sans-serif',
          size: 62,
          values: (_u, splits) => splits.map((v) => yFormat(v)),
        },
      ],
      series: [
        {},
        ...series.map((s, idx) => ({
          label: s.label,
          stroke: s.color ?? defaultColors[idx % defaultColors.length],
          width: 2,
          fill: s.fill,
        })),
      ],
      legend: { show: true },
    };

    const plot = new uPlot(opts, data, el);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        if (w > 100) {
          plot.setSize({ width: w, height });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      plot.destroy();
    };
  }, [xLabels, series, height, yFormat]);

  if (xLabels.length < 2 || series.length === 0) return null;

  return (
    <div class="chart-block">
      <div class="chart-title">{title}</div>
      <div class="uplot-wrap" ref={containerRef} />
    </div>
  );
}

export function StackedAreaChart({
  title,
  xLabels,
  series,
  height = 250,
  yFormat = fmtCompactDollar,
}: {
  title: string;
  xLabels: number[];
  series: LineSeries[];
  height?: number;
  yFormat?: (v: number) => string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || xLabels.length < 2 || series.length === 0) return;

    const palette = getThemeColors();
    const strokes = palette.isDark
      ? ['#009929', '#88e34b', '#e6f5ea', '#56c271']
      : ['#0c241d', '#007a20', '#88e34b', '#3b7a57'];
    const fills = palette.isDark
      ? ['rgba(0, 153, 41, 0.35)', 'rgba(136, 227, 75, 0.28)', 'rgba(230, 245, 234, 0.2)', 'rgba(86, 194, 113, 0.25)']
      : ['rgba(12, 36, 29, 0.22)', 'rgba(0, 122, 32, 0.25)', 'rgba(136, 227, 75, 0.32)', 'rgba(59, 122, 87, 0.2)'];

    // Build cumulative arrays from bottom to top, keeping raw values for legend readouts.
    const cumulative: number[][] = [];
    for (let i = 0; i < series.length; i++) {
      const vals = series[i].values.map((v, idx) => {
        const clean = Number.isFinite(v) ? Math.max(0, v) : 0;
        return i === 0 ? clean : cumulative[i - 1][idx] + clean;
      });
      cumulative.push(vals);
    }

    const bands: uPlot.Band[] = [];
    for (let i = 1; i < cumulative.length; i++) {
      bands.push({
        series: [i + 1, i],
        fill: fills[i % fills.length],
      });
    }

    const width = Math.max(240, Math.floor(el.getBoundingClientRect().width || 560));
    const data: uPlot.AlignedData = [xLabels, ...cumulative];

    const opts: uPlot.Options = {
      width,
      height,
      scales: {
        x: { time: false },
      },
      bands,
      axes: [
        {
          stroke: palette.text,
          grid: { stroke: palette.grid, width: 1 },
          ticks: { stroke: palette.grid, width: 1 },
          font: '600 12px Nunito, sans-serif',
        },
        {
          stroke: palette.text,
          grid: { stroke: palette.grid, width: 1 },
          ticks: { stroke: palette.grid, width: 1 },
          font: '600 12px Nunito, sans-serif',
          size: 62,
          values: (_u, splits) => splits.map((v) => yFormat(v)),
        },
      ],
      series: [
        {},
        ...series.map((s, idx) => ({
          label: s.label,
          stroke: s.color ?? strokes[idx % strokes.length],
          width: 2,
          fill: idx === 0 ? fills[0] : undefined,
          value: (_u: uPlot, _v: number, _si: number, dataIdx: number | null) => {
            if (dataIdx === null || dataIdx < 0) return '--';
            const raw = s.values[dataIdx];
            return Number.isFinite(raw) ? yFormat(raw) : '--';
          },
        })),
      ],
      legend: { show: true },
    };

    const plot = new uPlot(opts, data, el);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        if (w > 100) {
          plot.setSize({ width: w, height });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      plot.destroy();
    };
  }, [xLabels, series, height, yFormat]);

  if (xLabels.length < 2 || series.length === 0) return null;

  return (
    <div class="chart-block">
      <div class="chart-title">{title}</div>
      <div class="uplot-wrap" ref={containerRef} />
    </div>
  );
}

export interface BreakdownItem {
  label: string;
  value: number;
  display: string;
  color?: string;
}

export function BarBreakdown({ title, items }: { title: string; items: BreakdownItem[] }) {
  const valid = items.filter((i) => Number.isFinite(i.value) && i.value > 0);
  const total = valid.reduce((s, i) => s + i.value, 0);
  if (valid.length === 0 || total <= 0) return null;

  const colors = ['var(--accent-2)', 'var(--accent)', 'var(--accent-3)', '#3b7a57', '#0f4c3a'];

  return (
    <div class="chart-block">
      <div class="chart-title">{title}</div>
      <div class="bar-breakdown">
        {valid.map((item, idx) => {
          const pct = Math.min(100, (item.value / total) * 100);
          return (
            <div class="bar-row" key={item.label}>
              <span>{item.label}</span>
              <div class="bar-track" aria-hidden="true">
                <div
                  class="bar-fill"
                  style={{ width: `${pct.toFixed(1)}%`, background: item.color ?? colors[idx % colors.length] }}
                />
              </div>
              <span class="bar-val">{item.display}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
