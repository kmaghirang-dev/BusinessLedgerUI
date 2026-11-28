'use client';
import { useEffect, useState } from 'react';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { InputText } from 'primereact/inputtext';
import { usePagedData } from '@/app/hooks/usePagedData';
import { isSuperAdmin } from '@/app/services/auth-session';
import { PAGE_SIZES } from '@/app/services/http-service';
import transactionsService, { Transaction, TransactionFilters } from '@/app/services/transactions.service';
import { formatDate } from '@/app/utils/format';
import { useToast } from '@/layout/context/toastcontext';
import ConfirmDialog from '../ConfirmDialog';
import { Amount, StatusPill, TypeChip } from './LedgerBadges';
import TransactionFormDialog from './TransactionFormDialog';

interface Props {
    title?: string;
    subtitle?: string;
    // Scope and filters sent to the API (general only, one record, period, type, …).
    filters: TransactionFilters;
    // New transactions start under this record (and the form hides the record picker).
    businessRecordId?: string | null;
    // Called after any add, edit or delete so the page can refresh its totals.
    onChanged?: () => void;
    // Off when the page already offers its own Add transaction button.
    showAddButton?: boolean;
}

const TransactionTable = ({ title = 'Transactions', subtitle, filters, businessRecordId, onChanged, showAddButton = true }: Props) => {
    const { showSuccess, showError } = useToast();
    const filterKey = JSON.stringify(filters);
    const data = usePagedData((query) => transactionsService.getPaginated(query, filters), { field: 'TransactionDate', order: -1 }, filterKey);
    const [editing, setEditing] = useState<{ transaction: Transaction | null; typeCode?: string } | null>(null);
    const [deleting, setDeleting] = useState<Transaction | null>(null);
    const [busy, setBusy] = useState(false);
    const superAdmin = isSuperAdmin();

    useEffect(() => {
        if (data.error) showError(data.error);
    }, [data.error, showError]);

    const changed = () => {
        data.reload();
        onChanged?.();
    };

    const remove = async () => {
        if (!deleting) return;
        setBusy(true);
        try {
            await transactionsService.delete(deleting.transactionId);
            showSuccess('Transaction deleted.');
            setDeleting(null);
            changed();
        } catch (error) {
            showError(error);
        } finally {
            setBusy(false);
        }
    };

    const header = (
        <div className="flex flex-column md:flex-row md:align-items-center justify-content-between gap-3">
            <div>
                <h5 className="m-0">{title}</h5>
                <small className="text-color-secondary">{subtitle ?? `${data.totalCount} transaction${data.totalCount === 1 ? '' : 's'}`}</small>
            </div>
            <div className="flex flex-wrap gap-2 align-items-center">
                <span className="p-input-icon-left">
                    <i className="pi pi-search" />
                    <InputText type="search" value={data.search} onChange={(e) => data.setSearch(e.target.value)} placeholder="Search description, category…" className="w-full sm:w-16rem" />
                </span>
                {showAddButton && <Button label="Add transaction" icon="pi pi-plus" onClick={() => setEditing({ transaction: null })} />}
            </div>
        </div>
    );

    return (
        <div className="card">
            <DataTable
                value={data.items}
                dataKey="transactionId"
                lazy
                paginator
                first={data.table.first}
                rows={data.table.rows}
                totalRecords={data.totalCount}
                rowsPerPageOptions={PAGE_SIZES}
                onPage={(e) => data.setTable((state) => ({ ...state, first: e.first, rows: e.rows }))}
                sortField={data.table.sortField}
                sortOrder={data.table.sortOrder}
                onSort={(e) => data.setTable((state) => ({ ...state, first: 0, sortField: e.sortField, sortOrder: e.sortOrder }))}
                removableSort
                loading={data.loading}
                header={header}
                emptyMessage={
                    <div className="empty-state">
                        <span className="empty-state-icon">
                            <i className="pi pi-receipt" />
                        </span>
                        <h5>No transactions found</h5>
                        <p>Record Money In or Money Out, or change the filters above.</p>
                    </div>
                }
                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                currentPageReportTemplate="{first}–{last} of {totalRecords}"
                responsiveLayout="scroll"
            >
                <Column field="transactionDate" header="Date" sortable sortField="TransactionDate" body={(row: Transaction) => <span className="white-space-nowrap">{formatDate(row.transactionDate)}</span>} />
                <Column header="Type" body={(row: Transaction) => <TypeChip typeCode={row.transactionTypeCode} label={row.transactionTypeDisplayValue} />} />
                <Column header="Category" body={(row: Transaction) => <span className="font-medium text-900">{row.transactionCategoryDisplayValue}</span>} />
                <Column
                    header="Description"
                    body={(row: Transaction) => (
                        <span className="text-color-secondary inline-block overflow-hidden text-overflow-ellipsis white-space-nowrap" style={{ maxWidth: '16rem' }} title={row.remarks ?? ''}>
                            {row.remarks || '—'}
                        </span>
                    )}
                />
                {superAdmin && <Column header="Owner" body={(row: Transaction) => <small className="text-color-secondary">{row.ownerEmail}</small>} />}
                <Column header="Status" body={(row: Transaction) => <StatusPill effect={row.financialEffectCode} label={row.transactionStatusDisplayValue} />} />
                <Column field="amount" header="Amount" sortable sortField="Amount" align="right" alignHeader="right" body={(row: Transaction) => <Amount value={row.amount} typeCode={row.transactionTypeCode} signed />} />
                <Column
                    body={(row: Transaction) => (
                        <div className="flex gap-1 justify-content-end">
                            <Button icon="pi pi-pencil" rounded text aria-label="Edit" tooltip="Edit" tooltipOptions={{ position: 'top' }} onClick={() => setEditing({ transaction: row })} />
                            <Button icon="pi pi-trash" rounded text severity="danger" aria-label="Delete" tooltip="Delete" tooltipOptions={{ position: 'top' }} onClick={() => setDeleting(row)} />
                        </div>
                    )}
                    style={{ width: '1%' }}
                    className="white-space-nowrap"
                />
            </DataTable>

            <TransactionFormDialog
                visible={!!editing}
                transaction={editing?.transaction ?? null}
                defaults={{ typeCode: editing?.typeCode, businessRecordId: businessRecordId ?? null }}
                lockRecord={!!businessRecordId && !editing?.transaction}
                onHide={() => setEditing(null)}
                onSaved={changed}
            />

            <ConfirmDialog
                visible={!!deleting}
                header="Delete transaction"
                message={
                    deleting && (
                        <>
                            Delete the {deleting.transactionCategoryDisplayValue} transaction of <b>{formatDate(deleting.transactionDate)}</b>? It is removed from every total and cannot be restored.
                        </>
                    )
                }
                confirmLabel="Delete"
                loading={busy}
                onConfirm={remove}
                onHide={() => setDeleting(null)}
            />
        </div>
    );
};

export default TransactionTable;
