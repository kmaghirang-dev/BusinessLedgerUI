'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';
import BusinessRecordFormDialog, { categoryIcon } from '@/app/components/ledger/BusinessRecordFormDialog';
import LedgerFilterBar, { emptyFilters, LedgerFilterState, PeriodView } from '@/app/components/ledger/LedgerFilterBar';
import { NetAmount } from '@/app/components/ledger/LedgerBadges';
import { NetTrendCard, PerformanceCard, periodLabel, toReportFilters } from '@/app/components/ledger/ReportSections';
import SummaryStrip from '@/app/components/ledger/SummaryStrip';
import TransactionFormDialog from '@/app/components/ledger/TransactionFormDialog';
import TransactionTable from '@/app/components/ledger/TransactionTable';
import { useLedgerReport } from '@/app/hooks/useLedgerReport';
import { getErrorMessage } from '@/app/services/api-client';
import { isSuperAdmin } from '@/app/services/auth-session';
import businessRecordsService, { BusinessRecord } from '@/app/services/business-records.service';
import { formatMoney } from '@/app/utils/format';
import { useToast } from '@/layout/context/toastcontext';

// One page for every business record, whatever its category: everything is driven by the record id.
const BusinessRecordDashboard = ({ params }: { params: { recordId: string } }) => {
    const { recordId } = params;
    const { showError } = useToast();
    const [record, setRecord] = useState<BusinessRecord | null>(null);
    const [notFound, setNotFound] = useState<string | null>(null);
    const [filters, setFilters] = useState<LedgerFilterState>(emptyFilters);
    const [editingRecord, setEditingRecord] = useState(false);
    const [adding, setAdding] = useState(false);
    const [showReports, setShowReports] = useState(false);
    const [view, setView] = useState<PeriodView>('monthly');
    const [tableKey, setTableKey] = useState(0);
    const { report, loading, error, reload } = useLedgerReport(toReportFilters(filters, { businessRecordId: recordId, ownerId: null }), !!record);

    const loadRecord = useCallback(() => {
        businessRecordsService
            .getById(recordId)
            .then(setRecord)
            .catch((e) => setNotFound(getErrorMessage(e)));
    }, [recordId]);

    useEffect(loadRecord, [loadRecord]);

    useEffect(() => {
        if (error) showError(error);
    }, [error, showError]);

    if (notFound)
        return (
            <div className="card">
                <div className="empty-state">
                    <span className="empty-state-icon">
                        <i className="pi pi-search" />
                    </span>
                    <h5>Business record not found</h5>
                    <p>It may have been removed, or it belongs to another account.</p>
                    <Link href="/ledger">
                        <Button label="Back to the ledger" icon="pi pi-arrow-left" />
                    </Link>
                </div>
            </div>
        );

    const s = report?.summary;
    const transactionFilters = {
        businessRecordId: recordId,
        year: filters.year ?? undefined,
        month: filters.year === null ? undefined : filters.month ?? undefined,
        transactionTypeId: filters.transactionTypeId ?? undefined,
        transactionCategoryId: filters.transactionCategoryId ?? undefined,
        transactionStatusId: filters.transactionStatusId ?? undefined
    };
    const changed = () => {
        reload();
        setTableKey((k) => k + 1);
    };

    return (
        <>
            <div className="page-eyebrow">
                <Link href="/ledger">
                    <i className="pi pi-book mr-1" />
                    Business Ledger
                </Link>
                <i className="pi pi-angle-right" />
                <span>{record?.name ?? '…'}</span>
            </div>

            <div className="page-header mb-4">
                <div className="flex flex-column md:flex-row md:align-items-center md:justify-content-between gap-3">
                    <div className="flex align-items-center gap-3 min-w-0">
                        <span className="page-header-icon">
                            <i className={categoryIcon(record?.businessCategoryCode)} />
                        </span>
                        <div className="min-w-0">
                            {record ? (
                                <>
                                    <div className="flex align-items-center gap-2 flex-wrap">
                                        <h2 className="m-0">{record.name}</h2>
                                        <span className="category-chip">{record.businessCategoryDisplayValue}</span>
                                    </div>
                                    <p className="m-0 mt-1 text-color-secondary">
                                        {record.details || 'No details yet'}
                                        {isSuperAdmin() && <> · {record.ownerEmail}</>}
                                    </p>
                                </>
                            ) : (
                                <Skeleton width="16rem" height="2rem" />
                            )}
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button label="Edit record" icon="pi pi-pencil" className="btn-secondary-solid" onClick={() => setEditingRecord(true)} disabled={!record} />
                        <Button label="Add transaction" icon="pi pi-plus" onClick={() => setAdding(true)} disabled={!record || !record.isActive} />
                    </div>
                </div>
            </div>

            {record && !record.isActive && (
                <div className="system-note">
                    <i className="pi pi-trash" />
                    <span>This record is deleted. Its history is kept; turn it back on in the Business Ledger to restore it and add transactions.</span>
                </div>
            )}

            <LedgerFilterBar value={filters} onChange={(v) => setFilters({ ...v, ownerId: null, businessRecordId: null })} fields={['year', 'month', 'type', 'category', 'status']} />

            {/* Recorded amounts first, then how much of them has actually changed hands. */}
            <SummaryStrip
                loading={loading && !s}
                items={[
                    {
                        label: 'Income',
                        icon: 'pi pi-arrow-down-left',
                        tone: 'in',
                        value: s ? formatMoney(s.moneyIn) : '—',
                        hint: s && (
                            <>
                                {formatMoney(s.cashIn)} received · {formatMoney(s.receivable)} to collect
                            </>
                        )
                    },
                    {
                        label: 'Expenses',
                        icon: 'pi pi-arrow-up-right',
                        tone: 'out',
                        value: s ? formatMoney(s.moneyOut) : '—',
                        hint: s && (
                            <>
                                {formatMoney(s.cashOut)} paid · {formatMoney(s.payable)} to pay
                            </>
                        )
                    },
                    {
                        label: 'Profit',
                        icon: 'pi pi-chart-line',
                        value: s ? <NetAmount value={s.netIncome} /> : '—',
                        hint: 'Income minus expenses, paid or not'
                    },
                    {
                        label: 'Cash balance',
                        icon: 'pi pi-wallet',
                        value: s ? <NetAmount value={s.netCash} /> : '—',
                        hint: 'Money received minus money paid'
                    }
                ]}
            />

            {record && (
                <TransactionTable
                    key={tableKey}
                    title="Transactions"
                    subtitle={periodLabel(filters.year, filters.month)}
                    filters={transactionFilters}
                    businessRecordId={recordId}
                    showAddButton={false}
                    onChanged={reload}
                />
            )}

            <button type="button" className="reports-toggle" aria-expanded={showReports} onClick={() => setShowReports(!showReports)}>
                <span>
                    <span className="font-semibold">
                        <i className="pi pi-chart-bar mr-2" />
                        Reports
                    </span>
                    <small>Monthly and yearly performance, and running profit against last year</small>
                </span>
                <i className={`pi ${showReports ? 'pi-chevron-up' : 'pi-chevron-down'}`} />
            </button>

            {showReports && report && (
                <div className="grid">
                    <div className="col-12 xl:col-7">
                        <PerformanceCard report={report} view={view} onViewChange={setView} title={view === 'monthly' ? 'Monthly income vs expenses' : 'Yearly income vs expenses'} />
                    </div>
                    <div className="col-12 xl:col-5">
                        <NetTrendCard report={report} />
                    </div>
                </div>
            )}

            <BusinessRecordFormDialog visible={editingRecord} record={record} onHide={() => setEditingRecord(false)} onSaved={loadRecord} />
            <TransactionFormDialog visible={adding} transaction={null} defaults={{ businessRecordId: recordId }} lockRecord onHide={() => setAdding(false)} onSaved={changed} />
        </>
    );
};

export default BusinessRecordDashboard;
