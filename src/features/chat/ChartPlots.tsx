// Adapted from the user-supplied velora-zydus-fe/prod, commit 50425bd.
import type { ComponentType } from "react";
import type { ChartBlock } from "./types";

export const chartColors = [
  "#B45F38", // Zyvelor copper
  "#d4873f", // amber
  "#8068a8", // violet
  "#c45c5c", // coral
  "#4f8ea3", // blue
  "#879b3e", // olive
  "#b8658c", // berry
  "#687d8b", // slate
];
const format = (value: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
const compact = (value: number) =>
  new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);

type Props = {
  block: ChartBlock;
  onHover: (value: string | null, target?: SVGElement) => void;
};

function mark(label: string, onHover: Props["onHover"]) {
  return {
    tabIndex: 0,
    "aria-label": label,
    onFocus: (event: React.FocusEvent<SVGElement>) => onHover(label, event.currentTarget),
    onBlur: () => onHover(null),
    onMouseEnter: (event: React.MouseEvent<SVGElement>) => onHover(label, event.currentTarget),
    onMouseMove: (event: React.MouseEvent<SVGElement>) => onHover(label, event.currentTarget),
    onMouseLeave: () => onHover(null),
  };
}

function ScatterPlot({ block, onHover }: Props) {
  const width = 760, height = 360, left = 75, right = 730, top = 20, bottom = 290;
  const xs = block.x_values ?? [];
  const paired = block.series.flatMap(s => s.values.flatMap((y, i) =>
    xs[i] == null || y == null ? [] : [{ x: xs[i]!, y }]));
  if (paired.length < 2) return null;
  const bounds = (values: number[]) => {
    const min = Math.min(...values), max = Math.max(...values);
    const padding = (max - min || Math.abs(max) || 1) * 0.08;
    return [min - padding, max + padding] as const;
  };
  const [minX, maxX] = bounds(paired.map(p => p.x));
  const [minY, maxY] = bounds(paired.map(p => p.y));
  const px = (x: number) => left + (x - minX) / (maxX - minX) * (right - left);
  const py = (y: number) => bottom - (y - minY) / (maxY - minY) * (bottom - top);
  const ticks = [0, 1, 2, 3, 4];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: 620 }}
      role="img" aria-label={block.title}>
      <desc>Scatter plot comparing two numeric measures. Use Table for exact values.</desc>
      {ticks.map(i => {
        const x = left + i / 4 * (right - left);
        const y = bottom - i / 4 * (bottom - top);
        return <g key={i} className="chart-tick">
          <line x1={left} x2={right} y1={y} y2={y} />
          <line x1={x} x2={x} y1={top} y2={bottom} />
          <text x={left - 12} y={y + 4} textAnchor="end">{compact(minY + i / 4 * (maxY - minY))}</text>
          <text x={x} y={bottom + 23} textAnchor="middle">{compact(minX + i / 4 * (maxX - minX))}</text>
        </g>;
      })}
      {block.series.map((series, si) => series.values.map((y, i) => {
        const x = xs[i];
        if (x == null || y == null) return null;
        const label = `${block.categories[i]} · ${block.x_label}: ${format(x)} · ${series.label}: ${format(y)}${block.unit ? ` ${block.unit}` : ""}`;
        return <circle key={`${si}-${i}`} cx={px(x)} cy={py(y)} r={5.5}
          fill={chartColors[si]} fillOpacity={0.8} stroke="#fffefa" strokeWidth={1}
          {...mark(label, onHover)} />;
      }))}
      <text className="chart-axis-label" x={(left + right) / 2} y={height - 11}
        textAnchor="middle">{block.x_label}</text>
      <text className="chart-axis-label" transform={`translate(19 ${(top + bottom) / 2}) rotate(-90)`}
        textAnchor="middle">{block.series.map(s => s.label).join(" / ")}{block.unit ? ` (${block.unit})` : ""}</text>
    </svg>
  );
}

function HistogramPlot({ block, onHover }: Props) {
  const count = block.categories.length;
  const width = Math.max(680, count * 54), height = 350;
  const left = 65, right = width - 20, top = 25, bottom = 280;
  const values = block.series[0].values;
  const max = Math.max(1, ...values.filter((v): v is number => v !== null));
  const band = (right - left) / count;
  return <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: width }}
    role="img" aria-label={block.title}>
    <desc>Histogram of ordered bins. Use Table for exact counts.</desc>
    {[0, 1, 2, 3, 4].map(i => {
      const y = bottom - i / 4 * (bottom - top);
      return <g key={i} className="chart-tick">
        <line x1={left} x2={right} y1={y} y2={y} />
        <text x={left - 10} y={y + 4} textAnchor="end">{compact(i / 4 * max)}</text>
      </g>;
    })}
    {block.categories.map((category, i) => {
      const value = values[i] ?? 0;
      const y = bottom - value / max * (bottom - top);
      const label = `${category} · ${block.series[0].label}: ${format(value)}${block.unit ? ` ${block.unit}` : ""}`;
      return <g key={i}>
        <rect x={left + i * band + 1} y={y} width={Math.max(1, band - 2)}
          height={bottom - y} fill={chartColors[0]} {...mark(label, onHover)} />
        {count <= 18 && <text className="chart-value-label" x={left + (i + 0.5) * band}
          y={Math.max(top + 12, y - 6)} textAnchor="middle">{compact(value)}</text>}
        <text className="chart-category" x={left + (i + 0.5) * band}
          y={bottom + 22} textAnchor="middle"><title>{category}</title>
          {category.length > 10 ? category.slice(0, 8) + "…" : category}</text>
      </g>;
    })}
    <text className="chart-axis-label" x={(left + right) / 2} y={height - 8}
      textAnchor="middle">{block.x_label}</text>
  </svg>;
}

