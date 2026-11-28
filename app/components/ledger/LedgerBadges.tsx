import { FINANCIAL_EFFECT_CODES, TRANSACTION_TYPE_CODES } from '@/app/services/dropdown.service';
import { formatMoney } from '@/app/utils/format';

export const isMoneyIn = (typeCode?: string | null) => typeCode === TRANSACTION_TYPE_CODES.moneyIn;

export const TypeChip = ({ typeCode, label }: { typeCode?: string | null; label?: string | null }) => {
    const moneyIn = isMoneyIn(typeCode);
    return (
        <span className={`type-chip ${moneyIn ? 'type-in' : 'type-out'}`}>
            <i className={`pi ${moneyIn ? 'pi-arrow-down-left' : 'pi-arrow-up-right'}`} style={{ fontSize: '0.7rem' }} />
            {label ?? (moneyIn ? 'Money In' : 'Money Out')}
        </span>
    );
};

const effectStyle = (effect?: string | null) => {
    if (effect === FINANCIAL_EFFECT_CODES.settled) return { className: 'status-settled', icon: 'pi-check-circle', hint: 'Counted as cash' };
    if (effect === FINANCIAL_EFFECT_CODES.excluded) return { className: 'status-excluded', icon: 'pi-ban', hint: 'Excluded from totals' };
    return { className: 'status-outstanding', icon: 'pi-clock', hint: 'Outstanding — not counted as cash' };
};

// Colored by the status's financial effect (from master data), so a new status needs no UI change.
export const StatusPill = ({ effect, label }: { effect?: string | null; label?: string | null }) => {
    const style = effectStyle(effect);
    return (
        <span className={`status-pill ${style.className}`} title={style.hint}>
            <i className={`pi ${style.icon}`} />
            {label}
        </span>
    );
};

export const Amount = ({ value, typeCode, signed }: { value: number; typeCode?: string | null; signed?: boolean }) => {
    const moneyIn = isMoneyIn(typeCode);
    return (
        <span className={`amount ${moneyIn ? 'amount-in' : 'amount-out'}`}>
            {signed ? (moneyIn ? '+' : '−') : ''}
            {formatMoney(value)}
        </span>
    );
};

// Net figures: sign and color both say whether it is a gain or a loss.
export const NetAmount = ({ value, className }: { value: number; className?: string }) => (
    <span className={`amount ${value < 0 ? 'amount-out' : value > 0 ? 'amount-in' : ''} ${className ?? ''}`}>
        {value > 0 ? '+' : value < 0 ? '−' : ''}
        {formatMoney(Math.abs(value))}
    </span>
);
