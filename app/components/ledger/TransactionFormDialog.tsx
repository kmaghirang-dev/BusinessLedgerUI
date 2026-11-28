'use client';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputTextarea } from 'primereact/inputtextarea';
import { SelectButton } from 'primereact/selectbutton';
import { classNames } from 'primereact/utils';
import { useDropDownOptions } from '@/app/hooks/useDropDownOptions';
import businessRecordsService, { BusinessRecord } from '@/app/services/business-records.service';
import { DROPDOWN_CATEGORIES, TRANSACTION_TYPE_CODES } from '@/app/services/dropdown.service';
import transactionsService, { Transaction } from '@/app/services/transactions.service';
import { CURRENCY, fromDateOnly, toDateOnly } from '@/app/utils/format';
import { useToast } from '@/layout/context/toastcontext';

// Mirrors Create/UpdateTransactionCommandValidator; the API also checks the category belongs to the type.
const schema = z.object({
    transactionTypeId: z.string({ required_error: 'Choose Money In or Money Out' }).min(1, 'Choose Money In or Money Out'),
    transactionCategoryId: z.string({ required_error: 'Category is required', invalid_type_error: 'Category is required' }).min(1, 'Category is required'),
    transactionStatusId: z.string({ required_error: 'Status is required', invalid_type_error: 'Status is required' }).min(1, 'Status is required'),
    amount: z.number({ required_error: 'Amount is required', invalid_type_error: 'Amount is required' }).positive('Amount must be greater than zero').max(9999999999999999, 'Amount is too large'),
    transactionDate: z.date({ required_error: 'Date is required', invalid_type_error: 'Date is required' }),
    businessRecordId: z.string().nullable(),
    remarks: z.string().max(500, 'Description must be at most 500 characters').nullable()
});
type TransactionForm = z.infer<typeof schema>;

export interface TransactionDefaults {
    typeCode?: string;
    businessRecordId?: string | null;
}

interface Props {
    visible: boolean;
    // The transaction being edited, or null to record a new one.
    transaction: Transaction | null;
    defaults?: TransactionDefaults;
    // On a record dashboard the record is fixed.
    lockRecord?: boolean;
    onHide: () => void;
    onSaved: () => void;
}

const FORM_ID = 'transaction-form';

