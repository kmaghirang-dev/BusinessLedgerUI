import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api-client';
import reportsService, { LedgerReport, ReportFilters } from '../services/reports.service';

// Loads the API's ledger report for the current filters; reload() refetches after a transaction changes.
export const useLedgerReport = (filters: ReportFilters, enabled = true) => {
    const [report, setReport] = useState<LedgerReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const key = JSON.stringify(filters);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        setLoading(true);
        reportsService
            .getLedgerReport(JSON.parse(key))
            .then((data) => {
                if (cancelled) return;
                setReport(data);
                setError(null);
            })
            .catch((e) => !cancelled && setError(getErrorMessage(e)))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [key, refreshKey, enabled]);

    const reload = useCallback(() => setRefreshKey((k) => k + 1), []);

    return { report, loading, error, reload };
};
