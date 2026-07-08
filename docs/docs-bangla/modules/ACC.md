# ACC — Accounting (Operational)

**Module code:** `ACC`
**Area folder:** [HMS.Web/Areas/ACC/](../../HMS.Web/Areas/ACC/)
**Sidebar group:** *Accounting* · icon `fa fa-calculator` · order `23`
**Status:** 🟡 ~15% — stub controller; Chief Accountant dashboard prototype চালু আছে

---

## 1. সংক্ষিপ্ত পরিচিতি

ACC হলো **Chief Accountant-এর অপারেশনাল সারফেস** — Day Book, Voucher Entry (৬ ধরন: Receipt / Payment / Contra / Bank / Journal), Pending Approvals, Cash & Bank Books, Party Ledgers, Cheques (Issued / Received / PDC), Imprest reconciliation সহ Petty Cash। এটি প্রতিটি transaction রেকর্ড করে এবং [FIN](FIN.md)-এ upstream-এ রক্ষণাবেক্ষণ করা GL-এ post করে। Period-close নির্ভরতা ACC → FIN-এ প্রবাহিত হয়।

প্রধান ব্যবহারকারী: **Accountant**। ভারী দৈনিক ব্যবহার — cashier handovers, cheque lifecycle, party ledger queries।

---

## 2. মেনু ও সাবমেনু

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

| Route | Page | কী কাজের জন্য |
|-------|------|---------------|
| `/ACC/AccDashboard` | Dashboard | Chief Accountant-এর কমান্ড — ৬টি KPI (receipts, payments, net cash movement, pending approvals, PDCs in hand, petty cash)। |
| `/ACC/DayBook` | Day Book | আজকের সব transaction-এর কালানুক্রমিক লগ — ৪টি KPI (Receipts / Payments / Inter-Account / Adjustments); Day Close লক করে। |
| `/ACC/AllVouchers` | All Vouchers | RV/PV/CV/BV/JV/Contra ট্যাবসহ MTD মাস্টার লিস্ট; status + posting user। |
| `/ACC/VoucherEntry` | New Voucher | ৬টি voucher type জুড়ে type-aware form; Balanced indicator সহ স্বয়ংক্রিয়ভাবে journal lines জেনারেট করে; threshold অনুযায়ী approval। |
| `/ACC/JournalEntry` | Journal Entry | Period-end adjustment-এর জন্য সরাসরি manual journal। |
| `/ACC/JournalDocType` | Journal Doc Type | Journal শ্রেণিবিন্যাসের জন্য document type master। |
| `/ACC/PendingApprovals` | Pending Approvals | Awaiting Me / Awaiting Others / My Recent; reason সহ Approve/Reject; aged items হাইলাইট করা। |
| `/ACC/CashBook` | Cash Book | running balance সহ সব cash transaction; physical count tally banner। |
| `/ACC/BankBook` | Bank Book | Per-account bank book; cheque refs + reconciliation flag। |
| `/ACC/CashPosition` | Cash Position | সব cash + bank location জুড়ে লাইভ স্ন্যাপশট, ৫-মিনিটে auto-refresh। |
| `/ACC/PartyList` | Party List | Vendors / Corporate Customers / Insurance / Employees ট্যাব; outstanding Dr/Cr + Ledger drill-in। |
| `/ACC/PartyLedger` | Party Ledger | running balance সহ per-party transactional ledger; opening / YTD / current cards। |
| `/ACC/ChequesIssued` | Cheques Issued | বহির্গামী cheque lifecycle — All / Pending Clearance / Cleared / Stale / Stop-Payment। |
| `/ACC/ChequesReceived` | Cheques Received | আগত cheque — In Hand / Deposited / Cleared / Dishonoured। |
| `/ACC/PostDatedCheques` | PDC | PDC pipeline — Total in Hand, Maturing 7 Days, Cleared MTD, Dishonoured; maturity colour coding। |
| `/ACC/PettyCash` | Petty Cash | ৫টি imprest box — custodian, limit, balance, pending receipts। |
| `/ACC/ImprestRecon` | Imprest Reconciliation | সাপ্তাহিক cycle — receipt → expense GL mapping → top-up। |
| `/ACC/ChartOfAcc` | Chart of Accounts | সম্পূর্ণ CoA master (অপারেশনাল ভিউ; strategic ভিউ [FIN](FIN.md)-এ)। |
| `/ACC/AccGroup` | Account Group | Account group master। |
| `/ACC/GlMaster` | GL Master | class + sub-class সহ GL code master। |
| `/ACC/ReportMaster` | Report Master | Report definitions + parameters। |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `acc` | Module root |
| `acc.journal` | Journal Entry |
| `acc.voucher` | Voucher Entry + All Vouchers |
| `acc.chart-of-accounts` | Chart of Accounts |

C# constants ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) থেকে subset):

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

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | মন্তব্য |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | সম্পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Accountant | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — দৈনিক accounting workflow |

Slug প্যাটার্ন: `acc`, `fin`।

---

## 5. মূল ফিচার

- **6 voucher types** — Receipt (RV) / Payment (PV) / Cash (CV) / Bank (BV) / Journal (JV) / Contra — auto-balancing double-entry।
- ageing ও rejection reason সহ amount threshold অনুযায়ী **Approval Workflow**।
- reconciliation-এর পর **Day Close** দিনের book লক করে।
- সব location জুড়ে প্রতি ৫ মিনিটে **Cash Position** auto-refresh।
- **Cheque Lifecycle** — auto-deposit ও stale-cheque detection সহ Issued / Received / PDC।
- **Imprest System** — ৫টি petty cash box, GL mapping সহ সাপ্তাহিক reconciliation।
- opening + YTD activity + current balance সহ **Party Ledger**।
- প্রতিটি voucher-এ **Audit Trail** — before / after JSON snapshots।

