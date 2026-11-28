// Display currency for every amount in the app; change it here to switch the whole UI.
export const CURRENCY = { locale: 'en-PH', code: 'PHP' };

const money = new Intl.NumberFormat(CURRENCY.locale, { style: 'currency', currency: CURRENCY.code, minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyWhole = new Intl.NumberFormat(CURRENCY.locale, { style: 'currency', currency: CURRENCY.code, maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat(CURRENCY.locale, { notation: 'compact', maximumFractionDigits: 1 });

export const formatMoney = (value: number) => money.format(value);

// Whole-unit amounts for headline figures.
export const formatMoneyWhole = (value: number) => moneyWhole.format(value);

// Short axis labels such as 1.2M or 850K.
export const formatCompact = (value: number) => compact.format(value);

export const formatSignedMoney = (value: number) => (value > 0 ? `+${formatMoney(value)}` : formatMoney(value));

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "2026-11-03" -> "Nov 3, 2026" without timezone shifts.
export const formatDate = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return value;
    return `${MONTHS[month - 1].slice(0, 3)} ${day}, ${year}`;
};

// DateOnly is exchanged as "yyyy-MM-dd".
export const toDateOnly = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const fromDateOnly = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
};
