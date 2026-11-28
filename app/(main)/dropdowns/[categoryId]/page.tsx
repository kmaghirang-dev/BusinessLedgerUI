'use client';
import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import CrudPage, { CrudColumn, CrudForm } from '@/app/components/crud/CrudPage';
import { invalidateDropDownOptions } from '@/app/hooks/useDropDownOptions';
import { DropDownCategory, DropDownDetail, dropDownCategoryService, dropDownDetailService, LOCKED_DETAIL_CATEGORIES } from '@/app/services/dropdown.service';

type DetailForm = { code: string; displayValue: string; parentDropDownDetailId: string | null };

// Mirrors CreateDropDownDetailsCommandValidator / UpdateDropDownDetailsCommandValidator; a dependent list's values need a parent value.
const buildSchema = (needsParent: boolean) =>
    z.object({
        code: z.string().trim().min(1, 'Code is required').max(100, 'Code must be at most 100 characters'),
        displayValue: z.string().trim().min(1, 'Display value is required').max(100, 'Display value must be at most 100 characters'),
        parentDropDownDetailId: needsParent ? z.string({ invalid_type_error: 'Parent value is required' }).min(1, 'Parent value is required') : z.string().nullable()
    }) as z.ZodType<DetailForm>;

const DropDownDetailsPage = ({ params }: { params: { categoryId: string } }) => {
    const { categoryId } = params;
    const service = useMemo(() => dropDownDetailService(categoryId), [categoryId]);
    const [category, setCategory] = useState<DropDownCategory | null>(null);
    const [parentCategory, setParentCategory] = useState<DropDownCategory | null>(null);
    const [parentValues, setParentValues] = useState<DropDownDetail[]>([]);

    useEffect(() => {
        dropDownCategoryService
            .getById(categoryId)
            .then(setCategory)
            .catch(() => setCategory(null));
    }, [categoryId]);

    useEffect(() => {
        const parentId = category?.parentDropDownCategoryId;
        if (!parentId) {
            setParentCategory(null);
            setParentValues([]);
            return;
        }
        dropDownCategoryService
            .getById(parentId)
            .then(setParentCategory)
            .catch(() => setParentCategory(null));
        dropDownDetailService(parentId)
            .getAll()
            .then(setParentValues)
            .catch(() => setParentValues([]));
    }, [category?.parentDropDownCategoryId]);

    const needsParent = !!category?.parentDropDownCategoryId;
    const codesLocked = !!category && LOCKED_DETAIL_CATEGORIES.includes(category.value);
    const parentName = (id?: string | null) => parentValues.find((p) => p.dropDownDetailId === id)?.displayValue ?? '';

    const form: CrudForm<DropDownDetail, DetailForm> = useMemo(
        () => ({
            schema: buildSchema(needsParent),
            fields: [
                ...(needsParent
                    ? [
                          {
                              name: 'parentDropDownDetailId',
                              label: parentCategory ? `${parentCategory.value} value` : 'Parent value',
                              type: 'select' as const,
                              required: true,
                              placeholder: 'Select the parent value',
                              options: parentValues.map((p) => ({ label: p.displayValue, value: p.dropDownDetailId }))
                          }
                      ]
                    : []),
                { name: 'code', label: 'Code', type: 'text', required: true, maxLength: 100, half: true },
                { name: 'displayValue', label: 'Display value', type: 'text', required: true, maxLength: 100, half: true }
            ],
            defaultValues: { code: '', displayValue: '', parentDropDownDetailId: null },
            toFormValues: (detail) => ({ code: detail.code, displayValue: detail.displayValue, parentDropDownDetailId: detail.parentDropDownDetailId ?? null })
        }),
        [needsParent, parentCategory, parentValues]
    );

    const columns: CrudColumn<DropDownDetail>[] = [
        ...(needsParent ? [{ field: 'parentDropDownDetailId', header: parentCategory?.value ?? 'Parent', body: (row: DropDownDetail) => <span className="category-chip">{parentName(row.parentDropDownDetailId)}</span> }] : []),
        { field: 'code', header: 'Code', sortField: 'Code' },
        { field: 'displayValue', header: 'Display Value', sortField: 'DisplayValue' },
        { field: 'createdBy', header: 'Created By' }
    ];

    return (
        <>
            {codesLocked && (
                <div className="system-note">
                    <i className="pi pi-lock" />
                    <span>Report calculations read these codes, so the API keeps them fixed: values here cannot be re-coded, disabled or deleted. Display names can be changed.</span>
                </div>
            )}
            {needsParent && (
                <div className="system-note">
                    <i className="pi pi-sitemap" />
                    <span>
                        This list depends on <b>{parentCategory?.value ?? '…'}</b>: every value belongs to one {parentCategory?.value ?? 'parent'} value, and forms only offer the values of the chosen parent.
                    </span>
                </div>
            )}
            <CrudPage
                title={category ? `${category.value} values` : 'Dropdown values'}
                description="Values offered by this dropdown list."
                icon="pi pi-sitemap"
                entityName="Value"
                service={service}
                idField="dropDownDetailId"
                nameField="displayValue"
                columns={columns}
                form={form}
                searchable
                filterKey={`${needsParent}|${parentValues.length}`}
                onChanged={invalidateDropDownOptions}
                backLink={{ href: '/dropdowns', label: 'Back to master data' }}
            />
        </>
    );
};

export default DropDownDetailsPage;
