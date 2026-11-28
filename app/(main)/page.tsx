'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from 'primereact/button';
import PageHeader from '@/app/components/PageHeader';
import KpiCard from '@/app/components/ledger/KpiCard';
import LedgerFilterBar, { emptyFilters, LedgerFilterState } from '@/app/components/ledger/LedgerFilterBar';
import { CategoryCard, PerformanceCard, periodLabel, RecordPerformanceCard, toReportFilters } from '@/app/components/ledger/ReportSections';
import { useLedgerReport } from '@/app/hooks/useLedgerReport';
import { getCurrentUserEmail } from '@/app/services/auth-session';
import { formatMoney } from '@/app/utils/format';
import { useToast } from '@/layout/context/toastcontext';

const greeting = () => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};

const Dashboard = () => {
    const router = useRouter();
    const { showError } = useToast();
    const [filters, setFilters] = useState<LedgerFilterState>(emptyFilters);
    const { report, loading, error } = useLedgerReport(toReportFilters(filters));
    const name = getCurrentUserEmail().split('@')[0];

    useEffect(() => {
        if (error) showError(error);
    }, [error, showError]);

    const s = report?.summary;

    return (
        <>
            <PageHeader
                title={`${greeting()}, ${name}`}
                description={`Your business at a glance · ${periodLabel(filters.year, filters.month)}`}
                icon="pi pi-th-large"
                actions={
                    <>
                        <Link href="/reports">
                            <Button label="Open reports" icon="pi pi-chart-bar" outlined />
                        </Link>
                        <Link href="/ledger">
                            <Button label="Go to ledger" icon="pi pi-book" />
                        </Link>
                    </>
                }
            />

            <LedgerFilterBar value={filters} onChange={setFilters} fields={['year', 'month', 'record', 'type']} />

            <div className="kpi-grid">
                <KpiCard label="Total Money In" icon="pi pi-arrow-down-left" tone="in" loading={loading && !s} value={s ? formatMoney(s.moneyIn) : '—'} sub={s && <>Received <b>{formatMoney(s.cashIn)}</b></>} />
                <KpiCard label="Total Money Out" icon="pi pi-arrow-up-right" tone="out" loading={loading && !s} value={s ? formatMoney(s.moneyOut) : '—'} sub={s && <>Paid <b>{formatMoney(s.cashOut)}</b></>} />
                <KpiCard label="Net Income" icon="pi pi-wallet" tone="hero" loading={loading && !s} value={s ? formatMoney(s.netIncome) : '—'} sub={s && <>Net cash <b>{formatMoney(s.netCash)}</b></>} />
                <KpiCard
                    label="Outstanding"
                    icon="pi pi-clock"
                    loading={loading && !s}
                    value={s ? formatMoney(s.outstanding) : '—'}
                    sub={s && <>To receive <b>{formatMoney(s.receivable)}</b> · To pay <b>{formatMoney(s.payable)}</b></>}
                />
                <KpiCard label="Business Records" icon="pi pi-briefcase" loading={loading && !s} value={s ? s.businessRecordCount : '—'} sub={s && <><b>{s.transactionCount}</b> transactions this period</>} />
            </div>

            {report && (
                <div className="grid">
                    <div className="col-12 xl:col-8">
                        <PerformanceCard report={report} view="monthly" title="Monthly Money In vs Money Out" />
                    </div>
                    <div className="col-12 xl:col-4">
                        <PerformanceCard report={report} view="yearly" title="Annual financial performance" />
                    </div>
                    <div className="col-12 lg:col-6">
                        <CategoryCard report={report} direction="out" />
                    </div>
                    <div className="col-12 lg:col-6">
                        <CategoryCard report={report} direction="in" />
                    </div>
                    <div className="col-12">
                        <RecordPerformanceCard report={report} onOpen={(id) => router.push(`/ledger/${id}`)} />
                    </div>
                </div>
            )}
        </>
    );
};

export default Dashboard;
