// Chart colors by meaning. Money In / Money Out / Net were validated together (dataviz palette check, light surface:
// worst colorblind ΔE 12.3, all ≥ 3:1). Outstanding amounts reuse their direction's hue as a light tint, always beside
// a 2px gap, a legend and a tooltip, so the split never relies on color alone.
export const LEDGER_COLORS = {
    moneyIn: '#0f9f8f',
    moneyOut: '#e2593f',
    net: '#3f6fd8',
    compare: '#94a3b8',
    moneyInOutstanding: '#9ad9d0',
    moneyOutOutstanding: '#f4b2a3',
    // Payment-state colors (status palette): shown with an icon and a label wherever they appear.
    settled: '#0ca30c',
    outstanding: '#fab219',
    excluded: '#cbd5e1'
};
