'use client';
import { MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Dropdown } from 'primereact/dropdown';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { Menu } from 'primereact/menu';
import { TabPanel, TabView } from 'primereact/tabview';
import PageHeader from '@/app/components/PageHeader';
import BusinessRecordFormDialog, { categoryIcon } from '@/app/components/ledger/BusinessRecordFormDialog';
import LedgerFilterBar, { LedgerFilterState, emptyFilters } from '@/app/components/ledger/LedgerFilterBar';
import { NetAmount } from '@/app/components/ledger/LedgerBadges';
import TransactionTable from '@/app/components/ledger/TransactionTable';
import { useDropDownOptions } from '@/app/hooks/useDropDownOptions';
import { usePagedData } from '@/app/hooks/usePagedData';
import { isSuperAdmin } from '@/app/services/auth-session';
import businessRecordsService, { BusinessRecord } from '@/app/services/business-records.service';
import { DROPDOWN_CATEGORIES } from '@/app/services/dropdown.service';
import { TransactionFilters } from '@/app/services/transactions.service';
import { formatMoney, formatMoneyWhole } from '@/app/utils/format';
import { useToast } from '@/layout/context/toastcontext';

const SHOW_ALL = 1000;

// Ledger lists open on the whole current year; dashboards and reports open on the current month.
const ledgerDefaults = (): LedgerFilterState => ({ ...emptyFilters(), month: null });

const toTransactionFilters = (state: LedgerFilterState, scope: TransactionFilters): TransactionFilters => ({
    year: state.year ?? undefined,
    month: state.year === null ? undefined : state.month ?? undefined,
    businessRecordId: state.businessRecordId ?? undefined,
    businessCategoryId: state.businessCategoryId ?? undefined,
    transactionTypeId: state.transactionTypeId ?? undefined,
    transactionCategoryId: state.transactionCategoryId ?? undefined,
    transactionStatusId: state.transactionStatusId ?? undefined,
    ownerId: state.ownerId ?? undefined,
    ...scope
});

// Card view of a business record; not rendered at the moment (the records tab uses a table), kept for later.
const RecordCard = ({ record, onEdit }: { record: BusinessRecord; onEdit: () => void }) => {
    const router = useRouter();
    const menu = useRef<Menu>(null);
    const stop = (e: MouseEvent) => e.stopPropagation();

    return (
        <div className="record-card cursor-pointer" role="link" tabIndex={0} onClick={() => router.push(`/ledger/${record.businessRecordId}`)} onKeyDown={(e) => e.key === 'Enter' && router.push(`/ledger/${record.businessRecordId}`)}>
            <div className="record-card-head">
                <span className="record-avatar">
                    <i className={categoryIcon(record.businessCategoryCode)} />
                </span>
                <div className="flex-1 min-w-0">
                    <div className="record-name">{record.name}</div>
                    <div className="record-details">{record.details || 'No details yet'}</div>
                </div>
                <span onClick={stop}>
                    <Button icon="pi pi-ellipsis-v" rounded text severity="secondary" aria-label={`Actions for ${record.name}`} onClick={(e) => menu.current?.toggle(e)} />
                    <Menu
                        popup
                        ref={menu}
                        model={[
                            { label: 'Open dashboard', icon: 'pi pi-chart-line', command: () => router.push(`/ledger/${record.businessRecordId}`) },
                            { label: 'Edit', icon: 'pi pi-pencil', command: onEdit }
                        ]}
                    />
                </span>
            </div>
            <div className="record-figures">
                <div>
                    <span>Money In</span>
                    <b className="amount-in">{formatMoneyWhole(record.moneyIn ?? 0)}</b>
                </div>
                <div>
                    <span>Money Out</span>
                    <b className="amount-out">{formatMoneyWhole(record.moneyOut ?? 0)}</b>
                </div>
                <div>
                    <span>Net</span>
                    <b className={(record.netIncome ?? 0) < 0 ? 'amount-out' : (record.netIncome ?? 0) > 0 ? 'amount-in' : ''}>
                        {(record.netIncome ?? 0) < 0 ? '−' : (record.netIncome ?? 0) > 0 ? '+' : ''}
                        {formatMoneyWhole(Math.abs(record.netIncome ?? 0))}
                    </b>
                </div>
            </div>
            <div className="record-card-foot">
                <span className="category-chip">
                    <i className={categoryIcon(record.businessCategoryCode)} style={{ fontSize: '0.7rem' }} />
                    {record.businessCategoryDisplayValue}
                </span>
            </div>
            {isSuperAdmin() && <small className="text-color-secondary -mt-2">{record.ownerEmail}</small>}
        </div>
    );
};

