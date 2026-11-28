'use client';
import { useState } from 'react';
import { formatCompact, formatMoney } from '@/app/utils/format';
import { useElementWidth } from './useElementWidth';

export interface ColumnSeries {
    key: string;
    label: string;
    color: string;
    values: number[];
}

export interface LineSeries {
    key: string;
    label: string;
    color: string;
    // null = no point for this slot (the line skips it).
    values: (number | null)[];
    dashed?: boolean;
}

interface Props {
    labels: string[];
    // Tooltip heading per slot (defaults to the label).
    titles?: string[];
    columns?: ColumnSeries[];
    lines?: LineSeries[];
    height?: number;
    emptyMessage?: string;
    format?: (value: number) => string;
}

const MARGIN = { top: 12, right: 12, bottom: 28, left: 52 };

const niceStep = (range: number) => {
    const raw = range / 4;
    const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 2.5, 5, 10].map((x) => x * magnitude).find((x) => x >= raw) ?? 10 * magnitude;
};

// Path for a column with 4px rounded ends away from the baseline, anchored square on it.
const columnPath = (x: number, width: number, yValue: number, yZero: number) => {
    const height = Math.abs(yZero - yValue);
    if (height < 0.5) return '';
    const r = Math.min(4, width / 2, height);
    if (yValue <= yZero) {
        return `M${x},${yZero}V${yValue + r}Q${x},${yValue} ${x + r},${yValue}H${x + width - r}Q${x + width},${yValue} ${x + width},${yValue + r}V${yZero}Z`;
    }
    return `M${x},${yZero}V${yValue - r}Q${x},${yValue} ${x + r},${yValue}H${x + width - r}Q${x + width},${yValue} ${x + width},${yValue - r}V${yZero}Z`;
};

// Grouped columns (e.g. Money In / Money Out per month) with optional lines (e.g. net income) on one shared money axis.
const TrendChart = ({ labels, titles, columns = [], lines = [], height = 280, emptyMessage = 'No transactions for this period yet.', format = formatMoney }: Props) => {
    const { ref, width } = useElementWidth<HTMLDivElement>();
    const [active, setActive] = useState<number | null>(null);

    const allValues = [...columns.flatMap((s) => s.values), ...lines.flatMap((s) => s.values.filter((v): v is number => v !== null))];
    const hasData = allValues.some((v) => v !== 0);

    const rawMin = Math.min(0, ...allValues);
    const rawMax = Math.max(0, ...allValues);
    const step = niceStep(Math.max(rawMax - rawMin, 1));
    const yMin = Math.floor(rawMin / step) * step;
    const yMax = Math.max(Math.ceil(rawMax / step) * step, step);
    const ticks: number[] = [];
    for (let t = yMin; t <= yMax + step / 1000; t += step) ticks.push(t);

    const plotWidth = Math.max(width - MARGIN.left - MARGIN.right, 0);
    const plotHeight = height - MARGIN.top - MARGIN.bottom;
    const slot = labels.length > 0 ? plotWidth / labels.length : 0;
    const y = (value: number) => MARGIN.top + plotHeight - ((value - yMin) / (yMax - yMin)) * plotHeight;
    const xCenter = (index: number) => MARGIN.left + slot * (index + 0.5);
    const yZero = y(0);

    const groupWidth = Math.min(slot * 0.62, columns.length * 26 + (columns.length - 1) * 2);
    const columnWidth = columns.length > 0 ? (groupWidth - (columns.length - 1) * 2) / columns.length : 0;
    const labelEvery = slot < 34 ? Math.ceil(34 / Math.max(slot, 1)) : 1;

    const linePath = (values: (number | null)[]) => {
        let d = '';
        let pen = false;
        values.forEach((v, i) => {
            if (v === null) {
                pen = false;
                return;
            }
            d += `${pen ? 'L' : 'M'}${xCenter(i)},${y(v)}`;
            pen = true;
        });
        return d;
    };

    const tooltipLeft = active === null ? 0 : Math.min(Math.max(xCenter(active), 90), Math.max(width - 90, 90));

    return (
        <div ref={ref} className="bl-chart" onMouseLeave={() => setActive(null)}>
            {!hasData ? (
                <div className="bl-empty">
                    <span>
                        <i className="pi pi-chart-bar mr-2" />
                        {emptyMessage}
                    </span>
                </div>
            ) : (
                width > 0 && (
                    <svg width={width} height={height} role="img" aria-label={[...columns, ...lines].map((s) => s.label).join(', ')}>
                        <g className="bl-grid">
                            {ticks.map((t) => (
                                <line key={t} x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} />
                            ))}
                        </g>
                        <g className="bl-axis">
                            {ticks.map((t) => (
                                <text key={t} x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
                                    {formatCompact(t)}
                                </text>
                            ))}
                            {labels.map((label, i) =>
                                i % labelEvery === 0 ? (
                                    <text key={label + i} x={xCenter(i)} y={height - 8} textAnchor="middle">
                                        {label}
                                    </text>
                                ) : null
                            )}
                        </g>

                        {active !== null && <rect className="bl-hover-band" x={MARGIN.left + slot * active + 2} y={MARGIN.top} width={Math.max(slot - 4, 0)} height={plotHeight} rx={6} />}

                        {columns.map((series, s) => (
                            <g key={series.key}>
                                {series.values.map((value, i) => {
                                    const x = xCenter(i) - groupWidth / 2 + s * (columnWidth + 2);
                                    return <path key={i} d={columnPath(x, columnWidth, y(value), yZero)} fill={series.color} opacity={active === null || active === i ? 1 : 0.55} />;
                                })}
                            </g>
                        ))}

                        <line className="bl-baseline" x1={MARGIN.left} x2={width - MARGIN.right} y1={yZero} y2={yZero} />

                        {lines.map((series) => (
                            <g key={series.key}>
                                <path d={linePath(series.values)} fill="none" stroke={series.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={series.dashed ? '5 5' : undefined} />
                                {series.values.map((value, i) =>
                                    value === null || (active !== i && !(series.values.filter((v) => v !== null).length === 1)) ? null : (
                                        <circle key={i} cx={xCenter(i)} cy={y(value)} r={4.5} fill={series.color} stroke="#ffffff" strokeWidth={2} />
                                    )
                                )}
                            </g>
                        ))}

                        {labels.map((label, i) => (
                            <rect
                                key={`hit-${label}-${i}`}
                                className="bl-hit"
                                x={MARGIN.left + slot * i}
                                y={MARGIN.top}
                                width={slot}
                                height={plotHeight}
                                tabIndex={0}
                                aria-label={`${titles?.[i] ?? label}: ${[...columns, ...lines]
                                    .map((s) => `${s.label} ${s.values[i] === null ? 'no data' : format(s.values[i] as number)}`)
                                    .join(', ')}`}
                                onMouseEnter={() => setActive(i)}
                                onFocus={() => setActive(i)}
                                onBlur={() => setActive(null)}
                            />
                        ))}
                    </svg>
                )
            )}

            {hasData && active !== null && (
                <div className="bl-tooltip" style={{ left: tooltipLeft, top: 4, transform: 'translateX(-50%)' }}>
                    <div className="bl-tooltip-title">{titles?.[active] ?? labels[active]}</div>
                    {[...columns, ...lines.filter((l) => l.values.some((v) => v !== null))].map((s) => (
                        <div key={s.key} className="bl-tooltip-row">
                            <span>
                                <span className="inline-block mr-2" style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
                                {s.label}
                            </span>
                            <b>{s.values[active] === null ? '—' : format(s.values[active] as number)}</b>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TrendChart;
