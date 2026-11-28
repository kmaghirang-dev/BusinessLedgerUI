import { AuditFields } from '../types';
import apiClient from './api-client';
import { getCurrentUserEmail } from './auth-session';
import createService, { PagedQuery } from './http-service';

export interface DropDownCategory extends AuditFields {
    dropDownCategoryId: string;
    value: string;
    // Dependent list: each value of this list belongs to a value of the parent list.
    parentDropDownCategoryId?: string | null;
}

export interface DropDownDetail extends AuditFields {
    dropDownDetailId: string;
    dropDownCategoryId: string;
    parentDropDownDetailId?: string | null;
    code: string;
    displayValue: string;
}

export interface DropDownCategoryRequest {
    value: string;
    parentDropDownCategoryId?: string | null;
}

export interface DropDownDetailRequest {
    code: string;
    displayValue: string;
    parentDropDownDetailId?: string | null;
}

// Category values from the API's DropDownCategoryValues.
export const DROPDOWN_CATEGORIES = {
    businessCategory: 'BusinessCategory',
    transactionType: 'TransactionType',
    transactionCategory: 'TransactionCategory',
    financialEffect: 'FinancialEffect',
    transactionStatus: 'TransactionStatus'
};

// Lists the ledger relies on; the API refuses to rename, re-parent, disable or delete them.
export const SYSTEM_CATEGORIES = Object.values(DROPDOWN_CATEGORIES);

// Report calculations read these lists' codes, so the API keeps their codes fixed.
export const LOCKED_DETAIL_CATEGORIES = [DROPDOWN_CATEGORIES.transactionType, DROPDOWN_CATEGORIES.financialEffect];

// Codes the API's report calculations rely on (TransactionTypeCodes / FinancialEffectCodes).
export const TRANSACTION_TYPE_CODES = { moneyIn: 'MONEY_IN', moneyOut: 'MONEY_OUT' };
export const FINANCIAL_EFFECT_CODES = { settled: 'SETTLED', outstanding: 'OUTSTANDING', excluded: 'EXCLUDED' };

// Active details of an active category, looked up by its Value; parentId narrows a dependent list to one parent value.
export const getDropDownDetailsByCategory = (category: string, parentId?: string | null) =>
    apiClient<DropDownDetail[]>(`dropdown/details/${encodeURIComponent(category)}${parentId ? `?parentId=${encodeURIComponent(parentId)}` : ''}`);

const categoryEndpoint = 'dropdown/category';
const categories = createService(categoryEndpoint);

// Unlike the other features, dropdown commands take CreatedBy/UpdatedBy from the request body.
export const dropDownCategoryService = {
    getAll: () => categories.getAll<DropDownCategory>(),
    getPaginated: (query: PagedQuery) => categories.getPaginated<DropDownCategory>(query),
    getById: (id: string) => categories.getById<DropDownCategory>(id),
    create: (data: DropDownCategoryRequest) => categories.create({ ...data, createdBy: getCurrentUserEmail() }),
    update: (id: string, data: DropDownCategoryRequest) => categories.update(id, { ...data, updatedBy: getCurrentUserEmail() }),
    toggle: (id: string, isActive: boolean) => categories.toggle(id, { isActive, updatedBy: getCurrentUserEmail() }),
    delete: (id: string) => categories.toggle(id, { isActive: false, updatedBy: getCurrentUserEmail() })
};

export const dropDownDetailService = (categoryId: string) => {
    const endpoint = `${categoryEndpoint}/${categoryId}/details`;
    const details = createService(endpoint);

    return {
        getAll: () => details.getAll<DropDownDetail>(),
        getPaginated: (query: PagedQuery) => details.getPaginated<DropDownDetail>(query),
        getById: (id: string) => details.getById<DropDownDetail>(id),
        create: (data: DropDownDetailRequest) => details.create({ ...data, createdBy: getCurrentUserEmail() }),
        update: (id: string, data: DropDownDetailRequest) => details.update(id, { ...data, updatedBy: getCurrentUserEmail() }),
        toggle: (id: string, isActive: boolean) => details.toggle(id, { isActive, updatedBy: getCurrentUserEmail() }),
        delete: (id: string) => details.toggle(id, { isActive: false, updatedBy: getCurrentUserEmail() })
    };
};
