# BusinessLedger UI

Web app for the **BusinessLedger** ASP.NET Core API: Money In and Money Out for every business record (truck, person, site, company, project…), plus general transactions, dashboards and reports. Built with Next.js 13 (app router) and PrimeReact, starting from the MyPersonalApp Admin UI v1 structure.

## Getting started

1. Start the API with its `https` launch profile (https://localhost:7265). It applies no CORS policy, so this UI proxies `/api/*` to it (see `next.config.js`).

2. Export the API's development certificate so Node trusts it (once per machine, and again whenever `dotnet dev-certs https` renews it). In PowerShell, from this folder:

    ```powershell
    $cert = Get-ChildItem Cert:\CurrentUser\My | Where-Object { $_.FriendlyName -eq 'ASP.NET Core HTTPS development certificate' } | Sort-Object NotAfter -Descending | Select-Object -First 1
    New-Item -ItemType Directory -Force certs | Out-Null
    "-----BEGIN CERTIFICATE-----`n$([Convert]::ToBase64String($cert.RawData, 'InsertLineBreaks'))`n-----END CERTIFICATE-----" | Out-File -Encoding ascii certs\aspnet-dev-cert.pem
    ```

3. Install and run:

    ```bash
    npm install
    npm run dev
    ```

4. Open http://localhost:3000 (Next.js picks the next free port if 3000 is taken) and sign in with an account seeded by the API (`UsersSeeder`).

Set `API_URL` in `.env` (or `.env.local`) if the API runs elsewhere. To use the API's `http` profile, set `API_URL=http://localhost:5138`; the certificate is then not needed.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Main dashboard: totals, monthly and annual performance, expense / income breakdown, performance per record |
| `/ledger` | Business Ledger: business record cards, general transactions, all transactions |
| `/ledger/[recordId]` | Dashboard of one business record (any category), with its transaction history |
| `/reports` | Consolidated reports with every filter and a monthly / yearly switch |
| `/dropdowns` | Master data (SuperAdmin): business categories, transaction types and categories, statuses and financial effects |
| `/user-roles`, `/profile` | Role assignment (Admin) and the signed-in account |

## Money rules

All totals come from the API (`GET /api/reports/ledger`, computed in `Application/Reports/LedgerTotals.cs`); the UI only formats them.

- **Money In / Money Out** are recorded amounts (paid + outstanding). **Net income** = Money In − Money Out.
- A status counts by its **financial effect** in master data: `SETTLED` (e.g. Paid) is cash received or paid; `OUTSTANDING` (e.g. Pending, Credit) is a receivable or payable, never cash; `EXCLUDED` is left out of every total.
- Every user sees only their own records; SuperAdmin sees everyone and gets a **User** filter. The API enforces this, not the UI.

## Structure

| Path | Purpose |
| --- | --- |
| `app/services/*.service.ts` | One service per API feature (`business-records`, `transactions`, `reports`, `dropdown`, `identity`) |
| `app/components/ledger/` | Ledger building blocks: filter bar, KPI card, report sections, transaction table and form, record form |
| `app/components/charts/` | Dependency-free SVG charts (columns + lines, breakdown bars) with tooltips and a table view |
| `app/components/crud/CrudPage.tsx` | Generic list/create/edit page (used by master data) |
| `app/utils/format.ts` | Currency (`CURRENCY`, PHP by default), dates and number formatting |
| `styles/layout/_template-custom.scss` | BusinessLedger look and feel (navy, teal Money In, coral Money Out) |
| `public/themes/business-ledger` | PrimeReact theme (lara-light, recolored navy) |