---

## 6. ব্যবহারকারীর যাত্রা (সম্পূর্ণ ওয়ার্কফ্লো)

### Journey A — Daily Cash Receipt (OPD counter)

**Actors:** OPD Cashier → Accountant · **Trigger:** রোগী counter-এ cash পরিশোধ করেন · **Outcome:** RV তৈরি; cash book আপডেটেড।

1. [ACARE](ACARE.md) invoice-এ Cashier settle করেন → `/ACC/VoucherEntry`-এ RV auto-generated।
2. Shift-end cashier handover; physical cash গণনা বনাম book; variance রিভিউ।
3. Accountant নিশ্চিত করেন; পরদিন সকালে ব্যাংকে জমা → CV (Cash Out) + BV (Bank In) জোড়া।
4. `/ACC/CashBook` running balance মেলে; `/ACC/DayBook`-এ Day Close।

### Journey B — Supplier Payment (cheque)

**Actors:** AP Accountant → CFO · **Trigger:** Vendor invoice due · **Outcome:** Cheque issued + posted।

1. `/ACC/VoucherEntry` Payment Voucher-এ Accountant → vendor বাছাই → amount → cheque #।
2. `/ACC/PendingApprovals`-এ রুট করে; CFO approve করেন (threshold-এর উপরে)।
3. Cheque প্রিন্ট হয়; Pending Clearance status সহ `/ACC/ChequesIssued`-এ entry যোগ হয়।
4. `/ACC/BankBook` reconciliation-এর মাধ্যমে clearance হলে, cheque Cleared-এ যায়।

### Journey C — Post-Dated Cheque (PDC) Workflow

**Actors:** AR Accountant · **Trigger:** Corporate customer PDC ইস্যু করেন · **Outcome:** PDC maturity পর্যন্ত ট্র্যাকড; auto-deposit।

1. `/ACC/PostDatedCheques`-এ Accountant PDC রেজিস্টার করেন — cheque #, amount, from, maturity date।
2. System colour coding সহ days-to-maturity ট্র্যাক করে।
3. Maturity-তে, auto-deposit flag ব্যাংকে রুট করে; BV posted; party ledger credited।
4. Dishonoured cheque পুনরায় রুট করে — reverse entry + penalty charges + legal path।

### Journey D — Petty Cash Imprest Replenishment

**Actors:** Box Custodian → Accountant · **Trigger:** সাপ্তাহিক imprest cycle · **Outcome:** Receipts → GL expenses; limit পর্যন্ত top-up।

1. `/ACC/PettyCash`-এ Custodian GL assignment সহ সাপ্তাহিক receipts আপলোড করেন।
2. `/ACC/ImprestRecon`-এ Accountant রিভিউ করেন; প্রতিটি receipt expense GL-এ ম্যাপ করা হয়।
3. Run Weekly Recon → expenses-এর জন্য PV post → imprest limit পর্যন্ত top-up।
4. Box balance পুনরুদ্ধার হয়; পরের cycle শুরু হয়।

### Journey E — Party Ledger Enquiry

**Actors:** AR Clerk · **Trigger:** Customer balance সম্পর্কে কল করেন · **Outcome:** Customer-এর সাথে সম্পূর্ণ ledger reconciled।

1. Clerk `/ACC/PartyList` খোলেন → সার্চ করেন → `/ACC/PartyLedger`-এ drill করেন।
2. Opening balance + YTD activity + running balance + statement view।
3. Customer-কে statement ইমেইল করা হয়; disputes সমাধান হয়।

### Journey F — Adjustment-এর জন্য Journal Entry

**Actors:** Senior Accountant · **Trigger:** Period-end accrual / reclass · **Outcome:** Manual JV posted; audit সংরক্ষিত।

1. `/ACC/JournalEntry` → `/ACC/JournalDocType` বাছাই; narration লেখেন; Dr/Cr lines balance।
2. Threshold-এর উপরে হলে approval-এ রুট করে।
3. Approved → GL-এ post; [FIN](FIN.md)-এ Trial Balance-এ দৃশ্যমান।

### Journey G — Day Close

**Actors:** Accountant · **Trigger:** দিনের শেষ · **Outcome:** দিনের book লকড।

1. `/ACC/DayBook`-এ Accountant যাচাই করেন সব voucher posted + cash tally + cheques logged।
2. **Day Close** action — book locked; Admin override ছাড়া সেই তারিখের জন্য আর কোনো entry নয়।
3. পরদিনের rollover seamless।

---

## 7. সম্পর্কিত মডিউল

- [FIN](FIN.md) — strategic GL layer এবং financial statements।
- [ACARE](ACARE.md) — receipt voucher source।
- [PHAR](PHAR.md) — purchase + sales postings।
- [HRM](HRM.md) — payroll JV।
- [AMS](AMS.md) — depreciation JV।
- [IMS](IMS.md) / [SCM](SCM.md) — GRN + purchase postings।
- [CAFE](CAFE.md) — cashier handover CV।

---

## 8. রেফারেন্স ডকুমেন্ট

- Menu structure: [HMS.Web/docs/all/ACC_Menu_Structure.md](../../HMS.Web/docs/all/ACC_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/ACC_Task_List.md](../../HMS.Web/docs/all/ACC_Task_List.md)
- Prototype: [HMS.Web/docs/all/ACC_Prototype.html](../../HMS.Web/docs/all/ACC_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#acc--accounts-operational-accounting)
