# FIN — Finance & Budget

**Module code:** `FIN`
**Area folder:** [HMS.Web/Areas/FIN/](../../HMS.Web/Areas/FIN/)
**Sidebar group:** *Finance & Budget* · icon `fa fa-dollar` · order `22`
**Status:** 🟡 ~15% — stub controllers; CFO dashboard prototype live

---

## 1. Overview

FIN is the **CFO's surface** — strategic GL, IFRS-aligned financial statements (P&L, Balance Sheet, Cash Flow), budgeting, bank reconciliation, statutory tax (VAT Mushak 9.1, WHT), and period-close orchestration. It sits above operational accounting ([ACC](ACC.md)) and consumes sub-module data from [ACARE](ACARE.md), [PHAR](PHAR.md), [IMS](IMS.md), [HRM](HRM.md), [AMS](AMS.md).

Primary users: **Accountant** (senior level), CFO, Finance Controller. Month-end/year-end close runs through this module.

---

## 2. Menu & Submenu

```
Finance & Budget (FIN)
├── Dashboard                           → /FIN/FinDashboard
├── Budget Planning                     → /FIN/BudgetPlanning
├── Cost Centre                         → /FIN/CostCenter
├── Reconciliation                      → /FIN/Reconciliation
└── Insights
    └── Financial Reports               → /FIN/FinancialReports
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/FIN/FinDashboard` | Dashboard | CFO's command screen — 6 KPIs (Revenue MTD, Expenses, Net Margin, AP Pending, AR Outstanding, Bank Balance). Period Close orchestration also launches here. |
| `/FIN/BudgetPlanning` | Budget Planning | Annual budget + Budget vs Actual with period selector; variance with visual achievement bar. |
| `/FIN/CostCenter` | Cost Centre | Cost-centre master + per-cost-centre P&L. |
| `/FIN/Reconciliation` | Reconciliation | Bank reconciliation (6 accounts); API auto-import + CSV fallback; unmatched items with Match / Auto-JV. |
| `/FIN/FinancialReports` | Financial Reports | IFRS P&L + Balance Sheet + Cash Flow + Trial Balance + Aged AR/AP + Budget vs Actual + VAT/WHT returns + DSO/DPO. |

> The prototype covers 7 menu groups (Overview, General Ledger, AP/AR, Cash & Banking, Budgeting & Tax, Financial Reports, Insights). In the current build they are tabs / sub-views of the 5 controllers above.

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `fin` | Module root |
| `fin.budget` | Budget Planning |
| `fin.cost-center` | Cost Centre |

C# constants (from [Permissions.cs](../../HMS.Common/Values/Permissions.cs)):

| C# constant | Slug |
|-------------|------|
| `Permissions.Settings.CostCenterConfiguration` | `Permissions.Conf.CostCenter` |
| `Permissions.Settings.ChartOfAccountConfiguration` | `Permissions.Conf.ChartOfAcc` |
| `Permissions.Settings.TaxSlabConfiguration` | `Permissions.Conf.TaxSlab` |
| `Permissions.Settings.CurrencyConfiguration` | `Permissions.Conf.Currency` |
| `Permissions.Reports.ProfitLossReport` | `Permissions.RPT.ProfitLoss` |
| `Permissions.Reports.BalanceSheetReport` | `Permissions.RPT.BalanceSheet` |
| `Permissions.Reports.TrialBalanceReport` | `Permissions.RPT.TrialBalance` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Accountant | ✅ | ✅ | ✅ | ⛔ | **Primary** — senior finance workflow |

Slug pattern: `fin`, `acc`.

---

## 5. Key Features

- **8-step Period Close** — Cut-off → Sub-modules → Accruals → Recon → TB → Mgmt Review → CFO Sign-off → Lock.
- **Sub-Module Lock Status** tracks each downstream module's readiness.
- **5-level Chart of Accounts** (1,842 accounts) IFRS-aligned + BAS-compliant.
- **3-way matching** for AP invoices against PO + GRN ([SCM](SCM.md)).
- **Bi-weekly Payment Run** with BEFTN bulk-file generation.
- **Aged AR** with dunning escalation + 90+ days red-flag.
- **Bank Reconciliation** — API auto-import (BRAC, City Bank), CSV fallback.
- **13-week Rolling Cash Flow Forecast** with variance vs actual.
- **VAT Mushak 9.1** + WHT NBR-compliant XML + PDF auto-generators.
- **IFRS P&L + Balance Sheet + Cash Flow** with 3-column Actual / Budget / PY Same Period.

---

