'use client';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { useDropDownOptions } from '@/app/hooks/useDropDownOptions';
import { isSuperAdmin } from '@/app/services/auth-session';
import businessRecordsService, { BusinessRecord } from '@/app/services/business-records.service';
import { DROPDOWN_CATEGORIES } from '@/app/services/dropdown.service';
import identityService, { UserSummary } from '@/app/services/identity.service';
import { MONTHS } from '@/app/utils/format';

export type PeriodView = 'monthly' | 'yearly';

export interface LedgerFilterState {
    year: number | null;
    month: number | null;
    businessRecordId: string | null;
    businessCategoryId: string | null;
    transactionTypeId: string | null;
    transactionCategoryId: string | null;
    transactionStatusId: string | null;
    // SuperAdmin only: view one user's ledger (null = everyone).
    ownerId: string | null;
}

export type FilterField = 'year' | 'month' | 'record' | 'businessCategory' | 'type' | 'category' | 'status';

export const currentPeriod = (): Pick<LedgerFilterState, 'year' | 'month'> => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
};

export const emptyFilters = (): LedgerFilterState => ({
    ...currentPeriod(),
    businessRecordId: null,
    businessCategoryId: null,
    transactionTypeId: null,
    transactionCategoryId: null,
    transactionStatusId: null,
    ownerId: null
});

interface Props {
    value: LedgerFilterState;
    onChange: (value: LedgerFilterState) => void;
    fields: FilterField[];
    // Extra controls on the right (e.g. the monthly / yearly switch).
    actions?: ReactNode;
    // What Reset returns to (default: the current year and month).
    defaults?: () => LedgerFilterState;
}

const yearOptions = () => {
    const current = new Date().getFullYear();
    return [{ label: 'All years', value: null as number | null }, ...Array.from({ length: 10 }, (_, i) => ({ label: String(current + 1 - i), value: current + 1 - i as number | null }))];
};

const monthOptions = [{ label: 'All months', value: null as number | null }, ...MONTHS.map((name, i) => ({ label: name, value: i + 1 as number | null }))];

const toOptions = (details: { dropDownDetailId: string; displayValue: string }[], allLabel: string) => [
    { label: allLabel, value: null as string | null },
    ...details.map((d) => ({ label: d.displayValue, value: d.dropDownDetailId as string | null }))
];

const LedgerFilterBar = ({ value, onChange, fields, actions, defaults = emptyFilters }: Props) => {
    const superAdmin = isSuperAdmin();
    const types = useDropDownOptions(DROPDOWN_CATEGORIES.transactionType);
    const categories = useDropDownOptions(DROPDOWN_CATEGORIES.transactionCategory, value.transactionTypeId);
    const statuses = useDropDownOptions(DROPDOWN_CATEGORIES.transactionStatus);
    const businessCategories = useDropDownOptions(DROPDOWN_CATEGORIES.businessCategory);
    const [records, setRecords] = useState<BusinessRecord[]>([]);
    const [users, setUsers] = useState<UserSummary[]>([]);
    const show = (field: FilterField) => fields.includes(field);

    useEffect(() => {
        if (!show('record')) return;
        businessRecordsService
            .getAll(value.ownerId ?? undefined)
            .then(setRecords)
            .catch(() => setRecords([]));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value.ownerId]);

    useEffect(() => {
        if (!superAdmin) return;
        identityService
            .getUsers()
            .then(setUsers)
            .catch(() => setUsers([]));
    }, [superAdmin]);

    const recordOptions = useMemo(
        () => [
            { label: 'All records', value: null as string | null },
            ...records
                .filter((r) => !value.businessCategoryId || r.businessCategoryId === value.businessCategoryId)
                .map((r) => ({ label: superAdmin && !value.ownerId ? `${r.name} · ${r.ownerEmail}` : r.name, value: r.businessRecordId as string | null }))
        ],
        [records, value.businessCategoryId, value.ownerId, superAdmin]
    );

    const set = (patch: Partial<LedgerFilterState>) => onChange({ ...value, ...patch });
    const isDefault = JSON.stringify({ ...value, ownerId: null }) === JSON.stringify({ ...defaults(), ownerId: null });

    return (
        <div className="filter-bar">
            {superAdmin && (
                <div className="filter-field filter-field-wide">
                    <label htmlFor="filter-owner">User</label>
                    <Dropdown
                        inputId="filter-owner"
                        value={value.ownerId}
                        options={[{ label: 'All users', value: null }, ...users.map((u) => ({ label: u.email, value: u.id }))]}
                        placeholder="All users"
                        onChange={(e) => set({ ownerId: e.value, businessRecordId: null })}
                        filter
                    />
                </div>
            )}
            {show('year') && (
                <div className="filter-field">
                    <label htmlFor="filter-year">Year</label>
                    <Dropdown inputId="filter-year" value={value.year} options={yearOptions()} placeholder="All years" onChange={(e) => set({ year: e.value, month: e.value === null ? null : value.month })} />
                </div>
            )}
            {show('month') && (
                <div className="filter-field">
                    <label htmlFor="filter-month">Month</label>
                    <Dropdown inputId="filter-month" value={value.month} options={monthOptions} placeholder="All months" onChange={(e) => set({ month: e.value })} disabled={value.year === null} />
                </div>
            )}
            {show('businessCategory') && (
                <div className="filter-field">
                    <label htmlFor="filter-business-category">Business category</label>
                    <Dropdown
                        inputId="filter-business-category"
                        value={value.businessCategoryId}
                        options={toOptions(businessCategories.details, 'All categories')} placeholder="All categories"
                        onChange={(e) => set({ businessCategoryId: e.value, businessRecordId: null })}
                    />
                </div>
            )}
            {show('record') && (
                <div className="filter-field filter-field-wide">
                    <label htmlFor="filter-record">Business record</label>
                    <Dropdown inputId="filter-record" value={value.businessRecordId} options={recordOptions} placeholder="All records" onChange={(e) => set({ businessRecordId: e.value })} filter />
                </div>
            )}
            {show('type') && (
                <div className="filter-field">
                    <label htmlFor="filter-type">Type</label>
                    <Dropdown inputId="filter-type" value={value.transactionTypeId} options={toOptions(types.details, 'Money In & Out')} placeholder="Money In & Out" onChange={(e) => set({ transactionTypeId: e.value, transactionCategoryId: null })} />
                </div>
            )}
            {show('category') && (
                <div className="filter-field">
                    <label htmlFor="filter-category">Category</label>
                    <Dropdown inputId="filter-category" value={value.transactionCategoryId} options={toOptions(categories.details, 'All categories')} placeholder="All categories" onChange={(e) => set({ transactionCategoryId: e.value })} filter />
                </div>
            )}
            {show('status') && (
                <div className="filter-field">
                    <label htmlFor="filter-status">Status</label>
                    <Dropdown inputId="filter-status" value={value.transactionStatusId} options={toOptions(statuses.details, 'All statuses')} placeholder="All statuses" onChange={(e) => set({ transactionStatusId: e.value })} />
                </div>
            )}
            <div className="filter-actions">
                {actions}
                {!isDefault && <Button label="Reset" icon="pi pi-filter-slash" text severity="secondary" onClick={() => onChange({ ...defaults(), ownerId: value.ownerId })} />}
            </div>
        </div>
    );
};

export default LedgerFilterBar;