const TransactionFormDialog = ({ visible, transaction, defaults, lockRecord, onHide, onSaved }: Props) => {
    const { showSuccess, showError } = useToast();
    const types = useDropDownOptions(DROPDOWN_CATEGORIES.transactionType);
    const statuses = useDropDownOptions(DROPDOWN_CATEGORIES.transactionStatus);
    const [records, setRecords] = useState<BusinessRecord[]>([]);
    const [saving, setSaving] = useState(false);

    const {
        control,
        handleSubmit,
        reset,
        watch,
        setValue,
        getValues,
        formState: { errors }
    } = useForm<TransactionForm>({ resolver: zodResolver(schema) });

    const typeId = watch('transactionTypeId');
    const categories = useDropDownOptions(DROPDOWN_CATEGORIES.transactionCategory, typeId, true);
    const moneyIn = types.details.find((t) => t.dropDownDetailId === typeId)?.code === TRANSACTION_TYPE_CODES.moneyIn;

    useEffect(() => {
        if (!visible || types.loading) return;
        const defaultType = types.details.find((t) => t.code === (defaults?.typeCode ?? TRANSACTION_TYPE_CODES.moneyOut));
        const paid = statuses.details.find((s) => s.code === 'PAID') ?? statuses.details[0];
        reset(
            transaction
                ? {
                      transactionTypeId: transaction.transactionTypeId,
                      transactionCategoryId: transaction.transactionCategoryId,
                      transactionStatusId: transaction.transactionStatusId,
                      amount: transaction.amount,
                      transactionDate: fromDateOnly(transaction.transactionDate),
                      businessRecordId: transaction.businessRecordId ?? null,
                      remarks: transaction.remarks ?? null
                  }
                : {
                      transactionTypeId: defaultType?.dropDownDetailId ?? '',
                      transactionCategoryId: '',
                      transactionStatusId: paid?.dropDownDetailId ?? '',
                      amount: undefined as unknown as number,
                      transactionDate: new Date(),
                      businessRecordId: defaults?.businessRecordId ?? null,
                      remarks: null
                  }
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible, transaction, types.loading, statuses.loading]);

    // A category that does not belong to the newly chosen type is cleared (dependent dropdown).
    useEffect(() => {
        if (categories.loading) return;
        const current = getValues('transactionCategoryId');
        if (current && !categories.details.some((c) => c.dropDownDetailId === current)) setValue('transactionCategoryId', '');
    }, [categories.loading, categories.details, getValues, setValue]);

    useEffect(() => {
        if (!visible || lockRecord) return;
        businessRecordsService
            .getAll(transaction?.ownerId)
            .then(setRecords)
            .catch(() => setRecords([]));
    }, [visible, lockRecord, transaction?.ownerId]);

    const recordOptions = useMemo(() => [{ label: 'General transaction (no business record)', value: null as string | null }, ...records.map((r) => ({ label: `${r.name} · ${r.businessCategoryDisplayValue}`, value: r.businessRecordId as string | null }))], [records]);

    const submit = async (values: TransactionForm) => {
        setSaving(true);
        const request = {
            transactionTypeId: values.transactionTypeId,
            transactionCategoryId: values.transactionCategoryId,
            transactionStatusId: values.transactionStatusId,
            amount: values.amount,
            transactionDate: toDateOnly(values.transactionDate),
            businessRecordId: values.businessRecordId,
            remarks: values.remarks?.trim() || null
        };
        try {
            if (transaction) await transactionsService.update(transaction.transactionId, request);
            else await transactionsService.create(request);
            showSuccess(transaction ? 'Transaction updated.' : `${moneyIn ? 'Money In' : 'Money Out'} recorded.`);
            onSaved();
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
            <Button label={transaction ? 'Save changes' : moneyIn ? 'Record Money In' : 'Record Money Out'} icon="pi pi-check" type="submit" form={FORM_ID} loading={saving} className={moneyIn ? 'btn-money-in' : 'btn-money-out'} />
        </div>
    );

    return (
        <Dialog visible={visible} header={transaction ? 'Edit transaction' : 'New transaction'} modal footer={footer} onHide={onHide} className="p-fluid" style={{ width: '40rem' }} breakpoints={{ '640px': '95vw' }}>
            <form id={FORM_ID} onSubmit={handleSubmit(submit)} className="formgrid grid pt-1">
                <div className="field col-12">
                    <Controller
                        name="transactionTypeId"
                        control={control}
                        render={({ field }) => (
                            <SelectButton
                                value={field.value}
                                onChange={(e) => e.value && field.onChange(e.value)}
                                options={[...types.details]
                                    .sort((a, b) => (a.code === TRANSACTION_TYPE_CODES.moneyIn ? -1 : b.code === TRANSACTION_TYPE_CODES.moneyIn ? 1 : 0))
                                    .map((t) => ({ label: t.displayValue, value: t.dropDownDetailId, code: t.code }))}
                                itemTemplate={(option) => (
                                    <span className="flex align-items-center gap-2">
                                        <i className={`pi ${option.code === TRANSACTION_TYPE_CODES.moneyIn ? 'pi-arrow-down-left' : 'pi-arrow-up-right'}`} />
                                        {option.label}
                                    </span>
                                )}
                                className="type-toggle"
                                allowEmpty={false}
                                aria-label="Transaction type"
                            />
                        )}
                    />
                    {errors.transactionTypeId && <small className="p-error">{errors.transactionTypeId.message}</small>}
                </div>

                <div className="field col-12 md:col-6">
                    <label htmlFor="amount">
                        Amount<span className="text-red-400 ml-1">*</span>
                    </label>
                    <Controller
                        name="amount"
                        control={control}
                        render={({ field }) => (
                            <InputNumber
                                inputId="amount"
                                value={field.value ?? null}
                                onValueChange={(e) => field.onChange(e.value ?? undefined)}
                                mode="currency"
                                currency={CURRENCY.code}
                                locale={CURRENCY.locale}
                                min={0}
                                className={classNames({ 'p-invalid': errors.amount })}
                                autoFocus
                            />
                        )}
                    />
                    {errors.amount && <small className="p-error">{errors.amount.message}</small>}
                </div>

                <div className="field col-12 md:col-6">
                    <label htmlFor="transactionDate">
                        Transaction date<span className="text-red-400 ml-1">*</span>
                    </label>
                    <Controller
                        name="transactionDate"
                        control={control}
                        render={({ field }) => <Calendar inputId="transactionDate" value={field.value ?? null} onChange={(e) => field.onChange(e.value ?? undefined)} dateFormat="M d, yy" showIcon className={classNames({ 'p-invalid': errors.transactionDate })} />}
                    />
                    {errors.transactionDate && <small className="p-error">{errors.transactionDate.message}</small>}
                </div>

                <div className="field col-12 md:col-6">
                    <label htmlFor="transactionCategoryId">
                        Category<span className="text-red-400 ml-1">*</span>
                    </label>
                    <Controller
                        name="transactionCategoryId"
                        control={control}
                        render={({ field }) => (
                            <Dropdown
                                inputId="transactionCategoryId"
                                value={field.value || null}
                                options={categories.details.map((c) => ({ label: c.displayValue, value: c.dropDownDetailId }))}
                                onChange={(e) => field.onChange(e.value ?? '')}
                                placeholder={categories.loading ? 'Loading…' : moneyIn ? 'Select an income category' : 'Select an expense category'}
                                emptyMessage="No categories for this type"
                                filter
                                className={classNames({ 'p-invalid': errors.transactionCategoryId })}
                            />
                        )}
                    />
                    {errors.transactionCategoryId && <small className="p-error">{errors.transactionCategoryId.message}</small>}
                </div>

                <div className="field col-12 md:col-6">
                    <label htmlFor="transactionStatusId">
                        Status<span className="text-red-400 ml-1">*</span>
                    </label>
                    <Controller
                        name="transactionStatusId"
                        control={control}
                        render={({ field }) => (
                            <Dropdown
                                inputId="transactionStatusId"
                                value={field.value || null}
                                options={statuses.details.map((s) => ({ label: s.displayValue, value: s.dropDownDetailId }))}
                                onChange={(e) => field.onChange(e.value ?? '')}
                                placeholder="Select a status"
                                className={classNames({ 'p-invalid': errors.transactionStatusId })}
                            />
                        )}
                    />
                    {errors.transactionStatusId && <small className="p-error">{errors.transactionStatusId.message}</small>}
                </div>

                {!lockRecord && (
                    <div className="field col-12">
                        <label htmlFor="businessRecordId">Business record</label>
                        <Controller
                            name="businessRecordId"
                            control={control}
                            render={({ field }) => <Dropdown inputId="businessRecordId" value={field.value ?? null} options={recordOptions} onChange={(e) => field.onChange(e.value ?? null)} filter />}
                        />
                    </div>
                )}

                <div className="field col-12 mb-0">
                    <label htmlFor="remarks">Description / remarks</label>
                    <Controller
                        name="remarks"
                        control={control}
                        render={({ field }) => (
                            <InputTextarea id="remarks" value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value)} rows={2} autoResize maxLength={500} placeholder="Optional, e.g. Diesel refill, Manila–Batangas trip" className={classNames({ 'p-invalid': errors.remarks })} />
                        )}
                    />
                    {errors.remarks && <small className="p-error">{errors.remarks.message}</small>}
                </div>
            </form>
        </Dialog>
    );
};

export default TransactionFormDialog;
