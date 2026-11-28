'use client';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { classNames } from 'primereact/utils';
import { useDropDownOptions } from '@/app/hooks/useDropDownOptions';
import businessRecordsService, { BusinessRecord } from '@/app/services/business-records.service';
import { DROPDOWN_CATEGORIES } from '@/app/services/dropdown.service';
import { useToast } from '@/layout/context/toastcontext';

// Mirrors Create/UpdateBusinessRecordCommandValidator.
const schema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters'),
    businessCategoryId: z.string({ required_error: 'Category is required', invalid_type_error: 'Category is required' }).min(1, 'Category is required'),
    details: z.string().max(1000, 'Details must be at most 1000 characters').nullable()
});
type RecordForm = z.infer<typeof schema>;

interface Props {
    visible: boolean;
    record: BusinessRecord | null;
    onHide: () => void;
    onSaved: (id?: string) => void;
}

const FORM_ID = 'business-record-form';

export const categoryIcon = (code?: string | null) =>
    ({ TRUCK: 'pi pi-truck', PERSON: 'pi pi-user', SITE: 'pi pi-map-marker', COMPANY: 'pi pi-building', PROJECT: 'pi pi-briefcase' } as Record<string, string>)[code ?? ''] ?? 'pi pi-folder';

const BusinessRecordFormDialog = ({ visible, record, onHide, onSaved }: Props) => {
    const { showSuccess, showError } = useToast();
    const categories = useDropDownOptions(DROPDOWN_CATEGORIES.businessCategory);
    const [saving, setSaving] = useState(false);
    const {
        control,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm<RecordForm>({ resolver: zodResolver(schema) });

    useEffect(() => {
        if (!visible) return;
        const truck = categories.details.find((c) => c.code === 'TRUCK');
        reset(record ? { name: record.name, businessCategoryId: record.businessCategoryId, details: record.details ?? null } : { name: '', businessCategoryId: truck?.dropDownDetailId ?? '', details: null });
    }, [visible, record, categories.details, reset]);

    const submit = async (values: RecordForm) => {
        setSaving(true);
        const request = { name: values.name.trim(), businessCategoryId: values.businessCategoryId, details: values.details?.trim() || null };
        try {
            if (record) {
                await businessRecordsService.update(record.businessRecordId, request);
                showSuccess(`${request.name} updated.`);
                onSaved(record.businessRecordId);
            } else {
                await businessRecordsService.create(request);
                showSuccess(`${request.name} created.`);
                onSaved();
            }
            onHide();
        } catch (error) {
            showError(error);
        } finally {
            setSaving(false);
        }
    };

    const footer = (
        <div className="flex justify-content-between">
            <Button label="Cancel" icon="pi pi-times" severity="secondary" text onClick={onHide} disabled={saving} />
            <Button label={record ? 'Save changes' : 'Create record'} icon="pi pi-check" type="submit" form={FORM_ID} loading={saving} />
        </div>
    );

    return (
        <Dialog visible={visible} header={record ? `Edit ${record.name}` : 'New business record'} modal footer={footer} onHide={onHide} className="p-fluid" style={{ width: '36rem' }} breakpoints={{ '640px': '95vw' }}>
            <form id={FORM_ID} onSubmit={handleSubmit(submit)} className="formgrid grid pt-1">
                <div className="field col-12 md:col-7">
                    <label htmlFor="name">
                        Name<span className="text-red-400 ml-1">*</span>
                    </label>
                    <Controller name="name" control={control} render={({ field }) => <InputText id="name" {...field} value={field.value ?? ''} maxLength={100} placeholder="e.g. Truck 1" className={classNames({ 'p-invalid': errors.name })} autoFocus />} />
                    {errors.name && <small className="p-error">{errors.name.message}</small>}
                </div>
                <div className="field col-12 md:col-5">
                    <label htmlFor="businessCategoryId">
                        Category<span className="text-red-400 ml-1">*</span>
                    </label>
                    <Controller
                        name="businessCategoryId"
                        control={control}
                        render={({ field }) => (
                            <Dropdown
                                inputId="businessCategoryId"
                                value={field.value || null}
                                options={categories.details.map((c) => ({ label: c.displayValue, value: c.dropDownDetailId, code: c.code }))}
                                itemTemplate={(option) => (
                                    <span className="flex align-items-center gap-2">
                                        <i className={categoryIcon(option.code)} />
                                        {option.label}
                                    </span>
                                )}
                                onChange={(e) => field.onChange(e.value ?? '')}
                                placeholder="Select"
                                className={classNames({ 'p-invalid': errors.businessCategoryId })}
                            />
                        )}
                    />
                    {errors.businessCategoryId && <small className="p-error">{errors.businessCategoryId.message}</small>}
                </div>
                <div className="field col-12 mb-0">
                    <label htmlFor="details">Details</label>
                    <Controller
                        name="details"
                        control={control}
                        render={({ field }) => (
                            <InputTextarea id="details" value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value)} rows={3} autoResize maxLength={1000} placeholder="Plate number, model, driver, location…" className={classNames({ 'p-invalid': errors.details })} />
                        )}
                    />
                    {errors.details && <small className="p-error">{errors.details.message}</small>}
                </div>
            </form>
        </Dialog>
    );
};

export default BusinessRecordFormDialog;
