// Adapted from the user-supplied velora-zydus-fe/prod, commit 50425bd.
import { useId, useRef, useState } from "react";
import { BookOpen } from "../../components/icons";
import { Button } from "../../components/ui";
import type { ChartBlock, Evidence } from "./types";
import { ChartPlot, chartColors as colors, hasChartPlot } from "./ChartPlots";
import "./DataChart.css";

const number = (v: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v);
const tick = (v: number) =>
  new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);

export function DataChart({
  block,
  evidence,
  onEvidence,
}: {
  block: ChartBlock;
  evidence: Evidence[];
  onEvidence: (e: Evidence) => void;
}) {
  const id = useId();
  const [table, setTable] = useState(block.chart_type === "table");
  const [hover, setHover] = useState<{ text: string; x: number; y: number; below: boolean } | null>(null);
  const chartScroll = useRef<HTMLDivElement>(null);
  const showHover = (text: string | null, target?: SVGElement) => {
    if (!text || !target || !chartScroll.current) { setHover(null); return; }
    const bounds = chartScroll.current.closest(".data-chart")!.getBoundingClientRect();
    const mark = target.getBoundingClientRect();
    const x = Math.max(130, Math.min(bounds.width - 130, mark.left - bounds.left + mark.width / 2));
    const y = mark.top - bounds.top;
    setHover({ text, x, y: y < 54 ? y + mark.height + 12 : y - 8, below: y < 54 });
  };
  const source = evidence.find((e) => e.id === block.evidence_id);
  const series = block.series.slice(0, 4);
  const values = series
    .flatMap((s) => s.values)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (!values.length || !block.categories.length) return null;
  const horizontal = block.chart_type === "horizontal_bar";
  const line = block.chart_type === "line";
  const expanded = hasChartPlot(block.chart_type);
  const min = Math.min(0, ...values),
    max = Math.max(0, ...values);
  const span = max - min || 1;
  const magnitude = 10 ** Math.floor(Math.log10(span / 5));
  const step =
    [1, 2, 5, 10].find((v) => v * magnitude >= span / 5)! * magnitude;
  const low = Math.floor(min / step) * step,
    high = Math.ceil((max || (min === 0 ? 1 : 0)) / step) * step;
  const ticks = Array.from(
    { length: Math.round((high - low) / step) + 1 },
    (_, i) => low + i * step,
  );
  const width = horizontal
    ? 760
    : Math.max(680, block.categories.length * (series.length > 1 ? 100 : 70));
  const height = horizontal
    ? Math.max(340, block.categories.length * (series.length * 18 + 18) + 80)
    : 360;
  const left = horizontal ? 180 : 70,
    right = width - 25,
    top = 25,
    bottom = height - (horizontal ? 55 : 85);
  const band =
    (horizontal ? bottom - top : right - left) / block.categories.length;
  const scale = (v: number) =>
    horizontal
      ? left + ((v - low) / (high - low)) * (right - left)
      : bottom - ((v - low) / (high - low)) * (bottom - top);
  const zero = scale(0);
  const tooltip = (category: string, label: string, value: number) =>
    `${category} · ${label}: ${number(value)}${block.unit ? ` ${block.unit}` : ""}`;
  return (
    <section className="data-chart" aria-labelledby={id}>
      <header className="data-chart-header">
        <div>
          <h3 id={id}>{block.title}</h3>
          {block.unit && <p>{block.unit}</p>}
        </div>
        {block.chart_type !== "table" && (
          <div className="chart-view-switch" aria-label="Display format">
            <Button variant="ghost" size="sm" aria-pressed={!table} onClick={() => setTable(false)}>
              Chart
            </Button>
            <Button variant="ghost" size="sm" aria-pressed={table} onClick={() => setTable(true)}>
              Table
            </Button>
          </div>
        )}
      </header>
      {!table && (
        <>
          <div className="chart-legend">
            {series.map((s, i) => (
              <span key={i}>
                <i style={{ background: colors[i] }} />
                {s.label}
              </span>
            ))}
          </div>
          <div
            className="chart-scroll"
            ref={chartScroll}
            tabIndex={0}
            aria-label="Chart. Scroll horizontally for additional data."
          >
            {expanded ? <ChartPlot block={block} onHover={showHover} /> : <svg
              viewBox={`0 0 ${width} ${height}`}
              style={{ minWidth: width }}
              role="img"
              aria-label={`${block.title}, ${block.unit}`}
            >
              <desc>
                Values share a zero-based axis. Use Table for exact values.
                Missing observations are not plotted.
              </desc>
              {ticks.map((v, i) => (
                <g key={i} className="chart-tick">
                  <line
                    x1={horizontal ? scale(v) : left}
                    x2={horizontal ? scale(v) : right}
                    y1={horizontal ? top : scale(v)}
                    y2={horizontal ? bottom : scale(v)}
                  />
                  <text
                    x={horizontal ? scale(v) : left - 12}
                    y={horizontal ? bottom + 24 : scale(v) + 4}
                    textAnchor={horizontal ? "middle" : "end"}
                  >
                    {tick(v)}
                  </text>
                </g>
              ))}
              <line
                className="chart-baseline"
                x1={horizontal ? zero : left}
                x2={horizontal ? zero : right}
                y1={horizontal ? top : zero}
                y2={horizontal ? bottom : zero}
              />
              {block.categories.map((label, i) => (
                <text
                  key={i}
                  className="chart-category"
                  x={horizontal ? left - 12 : left + band * (i + 0.5)}
                  y={horizontal ? top + band * (i + 0.5) + 4 : bottom + 24}
                  textAnchor={horizontal ? "end" : "middle"}
                >
                  <title>{label}</title>
                  {label.length > (horizontal ? 24 : 14)
                    ? label.slice(0, horizontal ? 22 : 12) + "…"
                    : label}
                </text>
              ))}
              {series.map((s, si) => {
                const barWidth = Math.min(40, (band * 0.72) / series.length);
                let connected = false;
                const path = s.values
                  .slice(0, block.categories.length)
                  .map((v, i) => {
                    if (v === null || !Number.isFinite(v)) {
                      connected = false;
                      return "";
                    }
                    const point = `${connected ? "L" : "M"}${left + band * (i + 0.5)},${scale(v)}`;
                    connected = true;
                    return point;
                  })
                  .join(" ");
                return (
                  <g key={si} fill={colors[si]}>
                    {line && (
                      <path
                        d={path}
                        fill="none"
                        stroke={colors[si]}
                        strokeWidth="2.5"
                      />
                    )}
                    {block.categories.map((category, i) => {
                      const v = s.values[i];
                      if (v == null || !Number.isFinite(v)) return null;
                      const label = tooltip(category, s.label, v);
                      const events = {
                        tabIndex: 0,
                        "aria-label": label,
                        onFocus: (event: React.FocusEvent<SVGElement>) => showHover(label, event.currentTarget),
                        onBlur: () => setHover(null),
                        onMouseEnter: (event: React.MouseEvent<SVGElement>) => showHover(label, event.currentTarget),
                        onMouseMove: (event: React.MouseEvent<SVGElement>) => showHover(label, event.currentTarget),
                        onMouseLeave: () => setHover(null),
                      };
                      const position =
                        (horizontal ? top : left) +
                        band * (i + 0.5) +
                        (si - series.length / 2) * barWidth;
                      return line ? (
                        <circle
                          key={i}
                          cx={left + band * (i + 0.5)}
                          cy={scale(v)}
                          r={4}
                          {...events}
                        />
                      ) : (
                        <rect
                          key={i}
                          x={horizontal ? Math.min(zero, scale(v)) : position}
                          y={horizontal ? position : Math.min(zero, scale(v))}
                          width={
                            horizontal
                              ? Math.abs(scale(v) - zero)
                              : barWidth - 3
                          }
                          height={
                            horizontal
                              ? barWidth - 3
                              : Math.abs(scale(v) - zero)
                          }
                          rx={2}
                          {...events}
                        />
                      );
                    })}
                  </g>
                );
              })}
              <text
                className="chart-axis-label"
                x={(left + right) / 2}
                y={height - 10}
                textAnchor="middle"
              >
                {horizontal ? block.unit : block.x_label}
              </text>
            </svg>}
          </div>
          <p className="chart-mobile-hint">
            Scroll sideways to see all categories, or switch to Table.
          </p>
          {hover && <div className={`chart-tooltip ${hover.below ? "chart-tooltip-below" : ""}`}
            role="tooltip" style={{ left: hover.x, top: hover.y }}>{hover.text}</div>}
        </>
      )}
      {table && (
        <div className="chart-table-scroll">
          <table>
            <caption className="sr-only">
              {block.title}
              {block.unit ? ` (${block.unit})` : ""}
            </caption>
            <thead>
              <tr>
                <th scope="col">{block.chart_type === "scatter" ? "Point" : block.x_label || "Category"}</th>
                {block.chart_type === "scatter" && <th scope="col">{block.x_label}</th>}
                {series.map((s, i) => (
                  <th scope="col" key={i}>
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.categories.map((category, i) => (
                <tr key={i}>
                  <th scope="row">{category}</th>
                  {block.chart_type === "scatter" &&
                    <td>{block.x_values?.[i] == null ? "—" : number(block.x_values[i]!)}</td>}
                  {series.map((s, j) => (
                    <td key={j}>
                      {s.values[i] == null ? "—" : number(s.values[i]!)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className="data-chart-footer">
        <span>
          {block.note ||
            `${block.categories.length} ${block.categories.length === 1 ? "category" : "categories"}`}
        </span>
        {source && (
          <Button variant="ghost" size="sm" className="block-source" onClick={() => onEvidence(source)}>
            <BookOpen size={14} />
            View source
          </Button>
        )}
      </footer>
    </section>
  );
}
