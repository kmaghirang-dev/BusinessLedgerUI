import apiClient from './api-client';

// All money figures come from the API (Application/Reports/LedgerTotals.cs); the UI only displays them.
export interface LedgerSummary {
    moneyIn: number;
    moneyOut: number;
    netIncome: number;
    cashIn: number;
    cashOut: number;
    netCash: number;
    paidTotal: number;
    receivable: number;
    payable: number;
    outstanding: number;
    excludedTotal: number;
    transactionCount: number;
    businessRecordCount: number;
}

export interface PeriodTotals {
    year: number;
    month: number | null;
    label: string;
    moneyIn: number;
    moneyOut: number;
    netIncome: number;
    cashIn: number;
    cashOut: number;
    outstanding: number;
    transactionCount: number;
}

export interface CategoryBreakdown {
    transactionCategoryId: string;
    displayValue: string;
    amount: number;
    settled: number;
    outstanding: number;
    transactionCount: number;
}

export interface StatusBreakdown {
    transactionStatusId: string;
    code: string;
    displayValue: string;
    financialEffectCode: string;
    moneyIn: number;
    moneyOut: number;
    total: number;
    transactionCount: number;
}

export interface RecordBreakdown {
    businessRecordId: string | null;
    name: string;
    businessCategoryDisplayValue: string;
    moneyIn: number;
    moneyOut: number;
    netIncome: number;
    outstanding: number;
    transactionCount: number;
}

export interface LedgerReport {
    year: number | null;
    month: number | null;
    chartYear: number;
    summary: LedgerSummary;
    byStatus: StatusBreakdown[];
    moneyInByCategory: CategoryBreakdown[];
    moneyOutByCategory: CategoryBreakdown[];
    byRecord: RecordBreakdown[];
    monthly: PeriodTotals[];
    previousYearMonthly: PeriodTotals[];
    yearly: PeriodTotals[];
}

// Mirrors GetLedgerReportQuery. year null = all years; month needs a year.
export interface ReportFilters {
    year?: number | null;
    month?: number | null;
    businessRecordId?: string | null;
    generalOnly?: boolean;
    businessCategoryId?: string | null;
    transactionTypeId?: string | null;
    transactionCategoryId?: string | null;
    transactionStatusId?: string | null;
    ownerId?: string | null;
}

const toQueryString = (filters: ReportFilters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== false) params.append(key, String(value));
    });
    return params.toString();
};

const reportsService = {
    getLedgerReport: (filters: ReportFilters) => apiClient<LedgerReport>(`reports/ledger?${toQueryString(filters)}`)
};

export default reportsService;
