# FIN — Finance & Budget

**Module code:** `FIN`
**Area folder:** [HMS.Web/Areas/FIN/](../../HMS.Web/Areas/FIN/)
**Sidebar group:** *Finance & Budget* · icon `fa fa-dollar` · order `22`
**Status:** 🟡 ~15% — stub controllers; CFO dashboard prototype চালু

---

## 1. Overview

FIN হলো **CFO-এর surface** — strategic GL, IFRS-aligned financial statement (P&L, Balance Sheet, Cash Flow), budgeting, bank reconciliation, statutory tax (VAT Mushak 9.1, WHT), এবং period-close orchestration। এটি operational accounting ([ACC](ACC.md))-এর উপরে বসে এবং [ACARE](ACARE.md), [PHAR](PHAR.md), [IMS](IMS.md), [HRM](HRM.md), [AMS](AMS.md) থেকে sub-module data consume করে।

মূল ব্যবহারকারী: **Accountant** (senior level), CFO, Finance Controller। Month-end/year-end close এই মডিউলের মধ্য দিয়ে চলে।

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

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/FIN/FinDashboard` | Dashboard | CFO-এর command screen — ৬টি KPI (Revenue MTD, Expenses, Net Margin, AP Pending, AR Outstanding, Bank Balance)। Period Close orchestration-ও এখান থেকে launch হয়। |
| `/FIN/BudgetPlanning` | Budget Planning | Annual budget + period selector সহ Budget vs Actual; visual achievement bar সহ variance। |
| `/FIN/CostCenter` | Cost Centre | Cost-centre master + per-cost-centre P&L। |
| `/FIN/Reconciliation` | Reconciliation | Bank reconciliation (৬টি account); API auto-import + CSV fallback; Match / Auto-JV সহ unmatched item। |
| `/FIN/FinancialReports` | Financial Reports | IFRS P&L + Balance Sheet + Cash Flow + Trial Balance + Aged AR/AP + Budget vs Actual + VAT/WHT return + DSO/DPO। |

> prototype ৭টি menu group cover করে (Overview, General Ledger, AP/AR, Cash & Banking, Budgeting & Tax, Financial Reports, Insights)। বর্তমান build-এ এগুলো উপরের ৫টি controller-এর tab / sub-view।

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `fin` | Module root |
| `fin.budget` | Budget Planning |
| `fin.cost-center` | Cost Centre |

C# constant ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) থেকে):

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

Slug pattern: `fin`, `acc`।

---

## 5. Key Features

- **8-step Period Close** — Cut-off → Sub-modules → Accruals → Recon → TB → Mgmt Review → CFO Sign-off → Lock।
- **Sub-Module Lock Status** প্রতিটি downstream মডিউলের readiness track করে।
- **5-level Chart of Accounts** (১,৮৪২টি account) IFRS-aligned + BAS-compliant।
- **3-way matching** — AP invoice-কে PO + GRN ([SCM](SCM.md))-এর বিপরীতে।
- **Bi-weekly Payment Run** — BEFTN bulk-file generation সহ।
- **Aged AR** — dunning escalation + 90+ days red-flag সহ।
- **Bank Reconciliation** — API auto-import (BRAC, City Bank), CSV fallback।
- **13-week Rolling Cash Flow Forecast** — actual-এর বিপরীতে variance সহ।
- **VAT Mushak 9.1** + WHT NBR-compliant XML + PDF auto-generator।
- **IFRS P&L + Balance Sheet + Cash Flow** — 3-column Actual / Budget / PY Same Period সহ।

---

## 6. User Journeys (Full Workflow)

### Journey A — Month-End Close

**Actors:** Controller + CFO · **Trigger:** মাসের শেষ দিন · **Outcome:** period locked; report issued।

1. Controller `/FIN/FinDashboard` Period Close-এ → Step 1 Cut-off → sub-module input freeze করে।
2. Step 2 প্রতিটি sub-module ([ACARE](ACARE.md), [PHAR](PHAR.md), [IMS](IMS.md), [HRM](HRM.md), [AMS](AMS.md)) iterate করে → proceed করার আগে Sub-Module Lock Status প্রতিটি green দেখায়।
3. Step 3 Accruals post হয়; Step 4 `/FIN/Reconciliation`-এ reconciliation clear হয়।
4. Step 5 `/FIN/FinancialReports`-এ Trial Balance review হয়।
5. Step 6 department head-দের সঙ্গে Management Review।
6. Step 7 CFO Sign-off; Step 8 Period Locked — আর কোনো posting allowed না।
7. P&L + Balance Sheet + Cash Flow issued।

### Journey B — Budget Variance Investigation

**Actors:** Controller → Department Head · **Trigger:** Mid-month variance alert · **Outcome:** action plan।

1. `/FIN/BudgetPlanning` Budget vs Actual YTD budget-এর > ১১০% হওয়া department flag করে।
2. Controller line item-এ drill করে; overrun source চিহ্নিত করে (যেমন overtime wage)।
3. Department head-এর সঙ্গে meeting; হয় budget re-forecast অথবা spending freeze।
4. Re-forecast version trail সহ annual budget-এ captured হয়।

### Journey C — Payment Run (bi-weekly)

**Actors:** AP Clerk + CFO · **Trigger:** Bi-weekly payment cycle · **Outcome:** BEFTN file released; vendor paid।

1. AP Clerk approved invoice review করে; 3-way match করে (PO + GRN + Invoice)।
2. `/FIN/FinancialReports` AP module-এ Payment Run batch-এ group করে।
3. CFO approve করে; slab অনুযায়ী WHT auto-deduct হয়; BEFTN file generate হয়।
4. File corporate banking portal-এ upload হয়; receipt ফেরে; bank rec match হয়।

### Journey D — Bank Reconciliation

**Actors:** Accountant · **Trigger:** Daily bank import · **Outcome:** সব item matched; book-only item-এর জন্য auto-JV।

1. `/FIN/Reconciliation` BRAC + City Bank-এর জন্য API-এর মাধ্যমে auto-import করে; বাকিগুলোর জন্য CSV upload।
2. System date + amount + narration hint অনুযায়ী auto-match করে।
3. Unmatched item দেখানো হয় — book entry-এর বিপরীতে Match অথবা bank-only item-এর জন্য Auto-JV (charge, interest)।
4. Period close-এ reconciliation report তৈরি হয়।

### Journey E — VAT Mushak 9.1 Filing

**Actors:** Tax Accountant · **Trigger:** Monthly VAT return due · **Outcome:** Mushak 9.1 NBR-এ filed।

1. `/FIN/FinancialReports` Tax Management → Generate Mushak 9.1।
2. NBR schema অনুযায়ী XML + PDF তৈরি হয়; revenue + output VAT + input VAT গণনা হয়।
3. NBR e-filing portal-এ upload হয়; challan paid হয়; filed হয়।
4. ৭ বছর archive।

### Journey F — AR Dunning

**Actors:** AR Clerk → Customer · **Trigger:** Aged AR > ৬০ দিন · **Outcome:** payment / write-off।

1. `/FIN/FinancialReports` Aged AR 61-90 এবং 90+ bucket flag করে।
2. Dunning letter প্রতি stage-এ auto-fire করে (reminder 1 / reminder 2 / demand letter)।
3. High-value 90+ case-এর জন্য Legal/CEO escalation।
4. Uncollectable amount CFO approval সহ JV-এর মাধ্যমে write off হয়।

### Journey G — Annual Budget Setup

**Actors:** CFO + Department Heads · **Trigger:** পরবর্তী FY planning · **Outcome:** locked annual budget।

1. `/FIN/BudgetPlanning`-এর মাধ্যমে budget template cost-centre-wise বিতরণ হয়।
2. Department head-রা submit করে; CFO consolidate করে; iteration cycle চলে।
3. Board-approved final budget lock হয়; monthly allocation auto-distribute হয়।

---

## 7. Related Modules

- [ACC](ACC.md) — operational accounting FIN GL-এ feed করে।
- [ACARE](ACARE.md) — patient revenue।
- [PHAR](PHAR.md) / [IMS](IMS.md) — COGS / inventory value।
- [HRM](HRM.md) — payroll expense।
- [AMS](AMS.md) — depreciation posting।
- [SCM](SCM.md) — AP-এর জন্য vendor invoice।
- [PAMS](PAMS.md) / [PKGC](PKGC.md) — pre-paid deposit।

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/FIN_Menu_Structure.md](../../HMS.Web/docs/all/FIN_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/FIN_Task_List.md](../../HMS.Web/docs/all/FIN_Task_List.md)
- Prototype: [HMS.Web/docs/all/FIN_Prototype.html](../../HMS.Web/docs/all/FIN_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#fin--finance--budget)
