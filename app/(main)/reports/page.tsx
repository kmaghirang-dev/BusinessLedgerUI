'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PageHeader from '@/app/components/PageHeader';
import KpiCard from '@/app/components/ledger/KpiCard';
import LedgerFilterBar, { emptyFilters, LedgerFilterState, PeriodView } from '@/app/components/ledger/LedgerFilterBar';
import { CategoryCard, NetTrendCard, PerformanceCard, PeriodSwitch, periodLabel, RecordPerformanceCard, StatusCard, toReportFilters } from '@/app/components/ledger/ReportSections';
import { useLedgerReport } from '@/app/hooks/useLedgerReport';
import { formatMoney } from '@/app/utils/format';
import { useToast } from '@/layout/context/toastcontext';

const ReportsPage = () => {
    const router = useRouter();
    const { showError } = useToast();
    const [filters, setFilters] = useState<LedgerFilterState>(emptyFilters);
    const [view, setView] = useState<PeriodView>('monthly');
    const { report, loading, error } = useLedgerReport(toReportFilters(filters));

    useEffect(() => {
        if (error) showError(error);
    }, [error, showError]);

    const s = report?.summary;

    return (
        <>
            <PageHeader title="Reports" description={`Consolidated financial analysis · ${periodLabel(filters.year, filters.month)}`} icon="pi pi-chart-bar" />

            <LedgerFilterBar
                value={filters}
                onChange={setFilters}
                fields={['year', 'month', 'businessCategory', 'record', 'type', 'category', 'status']}
                actions={<PeriodSwitch value={view} onChange={setView} />}
            />

            <div className="kpi-grid">
                <KpiCard label="Total Income" icon="pi pi-arrow-down-left" tone="in" loading={loading && !s} value={s ? formatMoney(s.moneyIn) : '—'} sub={s && <>Received <b>{formatMoney(s.cashIn)}</b> · to receive <b>{formatMoney(s.receivable)}</b></>} />
                <KpiCard label="Total Expenses" icon="pi pi-arrow-up-right" tone="out" loading={loading && !s} value={s ? formatMoney(s.moneyOut) : '—'} sub={s && <>Paid <b>{formatMoney(s.cashOut)}</b> · to pay <b>{formatMoney(s.payable)}</b></>} />
                <KpiCard label="Net Income" icon="pi pi-wallet" tone="hero" loading={loading && !s} value={s ? formatMoney(s.netIncome) : '—'} sub={s && <>Income − expenses · net cash <b>{formatMoney(s.netCash)}</b></>} />
                <KpiCard label="Paid Amount" icon="pi pi-check-circle" loading={loading && !s} value={s ? formatMoney(s.paidTotal) : '—'} sub={s && <>Cash actually received and paid</>} />
                <KpiCard label="Outstanding Amount" icon="pi pi-clock" loading={loading && !s} value={s ? formatMoney(s.outstanding) : '—'} sub={s && <>Pending and credit, not yet cash</>} />
            </div>

            {report && (
                <div className="grid">
                    <div className="col-12">
                        <PerformanceCard report={report} view={view} onViewChange={setView} title={view === 'monthly' ? 'Monthly income vs expenses' : 'Yearly income vs expenses'} />
                    </div>
                    <div className="col-12 lg:col-6">
                        <CategoryCard report={report} direction="out" />
                    </div>
                    <div className="col-12 lg:col-6">
                        <CategoryCard report={report} direction="in" />
                    </div>
                    <div className="col-12 lg:col-6">
                        <StatusCard report={report} />
                    </div>
                    <div className="col-12 lg:col-6">
                        <NetTrendCard report={report} />
                    </div>
                    <div className="col-12">
                        <RecordPerformanceCard report={report} onOpen={(id) => router.push(`/ledger/${id}`)} />
                    </div>
                </div>
            )}
        </>
    );
};

export default ReportsPage;
