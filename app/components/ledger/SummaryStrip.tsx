import { ReactNode } from 'react';
import { Skeleton } from 'primereact/skeleton';

export interface SummaryItem {
    label: string;
    value: ReactNode;
    // One short line explaining the figure in plain words.
    hint?: ReactNode;
    tone?: 'in' | 'out' | 'neutral';
    icon: string;
}

// Compact one-row financial summary: small labels, one figure each, a subtle explanation underneath.
const SummaryStrip = ({ items, loading }: { items: SummaryItem[]; loading?: boolean }) => (
    <div className="summary-strip">
        {items.map((item) => (
            <div key={item.label} className={`summary-item summary-${item.tone ?? 'neutral'}`}>
                <div className="summary-label">
                    <i className={item.icon} />
                    {item.label}
                </div>
                {loading ? <Skeleton width="60%" height="1.5rem" /> : <div className="summary-value">{item.value}</div>}
                {item.hint && !loading && <div className="summary-hint">{item.hint}</div>}
            </div>
        ))}
    </div>
);

export default SummaryStrip;