const RecordsTab = ({ ownerId }: { ownerId: string | null }) => {
    const { showSuccess, showError } = useToast();
    const router = useRouter();
    const businessCategories = useDropDownOptions(DROPDOWN_CATEGORIES.businessCategory);
    const [categoryId, setCategoryId] = useState<string | null>(null);
    const [showDeleted, setShowDeleted] = useState(false);
    const filterKey = `${categoryId}|${ownerId}|${showDeleted}`;
    const data = usePagedData(
        (query) =>
            businessRecordsService.getPaginated(
                { ...query, pageSize: SHOW_ALL, pageNumber: 1 },
                { businessCategoryId: categoryId ?? undefined, ownerId: ownerId ?? undefined, includeInactive: showDeleted ? 'true' : undefined }
            ),
        { field: 'Name', order: 1 },
        filterKey,
        SHOW_ALL
    );
    const [editing, setEditing] = useState<BusinessRecord | null | undefined>(undefined);
    const [toggling, setToggling] = useState<string | null>(null);

    useEffect(() => {
        if (data.error) showError(data.error);
    }, [data.error, showError]);

    // Soft delete: switching a record off hides it (its data stays); switching it back on restores it.
    const toggleActive = async (record: BusinessRecord, isActive: boolean) => {
        setToggling(record.businessRecordId);
        try {
            await businessRecordsService.toggle(record.businessRecordId, isActive);
            showSuccess(isActive ? `${record.name} restored.` : `${record.name} deleted. Turn on "Show deleted" to restore it.`);
            data.reload();
        } catch (error) {
            showError(error);
        } finally {
            setToggling(null);
        }
    };

    const categoryOptions = useMemo(() => [{ label: 'All categories', value: null as string | null }, ...businessCategories.details.map((c) => ({ label: c.displayValue, value: c.dropDownDetailId as string | null }))], [businessCategories.details]);

    return (
        <>
            <div className="flex flex-column md:flex-row gap-2 md:align-items-center mb-3">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText type="search" value={data.search} onChange={(e) => data.setSearch(e.target.value)} placeholder="Search records…" className="w-full md:w-18rem" />
                </span>
                <Dropdown value={categoryId} options={categoryOptions} placeholder="All categories" onChange={(e) => setCategoryId(e.value)} className="md:w-14rem" aria-label="Business category" />
                <label className="flex align-items-center gap-2 text-sm text-color-secondary md:ml-2 cursor-pointer">
                    <InputSwitch checked={showDeleted} onChange={(e) => setShowDeleted(!!e.value)} aria-label="Show deleted records" />
                    Show deleted
                </label>
                <Button label="New business record" icon="pi pi-plus" className="md:ml-auto" onClick={() => setEditing(null)} />
            </div>

            {!data.loading && data.items.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <span className="empty-state-icon">
                            <i className="pi pi-truck" />
                        </span>
                        <h5>No business records yet</h5>
                        <p>Add your first truck, site, person or company to start tracking its Money In and Money Out.</p>
                        <Button label="New business record" icon="pi pi-plus" onClick={() => setEditing(null)} />
                    </div>
                </div>
            ) : (
                /* Card view, kept for later (replaced by the table below for a simpler view):
                <div className="record-grid">
                    {data.items.map((record) => (
                        <RecordCard key={record.businessRecordId} record={record} onEdit={() => setEditing(record)} />
                    ))}
                </div>
                */
                <div className="card">
                    <DataTable
                        value={data.items}
                        dataKey="businessRecordId"
                        loading={data.loading}
                        rowHover
                        rowClassName={(record: BusinessRecord) => (record.isActive ? '' : 'record-row-deleted')}
                        responsiveLayout="scroll"
                    >
                        <Column
                            header="Business record"
                            body={(record: BusinessRecord) => (
                                <div className="flex align-items-center gap-3">
                                    <span className="record-avatar-sm">
                                        <i className={categoryIcon(record.businessCategoryCode)} />
                                    </span>
                                    <div className="min-w-0">
                                        <Link href={`/ledger/${record.businessRecordId}`} className="font-semibold text-900 white-space-nowrap block hover:underline">
                                            {record.name}
                                        </Link>
                                        <small className="text-color-secondary block overflow-hidden text-overflow-ellipsis white-space-nowrap" style={{ maxWidth: '18rem' }} title={record.details ?? ''}>
                                            {record.details || '—'}
                                        </small>
                                    </div>
                                </div>
                            )}
                            style={{ minWidth: '16rem' }}
                        />
                        <Column header="Category" body={(record: BusinessRecord) => <span className="category-chip">{record.businessCategoryDisplayValue}</span>} />
                        {isSuperAdmin() && <Column header="Owner" body={(record: BusinessRecord) => <small className="text-color-secondary">{record.ownerEmail}</small>} />}
                        <Column header="Money In" align="right" alignHeader="right" body={(record: BusinessRecord) => <span className="amount amount-in">{formatMoney(record.moneyIn ?? 0)}</span>} />
                        <Column header="Money Out" align="right" alignHeader="right" body={(record: BusinessRecord) => <span className="amount amount-out">{formatMoney(record.moneyOut ?? 0)}</span>} />
                        <Column header="Net income" align="right" alignHeader="right" body={(record: BusinessRecord) => <NetAmount value={record.netIncome ?? 0} />} />
                        <Column
                            header="Active"
                            align="center"
                            alignHeader="center"
                            body={(record: BusinessRecord) => (
                                <span onClick={(e) => e.stopPropagation()}>
                                    <InputSwitch
                                        checked={record.isActive}
                                        disabled={toggling === record.businessRecordId}
                                        onChange={(e) => toggleActive(record, !!e.value)}
                                        tooltip={record.isActive ? 'Turn off to delete (data is kept)' : 'Turn on to restore'}
                                        tooltipOptions={{ position: 'top' }}
                                        aria-label={record.isActive ? `Delete ${record.name}` : `Restore ${record.name}`}
                                    />
                                </span>
                            )}
                        />
                        <Column
                            body={(record: BusinessRecord) => (
                                <div className="flex gap-1 justify-content-end" onClick={(e) => e.stopPropagation()}>
                                    <Button icon="pi pi-chart-line" rounded text aria-label="Open dashboard" tooltip="Open dashboard" tooltipOptions={{ position: 'top' }} onClick={() => router.push(`/ledger/${record.businessRecordId}`)} />
                                    <Button icon="pi pi-pencil" rounded text aria-label="Edit" tooltip="Edit" tooltipOptions={{ position: 'top' }} onClick={() => setEditing(record)} />
                                </div>
                            )}
                            style={{ width: '1%' }}
                            className="white-space-nowrap"
                        />
                    </DataTable>
                </div>
            )}

            <BusinessRecordFormDialog visible={editing !== undefined} record={editing ?? null} onHide={() => setEditing(undefined)} onSaved={data.reload} />
        </>
    );
};

