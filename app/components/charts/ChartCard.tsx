'use client';
import { ReactNode, useState } from 'react';
import { Button } from 'primereact/button';

export interface LegendItem {
    label: string;
    color: string;
    kind?: 'box' | 'line' | 'dashed';
}

interface Props {
    title: string;
    subtitle?: string;
    legend?: LegendItem[];
    // Same figures as rows; every chart has one so nothing is readable by color alone.
    table?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
    className?: string;
}

export const Legend = ({ items }: { items: LegendItem[] }) => (
    <div className="bl-legend">
        {items.map((item) => (
            <span key={item.label} className="bl-legend-item">
                {item.kind === 'line' || item.kind === 'dashed' ? (
                    <span className={`bl-swatch bl-swatch-line ${item.kind === 'dashed' ? 'bl-swatch-dashed' : ''}`} style={{ borderTopColor: item.color }} />
                ) : (
                    <span className="bl-swatch" style={{ background: item.color }} />
                )}
                {item.label}
            </span>
        ))}
    </div>
);

const ChartCard = ({ title, subtitle, legend, table, actions, children, className }: Props) => {
    const [showTable, setShowTable] = useState(false);

    return (
        <div className={`card h-full mb-0 ${className ?? ''}`}>
            <div className="card-title">
                <div>
                    <h5>{title}</h5>
                    {subtitle && <p>{subtitle}</p>}
                </div>
                <div className="flex align-items-center gap-1 flex-shrink-0">
                    {actions}
                    {table && (
                        <Button
                            icon={showTable ? 'pi pi-chart-bar' : 'pi pi-table'}
                            rounded
                            text
                            severity="secondary"
                            aria-label={showTable ? 'Show chart' : 'Show as table'}
                            tooltip={showTable ? 'Show chart' : 'Show as table'}
                            tooltipOptions={{ position: 'top' }}
                            onClick={() => setShowTable(!showTable)}
                        />
                    )}
                </div>
            </div>
            {legend && legend.length > 0 && !showTable && (
                <div className="mb-3">
                    <Legend items={legend} />
                </div>
            )}
            {showTable ? <div className="overflow-x-auto">{table}</div> : children}
        </div>
    );
};

export default ChartCard;
