# ACC — Accounting (Operational)

**Module code:** `ACC`
**Area folder:** [HMS.Web/Areas/ACC/](../../HMS.Web/Areas/ACC/)
**Sidebar group:** *Accounting* · icon `fa fa-calculator` · order `23`
**Status:** 🟡 ~15% — stub controllers; Chief Accountant dashboard prototype live

---

## 1. Overview

ACC is the **Chief Accountant's operational surface** — Day Book, Voucher Entry (6 types: Receipt / Payment / Contra / Bank / Journal), Pending Approvals, Cash & Bank Books, Party Ledgers, Cheques (Issued / Received / PDC), Petty Cash with Imprest reconciliation. It records every transaction and posts to the GL maintained upstream in [FIN](FIN.md). Period-close dependencies flow from ACC → FIN.

Primary users: **Accountant**. Heavy daily usage — cashier handovers, cheque lifecycle, party ledger queries.

---

## 2. Menu & Submenu

```
Accounting (ACC)
├── Overview
│   ├── Dashboard                       → /ACC/AccDashboard
│   └── Day Book                        → /ACC/DayBook
├── Voucher Entry
│   ├── All Vouchers                    → /ACC/AllVouchers
│   ├── New Voucher                     → /ACC/VoucherEntry
│   ├── Journal Entry                   → /ACC/JournalEntry
│   ├── Journal Doc Type                → /ACC/JournalDocType
│   └── Pending Approvals               → /ACC/PendingApprovals
├── Cash & Bank Books
│   ├── Cash Book                       → /ACC/CashBook
│   ├── Bank Book                       → /ACC/BankBook
│   └── Cash Position                   → /ACC/CashPosition
├── Party Ledgers
│   ├── Party List                      → /ACC/PartyList
│   └── Party Ledger                    → /ACC/PartyLedger
├── Cheques & PDC
│   ├── Cheques Issued                  → /ACC/ChequesIssued
│   ├── Cheques Received                → /ACC/ChequesReceived
│   └── Post-Dated Cheques              → /ACC/PostDatedCheques
├── Petty Cash
│   ├── Petty Cash                      → /ACC/PettyCash
│   └── Imprest Recon                   → /ACC/ImprestRecon
├── Master Data
│   ├── Chart of Accounts               → /ACC/ChartOfAcc
│   ├── Account Group                   → /ACC/AccGroup
│   ├── GL Master                       → /ACC/GlMaster
│   └── Report Master                   → /ACC/ReportMaster
```

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/ACC/AccDashboard` | Dashboard | Chief Accountant's command — 6 KPIs (receipts, payments, net cash movement, pending approvals, PDCs in hand, petty cash). |
| `/ACC/DayBook` | Day Book | Chronological log of all transactions today — 4 KPIs (Receipts / Payments / Inter-Account / Adjustments); Day Close locks. |
| `/ACC/AllVouchers` | All Vouchers | Master list MTD with tabs RV/PV/CV/BV/JV/Contra; status + posting user. |
| `/ACC/VoucherEntry` | New Voucher | Type-aware form across 6 voucher types; auto-generates journal lines with Balanced indicator; approval by threshold. |
| `/ACC/JournalEntry` | Journal Entry | Direct manual journal for period-end adjustments. |
| `/ACC/JournalDocType` | Journal Doc Type | Document type master for journal classification. |
| `/ACC/PendingApprovals` | Pending Approvals | Awaiting Me / Awaiting Others / My Recent; Approve/Reject with reason; aged items highlighted. |
| `/ACC/CashBook` | Cash Book | All cash transactions with running balance; physical count tally banner. |
| `/ACC/BankBook` | Bank Book | Per-account bank book; cheque refs + reconciliation flag. |
| `/ACC/CashPosition` | Cash Position | Live snapshot across all cash + bank locations, 5-minute auto-refresh. |
| `/ACC/PartyList` | Party List | Vendors / Corporate Customers / Insurance / Employees tabs; outstanding Dr/Cr + Ledger drill-in. |
| `/ACC/PartyLedger` | Party Ledger | Per-party transactional ledger with running balance; opening / YTD / current cards. |
| `/ACC/ChequesIssued` | Cheques Issued | Outgoing cheque lifecycle — All / Pending Clearance / Cleared / Stale / Stop-Payment. |
| `/ACC/ChequesReceived` | Cheques Received | Incoming cheque — In Hand / Deposited / Cleared / Dishonoured. |
| `/ACC/PostDatedCheques` | PDC | PDC pipeline — Total in Hand, Maturing 7 Days, Cleared MTD, Dishonoured; maturity colour coding. |
| `/ACC/PettyCash` | Petty Cash | 5 imprest boxes — custodian, limit, balance, pending receipts. |
| `/ACC/ImprestRecon` | Imprest Reconciliation | Weekly cycle — receipt → expense GL mapping → top-up. |
| `/ACC/ChartOfAcc` | Chart of Accounts | Full CoA master (operational view; strategic view in [FIN](FIN.md)). |
| `/ACC/AccGroup` | Account Group | Account group master. |
| `/ACC/GlMaster` | GL Master | GL code master with class + sub-class. |
| `/ACC/ReportMaster` | Report Master | Report definitions + parameters. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `acc` | Module root |
| `acc.journal` | Journal Entry |
| `acc.voucher` | Voucher Entry + All Vouchers |
| `acc.chart-of-accounts` | Chart of Accounts |

C# constants (subset from [Permissions.cs](../../HMS.Common/Values/Permissions.cs)):

| C# constant | Slug |
|-------------|------|
| `Permissions.JournalEntries.ListView` | `Permissions.JE.LV` |
| `Permissions.JournalEntries.AddEdit` | `Permissions.JE.C` |
| `Permissions.JournalEntries.Delete` | `Permissions.JE.D` |
| `Permissions.Settings.ChartOfAccountConfiguration` | `Permissions.Conf.ChartOfAcc` |
| `Permissions.Settings.AccountGroupConfiguration` | `Permissions.Conf.AccGroup` |
| `Permissions.Settings.BankConfiguration` | `Permissions.Conf.AccountGroup` |
| `Permissions.Settings.GLConfiguration` | `Permissions.Conf.GL` |
| `Permissions.Reports.GlLedgerReport` | `Permissions.RPT.GlLedger` |

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Accountant | ✅ | ✅ | ✅ | ⛔ | **Primary** — daily accounting workflow |

Slug pattern: `acc`, `fin`.

---

## 5. Key Features

- **6 voucher types** — Receipt (RV) / Payment (PV) / Cash (CV) / Bank (BV) / Journal (JV) / Contra — auto-balancing double-entry.
- **Approval Workflow** by amount threshold with ageing and rejection reason.
- **Day Close** locks the day's book after reconciliation.
- **Cash Position** auto-refresh every 5 minutes across all locations.
- **Cheque Lifecycle** — Issued / Received / PDC with auto-deposit and stale-cheque detection.
- **Imprest System** — 5 petty cash boxes, weekly reconciliation with GL mapping.
- **Party Ledger** with opening + YTD activity + current balance.
- **Audit Trail** on every voucher — before / after JSON snapshots.

---

## 6. User Journeys (Full Workflow)

### Journey A — Daily Cash Receipt (OPD counter)

**Actors:** OPD Cashier → Accountant · **Trigger:** Patient pays cash at counter · **Outcome:** RV created; cash book updated.

1. Cashier on [ACARE](ACARE.md) invoice settles → RV auto-generated on `/ACC/VoucherEntry`.
2. Shift-end cashier handover; physical cash counted vs book; variance reviewed.
3. Accountant confirms; deposits to bank next morning → CV (Cash Out) + BV (Bank In) pair.
4. `/ACC/CashBook` running balance matches; Day Close on `/ACC/DayBook`.

### Journey B — Supplier Payment (cheque)

**Actors:** AP Accountant → CFO · **Trigger:** Vendor invoice due · **Outcome:** Cheque issued + posted.

1. Accountant on `/ACC/VoucherEntry` Payment Voucher → picks vendor → amount → cheque #.
2. Routes to `/ACC/PendingApprovals`; CFO approves (above threshold).
3. Cheque printed; entry added to `/ACC/ChequesIssued` with Pending Clearance status.
4. On clearance via `/ACC/BankBook` reconciliation, cheque moves to Cleared.

### Journey C — Post-Dated Cheque (PDC) Workflow

**Actors:** AR Accountant · **Trigger:** Corporate customer issues PDC · **Outcome:** PDC tracked to maturity; auto-deposit.

1. Accountant on `/ACC/PostDatedCheques` registers PDC — cheque #, amount, from, maturity date.
2. System tracks days-to-maturity with colour coding.
3. On maturity, auto-deposit flag routes to bank; BV posted; party ledger credited.
4. Dishonoured cheques re-route — reverse entry + penalty charges + legal path.

### Journey D — Petty Cash Imprest Replenishment

**Actors:** Box Custodian → Accountant · **Trigger:** Weekly imprest cycle · **Outcome:** Receipts → GL expenses; top-up to limit.

1. Custodian on `/ACC/PettyCash` uploads weekly receipts with GL assignment.
2. Accountant reviews on `/ACC/ImprestRecon`; each receipt mapped to expense GL.
3. Run Weekly Recon → posts PV for expenses → top-up to imprest limit.
4. Box balance restored; next cycle begins.

### Journey E — Party Ledger Enquiry

**Actors:** AR Clerk · **Trigger:** Customer calls about balance · **Outcome:** Full ledger reconciled with customer.

1. Clerk opens `/ACC/PartyList` → searches → drills into `/ACC/PartyLedger`.
2. Opening balance + YTD activity + running balance + statement view.
3. Statement emailed to customer; disputes resolved.

### Journey F — Journal Entry for Adjustment

**Actors:** Senior Accountant · **Trigger:** Period-end accrual / reclass · **Outcome:** Manual JV posted; audit preserved.

1. `/ACC/JournalEntry` → picks `/ACC/JournalDocType`; writes narration; Dr/Cr lines balance.
2. Routes to approval if above threshold.
3. Approved → posts to GL; visible in Trial Balance on [FIN](FIN.md).

### Journey G — Day Close

**Actors:** Accountant · **Trigger:** End of day · **Outcome:** Day's book locked.

1. Accountant on `/ACC/DayBook` verifies all vouchers posted + cash tally + cheques logged.
2. **Day Close** action — book locked; no further entries for that date without Admin override.
3. Next-day rollover seamless.

---

## 7. Related Modules

- [FIN](FIN.md) — strategic GL layer and financial statements.
- [ACARE](ACARE.md) — receipt voucher source.
- [PHAR](PHAR.md) — purchase + sales postings.
- [HRM](HRM.md) — payroll JV.
- [AMS](AMS.md) — depreciation JV.
- [IMS](IMS.md) / [SCM](SCM.md) — GRN + purchase postings.
- [CAFE](CAFE.md) — cashier handover CV.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/ACC_Menu_Structure.md](../../HMS.Web/docs/all/ACC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/ACC_Task_List.md](../../HMS.Web/docs/all/ACC_Task_List.md)
- Prototype: [HMS.Web/docs/all/ACC_Prototype.html](../../HMS.Web/docs/all/ACC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#acc--accounts-operational-accounting)