const LedgerPage = () => {
    const [tab, setTab] = useState(0);
    const [ownerId, setOwnerId] = useState<string | null>(null);
    const [generalFilters, setGeneralFilters] = useState<LedgerFilterState>(ledgerDefaults);

    return (
        <>
            <PageHeader title="Business Ledger" description="Every business record and every Money In and Money Out, in one place." icon="pi pi-book" />

            <TabView activeIndex={tab} onTabChange={(e) => setTab(e.index)}>
                <TabPanel header="Business records" leftIcon="pi pi-th-large mr-2">
                    {isSuperAdmin() && <LedgerFilterBar value={{ ...emptyFilters(), ownerId }} onChange={(v) => setOwnerId(v.ownerId)} fields={[]} />}
                    <RecordsTab ownerId={ownerId} />
                </TabPanel>
                <TabPanel header="General transactions" leftIcon="pi pi-inbox mr-2">
                    <LedgerFilterBar value={generalFilters} onChange={setGeneralFilters} defaults={ledgerDefaults} fields={['year', 'month', 'type', 'category', 'status']} />
                    <TransactionTable
                        title="General transactions"
                        subtitle="Office expenses, utilities and other income or payments not tied to a business record"
                        filters={toTransactionFilters(generalFilters, { generalOnly: true, businessRecordId: undefined, businessCategoryId: undefined })}
                    />
                </TabPanel>
            </TabView>
        </>
    );
};

export default LedgerPage;
