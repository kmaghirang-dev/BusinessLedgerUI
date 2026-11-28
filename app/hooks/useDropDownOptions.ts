import { useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api-client';
import { DropDownDetail, getDropDownDetailsByCategory } from '../services/dropdown.service';

// Each category (and each parent value of a dependent list) is loaded once and shared by every select/lookup using it;
// the dropdown admin pages invalidate it.
const cache = new Map<string, Promise<DropDownDetail[]>>();

const loadDetails = (category: string, parentId?: string | null) => {
    const key = `${category}|${parentId ?? ''}`;
    let details = cache.get(key);
    if (!details) {
        details = getDropDownDetailsByCategory(category, parentId).catch((error) => {
            cache.delete(key);
            throw error;
        });
        cache.set(key, details);
    }
    return details;
};

export const invalidateDropDownOptions = () => {
    cache.clear();
};

// parentId narrows a dependent list (e.g. transaction categories of one transaction type); null with requireParent = no options yet.
export const useDropDownOptions = (category: string, parentId?: string | null, requireParent = false) => {
    const [details, setDetails] = useState<DropDownDetail[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        if (!category) {
            setDetails([]);
            setError('No dropdown category configured.');
            setLoading(false);
            return;
        }
        if (requireParent && !parentId) {
            setDetails([]);
            setLoading(false);
            return;
        }
        loadDetails(category, parentId)
            .then((data) => !cancelled && setDetails(data))
            .catch((e) => {
                if (cancelled) return;
                setDetails([]);
                setError(getErrorMessage(e));
            })
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [category, parentId, requireParent]);

    const labelOf = (detailId?: string | null) => {
        if (!detailId) return '';
        const detail = details.find((d) => d.dropDownDetailId === detailId);
        if (detail) return detail.displayValue;
        return loading ? '…' : detailId;
    };

    return { details, loading, error, labelOf };
};
