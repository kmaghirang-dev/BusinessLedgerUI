'use client';
import { SelectButton } from 'primereact/selectbutton';
import { FINANCIAL_EFFECT_CODES } from '@/app/services/dropdown.service';
import { LedgerReport, PeriodTotals, ReportFilters } from '@/app/services/reports.service';
import { formatMoney, MONTHS } from '@/app/utils/format';
import BreakdownBars from '../charts/BreakdownBars';
import ChartCard from '../charts/ChartCard';
import TrendChart from '../charts/TrendChart';
import { LedgerFilterState, PeriodView } from './LedgerFilterBar';
import { NetAmount, StatusPill } from './LedgerBadges';
import { LEDGER_COLORS } from './ledgerColors';

// The filter bar's state as the API's report query; pages add their own scope (e.g. one business record).
export const toReportFilters = (state: LedgerFilterState, scope: ReportFilters = {}): ReportFilters => ({
    year: state.year,
    month: state.year === null ? null : state.month,
    businessRecordId: state.businessRecordId,
    businessCategoryId: state.businessCategoryId,
    transactionTypeId: state.transactionTypeId,
    transactionCategoryId: state.transactionCategoryId,
    transactionStatusId: state.transactionStatusId,
    ownerId: state.ownerId,
    ...scope
});

export const periodLabel = (year: number | null, month: number | null) => (year === null ? 'All years' : month === null ? `${year}` : `${MONTHS[month - 1]} ${year}`);

export const PeriodSwitch = ({ value, onChange }: { value: PeriodView; onChange: (value: PeriodView) => void }) => (
    <SelectButton
        value={value}
        options={[
            { label: 'Monthly', value: 'monthly' },
            { label: 'Yearly', value: 'yearly' }
        ]}
        onChange={(e) => e.value && onChange(e.value)}
        allowEmpty={false}
        aria-label="Period view"
    />
);

const PeriodTable = ({ rows, firstHeader }: { rows: PeriodTotals[]; firstHeader: string }) => {
    const totals = rows.reduce((t, r) => ({ moneyIn: t.moneyIn + r.moneyIn, moneyOut: t.moneyOut + r.moneyOut, cashIn: t.cashIn + r.cashIn, cashOut: t.cashOut + r.cashOut }), { moneyIn: 0, moneyOut: 0, cashIn: 0, cashOut: 0 });
    return (
        <table className="bl-data-table">
            <thead>
                <tr>
                    <th>{firstHeader}</th>
                    <th>Money In</th>
                    <th>Money Out</th>
                    <th>Net</th>
                    <th>Received</th>
                    <th>Paid</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((r) => (
                    <tr key={`${r.year}-${r.month}`}>
                        <td>{r.month ? MONTHS[r.month - 1] : r.year}</td>
                        <td>{formatMoney(r.moneyIn)}</td>
                        <td>{formatMoney(r.moneyOut)}</td>
                        <td>
                            <NetAmount value={r.netIncome} />
                        </td>
                        <td>{formatMoney(r.cashIn)}</td>
                        <td>{formatMoney(r.cashOut)}</td>
                    </tr>
                ))}
            </tbody>
            <tfoot>
                <tr>
                    <td>Total</td>
                    <td>{formatMoney(totals.moneyIn)}</td>
                    <td>{formatMoney(totals.moneyOut)}</td>
                    <td>
                        <NetAmount value={totals.moneyIn - totals.moneyOut} />
                    </td>
                    <td>{formatMoney(totals.cashIn)}</td>
                    <td>{formatMoney(totals.cashOut)}</td>
                </tr>
            </tfoot>
        </table>
    );
};

// Money In vs Money Out per month (of the chart year) or per year, with net income as a line on the same axis.
export const PerformanceCard = ({ report, view, onViewChange, title = 'Money In vs Money Out' }: { report: LedgerReport; view: PeriodView; onViewChange?: (v: PeriodView) => void; title?: string }) => {
    const rows = view === 'monthly' ? report.monthly : report.yearly;
    const labels = rows.map((r) => r.label);
    return (
        <ChartCard
            title={title}
            subtitle={view === 'monthly' ? `Each month of ${report.chartYear}, recorded amounts` : 'Every year with transactions, recorded amounts'}
            legend={[
                { label: 'Money In', color: LEDGER_COLORS.moneyIn },
                { label: 'Money Out', color: LEDGER_COLORS.moneyOut },
                { label: 'Net income', color: LEDGER_COLORS.net, kind: 'line' }
            ]}
            actions={onViewChange && <PeriodSwitch value={view} onChange={onViewChange} />}
            table={<PeriodTable rows={rows} firstHeader={view === 'monthly' ? 'Month' : 'Year'} />}
        >
            <TrendChart
                labels={labels}
                titles={rows.map((r) => (r.month ? `${MONTHS[r.month - 1]} ${r.year}` : `${r.year}`))}
                columns={[
                    { key: 'in', label: 'Money In', color: LEDGER_COLORS.moneyIn, values: rows.map((r) => r.moneyIn) },
                    { key: 'out', label: 'Money Out', color: LEDGER_COLORS.moneyOut, values: rows.map((r) => r.moneyOut) }
                ]}
                lines={[{ key: 'net', label: 'Net income', color: LEDGER_COLORS.net, values: rows.map((r) => (r.transactionCount === 0 ? null : r.netIncome)) }]}
            />
        </ChartCard>
    );
};

