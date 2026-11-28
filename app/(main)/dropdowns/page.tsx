'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { Button } from 'primereact/button';
import CrudPage, { CrudColumn, CrudForm } from '@/app/components/crud/CrudPage';
import { invalidateDropDownOptions } from '@/app/hooks/useDropDownOptions';
import { DropDownCategory, dropDownCategoryService, SYSTEM_CATEGORIES } from '@/app/services/dropdown.service';

// Mirrors CreateDropDownCategoryCommandValidator / UpdateDropDownCategoryCommandValidator.
const schema = z.object({
    value: z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters'),
    parentDropDownCategoryId: z.string().nullable()
});
type CategoryForm = z.infer<typeof schema>;

const DropDownCategoriesPage = () => {
    const [all, setAll] = useState<DropDownCategory[]>([]);

    const loadAll = () =>
        dropDownCategoryService
            .getAll()
            .then(setAll)
            .catch(() => setAll([]));

    useEffect(() => {
        loadAll();
    }, []);

    const nameOf = (id?: string | null) => all.find((c) => c.dropDownCategoryId === id)?.value ?? '';

    const form: CrudForm<DropDownCategory, CategoryForm> = useMemo(
        () => ({
            schema,
            fields: [
                { name: 'value', label: 'List name', type: 'text', required: true, maxLength: 100 },
                {
                    name: 'parentDropDownCategoryId',
                    label: 'Depends on list (optional)',
                    type: 'select',
                    placeholder: 'None — an independent list',
                    options: all.map((c) => ({ label: c.value, value: c.dropDownCategoryId }))
                }
            ],
            defaultValues: { value: '', parentDropDownCategoryId: null },
            toFormValues: (category) => ({ value: category.value, parentDropDownCategoryId: category.parentDropDownCategoryId ?? null })
        }),
        [all]
    );

    const columns: CrudColumn<DropDownCategory>[] = [
        {
            field: 'value',
            header: 'List',
            sortField: 'Value',
            body: (row) => (
                <span className="flex align-items-center gap-2">
                    <span className="font-semibold text-900">{row.value}</span>
                    {SYSTEM_CATEGORIES.includes(row.value) && (
                        <span className="category-chip" title="Used by the ledger: it cannot be renamed, re-parented, disabled or deleted.">
                            <i className="pi pi-lock" style={{ fontSize: '0.65rem' }} />
                            System
                        </span>
                    )}
                </span>
            )
        },
        { field: 'parentDropDownCategoryId', header: 'Depends on', body: (row) => nameOf(row.parentDropDownCategoryId) || '—' },
        { field: 'createdBy', header: 'Created By' },
        { field: 'dateCreated', header: 'Created On' }
    ];

    return (
        <CrudPage
            title="Master Data"
            description="Dropdown lists used across the ledger: business categories, transaction types and categories, statuses and their financial effect. Requires the SuperAdmin role."
            icon="pi pi-sliders-h"
            entityName="List"
            service={dropDownCategoryService}
            idField="dropDownCategoryId"
            nameField="value"
            columns={columns}
            form={form}
            searchable
            onChanged={() => {
                invalidateDropDownOptions();
                loadAll();
            }}
            rowActions={(row) => (
                <Link href={`/dropdowns/${row.dropDownCategoryId}`}>
                    <Button icon="pi pi-sitemap" rounded text aria-label="Manage values" tooltip="Manage values" tooltipOptions={{ position: 'top' }} />
                </Link>
            )}
        />
    );
};

export default DropDownCategoriesPage;