function StackedPlot({ block, onHover }: Props) {
  const count = block.categories.length;
  const width = Math.max(680, count * 70), height = 360;
  const left = 65, right = width - 20, top = 25, bottom = 285;
  const totals = block.categories.map((_, i) =>
    block.series.reduce((total, series) => total + (series.values[i] ?? 0), 0));
  const max = Math.max(1, ...totals);
  const band = (right - left) / count;
  return <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: width }}
    role="img" aria-label={block.title}>
    <desc>Stacked bars show each series as part of its category total. Use Table for exact values.</desc>
    {[0, 1, 2, 3, 4].map(i => {
      const y = bottom - i / 4 * (bottom - top);
      return <g key={i} className="chart-tick">
        <line x1={left} x2={right} y1={y} y2={y} />
        <text x={left - 10} y={y + 4} textAnchor="end">{compact(i / 4 * max)}</text>
      </g>;
    })}
    {block.categories.map((category, i) => {
      let cumulative = 0;
      const x = left + i * band + band * 0.18;
      return <g key={i}>
        {block.series.map((series, si) => {
          const value = series.values[i] ?? 0;
          const y = bottom - (cumulative + value) / max * (bottom - top);
          cumulative += value;
          const label = `${category} · ${series.label}: ${format(value)}${block.unit ? ` ${block.unit}` : ""}`;
          return <rect key={si} x={x} y={y} width={band * 0.64}
            height={value / max * (bottom - top)} fill={chartColors[si]}
            {...mark(label, onHover)} />;
        })}
        {count <= 16 && <text className="chart-value-label" x={left + (i + 0.5) * band}
          y={Math.max(top + 12, bottom - totals[i] / max * (bottom - top) - 6)}
          textAnchor="middle">{compact(totals[i])}</text>}
        <text className="chart-category" x={left + (i + 0.5) * band}
          y={bottom + 22} textAnchor="middle"><title>{category}</title>
          {category.length > 12 ? category.slice(0, 10) + "…" : category}</text>
      </g>;
    })}
    <text className="chart-axis-label" x={(left + right) / 2} y={height - 8}
      textAnchor="middle">{block.x_label}</text>
  </svg>;
}

function RadarPlot({ block, onHover }: Props) {
  const width = 700, height = 410, cx = 350, cy = 195, radius = 140;
  const max = Math.max(1, ...block.series.flatMap(s => s.values.filter((v): v is number => v !== null)));
  const point = (i: number, value: number) => {
    const angle = -Math.PI / 2 + i * 2 * Math.PI / block.categories.length;
    return [cx + Math.cos(angle) * radius * value / max,
            cy + Math.sin(angle) * radius * value / max] as const;
  };
  const polygon = (values: number[]) => values.map((value, i) => point(i, value).join(",")).join(" ");
  return <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: 600 }}
    role="img" aria-label={block.title}>
    <desc>Radar chart comparing measures on the same scale. Use Table for exact values.</desc>
    {[0.25, 0.5, 0.75, 1].map(level =>
      <g key={level}>
        <polygon points={polygon(block.categories.map(() => max * level))}
          fill="none" stroke="#dce6e1" />
        <text className="chart-value-label" x={cx + 6} y={cy - radius * level - 4}>
          {compact(max * level)}
        </text>
      </g>)}
    {block.categories.map((category, i) => {
      const [x, y] = point(i, max);
      const [labelX, labelY] = point(i, max * 1.2);
      return <g key={i}>
        <line x1={cx} y1={cy} x2={x} y2={y} stroke="#dce6e1" />
        <text className="chart-category" x={labelX} y={labelY + 4}
          textAnchor={labelX < cx - 8 ? "end" : labelX > cx + 8 ? "start" : "middle"}>
          <title>{category}</title>{category.length > 16 ? category.slice(0, 14) + "…" : category}
        </text>
      </g>;
    })}
    {block.series.map((series, si) => <g key={si}>
      <polygon points={polygon(series.values.map(v => v ?? 0))}
        fill={chartColors[si]} fillOpacity={0.13} stroke={chartColors[si]} strokeWidth={2} />
      {series.values.map((value, i) => {
        if (value == null) return null;
        const [x, y] = point(i, value);
        const label = `${block.categories[i]} · ${series.label}: ${format(value)}${block.unit ? ` ${block.unit}` : ""}`;
        return <circle key={i} cx={x} cy={y} r={5} fill={chartColors[si]}
          stroke="#fffefa" strokeWidth={1} {...mark(label, onHover)} />;
      })}
    </g>)}
  </svg>;
}

const plotRenderers: Partial<Record<ChartBlock["chart_type"], ComponentType<Props>>> = {
  scatter: ScatterPlot,
  histogram: HistogramPlot,
  stacked_bar: StackedPlot,
  radar: RadarPlot,
};

export const hasChartPlot = (type: ChartBlock["chart_type"]) => type in plotRenderers;

export function ChartPlot(props: Props) {
  const Plot = plotRenderers[props.block.chart_type];
  return Plot ? <Plot {...props} /> : null;
}
