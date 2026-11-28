'use client';
import { ReactNode, useState } from 'react';
import { formatMoney } from '@/app/utils/format';

export interface BreakdownRow {
    key: string;
    label: ReactNode;
    // Plain text for the tooltip and screen readers.
    title: string;
    total: number;
    // Segments left to right (e.g. paid, then outstanding); they add up to total.
    segments: { label: string; value: number; color: string }[];
    note?: string;
}

interface Props {
    rows: BreakdownRow[];
    emptyMessage?: string;
}

// Sorted horizontal bars for "how much per category / status": one hue per meaning, a 2px gap between segments,
// the amount printed beside each bar and the split in a hover tooltip.
const BreakdownBars = ({ rows, emptyMessage = 'Nothing recorded for this period.' }: Props) => {
    const [active, setActive] = useState<string | null>(null);
    const max = Math.max(...rows.map((r) => r.total), 0);

    if (rows.length === 0 || max === 0)
        return (
            <div className="bl-chart">
                <div className="bl-empty">
                    <span>
                        <i className="pi pi-inbox mr-2" />
                        {emptyMessage}
                    </span>
                </div>
            </div>
        );

    return (
        <div className="bl-chart hbar-list">
            {rows.map((row) => (
                <div
                    key={row.key}
                    className="hbar-row"
                    tabIndex={0}
                    aria-label={`${row.title}: ${formatMoney(row.total)}${row.segments.length > 1 ? ` (${row.segments.map((s) => `${s.label} ${formatMoney(s.value)}`).join(', ')})` : ''}`}
                    onMouseEnter={() => setActive(row.key)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(row.key)}
                    onBlur={() => setActive(null)}
                >
                    <span className="hbar-label" title={row.title}>
                        {row.label}
                    </span>
                    <span className="hbar-track">
                        {row.segments
                            .filter((s) => s.value > 0)
                            .map((s, i, list) => (
                                <span
                                    key={s.label}
                                    className="hbar-seg"
                                    style={{ width: `${(s.value / max) * 100}%`, background: s.color, borderRadius: i === list.length - 1 ? '0 4px 4px 0' : 0 }}
                                />
                            ))}
                    </span>
                    <span className="hbar-value">
                        {formatMoney(row.total)}
                        {row.note && <small>{row.note}</small>}
                    </span>
                    {active === row.key && row.segments.length > 1 && (
                        <div className="bl-tooltip" style={{ right: 0, bottom: 'calc(100% + 6px)' }}>
                            <div className="bl-tooltip-title">{row.title}</div>
                            {row.segments.map((s) => (
                                <div key={s.label} className="bl-tooltip-row">
                                    <span>
                                        <span className="inline-block mr-2" style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
                                        {s.label}
                                    </span>
                                    <b>{formatMoney(s.value)}</b>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

export default BreakdownBars;
