import { AuditFields } from '../types';
import apiClient from './api-client';
import createService, { PagedQuery } from './http-service';

export interface BusinessRecord extends AuditFields {
    businessRecordId: string;
    name: string;
    businessCategoryId: string;
    businessCategoryCode: string;
    businessCategoryDisplayValue: string;
    details?: string | null;
    ownerId: string;
    ownerEmail: string;
    // Lifetime totals, filled by the paginated list only (computed by the API's report totals).
    moneyIn?: number;
    moneyOut?: number;
    netIncome?: number;
    outstanding?: number;
    transactionCount?: number;
}

export interface BusinessRecordRequest {
    name: string;
    businessCategoryId: string;
    details?: string | null;
}

export interface BusinessRecordFilters {
    businessCategoryId?: string;
    // SuperAdmin only; the API ignores it for everyone else.
    ownerId?: string;
    // "true" also lists soft-deleted records so they can be restored.
    includeInactive?: string;
}

const service = createService('business-records');

const businessRecordsService = {
    getAll: (ownerId?: string) => apiClient<BusinessRecord[]>(`business-records${ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : ''}`),
    getPaginated: (query: PagedQuery, filters: BusinessRecordFilters = {}) => service.getPaginated<BusinessRecord>(query, { ...filters }),
    getById: (id: string) => service.getById<BusinessRecord>(id),
    create: (data: BusinessRecordRequest) => service.create(data),
    update: (id: string, data: BusinessRecordRequest) => service.update(id, data),
    // Soft delete and restore: isActive false hides the record (its data is kept), true restores it.
    toggle: (id: string, isActive: boolean) => service.toggle(id, { isActive })
};

export default businessRecordsService;
