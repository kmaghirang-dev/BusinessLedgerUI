import { ReactNode } from 'react';
import { Skeleton } from 'primereact/skeleton';

interface Props {
    label: string;
    value: ReactNode;
    icon: string;
    sub?: ReactNode;
    tone?: 'in' | 'out' | 'hero' | 'neutral';
    loading?: boolean;
}

const KpiCard = ({ label, value, icon, sub, tone = 'neutral', loading }: Props) => (
    <div className={`kpi-card kpi-${tone}`}>
        <div className="kpi-head">
            <span className="kpi-label">{label}</span>
            <span className="kpi-icon">
                <i className={icon} />
            </span>
        </div>
        {loading ? <Skeleton width="70%" height="2rem" /> : <div className="kpi-value">{value}</div>}
        {sub && !loading && <div className="kpi-sub">{sub}</div>}
    </div>
);

export default KpiCard;
