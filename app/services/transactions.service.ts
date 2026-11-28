import { AuditFields } from '../types';
import createService, { PagedQuery } from './http-service';

export interface Transaction extends AuditFields {
    transactionId: string;
    ownerId: string;
    ownerEmail?: string | null;
    businessRecordId?: string | null;
    businessRecordName?: string | null;
    transactionTypeId: string;
    transactionTypeCode?: string | null;
    transactionTypeDisplayValue?: string | null;
    transactionCategoryId: string;
    transactionCategoryDisplayValue?: string | null;
    transactionStatusId: string;
    transactionStatusCode?: string | null;
    transactionStatusDisplayValue?: string | null;
    financialEffectCode: string;
    amount: number;
    transactionDate: string; // "yyyy-MM-dd"
    remarks?: string | null;
}

export interface TransactionRequest {
    businessRecordId: string | null;
    transactionTypeId: string;
    transactionCategoryId: string;
    transactionStatusId: string;
    amount: number;
    transactionDate: string; // "yyyy-MM-dd"
    remarks?: string | null;
}

// Mirrors GetAllPaginatedTransactionsQuery; empty values are dropped from the query string.
export interface TransactionFilters {
    businessRecordId?: string;
    generalOnly?: boolean;
    businessCategoryId?: string;
    transactionTypeId?: string;
    transactionCategoryId?: string;
    transactionStatusId?: string;
    year?: number;
    month?: number;
    ownerId?: string;
}

const toQuery = (filters: TransactionFilters) =>
    Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== false).map(([key, value]) => [key, String(value)]));

const service = createService('transactions');

const transactionsService = {
    getPaginated: (query: PagedQuery, filters: TransactionFilters = {}) => service.getPaginated<Transaction>(query, toQuery(filters)),
    getById: (id: string) => service.getById<Transaction>(id),
    create: (data: TransactionRequest) => service.create(data),
    update: (id: string, data: TransactionRequest) => service.update(id, data),
    delete: (id: string) => service.delete(id)
};

export default transactionsService;