## 6. User Journeys (Full Workflow)

### Journey A — Month-End Close

**Actors:** Controller + CFO · **Trigger:** Last day of month · **Outcome:** Period locked; reports issued.

1. Controller on `/FIN/FinDashboard` Period Close → Step 1 Cut-off → freezes sub-module inputs.
2. Step 2 iterates each sub-module ([ACARE](ACARE.md), [PHAR](PHAR.md), [IMS](IMS.md), [HRM](HRM.md), [AMS](AMS.md)) → Sub-Module Lock Status shows each green before proceeding.
3. Step 3 Accruals posted; Step 4 reconciliations cleared on `/FIN/Reconciliation`.
4. Step 5 Trial Balance reviewed on `/FIN/FinancialReports`.
5. Step 6 Management Review with department heads.
6. Step 7 CFO Sign-off; Step 8 Period Locked — no further posting allowed.
7. P&L + Balance Sheet + Cash Flow issued.

### Journey B — Budget Variance Investigation

**Actors:** Controller → Department Head · **Trigger:** Mid-month variance alert · **Outcome:** Action plan.

1. `/FIN/BudgetPlanning` Budget vs Actual flags department > 110% of YTD budget.
2. Controller drills into line items; identifies overrun source (e.g., overtime wages).
3. Meeting with department head; either budget re-forecast or spending freeze.
4. Re-forecast captured in annual budget with version trail.

### Journey C — Payment Run (bi-weekly)

**Actors:** AP Clerk + CFO · **Trigger:** Bi-weekly payment cycle · **Outcome:** BEFTN file released; vendors paid.

1. AP Clerk reviews approved invoices; matches 3-way (PO + GRN + Invoice).
2. Groups into Payment Run batch on `/FIN/FinancialReports` AP module.
3. CFO approves; WHT auto-deducted per slab; BEFTN file generated.
4. File uploaded to corporate banking portal; receipts back; bank rec matches.

### Journey D — Bank Reconciliation

**Actors:** Accountant · **Trigger:** Daily bank import · **Outcome:** All items matched; auto-JV for any book-only items.

1. `/FIN/Reconciliation` auto-imports via API for BRAC + City Bank; CSV upload for rest.
2. System auto-matches by date + amount + narration hints.
3. Unmatched items shown — Match against book entry or Auto-JV for bank-only items (charges, interest).
4. Reconciliation report produced at period close.

### Journey E — VAT Mushak 9.1 Filing

**Actors:** Tax Accountant · **Trigger:** Monthly VAT return due · **Outcome:** Mushak 9.1 filed to NBR.

1. `/FIN/FinancialReports` Tax Management → Generate Mushak 9.1.
2. XML + PDF produced per NBR schema; revenue + output VAT + input VAT computed.
3. Uploaded to NBR e-filing portal; challan paid; filed.
4. Archive for 7 years.

### Journey F — AR Dunning

**Actors:** AR Clerk → Customer · **Trigger:** Aged AR > 60 days · **Outcome:** Payment / write-off.

1. `/FIN/FinancialReports` Aged AR flags 61-90 and 90+ buckets.
2. Dunning letters auto-fire per stage (reminder 1 / reminder 2 / demand letter).
3. Legal/CEO escalation for high-value 90+ cases.
4. Uncollectable amounts written off via JV with CFO approval.

### Journey G — Annual Budget Setup

**Actors:** CFO + Department Heads · **Trigger:** Next FY planning · **Outcome:** Locked annual budget.

1. Budget templates distributed via `/FIN/BudgetPlanning` cost-centre-wise.
2. Department heads submit; CFO consolidates; iteration cycles.
3. Board-approved final budget locked; monthly allocation auto-distributed.

---

## 7. Related Modules

- [ACC](ACC.md) — operational accounting feeds FIN GL.
- [ACARE](ACARE.md) — patient revenue.
- [PHAR](PHAR.md) / [IMS](IMS.md) — COGS / inventory value.
- [HRM](HRM.md) — payroll expense.
- [AMS](AMS.md) — depreciation posting.
- [SCM](SCM.md) — vendor invoices for AP.
- [PAMS](PAMS.md) / [PKGC](PKGC.md) — pre-paid deposits.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/FIN_Menu_Structure.md](../../HMS.Web/docs/all/FIN_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/FIN_Task_List.md](../../HMS.Web/docs/all/FIN_Task_List.md)
- Prototype: [HMS.Web/docs/all/FIN_Prototype.html](../../HMS.Web/docs/all/FIN_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#fin--finance--budget)