const cumulative = (rows: PeriodTotals[], untilMonth?: number) => {
    let sum = 0;
    return rows.map((r) => {
        if (untilMonth !== undefined && (r.month ?? 0) > untilMonth) return null;
        sum += r.netIncome;
        return sum;
    });
};

// Running net income through the chart year against the year before, month by month.
export const NetTrendCard = ({ report }: { report: LedgerReport }) => {
    const now = new Date();
    const untilMonth = report.chartYear === now.getFullYear() ? now.getMonth() + 1 : undefined;
    const current = cumulative(report.monthly, untilMonth);
    // A comparison year without any transactions is left out rather than drawn as a flat zero line.
    const hasPrevious = report.previousYearMonthly.some((r) => r.transactionCount > 0);
    const previous = hasPrevious ? cumulative(report.previousYearMonthly) : report.previousYearMonthly.map(() => null);
    const labels = report.monthly.map((r) => r.label);

    return (
        <ChartCard
            title="Financial performance over time"
            subtitle={hasPrevious ? `Running net income, ${report.chartYear} against ${report.chartYear - 1}` : `Running net income through ${report.chartYear} (no ${report.chartYear - 1} data to compare)`}
            legend={[{ label: `${report.chartYear}`, color: LEDGER_COLORS.net, kind: 'line' }, ...(hasPrevious ? [{ label: `${report.chartYear - 1}`, color: LEDGER_COLORS.compare, kind: 'dashed' as const }] : [])]}
            table={
                <table className="bl-data-table">
                    <thead>
                        <tr>
                            <th>Month</th>
                            <th>{report.chartYear} running net</th>
                            <th>{report.chartYear - 1} running net</th>
                        </tr>
                    </thead>
                    <tbody>
                        {labels.map((label, i) => (
                            <tr key={label}>
                                <td>{MONTHS[i]}</td>
                                <td>{current[i] === null ? '—' : <NetAmount value={current[i] as number} />}</td>
                                <td>{previous[i] === null ? '—' : <NetAmount value={previous[i] as number} />}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            }
        >
            <TrendChart
                labels={labels}
                titles={report.monthly.map((r) => `${MONTHS[(r.month ?? 1) - 1]}`)}
                lines={[
                    { key: 'previous', label: `${report.chartYear - 1}`, color: LEDGER_COLORS.compare, values: previous, dashed: true },
                    { key: 'current', label: `${report.chartYear}`, color: LEDGER_COLORS.net, values: current }
                ]}
                emptyMessage="No net income to chart for these two years yet."
            />
        </ChartCard>
    );
};

// Where the money comes from or goes, split into paid and outstanding.
export const CategoryCard = ({ report, direction }: { report: LedgerReport; direction: 'in' | 'out' }) => {
    const rows = direction === 'in' ? report.moneyInByCategory : report.moneyOutByCategory;
    const total = rows.reduce((t, r) => t + r.amount, 0);
    const solid = direction === 'in' ? LEDGER_COLORS.moneyIn : LEDGER_COLORS.moneyOut;
    const tint = direction === 'in' ? LEDGER_COLORS.moneyInOutstanding : LEDGER_COLORS.moneyOutOutstanding;
    const paidLabel = direction === 'in' ? 'Received' : 'Paid';
    const openLabel = direction === 'in' ? 'To receive' : 'To pay';

    return (
        <ChartCard
            title={direction === 'in' ? 'Income by category' : 'Expenses by category'}
            subtitle={`${formatMoney(total)} recorded in ${rows.length} ${rows.length === 1 ? 'category' : 'categories'}`}
            legend={[
                { label: paidLabel, color: solid },
                { label: openLabel, color: tint }
            ]}
            table={
                <table className="bl-data-table">
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th>{paidLabel}</th>
                            <th>{openLabel}</th>
                            <th>Total</th>
                            <th>Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.transactionCategoryId}>
                                <td>{r.displayValue}</td>
                                <td>{formatMoney(r.settled)}</td>
                                <td>{formatMoney(r.outstanding)}</td>
                                <td>{formatMoney(r.amount)}</td>
                                <td>{total ? `${Math.round((r.amount / total) * 100)}%` : '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            }
        >
            <BreakdownBars
                rows={rows.map((r) => ({
                    key: r.transactionCategoryId,
                    label: r.displayValue,
                    title: r.displayValue,
                    total: r.amount,
                    note: total ? `${Math.round((r.amount / total) * 100)}% · ${r.transactionCount} txn` : undefined,
                    segments: [
                        { label: paidLabel, value: r.settled, color: solid },
                        { label: openLabel, value: r.outstanding, color: tint }
                    ]
                }))}
                emptyMessage={direction === 'in' ? 'No income recorded for this period.' : 'No expenses recorded for this period.'}
            />
        </ChartCard>
    );
};

const effectColor = (effect: string) => (effect === FINANCIAL_EFFECT_CODES.settled ? LEDGER_COLORS.settled : effect === FINANCIAL_EFFECT_CODES.excluded ? LEDGER_COLORS.excluded : LEDGER_COLORS.outstanding);

// Amounts per payment status (Paid, Pending, Credit, …), each colored and iconed by its financial effect.
export const StatusCard = ({ report }: { report: LedgerReport }) => (
    <ChartCard
        title="Payment status"
        subtitle="Paid counts as cash; pending and credit stay outstanding"
        table={
            <table className="bl-data-table">
                <thead>
                    <tr>
                        <th>Status</th>
                        <th>Money In</th>
                        <th>Money Out</th>
                        <th>Total</th>
                        <th>Transactions</th>
                    </tr>
                </thead>
                <tbody>
                    {report.byStatus.map((s) => (
                        <tr key={s.transactionStatusId}>
                            <td>{s.displayValue}</td>
                            <td>{formatMoney(s.moneyIn)}</td>
                            <td>{formatMoney(s.moneyOut)}</td>
                            <td>{formatMoney(s.total)}</td>
                            <td>{s.transactionCount}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        }
    >
        <BreakdownBars
            rows={report.byStatus
                .filter((s) => s.total > 0)
                .sort((a, b) => b.total - a.total)
                .map((s) => ({
                    key: s.transactionStatusId,
                    label: <StatusPill effect={s.financialEffectCode} label={s.displayValue} />,
                    title: s.displayValue,
                    total: s.total,
                    note: `In ${formatMoney(s.moneyIn)} · Out ${formatMoney(s.moneyOut)}`,
                    segments: [{ label: s.displayValue, value: s.total, color: effectColor(s.financialEffectCode) }]
                }))}
        />
    </ChartCard>
);

// Net income per business record (and general transactions), best first.
export const RecordPerformanceCard = ({ report, onOpen }: { report: LedgerReport; onOpen?: (businessRecordId: string) => void }) => (
    <div className="card h-full mb-0">
        <div className="card-title">
            <div>
                <h5>Performance by business record</h5>
                <p>Recorded Money In and Money Out for the selected period</p>
            </div>
        </div>
        {report.byRecord.length === 0 ? (
            <div className="bl-chart">
                <div className="bl-empty">No transactions for this period yet.</div>
            </div>
        ) : (
            <div className="overflow-x-auto">
                <table className="bl-data-table">
                    <thead>
                        <tr>
                            <th>Record</th>
                            <th>Money In</th>
                            <th>Money Out</th>
                            <th>Net income</th>
                            <th>Outstanding</th>
                        </tr>
                    </thead>
                    <tbody>
                        {report.byRecord.map((r) => (
                            <tr
                                key={r.businessRecordId ?? 'general'}
                                className={r.businessRecordId && onOpen ? 'is-link' : undefined}
                                onClick={() => r.businessRecordId && onOpen?.(r.businessRecordId)}
                                title={r.businessRecordId && onOpen ? `Open ${r.name} dashboard` : undefined}
                            >
                                <td>
                                    <div className="font-semibold text-900">{r.name}</div>
                                    <small className="text-color-secondary">{r.businessCategoryDisplayValue}</small>
                                </td>
                                <td>{formatMoney(r.moneyIn)}</td>
                                <td>{formatMoney(r.moneyOut)}</td>
                                <td>
                                    <NetAmount value={r.netIncome} />
                                </td>
                                <td>{formatMoney(r.outstanding)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )}
    </div>
);
